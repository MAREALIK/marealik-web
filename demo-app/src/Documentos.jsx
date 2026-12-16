import { useState } from "react";
import Ico from "./Iconos.jsx";
import { pesos } from "./datos.js";
import { registraUso } from "./Extras.jsx";
import { pdfEstadoCuenta, pdfRecordatorio, pdfOrdenCompra, pdfReporteSemanal } from "./documentos.js";

/* Generador de documentos: lo que hoy se hace a mano en Word, en un clic */
export default function Documentos({ base, calc, cob }) {
  const conSaldo = cob.porCliente.filter(c => c.saldo > 0.5);
  const [cli, setCli] = useState(conSaldo[0]?.id || "");
  const [cli2, setCli2] = useState(cob.porCliente.find(c => c.vencido > 0)?.id || "");
  const [oc, setOc] = useState({ proveedor: "Refaccionaria del Centro", area: "Mantenimiento", partidas: [{ descripcion: "Balatas para tractocamión", cantidad: 4, precio: 1850 }, { descripcion: "Filtro de aceite", cantidad: 6, precio: 420 }] });
  const [hecho, setHecho] = useState("");
  const [haciendo, setHaciendo] = useState("");
  const corre = async (clave, fn, uso) => { setHaciendo(clave); try { await fn(); setHecho(clave); registraUso(uso); } finally { setHaciendo(""); } };
  const parte = (i, k, v) => setOc(o => ({ ...o, partidas: o.partidas.map((p, j) => j === i ? { ...p, [k]: k === "descripcion" ? v : +v || 0 } : p) }));
  const subtotal = oc.partidas.reduce((s, p) => s + p.cantidad * p.precio, 0);
  const listo = (k) => hecho === k && <p className="tenue" style={{ fontSize: 13 }}>✓ Descargado. Ábrelo desde tus descargas.</p>;

  return (
    <>
      <p className="tenue" style={{ maxWidth: 760 }}>Los documentos salen con el formato, logo y folio de la empresa, con los datos que ya están en el sistema. Nadie vuelve a copiar y pegar en Word.</p>
      <div className="generadores">
        <article className="generador cristal"><span className="hoja" aria-hidden="true" />
          <div><h3>Estado de cuenta</h3><p>Facturas abiertas del cliente, días vencidos, saldo total y datos para pago.</p>
            <div className="controles-g">
              <div className="campo"><label htmlFor="d-cli">Cliente</label><select id="d-cli" value={cli} onChange={e => setCli(+e.target.value)}>{conSaldo.map(c => <option key={c.id} value={c.id}>{c.nombre} · {pesos(c.saldo)}</option>)}</select></div>
              <button className="btn lleno" disabled={!cli || haciendo === "ec"} onClick={() => { const c = cob.porCliente.find(x => x.id === +cli); corre("ec", () => pdfEstadoCuenta(c, c.facturas), "estado de cuenta en PDF"); }}><Ico n="pdf" />{haciendo === "ec" ? "Generando…" : "Generar PDF"}</button>{listo("ec")}
            </div></div>
        </article>
        <article className="generador cristal"><span className="hoja" aria-hidden="true" />
          <div><h3>Carta de cobranza</h3><p>Recordatorio formal con las facturas vencidas y su detalle, firmado por administración.</p>
            <div className="controles-g">
              <div className="campo"><label htmlFor="d-cli2">Cliente con saldo vencido</label><select id="d-cli2" value={cli2} onChange={e => setCli2(+e.target.value)}>{cob.porCliente.filter(c => c.vencido > 0).map(c => <option key={c.id} value={c.id}>{c.nombre} · {pesos(c.vencido)}</option>)}</select></div>
              <button className="btn lleno" disabled={!cli2 || haciendo === "rp"} onClick={() => { const c = cob.porCliente.find(x => x.id === +cli2); corre("rp", () => pdfRecordatorio(c, c.facturas), "carta de cobranza en PDF"); }}><Ico n="pdf" />{haciendo === "rp" ? "Generando…" : "Generar PDF"}</button>{listo("rp")}
            </div></div>
        </article>
        <article className="generador cristal"><span className="hoja" aria-hidden="true" />
          <div><h3>Orden de compra</h3><p>Con folio, IVA calculado y espacios de firma para quien solicita y quien autoriza.</p>
            <div className="controles-g">
              <div className="campo"><label htmlFor="d-prov">Proveedor</label><input id="d-prov" value={oc.proveedor} onChange={e => setOc({ ...oc, proveedor: e.target.value })} /></div>
              {oc.partidas.map((p, i) => <div className="partida" key={i}>
                <input aria-label={`Descripción ${i + 1}`} className="campo-in" value={p.descripcion} onChange={e => parte(i, "descripcion", e.target.value)} />
                <input aria-label={`Cantidad ${i + 1}`} className="campo-in" inputMode="numeric" value={p.cantidad} onChange={e => parte(i, "cantidad", e.target.value)} />
                <input aria-label={`Precio ${i + 1}`} className="campo-in" inputMode="decimal" value={p.precio} onChange={e => parte(i, "precio", e.target.value)} />
              </div>)}
              <p className="tenue" style={{ fontSize: 13 }}>Subtotal {pesos(subtotal)} · con IVA {pesos(subtotal * 1.16)}</p>
              <button className="btn lleno" disabled={!subtotal || haciendo === "oc"} onClick={() => corre("oc", () => pdfOrdenCompra(oc), "orden de compra en PDF")}><Ico n="pdf" />{haciendo === "oc" ? "Generando…" : "Generar PDF"}</button>{listo("oc")}
            </div></div>
        </article>
        <article className="generador cristal"><span className="hoja" aria-hidden="true" />
          <div><h3>Reporte semanal para el dueño</h3><p>Asistencia, unidades, gasto por área contra presupuesto, alertas y los clientes que más deben. Cada lunes, solo.</p>
            <div className="controles-g">
              <button className="btn lleno" disabled={haciendo === "rs"} onClick={() => corre("rs", () => pdfReporteSemanal(calc, base, cob), "reporte semanal en PDF")}><Ico n="pdf" />{haciendo === "rs" ? "Generando…" : "Generar PDF"}</button>{listo("rs")}
            </div></div>
        </article>
      </div>
      <p className="tenue" style={{ fontSize: 13 }}>En tu sistema también: cotizaciones, remisiones, vales de salida de almacén, contratos, recibos de nómina, cartas de no adeudo y lo que tu empresa use.</p>
    </>
  );
}
