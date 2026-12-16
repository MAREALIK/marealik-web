import { useState } from "react";
import Ico from "./Iconos.jsx";
import { sb } from "./sb.js";
import { pesos, fechaCorta } from "./datos.js";
import { Exportar, Modal, registraUso } from "./Extras.jsx";
import { pdfEstadoCuenta, pdfRecordatorio } from "./documentos.js";

const COLOR_T = { "Al corriente": "#00D1C1", "1 a 30 días": "#6EC1FF", "31 a 60 días": "#FFB547", "Más de 60 días": "#FF5C7A" };

export default function Cobranza({ cob, alPagar }) {
  const [sel, setSel] = useState(null);
  const [pago, setPago] = useState(null);
  const [aviso, setAviso] = useState(null);
  const [generando, setGenerando] = useState("");
  const total = Object.values(cob.tramos).reduce((a, b) => a + b, 0) || 1;
  const cliente = sel && cob.porCliente.find(c => c.id === sel);

  const genera = async (tipo, c) => {
    setGenerando(tipo + c.id);
    try { if (tipo === "ec") await pdfEstadoCuenta(c, c.facturas); else await pdfRecordatorio(c, c.facturas); registraUso(tipo === "ec" ? "estado de cuenta en PDF" : "carta de cobranza en PDF"); }
    finally { setGenerando(""); }
  };

  return (
    <>
      <div className="kpis">
        <div className="kpi cristal"><p>Por cobrar</p><strong>{pesos(cob.porCobrar)}</strong><span className="sub">{cob.facturas.filter(f => f.saldo > 0.5).length} facturas abiertas</span></div>
        <div className="kpi cristal"><p>Vencido</p><strong style={{ color: "var(--ambar)" }}>{pesos(cob.vencido)}</strong><span className="sub">{cob.facturas.filter(f => f.saldo > 0.5 && f.diasVencida > 0).length} facturas</span></div>
        <div className="kpi cristal"><p>Más de 60 días</p><strong style={{ color: "var(--rojo)" }}>{pesos(cob.mas60)}</strong><span className="sub">riesgo de no cobrar</span></div>
        <div className="kpi cristal vivo"><p>Cobrado hoy</p><strong>{pesos(cob.cobradoHoy)}</strong><span className="sub">pagos registrados</span></div>
      </div>
      <section className="tarjeta cristal">
        <div className="cab"><h2>Antigüedad de saldos</h2><span>¿qué tan viejo es lo que te deben?</span></div>
        <div className="antiguedad" role="img" aria-label="Antigüedad de saldos">{Object.entries(cob.tramos).map(([k, v]) => <i key={k} style={{ width: `${v / total * 100}%`, background: COLOR_T[k] }} title={`${k}: ${pesos(v)}`} />)}</div>
        <div className="leyenda-a">{Object.entries(cob.tramos).map(([k, v]) => <span key={k}><i style={{ background: COLOR_T[k] }} />{k}: <b>{pesos(v)}</b></span>)}</div>
      </section>
      <section className="tarjeta cristal">
        <div className="cab"><h2>Clientes</h2>
          <Exportar nombre="Cobranza por cliente" filas={cob.porCliente} columnas={[{ t: "Cliente", k: "nombre", ancho: 28 }, { t: "RFC", k: "rfc" }, { t: "Facturas abiertas", k: "pendientes" }, { t: "Saldo", v: c => Math.round(c.saldo) }, { t: "Vencido", v: c => Math.round(c.vencido) }, { t: "Días de la más vieja", k: "maxDias" }]} />
        </div>
        <div className="desplaza"><table className="tabla"><thead><tr><th>Cliente</th><th style={{ textAlign: "right" }}>Saldo</th><th style={{ textAlign: "right" }}>Vencido</th><th>Más vieja</th><th>Acciones</th></tr></thead>
          <tbody>{cob.porCliente.map(c => (
            <tr key={c.id} className={"cliente-fila" + (sel === c.id ? " resalta" : "")} onClick={() => setSel(sel === c.id ? null : c.id)}>
              <td><strong style={{ color: "var(--blanco)", fontWeight: 500 }}>{c.nombre}</strong><br /><span className="tenue" style={{ fontSize: 12 }}>{c.pendientes} abiertas · crédito {c.dias_credito} días</span></td>
              <td className="mono" style={{ textAlign: "right" }}>{pesos(c.saldo)}</td>
              <td className="mono" style={{ textAlign: "right", color: c.vencido ? "var(--ambar)" : undefined }}>{pesos(c.vencido)}</td>
              <td><span className={"estado " + (c.maxDias > 60 ? "falta" : c.maxDias > 0 ? "retardo" : "presente")}>{c.maxDias > 0 ? `${c.maxDias} días` : "al corriente"}</span></td>
              <td onClick={e => e.stopPropagation()}><div className="acciones-c">
                <button className="btn chico" disabled={!c.saldo || generando === "ec" + c.id} onClick={() => genera("ec", c)}><Ico n="pdf" style={{ width: 15, height: 15 }} />{generando === "ec" + c.id ? "Generando…" : "Estado de cuenta"}</button>
                <button className="btn chico" disabled={!c.vencido} onClick={() => setAviso(c)}><Ico n="enviar" style={{ width: 15, height: 15 }} />Recordatorio</button>
              </div></td>
            </tr>))}</tbody></table></div>
      </section>
      {cliente && <section className="tarjeta cristal">
        <div className="cab"><h2>Facturas de {cliente.nombre}</h2><span>{cliente.contacto} · {cliente.correo}</span></div>
        <div className="desplaza"><table className="tabla"><thead><tr><th>Folio</th><th>Concepto</th><th>Vence</th><th style={{ textAlign: "right" }}>Importe</th><th style={{ textAlign: "right" }}>Saldo</th><th></th></tr></thead>
          <tbody>{cliente.facturas.map(f => (
            <tr key={f.id} className={f.cobradaHoy ? "resalta" : ""}>
              <td className="mono">{f.folio}</td><td>{f.concepto}</td>
              <td><span className={"estado " + (f.saldo < 0.5 ? "presente" : f.diasVencida > 60 ? "falta" : f.diasVencida > 0 ? "retardo" : "pendiente")}>{f.saldo < 0.5 ? "pagada" : f.diasVencida > 0 ? `vencida ${f.diasVencida} d` : fechaCorta(f.vence)}</span></td>
              <td className="mono" style={{ textAlign: "right" }}>{pesos(f.monto)}</td><td className="mono" style={{ textAlign: "right" }}>{pesos(f.saldo)}</td>
              <td>{f.saldo > 0.5 && <button className="btn chico lleno" onClick={() => setPago({ f, monto: f.saldo.toFixed(2), metodo: "Transferencia" })}>Registrar pago</button>}</td>
            </tr>))}</tbody></table></div>
      </section>}
      {pago && <Modal titulo={`Registrar pago · ${pago.f.folio}`} alCerrar={() => setPago(null)}>
        <form className="form-q" onSubmit={async e => {
          e.preventDefault(); const m = parseFloat(pago.monto);
          if (!(m > 0) || m > pago.f.saldo + 0.01) { setPago({ ...pago, error: `Escribe un monto entre $1 y ${pesos(pago.f.saldo)}.` }); return; }
          const { data, error } = await sb.from("pagos_visita").insert({ factura_id: pago.f.id, monto: +m.toFixed(2), metodo: pago.metodo }).select().single();
          if (error) { setPago({ ...pago, error: "No se pudo registrar. Intenta de nuevo." }); return; }
          alPagar(data); registraUso("registrar pagos"); setPago(null);
        }} noValidate>
          <p className="tenue">Saldo de la factura: <b style={{ color: "var(--blanco)" }}>{pesos(pago.f.saldo)}</b></p>
          <div className="campo"><label htmlFor="p-monto">Monto recibido</label><input id="p-monto" inputMode="decimal" value={pago.monto} onChange={e => setPago({ ...pago, monto: e.target.value.replace(/[^\d.]/g, "") })} /></div>
          <div className="campo"><label htmlFor="p-met">Forma de pago</label><select id="p-met" value={pago.metodo} onChange={e => setPago({ ...pago, metodo: e.target.value })}><option>Transferencia</option><option>Efectivo</option><option>Cheque</option><option>Tarjeta</option></select></div>
          {pago.error && <p className="aviso-error" role="alert">{pago.error}</p>}
          <button className="btn lleno" type="submit">Guardar pago</button>
        </form>
      </Modal>}
      {aviso && <Modal titulo={`Recordatorio a ${aviso.nombre}`} alCerrar={() => setAviso(null)} ancho={560}>
        <div className="form-q">
          <p className="tenue">Así le llegaría por WhatsApp a {aviso.contacto}. En tu sistema se manda solo cada semana hasta que paga.</p>
          <div className="wa-burbuja">{`Hola ${aviso.contacto.split(" ")[0]}, le saluda Sofía de Transportes del Valle. Le recordamos que tiene ${aviso.facturas.filter(f => f.saldo > 0.5 && f.diasVencida > 0).length} factura(s) vencida(s) por ${pesos(aviso.vencido)}. La más antigua tiene ${aviso.maxDias} días. Le comparto su estado de cuenta. ¿Nos confirma su fecha de pago? Gracias.`}</div>
          <div className="acciones-c">
            <button className="btn" onClick={() => { navigator.clipboard?.writeText(document.querySelector(".wa-burbuja")?.textContent || ""); registraUso("recordatorios de cobranza"); }}>Copiar mensaje</button>
            <button className="btn lleno" onClick={() => genera("rp", aviso)} disabled={generando === "rp" + aviso.id}><Ico n="pdf" style={{ width: 16, height: 16 }} />{generando === "rp" + aviso.id ? "Generando…" : "Carta de cobranza en PDF"}</button>
          </div>
        </div>
      </Modal>}
    </>
  );
}
