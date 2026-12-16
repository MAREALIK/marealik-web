import { useState } from "react";
import Ico from "../Iconos.jsx";
import Camara from "../Camara.jsx";
import { Quiero, AppAviso, BotonWA, Exportar, registraUso } from "../Extras.jsx";
import { pdfOrdenCompra, nuevoPDF, encabezado, tabla, total as totalPDF, pie } from "../documentos.js";
import { hora, pesos, num, cant, GERENTE, EQUIPOS } from "./datos.js";
import { subeFoto, guardaEvento } from "./Cocina.jsx";
import { Foto } from "./Dueno.jsx";

const LISTAS = {
  apertura: [["Gas y estufas encendidos sin fugas", true], ["Pescado del día revisado: olor y color", true], ["Barra de sushi limpia y desinfectada", true], ["Cámara fría entre 0 y 5 °C", false], ["Baños limpios y con insumos", false], ["Caja con fondo de $2,000", false]],
  cierre: [["Estufas y gas apagados", true], ["Producto etiquetado con fecha", true], ["Cámara fría cerrada", false], ["Basura fuera y cocina lavada", false], ["Corte de caja hecho", false]]
};
const PESTANAS = [["revision", "Revisión", "check"], ["temperaturas", "Temperaturas", "termometro"], ["pedidos", "Pedidos", "camion"], ["conteo", "Conteo", "inventario"], ["corte", "Corte de caja", "caja"]];

export default function Gerente({ base, calc, alGuardar }) {
  const [tab, setTab] = useState("revision");
  return (
    <main className="oficina">
      <div className="titulo-sec"><div><h1 className="prompt">Gerencia · Angelópolis</h1><p>{GERENTE.nombre} revisa la operación, pide al proveedor y hace el corte. El dueño lo ve al instante.</p></div></div>
      <div className="pestanas-o" role="tablist">{PESTANAS.map(([k, t, i]) => <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)}><Ico n={i} style={{ width: 16, height: 16 }} />{t}</button>)}</div>
      {tab === "revision" && <Revision calc={calc} alGuardar={alGuardar} />}
      {tab === "temperaturas" && <Temperaturas calc={calc} />}
      {tab === "pedidos" && <Pedidos base={base} calc={calc} alGuardar={alGuardar} />}
      {tab === "conteo" && <Conteo calc={calc} alGuardar={alGuardar} />}
      {tab === "corte" && <Corte calc={calc} alGuardar={alGuardar} />}
      <div className="pie-seccion"><Quiero /><BotonWA texto="WhatsApp" origen="demo-r-gerente" /><AppAviso /></div>
    </main>
  );
}

function Revision({ calc, alGuardar }) {
  const [lista, setLista] = useState(calc.minAhora > 20 * 60 ? "cierre" : "apertura");
  const [cam, setCam] = useState(null);
  const [guardando, setGuardando] = useState("");
  const hechos = calc.evHoy.filter(e => e.tipo === "checklist" && e.datos.lista === lista);
  const hecho = (p) => hechos.find(e => e.datos.punto === p);
  const marca = async (punto, foto, gps) => {
    setGuardando(punto);
    try {
      const path = foto ? await subeFoto(foto) : null;
      const ev = await guardaEvento("checklist", { lista, punto, quien: GERENTE.nombre }, { foto_path: path, lat: gps?.lat ?? null, lng: gps?.lng ?? null });
      registraUso("revisión con fotos"); alGuardar(ev);
    } finally { setGuardando(""); setCam(null); }
  };
  const total = LISTAS[lista].length, listos = LISTAS[lista].filter(([p]) => hecho(p)).length;
  return (
    <section className="tarjeta cristal">
      <div className="cab"><h2>Revisión de {lista}</h2><span>{listos} de {total}</span></div>
      <div className="filtros">{["apertura", "cierre"].map(l => <button key={l} aria-pressed={lista === l} onClick={() => setLista(l)}>{l === "apertura" ? "Apertura" : "Cierre"}</button>)}</div>
      <div className="progreso"><i style={{ width: `${listos / total * 100}%` }} /></div>
      <div className="checklist">{LISTAS[lista].map(([p, conFoto]) => {
        const h = hecho(p);
        return <div key={p} className={"punto-check" + (h ? " ok" : "")}>
          <span className="caja-c">{h ? "✓" : ""}</span>
          <span><strong>{p}</strong><span className="tenue">{h ? `${h.datos.quien} · ${hora(h.creado)}${h.foto_path ? " · con foto" : ""}` : conFoto ? "Requiere foto" : "Solo confirmar"}</span></span>
          {h?.foto_path && <Foto path={h.foto_path} />}
          {!h && <button className="btn chico" disabled={!!guardando} onClick={() => conFoto ? setCam(p) : marca(p)}>{guardando === p ? "Guardando…" : conFoto ? "Foto" : "Listo"}</button>}
        </div>;
      })}</div>
      {cam && <Camara titulo={cam} quien={`${GERENTE.nombre} · Gerente`} alEnviar={(b, g) => marca(cam, b, g)} alCerrar={() => setCam(null)} />}
    </section>
  );
}

function Temperaturas({ calc }) {
  const t1 = calc.temps.filter(t => t.sucursal_id === 1);
  return (
    <>
      <div className="kpis">{EQUIPOS.map(q => {
        const u = t1.find(t => t.equipo === q.n), fuera = u && (u.grados > q.max || u.grados < q.min);
        return <div key={q.n} className="kpi cristal"><p>{q.n}</p><strong style={fuera ? { color: "var(--rojo)" } : undefined}>{u ? num(u.grados) : "—"}<small> °C</small></strong><span className="sub">{u ? `${hora(u.creado)} · rango ${q.min} a ${q.max} °C` : "sin registro"}</span></div>;
      })}</div>
      <section className="tarjeta cristal"><div className="cab"><h2>Bitácora de hoy</h2><Exportar nombre="Bitacora de temperaturas" filas={t1} columnas={[{ t: "Hora", v: t => hora(t.creado) }, { t: "Equipo", k: "equipo" }, { t: "Grados", k: "grados" }, { t: "Registró", k: "quien" }]} /></div>
        <table className="tabla"><thead><tr><th>Hora</th><th>Equipo</th><th>°C</th><th>Registró</th></tr></thead>
          <tbody>{t1.map((t, i) => { const q = EQUIPOS.find(x => x.n === t.equipo), f = t.grados > q.max || t.grados < q.min; return <tr key={i} className={f ? "fila-roja" : ""}><td className="mono">{hora(t.creado)}</td><td>{t.equipo}</td><td className="mono">{num(t.grados)}</td><td className="tenue">{t.quien}{t.propia ? " · con foto" : ""}</td></tr>; })}</tbody></table>
        <p className="tenue" style={{ fontSize: 13 }}>La bitácora de temperaturas la pide la norma sanitaria. Aquí queda con foto, hora y quién la tomó, lista para una inspección.</p>
      </section>
    </>
  );
}

function Pedidos({ base, calc, alGuardar }) {
  const enCamino = new Set(calc.pendientes.filter(p => p.sucursal_id === 1).flatMap(p => p.items.map(i => i.i)));
  const sugeridos = calc.inventario.filter(x => x.sucursal_id === 1 && (x.bajo || x.seAcaba || x.stock < x.insumo.minimo * 1.5) && !enCamino.has(x.insumo.id));
  const porProv = {};
  sugeridos.forEach(x => { (porProv[x.insumo.proveedor_id] ||= []).push({ i: x.insumo.id, c: Math.ceil(Math.max(x.insumo.minimo * 2.5 - x.stock, x.insumo.minimo)), p: x.insumo.costo }); });
  const provs = Object.keys(porProv).map(Number);
  const [sel, setSel] = useState(provs[0] || null);
  const [cant_, setCant] = useState({});
  const [listo, setListo] = useState(null);
  if (!provs.length) return <section className="tarjeta cristal"><p className="vacio">Todo el inventario está arriba del mínimo y lo que falta ya viene en camino.</p></section>;
  const prov = base.proveedores.find(x => x.id === sel);
  const partidas = (porProv[sel] || []).map(it => ({ ...it, c: cant_[it.i] ?? it.c }));
  const subtotal = partidas.reduce((s, it) => s + it.c * it.p, 0);
  const mensaje = `Hola ${prov?.contacto}, buen día. Le comparto el pedido de Kaiyō Angelópolis para mañana:\n${partidas.map(it => `• ${cant(it.c, calc.ins[it.i].unidad)} de ${calc.ins[it.i].nombre.toLowerCase()}`).join("\n")}\nTotal aproximado: ${pesos(subtotal)} más IVA. Le adjunto la orden de compra. Gracias.`;
  const genera = async () => {
    await pdfOrdenCompra({ proveedor: prov.nombre, area: "Cocina · Angelópolis", entregar: "Kaiyō Angelópolis, Blvd. del Niño Poblano 2510, Puebla", solicito: `${GERENTE.nombre} · Gerente`, condiciones: "Contado contra entrega",
      partidas: partidas.map(it => ({ descripcion: `${calc.ins[it.i].nombre} (${calc.ins[it.i].unidad})`, cantidad: it.c, precio: it.p })) });
    const ev = await guardaEvento("pedido", { proveedor: prov.nombre, quien: GERENTE.nombre, total: subtotal * 1.16, items: partidas });
    setListo(prov.nombre); registraUso("orden de compra automática"); alGuardar(ev);
  };
  return (
    <div className="rejilla">
      <section className="tarjeta cristal"><div className="cab"><h2>Pedido sugerido</h2><span>según mínimos y lo que se vende hoy</span></div>
        <div className="filtros">{provs.map(p => <button key={p} aria-pressed={sel === p} onClick={() => { setSel(p); setListo(null); }}>{base.proveedores.find(x => x.id === p).nombre}</button>)}</div>
        {partidas.map(it => { const i = calc.ins[it.i], inv = calc.inventario.find(x => x.sucursal_id === 1 && x.insumo.id === it.i);
          return <div key={it.i} className="confirma-fila"><span><strong>{i.nombre}</strong><span className="tenue">hay {cant(inv.stock, i.unidad)} · mínimo {cant(i.minimo, i.unidad)}</span></span>
            <label className="campo-in"><input inputMode="decimal" value={it.c} onChange={e => setCant(c => ({ ...c, [it.i]: +e.target.value || 0 }))} aria-label={`Cantidad de ${i.nombre}`} /><em>{i.unidad}</em></label></div>; })}
        <p>Subtotal <b>{pesos(subtotal)}</b> · con IVA {pesos(subtotal * 1.16)}</p>
        <button className="btn lleno" onClick={genera}><Ico n="pdf" style={{ width: 16, height: 16 }} />Generar orden de compra en PDF</button>
        {listo && <p className="ia-leyo"><b>~&gt;</b> Orden para {listo} descargada y registrada. El dueño ya la ve.</p>}
      </section>
      <section className="tarjeta cristal"><div className="cab"><h2>Mensaje al proveedor</h2><span>listo para WhatsApp</span></div>
        <div className="wa-burbuja">{mensaje}</div>
        <p className="tenue" style={{ fontSize: 13 }}>En tu sistema se manda por WhatsApp con un toque, con la orden en PDF adjunta.</p>
      </section>
    </div>
  );
}

const CLAVE = [1, 2, 3, 9, 20, 21];
function Conteo({ calc, alGuardar }) {
  const inv = CLAVE.map(id => calc.inventario.find(x => x.sucursal_id === 1 && x.insumo.id === id));
  const [c, setC] = useState({});
  const [hecho, setHecho] = useState(null);
  const filas = inv.map(x => { const v = c[x.insumo.id]; const contado = v === undefined || v === "" ? null : +v; return { x, contado, dif: contado === null ? 0 : contado - x.stock }; });
  const difPesos = filas.reduce((s, f) => s + f.dif * f.x.insumo.costo, 0);
  const guarda = async () => {
    const ev = await guardaEvento("conteo", { quien: GERENTE.nombre, n: filas.filter(f => f.contado !== null).length, dif: difPesos, items: filas.filter(f => f.contado !== null).map(f => ({ i: f.x.insumo.id, sistema: +f.x.stock.toFixed(2), contado: f.contado })) });
    setHecho(difPesos); registraUso("conteo contra sistema"); alGuardar(ev);
  };
  return (
    <section className="tarjeta cristal"><div className="cab"><h2>Conteo rápido de insumos caros</h2><span>lo que dice el sistema vs. lo que hay</span></div>
      <p className="tenue" style={{ fontSize: 13 }}>Pesa o cuenta y escribe lo que hay. El sistema calcula la diferencia en pesos: si falta, es merma que nadie registró.</p>
      {filas.map(({ x, contado, dif }) => <div key={x.insumo.id} className="confirma-fila"><span><strong>{x.insumo.nombre}</strong><span className="tenue">sistema: {cant(x.stock, x.insumo.unidad)}{contado !== null && Math.abs(dif) > 0.001 ? ` · diferencia ${num(dif, 2)} (${pesos(dif * x.insumo.costo)})` : ""}</span></span>
        <label className="campo-in"><input inputMode="decimal" value={c[x.insumo.id] ?? ""} placeholder={num(x.stock, 2)} onChange={e => setC(v => ({ ...v, [x.insumo.id]: e.target.value }))} aria-label={`Contado de ${x.insumo.nombre}`} /><em>{x.insumo.unidad}</em></label></div>)}
      <p>Diferencia total: <b style={{ color: difPesos < 0 ? "var(--rojo)" : "var(--turquesa)" }}>{pesos(difPesos)}</b></p>
      <button className="btn lleno" onClick={guarda} disabled={!filas.some(f => f.contado !== null)}>Guardar conteo</button>
      {hecho !== null && <p className="ia-leyo"><b>~&gt;</b> Conteo guardado. {hecho < -100 ? `Faltan ${pesos(-hecho)}: se le avisó al dueño.` : "Todo cuadra con el sistema."}</p>}
    </section>
  );
}

function Corte({ calc, alGuardar }) {
  const v = calc.S[1].ventas;
  const formas = [["Tarjeta", v * 0.58], ["Efectivo", v * 0.32], ["Transferencia", v * 0.1]];
  const [contado, setContado] = useState("");
  const [listo, setListo] = useState(null);
  const dif = contado === "" ? 0 : +contado - formas[1][1];
  const pdf = async () => {
    const { doc, autoTable } = await nuevoPDF();
    let y = encabezado(doc, "Corte de caja", `CC-${calc.hoy.replaceAll("-", "")}`, [["Sucursal:", "Angelópolis"], ["Fecha:", calc.hoy], ["Hizo el corte:", `${GERENTE.nombre} · Gerente`], ["Cuentas:", String(calc.S[1].tickets)]]);
    tabla(autoTable, doc, y, ["Forma de pago", "Sistema", "Contado", "Diferencia"], formas.map(([f, m]) => [f, pesos(m), f === "Efectivo" && contado !== "" ? pesos(+contado) : pesos(m), f === "Efectivo" ? pesos(dif) : "$0"]), { columnStyles: { 1: { halign: "right" }, 2: { halign: "right" }, 3: { halign: "right" } } });
    y = doc.lastAutoTable.finalY + 8;
    totalPDF(doc, y, "Ventas del día", pesos(v));
    pie(doc); doc.save(`Corte-de-caja-${calc.hoy}.pdf`);
  };
  const guarda = async () => {
    const ev = await guardaEvento("corte", { quien: GERENTE.nombre, ventas: v, efectivo_sistema: formas[1][1], efectivo_contado: +contado, dif });
    setListo(dif); registraUso("corte de caja"); alGuardar(ev); await pdf();
  };
  return (
    <div className="rejilla">
      <section className="tarjeta cristal"><div className="cab"><h2>Corte de caja · Angelópolis</h2><span>{calc.S[1].tickets} cuentas</span></div>
        <table className="tabla"><thead><tr><th>Forma de pago</th><th>Según el sistema</th></tr></thead><tbody>{formas.map(([f, m]) => <tr key={f}><td>{f}</td><td className="mono">{pesos(m)}</td></tr>)}</tbody></table>
        <div className="campo"><label htmlFor="cc-ef">Efectivo contado en caja</label><input id="cc-ef" inputMode="decimal" value={contado} onChange={e => setContado(e.target.value)} placeholder={Math.round(formas[1][1]).toString()} /></div>
        {contado !== "" && <p>Diferencia: <b style={{ color: Math.abs(dif) > 50 ? "var(--rojo)" : "var(--turquesa)" }}>{pesos(dif)}</b>{Math.abs(dif) > 50 ? " · se le avisará al dueño" : " · cuadra"}</p>}
        <button className="btn lleno" disabled={contado === ""} onClick={guarda}>Guardar corte y bajar PDF</button>
        {listo !== null && <p className="ia-leyo"><b>~&gt;</b> Corte guardado y enviado al dueño.</p>}
      </section>
      <section className="tarjeta cristal"><div className="cab"><h2>Ventas de hoy</h2><span>Angelópolis</span></div>
        <p className="cifra-grande">{pesos(v)}</p>
        <p className="tenue">Ticket promedio {pesos(calc.S[1].tickets ? v / calc.S[1].tickets : 0)} · costo de alimentos {num(v ? calc.S[1].costoVendido / v * 100 : 0, 1)}%</p>
      </section>
    </div>
  );
}
