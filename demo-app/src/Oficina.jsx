import { useState } from "react";
import Ico from "./Iconos.jsx";
import { Pregunta } from "./Asistente.jsx";
import Cobranza from "./Cobranza.jsx";
import Documentos from "./Documentos.jsx";
import { Exportar, Quiero, AppAviso, registraUso, BotonWA } from "./Extras.jsx";
import { sb } from "./sb.js";
import { pesos, fechaCorta, hoyMX } from "./datos.js";

const AREAS = ["Administración", "Operación", "Mantenimiento", "Marketing", "Nómina"];
const SUGERIDOS = { "Administración": ["Papelería", "Luz y agua", "Teléfonos", "Software", "Renta de oficina"], "Operación": ["Casetas y viáticos", "Maniobras"], "Mantenimiento": ["Refacciones", "Aceite y filtros", "Llantas"], "Marketing": ["Publicidad en redes", "Volantes"], "Nómina": ["Bono", "Finiquito"] };
const vacio = () => ({ fecha: hoyMX(), area: "Administración", concepto: "", proveedor: "", monto: "", metodo: "Transferencia", factura: true });

/* Panel de oficina: captura y consulta de gastos (lo ve el dueño al instante) */
export default function Oficina({ base, calc, cob, alGuardar, alBorrar, alPagar }) {
  const [tab, setTab] = useState(() => { try { return sessionStorage.getItem("demo-tab-of") || "gastos"; } catch (e) { return "gastos"; } });
  const ponTab = (t) => { setTab(t); try { sessionStorage.setItem("demo-tab-of", t); } catch (e) {} };
  const [f, setF] = useState(vacio());
  const [foto, setFoto] = useState(null);
  const [leyendo, setLeyendo] = useState(false);
  const [leyo, setLeyo] = useState("");
  const [err, setErr] = useState({});
  const [estado, setEstado] = useState("");
  const [guardando, setGuardando] = useState(false);
  const [filtro, setFiltro] = useState("Administración");
  const pon = (k, v) => setF(x => ({ ...x, [k]: v }));

  const elegirFoto = async (e) => {
    const archivo = e.target.files?.[0]; if (!archivo) return;
    const img = await new Promise((ok, mal) => { const i = new Image(); i.onload = () => ok(i); i.onerror = mal; i.src = URL.createObjectURL(archivo); }).catch(() => null);
    if (!img) { setLeyo("Sube una foto (JPG o PNG) de la factura."); return; }
    const k = Math.min(1, 1100 / Math.max(img.width, img.height));
    const c = document.createElement("canvas"); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
    c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
    const blob = await new Promise(r => c.toBlob(r, "image/jpeg", 0.8));
    setFoto({ blob, url: URL.createObjectURL(blob) });
    setLeyendo(true); setLeyo("");
    try {
      const { data, error } = await sb.functions.invoke("asistente", { body: { modo: "factura", imagen: c.toDataURL("image/jpeg", 0.75).split(",")[1] } });
      if (error || !data?.factura) throw new Error("no");
      const x = data.factura;
      setF(v => ({ ...v, proveedor: x.proveedor || v.proveedor, concepto: x.concepto || v.concepto, monto: x.total ?? v.monto, fecha: /^\d{4}-\d{2}-\d{2}$/.test(x.fecha || "") ? x.fecha : v.fecha, factura: x.es_factura ?? v.factura }));
      setLeyo(x.total || x.proveedor ? `Leí la factura: ${x.proveedor || "proveedor sin leer"}${x.total ? " · " + pesos(x.total) : ""}. Revisa y guarda.` : "No pude leer bien la foto. Llena los datos a mano.");
    } catch (e2) { setLeyo("No pude leer la foto en este momento. Llena los datos a mano."); }
    setLeyendo(false);
  };

  const guardar = async (e) => {
    e.preventDefault();
    const er = {};
    if (f.concepto.trim().length < 2) er.concepto = "Escribe el concepto.";
    if (!(parseFloat(f.monto) > 0)) er.monto = "Escribe un monto mayor a 0.";
    setErr(er); if (Object.keys(er).length) return;
    setGuardando(true); setEstado("");
    try {
      let foto_path = null;
      if (foto) {
        const { data: u } = await sb.auth.getUser();
        foto_path = `${u.user.id}/factura-${crypto.randomUUID()}.jpg`;
        const up = await sb.storage.from("capturas").upload(foto_path, foto.blob, { contentType: "image/jpeg" });
        if (up.error) foto_path = null;
      }
      const { data, error } = await sb.from("gastos_oficina").insert({ fecha: f.fecha, area: f.area, concepto: f.concepto.trim(), proveedor: f.proveedor.trim() || null, monto: +parseFloat(f.monto).toFixed(2), metodo: f.metodo, factura: f.factura, foto_path }).select().single();
      if (error) throw error;
      alGuardar(data); registraUso("capturar gastos de oficina");
      setF(vacio()); setFoto(null); setLeyo(""); setEstado("Gasto guardado. Ya aparece en el panel del dueño.");
    } catch (e2) { setEstado("No se pudo guardar. Revisa tu conexión e intenta de nuevo."); }
    setGuardando(false);
  };

  const borrar = async (g) => {
    const { error } = await sb.from("gastos_oficina").delete().eq("id", g.id);
    if (!error) alBorrar(g.id);
  };

  const pAdmin = Math.round(calc.areas["Administración"] / calc.presup["Administración"] * 100);
  const lista = [
    ...calc.oficina.map(g => ({ ...g, propio: true })),
    ...base.gastos.map(g => ({ ...g, metodo: "Transferencia", factura: true }))
  ].filter(g => filtro === "Todas" || g.area === filtro);

  return (
    <main className="contenido oficina" style={{ maxWidth: 1180, margin: "0 auto", width: "100%" }}>
      <div className="titulo-sec"><div><h1 className="prompt">Oficina · administración</h1><p>Sofía Méndez registra gastos, cobra y genera documentos; el dueño lo ve al instante.</p></div></div>
      <div className="pestanas-o" role="tablist" aria-label="Oficina">
        {[["gastos", "Gastos", "gastos"], ["cobranza", "Cobranza", "cobro"], ["documentos", "Documentos PDF", "pdf"]].map(([k, t, i]) => <button key={k} role="tab" aria-selected={tab === k} onClick={() => ponTab(k)}><Ico n={i} style={{ width: 16, height: 16 }} />{t}</button>)}
      </div>
      {tab === "cobranza" && <Cobranza cob={cob} alPagar={alPagar} />}
      {tab === "documentos" && <Documentos base={base} calc={calc} cob={cob} />}
      {tab === "gastos" && <>
      <div className="kpis">
        <div className="kpi cristal vivo"><p>Administración · 30 días</p><strong>{pesos(calc.areas["Administración"])}</strong><span className="sub">{pAdmin}% del presupuesto</span></div>
        <div className="kpi cristal"><p>Capturados hoy</p><strong>{calc.ofiHoy.length}</strong><span className="sub">{pesos(calc.ofiHoy.reduce((s, g) => s + +g.monto, 0))}</span></div>
        <div className="kpi cristal"><p>Sin factura</p><strong>{calc.sinFactura.length}</strong><span className="sub">{calc.sinFactura.length ? "pídela al proveedor" : "todo en orden"}</span></div>
        <div className="kpi cristal"><p>Gasto total · 30 días</p><strong>{pesos(calc.totalGastos / 1000)}<small>k</small></strong><span className="sub">todas las áreas</span></div>
      </div>
      <div className="rejilla">
        <form className="tarjeta cristal formulario-g" onSubmit={guardar} noValidate>
          <div className="cab"><h2>Registrar gasto</h2><span>con o sin factura</span></div>
          <label className="subir">
            <input type="file" accept="image/*" onChange={elegirFoto} />
            {foto ? <img src={foto.url} alt="Factura" /> : <Ico n="ticket" />}
            <span>{foto ? "Cambiar foto de la factura" : "Sube la foto de la factura y la IA llena los datos"}</span>
          </label>
          {leyendo ? <p className="leyendo">la IA está leyendo la factura…</p> : leyo && <p className="ia-leyo"><b>~&gt;</b> {leyo}</p>}
          <div className="fila2">
            <div className="campo"><label htmlFor="g-area">Área</label><select id="g-area" value={f.area} onChange={e => pon("area", e.target.value)}>{AREAS.map(a => <option key={a}>{a}</option>)}</select></div>
            <div className="campo"><label htmlFor="g-fecha">Fecha</label><input id="g-fecha" type="date" value={f.fecha} max={hoyMX()} onChange={e => pon("fecha", e.target.value)} /></div>
          </div>
          <div className="campo"><label htmlFor="g-concepto">Concepto</label><input id="g-concepto" list="g-sugeridos" value={f.concepto} onChange={e => pon("concepto", e.target.value)} placeholder="Ej. Papelería" aria-invalid={!!err.concepto} />
            <datalist id="g-sugeridos">{(SUGERIDOS[f.area] || []).map(s => <option key={s} value={s} />)}</datalist>{err.concepto && <span className="error">{err.concepto}</span>}</div>
          <div className="fila3">
            <div className="campo"><label htmlFor="g-prov">Proveedor</label><input id="g-prov" value={f.proveedor} onChange={e => pon("proveedor", e.target.value)} placeholder="Ej. Office Depot" /></div>
            <div className="campo"><label htmlFor="g-monto">Monto</label><input id="g-monto" inputMode="decimal" value={f.monto} onChange={e => pon("monto", e.target.value.replace(/[^\d.]/g, ""))} placeholder="$0.00" aria-invalid={!!err.monto} />{err.monto && <span className="error">{err.monto}</span>}</div>
            <div className="campo"><label htmlFor="g-metodo">Pago</label><select id="g-metodo" value={f.metodo} onChange={e => pon("metodo", e.target.value)}><option>Transferencia</option><option>Efectivo</option><option>Tarjeta</option></select></div>
          </div>
          <label className="casilla"><input type="checkbox" checked={f.factura} onChange={e => pon("factura", e.target.checked)} />Tiene factura</label>
          <button className="btn lleno" type="submit" disabled={guardando || leyendo}>{guardando ? "Guardando…" : "Guardar gasto"}</button>
          {estado && <p className={estado.startsWith("No") ? "aviso-error" : "tenue"} role="status" style={{ fontSize: 14 }}>{estado}</p>}
        </form>
        <section className="tarjeta cristal"><div className="cab"><h2>Presupuesto del mes</h2><span>30 días</span></div>
          <div className="presupuesto">{AREAS.map(a => { const v = calc.areas[a] || 0, pct = v / calc.presup[a] * 100; return (
            <div className="fila-p" key={a}><div><span>{a}</span><b>{pesos(v)} · {Math.round(pct)}%</b></div><div className="barra-p"><i className={pct > 100 ? "pasado" : ""} style={{ width: `${Math.min(pct, 100)}%` }} /></div></div>); })}</div>
        </section>
      </div>
      <section className="tarjeta cristal">
        <div className="cab"><h2>Gastos registrados</h2><Exportar nombre="Gastos registrados" filas={lista} columnas={[{ t: "Fecha", k: "fecha" }, { t: "Área", k: "area" }, { t: "Concepto", k: "concepto", ancho: 26 }, { t: "Proveedor", k: "proveedor", ancho: 22 }, { t: "Pago", k: "metodo" }, { t: "Factura", v: g => g.factura ? "Sí" : "No" }, { t: "Monto", v: g => +g.monto }]} /></div>
        <div className="filtros">{["Administración", ...AREAS.slice(1), "Todas"].map(a => <button key={a} aria-pressed={filtro === a} onClick={() => setFiltro(a)}>{a}</button>)}</div>
        <div className="desplaza"><table className="tabla"><thead><tr><th>Fecha</th><th>Concepto</th><th>Proveedor</th><th>Pago</th><th>Factura</th><th style={{ textAlign: "right" }}>Monto</th><th></th></tr></thead>
          <tbody>{lista.slice(0, 40).map(g => (
            <tr key={g.id} className={g.propio ? "resalta" : ""}>
              <td className="mono">{fechaCorta(g.fecha)}</td><td>{g.concepto}{g.propio && <span className="tenue" style={{ fontSize: 12 }}> · capturado hoy</span>}</td>
              <td className="tenue">{g.proveedor || "—"}</td><td className="tenue">{g.metodo}</td>
              <td><span className={"chip-fac " + (g.factura ? "si" : "no")}>{g.factura ? "Sí" : "Falta"}</span></td>
              <td className="mono" style={{ textAlign: "right" }}>{pesos(g.monto)}</td>
              <td>{g.propio && <button className="borrar" onClick={() => borrar(g)} aria-label={`Borrar ${g.concepto}`}>Borrar</button>}</td>
            </tr>))}</tbody></table></div>
      </section>
      </>}
      <div className="pie-seccion"><Quiero /><BotonWA texto="WhatsApp" origen="demo-pie" /><AppAviso /></div>
      <Pregunta calc={calc} base={base} cob={cob} contexto="oficina" rol="oficina" />
    </main>
  );
}
