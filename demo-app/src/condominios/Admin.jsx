import { Component, lazy, Suspense, useEffect, useState } from "react";
import Ico from "../Iconos.jsx";
import { Chat, Cajon } from "../Asistente.jsx";
import { urlFoto } from "../datos.js";
import { Exportar, VidaReal, Quiero, AppAviso, BotonWA, Modal, registraUso } from "../Extras.jsx";
import { nuevoPDF, encabezado, tabla, total as totalPDF, pie } from "../documentos.js";
import Plano, { COLOR } from "./Plano.jsx";
const Plano3D = lazy(() => import("./Plano3D.jsx"));

class Respaldo3D extends Component {
  constructor(p) { super(p); this.state = { fallo: false }; }
  static getDerivedStateFromError() { return { fallo: true }; }
  componentDidCatch() { this.props.alFallar?.(); }
  render() { return this.state.fallo ? null : this.props.children; }
}
const soporta3D = (() => { try { const c = document.createElement("canvas"); return !!(c.getContext("webgl2") || c.getContext("webgl")); } catch (e) { return false; } })();
function Vista({ calc, condoId, onCasa, filtro }) {
  const [modo, setModo] = useState(() => { try { return localStorage.getItem("demo-c-vista") || (soporta3D ? "3d" : "plano"); } catch (e) { return "3d"; } });
  const cambia = (m) => { setModo(m); try { localStorage.setItem("demo-c-vista", m); } catch (e) {} };
  return (
    <div className="vista-plano">
      <div className="vista-tabs" role="group" aria-label="Vista del plano">{soporta3D && <button aria-pressed={modo === "3d"} onClick={() => cambia("3d")}>Maqueta 3D</button>}<button aria-pressed={modo === "plano"} onClick={() => cambia("plano")}>Plano</button></div>
      {modo === "3d" && soporta3D ? <Respaldo3D alFallar={() => cambia("plano")}><Suspense fallback={<div className="plano3d cargando-3d">~&gt; armando la maqueta…</div>}><Plano3D key={condoId} calc={calc} condoId={condoId} onCasa={onCasa} filtro={filtro} alFallar={() => cambia("plano")} /></Suspense></Respaldo3D>
        : <Plano calc={calc} condoId={condoId} onCasa={onCasa} filtro={filtro} />}
    </div>
  );
}
import { hora, fecha, pesos, nombreMes, guarda, RESIDENTE, ADMIN, EMPRESA_C } from "./datos.js";

const SECCIONES = [["inicio", "Inicio", "inicio"], ["plano", "Plano", "sucursal"], ["cobranza", "Cobranza", "cobro"], ["reportes", "Reportes", "merma"], ["caseta", "Caseta", "check"], ["finanzas", "Finanzas", "gastos"], ["comunidad", "Comunidad", "personal"], ["asistente", "Asistente", "asistente"]];
const NOMBRES = Object.fromEntries(SECCIONES.map(([a, b]) => [a, b]));
const SALUDO = "Hola. Soy el asistente de **Altavista Administración**. Conozco las cuotas, los pagos, los reportes y las visitas de tus 3 condominios. Pregúntame lo que quieras o elige una pregunta.";
const VR = { quien: "un residente", pasos: [["Escanea el código", " con la cámara de tu celular."], ["Paga tu cuota o levanta un reporte", " con foto, como residente de la casa B-12."], ["Mira el plano:", " la casa cambia de color al instante y el reporte llega aquí."]] };
const ESTADO_R = { abierto: ["Abierto", "falta"], asignado: ["Asignado", "retardo"], "en proceso": ["En proceso", "retardo"], resuelto: ["Resuelto", "presente"] };

export function Foto({ path, className = "mini", alt = "" }) {
  const [u, setU] = useState(null);
  useEffect(() => { let v = true; urlFoto(path).then(x => v && setU(x)); return () => { v = false; }; }, [path]);
  return u ? <img className={className} src={u} alt={alt} /> : <span className={className} />;
}

function preguntas(calc, sec) {
  const t = calc.tot, pc = calc.porCondo;
  const peores = [...calc.casas].sort((a, b) => b.adeudo - a.adeudo).slice(0, 3);
  const abiertos = calc.reportes.filter(r => r.estado !== "resuelto");
  const P = {
    deben: { q: "¿Quién debe más?", r: `Las casas con más adeudo son ${peores.map(c => `**${calc.C[c.condominio_id].nombre} ${c.clave}** (${c.propietario}, ${c.meses} meses, ${pesos(c.adeudo)})`).join(", ")}. En total te deben **${pesos(t.adeudo)}** entre ${t.amarillas + t.rojas} casas.`, barras: peores.map(c => [c.clave + " " + calc.C[c.condominio_id].nombre.split(" ").pop(), c.adeudo]), f: "cuotas y pagos de cada casa" },
    mes: { q: "¿Cuánto llevo cobrado este mes?", r: `Este mes llevas **${pesos(t.recaudado)}** de ${pesos(t.esperado)} esperados (${Math.round(t.recaudado / t.esperado * 100)}%). ${pc.map(c => `${c.nombre}: ${pesos(c.recaudadoMes)}`).join("; ")}.`, barras: pc.map(c => [c.nombre.split(" ").slice(-2).join(" "), c.recaudadoMes]), f: "pagos registrados del mes" },
    corriente: { q: "¿Qué condominio va mejor?", r: pc.map(c => `**${c.nombre}**: ${Math.round(c.verdes / c.total * 100)}% al corriente`).join(", ") + ".", f: "estado de pago por casa" },
    reportes: { q: "¿Qué reportes siguen abiertos?", r: abiertos.length ? `Hay **${abiertos.length} reportes sin resolver**. Los más urgentes: ${abiertos.filter(r => r.prioridad === "alta").slice(0, 2).map(r => `${r.categoria.toLowerCase()} en ${calc.C[r.condominio_id].nombre}`).join(" y ") || abiertos[0].categoria.toLowerCase()}.` : "No hay reportes abiertos.", f: "reportes de residentes" },
    gastos: { q: "¿En qué se va el dinero?", r: `Este mes los 3 condominios gastan **${pesos(t.gastos)}**. Lo más fuerte es la vigilancia, seguida de limpieza y jardinería. ${pc.filter(c => c.recaudadoMes < c.gastosMes).map(c => `Ojo: en ${c.nombre} lo cobrado todavía no cubre los gastos.`).join(" ")}`, f: "gastos del mes con factura" }
  };
  const por = { inicio: ["deben", "mes", "reportes"], plano: ["deben", "corriente"], cobranza: ["deben", "mes", "corriente"], reportes: ["reportes"], caseta: ["reportes", "mes"], finanzas: ["gastos", "mes"], comunidad: ["reportes", "corriente"], asistente: ["deben", "mes", "corriente", "reportes", "gastos"] };
  return (por[sec] || por.inicio).map(k => P[k]);
}

export async function pdfEstadoCuentaCasa(calc, base, casa) {
  const c = calc.C[casa.condominio_id];
  const { doc, autoTable } = await nuevoPDF();
  let y = encabezado(doc, "Estado de cuenta", `EC-${c.id}${casa.clave.replace("-", "")}`, [["Condominio:", c.nombre], ["Casa:", `${casa.clave} · ${casa.propietario}`], ["Cuota mensual:", pesos(casa.cuota)], ["Fecha:", calc.hoy]]);
  const meses = []; const [yy, mm] = calc.mesActual.split("-").map(Number);
  for (let i = casa.meses - 1; i >= 0; i--) { const d = new Date(yy, mm - 1 - i, 1); meses.push(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`); }
  if (meses.length) {
    tabla(autoTable, doc, y, ["Mes", "Cuota", "Estado"], meses.map(m => [nombreMes(m), pesos(casa.cuota), "Pendiente"]));
    y = doc.lastAutoTable.finalY + 6;
    if (casa.recargo) { doc.setFontSize(9.5); doc.text(`Recargos por atraso: ${pesos(casa.recargo)}`, 15, y); y += 6; }
    y = totalPDF(doc, y, "Total a pagar", pesos(casa.adeudo));
    doc.setFontSize(9.5); doc.text(`Datos para pago: ${EMPRESA_C.banco}. Referencia: ${c.id}-${casa.clave}.`, 15, y + 4);
  } else { doc.setFontSize(12); doc.text("La casa está al corriente. Gracias por tu pago puntual.", 15, y + 6); }
  const pagos = base.pagos.filter(p => p.casa_id === casa.id).slice(-6).reverse();
  tabla(autoTable, doc, (doc.lastAutoTable?.finalY || y) + 18, ["Últimos pagos", "Fecha", "Monto", "Forma"], pagos.map(p => [nombreMes(p.mes), p.fecha, pesos(p.monto), p.metodo]));
  pie(doc); doc.save(`Estado-de-cuenta-${c.nombre.replace(/\s+/g, "-")}-${casa.clave}.pdf`);
}

export function CasaDetalle({ base, calc, casaId, alCerrar, alGuardar, rol = "admin" }) {
  const k = calc.casaPor[casaId], c = calc.C[k.condominio_id];
  const [meses, setMeses] = useState(Math.max(1, k.meses));
  const [hecho, setHecho] = useState("");
  const pagos = base.pagos.filter(p => p.casa_id === k.id).slice(-4).reverse();
  const reps = calc.reportes.filter(r => r.casa_id === k.id);
  const vis = calc.visitas.filter(v => v.casa_id === k.id && v.llego).slice(0, 3);
  const msg = `Hola ${k.propietario.replace("Fam. ", "familia ")}, le saludamos de la administración de ${c.nombre}. Le recordamos que la casa ${k.clave} tiene ${k.meses} ${k.meses === 1 ? "cuota pendiente" : "cuotas pendientes"} por un total de ${pesos(k.adeudo)}. Puede pagar por transferencia a ${EMPRESA_C.banco} con la referencia ${c.id}-${k.clave}. Gracias.`;
  const paga = async () => {
    const ev = await guarda("pago", { meses, monto: meses * k.cuota, metodo: "Transferencia", quien: ADMIN.nombre, casa: k.clave }, { casa_id: k.id, condominio_id: k.condominio_id });
    setHecho("pago"); registraUso("registrar pago y ver el plano cambiar"); alGuardar(ev);
  };
  const recuerda = async () => { const ev = await guarda("recordatorio", { casa: k.clave, adeudo: k.adeudo, quien: ADMIN.nombre }, { casa_id: k.id, condominio_id: k.condominio_id }); setHecho("recordatorio"); registraUso("recordatorio de pago"); alGuardar(ev); };
  return (
    <Modal titulo={`Casa ${k.clave} · ${c.nombre}`} alCerrar={alCerrar} ancho={560}>
      <div className="casa-cab"><span className="semaforo" style={{ background: COLOR[k.estado] }} /><div><strong>{k.propietario}</strong><span className="tenue">{k.habitantes} habitantes · último pago {fecha(k.ultimo)}</span></div>
        <span className="casa-debe" style={{ color: COLOR[k.estado] }}>{k.meses ? `Debe ${pesos(k.adeudo)}` : "Al corriente"}</span></div>
      {k.meses > 0 && <p className="tenue">{k.meses} {k.meses === 1 ? "mes" : "meses"} sin pagar ({pesos(k.cuota)} c/u){k.recargo ? ` + recargos de ${pesos(k.recargo)}` : ""}.</p>}
      {rol === "admin" && k.meses > 0 && !hecho && <>
        <div className="confirma-fila"><span><strong>Registrar pago</strong><span className="tenue">meses que paga</span></span>
          <div className="contador"><button onClick={() => setMeses(m => Math.max(1, m - 1))} aria-label="Menos"><Ico n="menos" /></button><b>{meses}</b><button onClick={() => setMeses(m => Math.min(k.meses, m + 1))} aria-label="Más"><Ico n="mas" /></button></div></div>
        <div className="acciones-q"><button className="btn lleno" onClick={paga}>Registrar pago de {pesos(meses * k.cuota)}</button><button className="btn" onClick={recuerda}>Mandar recordatorio</button></div>
        <div className="wa-burbuja">{msg}</div>
      </>}
      {hecho === "pago" && <p className="ia-leyo"><b>~&gt;</b> Pago registrado. La casa ya cambió de color en el plano y el residente recibe su recibo.</p>}
      {hecho === "recordatorio" && <p className="ia-leyo"><b>~&gt;</b> Recordatorio registrado. En tu sistema se manda por WhatsApp con un toque.</p>}
      <div className="rejilla-2">
        <div><p className="etq-mod">Últimos pagos</p>{pagos.length ? pagos.map(p => <div key={p.id} className="uso-fila"><span>{nombreMes(p.mes)}</span><span className="mono">{pesos(p.monto)}</span></div>) : <p className="tenue">Sin pagos recientes</p>}</div>
        <div><p className="etq-mod">Reportes</p>{reps.length ? reps.slice(0, 3).map(r => <div key={r.key} className="uso-fila"><span>{r.categoria}</span><span className={"estado " + ESTADO_R[r.estado][1]}>{ESTADO_R[r.estado][0]}</span></div>) : <p className="tenue">Sin reportes</p>}
          <p className="etq-mod" style={{ marginTop: 10 }}>Visitas de hoy</p>{vis.length ? vis.map(v => <div key={v.key} className="uso-fila"><span>{v.nombre}</span><span className="mono">{hora(v.llego.creado)}</span></div>) : <p className="tenue">Ninguna</p>}</div>
      </div>
      <button className="btn" onClick={() => pdfEstadoCuentaCasa(calc, base, k)}><Ico n="pdf" style={{ width: 16, height: 16 }} />Estado de cuenta en PDF</button>
    </Modal>
  );
}

export default function Admin({ base, calc, nuevas, verTour, alGuardar }) {
  const [sec, setSec] = useState(() => { try { return sessionStorage.getItem("demo-c-sec") || "inicio"; } catch (e) { return "inicio"; } });
  const [casa, setCasa] = useState(null);
  const ir = (s) => { setSec(s); try { sessionStorage.setItem("demo-c-sec", s); } catch (e) {} window.scrollTo({ top: 0 }); };
  const nav = SECCIONES.map(([id, t, i]) => <button key={id} aria-current={sec === id ? "page" : undefined} onClick={() => ir(id)}><Ico n={i} />{t}</button>);
  const props = { base, calc, abreCasa: setCasa, ir, alGuardar, nuevas };
  return (
    <div className="dueno">
      <nav className="lateral" aria-label="Secciones">{nav}<div className="extra-lat"><Quiero /><BotonWA texto="WhatsApp" origen="demo-c-lateral" /><AppAviso /><button className="ver-tour" onClick={verTour}>Ver el recorrido otra vez</button></div><p className="pie-lat">Datos de ejemplo · se reinician cada noche</p></nav>
      <main className="contenido" key={sec}>
        {sec === "inicio" && <Inicio {...props} />}
        {sec === "plano" && <PlanoSec {...props} />}
        {sec === "cobranza" && <Cobranza {...props} />}
        {sec === "reportes" && <Reportes {...props} />}
        {sec === "caseta" && <CasetaSec {...props} />}
        {sec === "finanzas" && <Finanzas {...props} />}
        {sec === "comunidad" && <Comunidad {...props} />}
        {sec === "asistente" && <Chat preps={preguntas(calc, "asistente")} saludo={SALUDO} contexto="asistente" etiqueta="Asistente" demo="condominios" />}
        <div className="pie-seccion solo-cel"><Quiero /><BotonWA texto="WhatsApp" origen="demo-c-pie" /><AppAviso /><button className="ver-tour" onClick={verTour}>Ver el recorrido</button></div>
        {sec !== "asistente" && <Cajon etiqueta={NOMBRES[sec]}><Chat preps={preguntas(calc, sec)} saludo={SALUDO} contexto={sec} etiqueta={NOMBRES[sec]} demo="condominios" compacto /></Cajon>}
      </main>
      <nav className="inferior" aria-label="Secciones">{nav}</nav>
      {casa && <CasaDetalle base={base} calc={calc} casaId={casa} alCerrar={() => setCasa(null)} alGuardar={alGuardar} />}
    </div>
  );
}

function Escribe({ texto }) {
  const [n, setN] = useState(0);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) { setN(texto.length); return; }
    setN(0); const id = setInterval(() => setN(x => { if (x >= texto.length) { clearInterval(id); return x; } return x + 2; }), 16);
    return () => clearInterval(id);
  }, [texto.slice(0, 40)]);
  return <p dangerouslySetInnerHTML={{ __html: texto.slice(0, n).replace(/\*\*(.+?)\*\*/g, "<b>$1</b>").replace(/\*\*[^*]*$/, "") }} />;
}

const Leyenda = ({ v, a, r, filtro, setFiltro }) => (
  <div className="filtros leyenda-plano">
    <button aria-pressed={filtro === "todas"} onClick={() => setFiltro("todas")}>Todas</button>
    <button aria-pressed={filtro === "verde"} onClick={() => setFiltro("verde")}><i style={{ background: COLOR.verde }} />Al corriente · {v}</button>
    <button aria-pressed={filtro === "amarillo"} onClick={() => setFiltro("amarillo")}><i style={{ background: COLOR.amarillo }} />Debe 1 mes · {a}</button>
    <button aria-pressed={filtro === "rojo"} onClick={() => setFiltro("rojo")}><i style={{ background: COLOR.rojo }} />Debe 2 o más · {r}</button>
  </div>
);

function Inicio({ base, calc, abreCasa, ir, nuevas }) {
  const t = calc.tot;
  const h = +new Intl.DateTimeFormat("en-GB", { timeZone: "America/Mexico_City", hour: "2-digit", hour12: false }).format(calc.ahora);
  const saludo = h < 12 ? "Buen día" : h < 19 ? "Buenas tardes" : "Buenas noches";
  const pagoRes = calc.evHoy.find(e => e.tipo === "pago" && e.casa_id === RESIDENTE.casa);
  const repRes = calc.reportes.find(r => r.propio);
  const texto = `${saludo}, ${ADMIN.nombre.split(" ")[0]}. Este mes llevas **${pesos(t.recaudado)}** cobrados de ${pesos(t.esperado)} (**${Math.round(t.recaudado / t.esperado * 100)}%**). **${t.verdes} de ${t.casas} casas** están al corriente y te deben **${pesos(t.adeudo)}** en total.${pagoRes ? ` La casa **B-12 de Los Encinos** acaba de pagar a las ${hora(pagoRes.creado)}.` : ""}${repRes ? ` Llegó un reporte nuevo: **${repRes.categoria.toLowerCase()}**.` : ""} Hay **${t.reportes} reportes** sin resolver.`;
  const [filtro, setFiltro] = useState("todas");
  const c1 = calc.porCondo[0];
  return (
    <>
      <div className="titulo-sec"><div><h1>{saludo}</h1><p>Altavista Administración · 3 condominios · {t.casas} casas</p></div>
        <button className="btn chico" onClick={() => ir("asistente")}><Ico n="asistente" style={{ width: 16, height: 16 }} />Pregúntale</button></div>
      <div className="resumen-ia cristal"><span className="ia-ico"><Ico n="asistente" /></span><Escribe texto={texto} /></div>
      <div className="kpis">
        <div className="kpi cristal vivo"><p>Cobrado este mes</p><strong>{pesos(t.recaudado)}</strong><span className="sub">{Math.round(t.recaudado / t.esperado * 100)}% de lo esperado</span></div>
        <button className="kpi cristal" onClick={() => ir("plano")}><p>Al corriente</p><strong>{t.verdes}<small> / {t.casas}</small></strong><span className="sub">{Math.round(t.verdes / t.casas * 100)}% de las casas</span></button>
        <button className="kpi cristal" onClick={() => ir("cobranza")}><p>Te deben</p><strong>{pesos(t.adeudo)}</strong><span className="sub">{t.amarillas + t.rojas} casas</span></button>
        <button className="kpi cristal" onClick={() => ir("reportes")}><p>Reportes abiertos</p><strong>{t.reportes}</strong><span className="sub">de los residentes</span></button>
      </div>
      <section className="tarjeta cristal"><div className="cab"><h2>{c1.nombre}</h2><button className="btn chico" onClick={() => ir("plano")}>Ver los 3 planos</button></div>
        <Leyenda v={c1.verdes} a={c1.amarillas} r={c1.rojas} filtro={filtro} setFiltro={setFiltro} />
        <Vista calc={calc} condoId={1} onCasa={abreCasa} filtro={filtro} />
        <p className="tenue" style={{ fontSize: 13 }}>Toca una casa para ver qué debe, sus pagos y sus reportes. La casa con el punto blanco es la B-12, la que usas como residente.</p>
      </section>
      <VidaReal texto={VR} />
      <div className="rejilla">
        <section className="tarjeta cristal"><div className="cab"><h2>En vivo</h2><span>pagos, reportes y caseta</span></div><Feed calc={calc} nuevas={nuevas} /></section>
        <section className="tarjeta cristal"><div className="cab"><h2>Necesita tu atención</h2></div>
          <div>{calc.alertas.slice(0, 7).map((a, i) => <p key={i} className="alerta" style={{ "--c": a.c === "rojo" ? "var(--rojo)" : a.c === "ambar" ? "var(--ambar)" : "var(--cielo)" }}>{a.t}<span>{a.d}</span></p>)}</div>
        </section>
      </div>
    </>
  );
}

function Feed({ calc, nuevas }) {
  if (!calc.feed.length) return <p className="vacio">Aún no hay movimientos. Cambia a <b>Residente</b> o <b>Caseta</b> arriba, registra algo y regresa.</p>;
  return <div className="feed">{calc.feed.slice(0, 9).map(f => {
    if (f.k === "visita_base") { const v = f.v; return <div key={f.id} className="evento"><span className="mini ico-ev"><Ico n="check" /></span><p><strong>{v.tipo} · {calc.C[v.condominio_id].nombre}</strong>{v.nombre} → casa {calc.casaPor[v.casa_id]?.clave} · placas {v.placa}</p><time>{hora(v.hora)}</time></div>; }
    const e = f.e, d = e.datos, casa = calc.casaPor[e.casa_id];
    const t = { pago: [`Pago recibido · casa ${d.casa}`, `${d.quien} · ${pesos(d.monto)} · ${d.meses} ${d.meses === 1 ? "mes" : "meses"}`], reporte: [`Reporte nuevo · ${d.categoria}`, `Casa ${casa?.clave} · ${d.descripcion}`],
      reporte_estado: [`Reporte ${d.estado}`, `${d.quien}${d.nota ? " · " + d.nota : ""}`], visita: [`Visita registrada por residente`, `${d.nombre} → casa ${casa?.clave}`], entrada_visita: [`Entró ${d.nombre}`, `${d.quien} · placas ${d.placa || "—"}`],
      paquete: [`Paquete en caseta · casa ${casa?.clave}`, `${d.quien} · ${d.paqueteria}`], reserva: [`Reserva · ${d.area}`, `Casa ${casa?.clave} · ${fecha(d.fecha)} ${d.hora}`], aviso: [`Aviso enviado: ${d.titulo}`, d.quien],
      recordatorio: [`Recordatorio de pago · casa ${d.casa}`, `${d.quien} · ${pesos(d.adeudo)}`], rondin: [`Rondín · ${d.punto}`, d.quien], entrada: ["Entrada con selfie", d.quien] }[e.tipo] || [e.tipo, ""];
    return <div key={f.id} className={"evento" + (nuevas.has(e.id) ? " nuevo" : "")}>{e.foto_path ? <Foto path={e.foto_path} /> : <span className={"mini ico-ev" + (e.tipo === "pago" ? " venta" : "")}><Ico n={e.tipo === "pago" ? "cobro" : "check"} /></span>}<p><strong>{t[0]}</strong>{t[1]}</p><time>{hora(e.creado)}</time></div>;
  })}</div>;
}

function PlanoSec({ calc, abreCasa }) {
  const [cid, setCid] = useState(1);
  const [filtro, setFiltro] = useState("todas");
  const c = calc.porCondo.find(x => x.id === cid);
  return (
    <>
      <div className="titulo-sec"><div><h1 className="prompt">¿Quién va al corriente?</h1><p>Cada casa se pinta según sus cuotas. Toca una para ver su detalle.</p></div></div>
      <div className="filtros">{calc.porCondo.map(x => <button key={x.id} aria-pressed={cid === x.id} onClick={() => setCid(x.id)}>{x.nombre}</button>)}</div>
      <div className="kpis">
        <div className="kpi cristal"><p>Casas</p><strong>{c.total}</strong><span className="sub">cuota {pesos(c.cuota)}</span></div>
        <div className="kpi cristal"><p>Al corriente</p><strong style={{ color: COLOR.verde }}>{Math.round(c.verdes / c.total * 100)}%</strong><span className="sub">{c.verdes} casas</span></div>
        <div className="kpi cristal"><p>Te deben</p><strong>{pesos(c.adeudo)}</strong><span className="sub">{c.amarillas + c.rojas} casas</span></div>
        <div className="kpi cristal"><p>Cobrado este mes</p><strong>{pesos(c.recaudadoMes)}</strong><span className="sub">de {pesos(c.esperado)}</span></div>
      </div>
      <section className="tarjeta cristal">
        <Leyenda v={c.verdes} a={c.amarillas} r={c.rojas} filtro={filtro} setFiltro={setFiltro} />
        <Vista calc={calc} condoId={cid} onCasa={abreCasa} filtro={filtro} />
      </section>
    </>
  );
}

function Cobranza({ base, calc, abreCasa }) {
  const [cid, setCid] = useState(0);
  const lista = calc.casas.filter(k => k.meses > 0 && (!cid || k.condominio_id === cid)).sort((a, b) => b.adeudo - a.adeudo);
  const tramos = [["1 mes", lista.filter(k => k.meses === 1)], ["2 a 3 meses", lista.filter(k => k.meses >= 2 && k.meses <= 3)], ["4 meses o más", lista.filter(k => k.meses >= 4)]];
  const totalL = lista.reduce((s, k) => s + k.adeudo, 0);
  return (
    <>
      <div className="titulo-sec"><div><h1 className="prompt">¿Quién debe y cuánto?</h1><p>Adeudo por casa, recordatorios por WhatsApp y estados de cuenta en PDF.</p></div></div>
      <div className="filtros"><button aria-pressed={!cid} onClick={() => setCid(0)}>Los 3</button>{calc.porCondo.map(x => <button key={x.id} aria-pressed={cid === x.id} onClick={() => setCid(x.id)}>{x.nombre}</button>)}</div>
      <div className="kpis">{tramos.map(([t, l], i) => <div key={t} className="kpi cristal"><p>Deben {t}</p><strong style={{ color: [COLOR.amarillo, COLOR.rojo, COLOR.rojo][i] }}>{l.length}</strong><span className="sub">{pesos(l.reduce((s, k) => s + k.adeudo, 0))}</span></div>)}
        <div className="kpi cristal"><p>Total por cobrar</p><strong>{pesos(totalL)}</strong><span className="sub">{lista.length} casas</span></div></div>
      <section className="tarjeta cristal"><div className="cab"><h2>Casas con adeudo</h2><Exportar nombre="Casas con adeudo" filas={lista} columnas={[{ t: "Condominio", v: k => calc.C[k.condominio_id].nombre, ancho: 24 }, { t: "Casa", k: "clave" }, { t: "Propietario", k: "propietario", ancho: 24 }, { t: "Meses", k: "meses" }, { t: "Adeudo", v: k => Math.round(k.adeudo) }, { t: "Último pago", k: "ultimo" }]} /></div>
        <div className="desplaza"><table className="tabla"><thead><tr><th>Casa</th><th>Propietario</th><th>Meses</th><th>Adeudo</th><th>Último pago</th></tr></thead>
          <tbody>{lista.map(k => <tr key={k.id} onClick={() => abreCasa(k.id)} style={{ cursor: "pointer" }}><td><span className="punto-c" style={{ background: COLOR[k.estado] }} />{k.clave} <span className="tenue">· {calc.C[k.condominio_id].nombre.split(" ").slice(-2).join(" ")}</span></td><td>{k.propietario}</td><td className="mono">{k.meses}</td><td className="mono">{pesos(k.adeudo)}</td><td className="mono tenue">{fecha(k.ultimo)}</td></tr>)}</tbody></table></div>
      </section>
    </>
  );
}

function Reportes({ calc, alGuardar }) {
  const [est, setEst] = useState("abiertos");
  const lista = calc.reportes.filter(r => est === "todos" || (est === "abiertos" ? r.estado !== "resuelto" : r.estado === "resuelto"));
  const asigna = async (r) => { const ev = await guarda("reporte_estado", { reporte: r.key, estado: "asignado", asignado: "Javier Cruz", quien: ADMIN.nombre, nota: "asignado a Javier Cruz" }, { casa_id: r.casa_id, condominio_id: r.condominio_id }); registraUso("asignar reporte"); alGuardar(ev); };
  return (
    <>
      <div className="titulo-sec"><div><h1 className="prompt">¿Qué reportaron los residentes?</h1><p>Cada reporte con foto, asignado a una persona, y cerrado con foto de "ya quedó".</p></div></div>
      <div className="filtros">{[["abiertos", "Sin resolver"], ["resueltos", "Resueltos"], ["todos", "Todos"]].map(([k, t]) => <button key={k} aria-pressed={est === k} onClick={() => setEst(k)}>{t}</button>)}</div>
      <section className="tarjeta cristal"><div className="cab"><h2>{lista.length} reportes</h2><Exportar nombre="Reportes" filas={lista} columnas={[{ t: "Fecha", v: r => r.creado.slice(0, 10) }, { t: "Condominio", v: r => calc.C[r.condominio_id].nombre }, { t: "Casa", v: r => calc.casaPor[r.casa_id]?.clave }, { t: "Tipo", k: "categoria" }, { t: "Descripción", k: "descripcion", ancho: 34 }, { t: "Prioridad", k: "prioridad" }, { t: "Estado", k: "estado" }, { t: "Asignado", k: "asignado" }]} /></div>
        <div className="reportes-l">{lista.map(r => {
          const dias = Math.floor((calc.ahora - new Date(r.creado)) / 864e5);
          return <div key={r.key} className={"reporte-c" + (r.propio ? " propio" : "")}>
            {r.foto_path ? <Foto path={r.foto_path} /> : <span className="mini ico-ev"><Ico n="merma" /></span>}
            <div><strong>{r.categoria}{r.prioridad === "alta" ? <em className="prio">alta</em> : null}</strong><p>{r.descripcion}</p>
              <span className="tenue">{calc.C[r.condominio_id].nombre} · casa {calc.casaPor[r.casa_id]?.clave} · {dias ? `hace ${dias} ${dias === 1 ? "día" : "días"}` : `hoy ${hora(r.creado)}`}{r.asignado ? ` · ${r.asignado}` : ""}</span></div>
            {r.foto_cierre && <Foto path={r.foto_cierre} />}
            <div className="reporte-acc"><span className={"estado " + ESTADO_R[r.estado][1]}>{ESTADO_R[r.estado][0]}</span>{r.estado === "abierto" && <button className="btn chico" onClick={() => asigna(r)}>Asignar a Javier</button>}</div>
          </div>;
        })}</div>
      </section>
    </>
  );
}

function CasetaSec({ calc }) {
  const lista = calc.visitas;
  return (
    <>
      <div className="titulo-sec"><div><h1 className="prompt">¿Quién entró hoy?</h1><p>Bitácora de la caseta: visitas, proveedores y paquetes, con placas y hora.</p></div></div>
      <div className="kpis">{calc.porCondo.map(c => <div key={c.id} className="kpi cristal"><p>{c.nombre}</p><strong>{c.visitasHoy}</strong><span className="sub">entradas hoy</span></div>)}
        <div className="kpi cristal"><p>Paquetes en caseta</p><strong>{calc.paquetes.length}</strong><span className="sub">hoy</span></div></div>
      <section className="tarjeta cristal"><div className="cab"><h2>Bitácora de hoy</h2><Exportar nombre="Bitacora de caseta" filas={lista} columnas={[{ t: "Hora", v: v => hora(v.llego?.creado || v.creado) }, { t: "Condominio", v: v => calc.C[v.condominio_id].nombre }, { t: "Casa", v: v => calc.casaPor[v.casa_id]?.clave }, { t: "Quién", k: "nombre" }, { t: "Tipo", k: "tipo" }, { t: "Placas", v: v => v.llego?.datos?.placa || "" }, { t: "Estado", v: v => v.llego ? "Entró" : "Esperada" }]} /></div>
        <div className="desplaza"><table className="tabla"><thead><tr><th>Hora</th><th>Quién</th><th>Casa</th><th>Tipo</th><th>Placas</th><th>Estado</th></tr></thead>
          <tbody>{lista.slice(0, 40).map(v => <tr key={v.key} className={v.propio ? "resalta" : ""}><td className="mono">{hora(v.llego?.creado || v.creado)}</td><td>{v.nombre}</td><td>{calc.casaPor[v.casa_id]?.clave} <span className="tenue">· {calc.C[v.condominio_id].nombre.split(" ").slice(-2).join(" ")}</span></td><td className="tenue">{v.tipo}</td><td className="mono">{v.llego?.datos?.placa || "—"}</td><td><span className={"estado " + (v.llego ? "presente" : "pendiente")}>{v.llego ? "Entró" : "Esperada"}</span></td></tr>)}</tbody></table></div>
      </section>
    </>
  );
}

function Finanzas({ calc }) {
  const [cid, setCid] = useState(1);
  const c = calc.porCondo.find(x => x.id === cid);
  const porCat = {}; c.gastos.forEach(g => { porCat[g.categoria] = (porCat[g.categoria] || 0) + +g.monto; });
  const cats = Object.entries(porCat).sort((a, b) => b[1] - a[1]), max = cats[0]?.[1] || 1;
  const informe = async () => {
    const { doc, autoTable } = await nuevoPDF();
    let y = encabezado(doc, "Informe mensual a residentes", `IM-${c.id}-${calc.mesActual}`, [["Condominio:", c.nombre], ["Periodo:", nombreMes(calc.mesActual)], ["Casas:", String(c.total)], ["Al corriente:", `${c.verdes} (${Math.round(c.verdes / c.total * 100)}%)`]]);
    tabla(autoTable, doc, y, ["Concepto", "Monto"], [["Cuotas cobradas en el mes", pesos(c.recaudadoMes)], ["Gastos del mes", pesos(c.gastosMes)], ["Resultado del mes", pesos(c.recaudadoMes - c.gastosMes)], ["Adeudo de cuotas", pesos(c.adeudo)], ["Fondo de reserva", pesos(c.fondo_reserva)]], { columnStyles: { 1: { halign: "right" } } });
    y = doc.lastAutoTable.finalY + 8;
    tabla(autoTable, doc, y, ["Fecha", "Concepto", "Proveedor", "Monto"], c.gastos.map(g => [g.fecha, g.concepto, g.proveedor, pesos(g.monto)]), { columnStyles: { 3: { halign: "right" } } });
    y = doc.lastAutoTable.finalY + 8;
    totalPDF(doc, y, "Total de gastos", pesos(c.gastosMes));
    pie(doc); doc.save(`Informe-mensual-${c.nombre.replace(/\s+/g, "-")}.pdf`); registraUso("informe mensual en PDF");
  };
  return (
    <>
      <div className="titulo-sec"><div><h1 className="prompt">¿En qué se va el dinero?</h1><p>Lo cobrado contra lo gastado, con factura, y el informe para los residentes en un clic.</p></div></div>
      <div className="filtros">{calc.porCondo.map(x => <button key={x.id} aria-pressed={cid === x.id} onClick={() => setCid(x.id)}>{x.nombre}</button>)}</div>
      <div className="kpis">
        <div className="kpi cristal"><p>Cobrado</p><strong>{pesos(c.recaudadoMes)}</strong><span className="sub">este mes</span></div>
        <div className="kpi cristal"><p>Gastado</p><strong>{pesos(c.gastosMes)}</strong><span className="sub">{c.gastos.length} gastos</span></div>
        <div className="kpi cristal"><p>Resultado</p><strong style={{ color: c.recaudadoMes >= c.gastosMes ? COLOR.verde : COLOR.rojo }}>{pesos(c.recaudadoMes - c.gastosMes)}</strong><span className="sub">del mes</span></div>
        <div className="kpi cristal"><p>Fondo de reserva</p><strong>{pesos(c.fondo_reserva)}</strong><span className="sub">acumulado</span></div>
      </div>
      <div className="rejilla">
        <section className="tarjeta cristal"><div className="cab"><h2>Gastos del mes</h2><Exportar nombre={`Gastos ${c.nombre}`} filas={c.gastos} columnas={[{ t: "Fecha", k: "fecha" }, { t: "Concepto", k: "concepto", ancho: 28 }, { t: "Proveedor", k: "proveedor", ancho: 26 }, { t: "Categoría", k: "categoria" }, { t: "Monto", v: g => +g.monto }]} /></div>
          <table className="tabla"><thead><tr><th>Concepto</th><th>Proveedor</th><th>Monto</th></tr></thead><tbody>{c.gastos.map(g => <tr key={g.id}><td>{g.concepto}</td><td className="tenue">{g.proveedor}</td><td className="mono">{pesos(g.monto)}</td></tr>)}</tbody></table></section>
        <section className="tarjeta cristal"><div className="cab"><h2>Por categoría</h2></div>
          {cats.map(([k, v]) => <div key={k} className="barra-cat"><span>{k}</span><i style={{ width: `${v / max * 100}%` }} /><b className="mono">{pesos(v)}</b></div>)}
          <button className="btn lleno" onClick={informe}><Ico n="pdf" style={{ width: 16, height: 16 }} />Informe mensual para residentes (PDF)</button>
          <p className="tenue" style={{ fontSize: 13 }}>Es lo que más piden los residentes: en qué se gastó su cuota. Sale solo, con los datos del sistema.</p>
        </section>
      </div>
    </>
  );
}

function Comunidad({ calc, alGuardar }) {
  const [av, setAv] = useState({ titulo: "", texto: "" });
  const [ok, setOk] = useState(false);
  const v = calc.votaciones.find(x => x.condominio_id === 1), totalV = v.votos.reduce((s, x) => s + x, 0);
  const manda = async () => { const ev = await guarda("aviso", { ...av, quien: ADMIN.nombre }); setOk(true); setAv({ titulo: "", texto: "" }); registraUso("aviso a residentes"); alGuardar(ev); };
  return (
    <>
      <div className="titulo-sec"><div><h1 className="prompt">Comunidad</h1><p>Avisos a todos los residentes, votaciones y reservas de áreas comunes.</p></div></div>
      <div className="rejilla">
        <section className="tarjeta cristal"><div className="cab"><h2>Mandar aviso</h2><span>Residencial Los Encinos</span></div>
          <div className="campo"><label htmlFor="av-t">Título</label><input id="av-t" value={av.titulo} onChange={e => setAv({ ...av, titulo: e.target.value })} placeholder="Corte de luz en la calle B" /></div>
          <div className="campo"><label htmlFor="av-x">Mensaje</label><textarea id="av-x" rows="3" value={av.texto} onChange={e => setAv({ ...av, texto: e.target.value })} /></div>
          <button className="btn lleno" disabled={!av.titulo.trim()} onClick={manda}>Enviar a las {calc.porCondo[0].total} casas</button>
          {ok && <p className="ia-leyo"><b>~&gt;</b> Aviso enviado. Los residentes lo ven en su app y les llega por WhatsApp.</p>}
          <p className="etq-mod">Últimos avisos</p>{calc.avisos.filter(a => a.condominio_id === 1).slice(0, 4).map(a => <div key={a.id} className="pedido-r"><strong>{a.titulo}</strong><span className="tenue">{fecha(a.fecha)} · {a.texto}</span></div>)}
        </section>
        <section className="tarjeta cristal"><div className="cab"><h2>Votación</h2><span>cierra {fecha(v.cierra)}</span></div>
          <strong className="voto-t">{v.pregunta}</strong><p className="tenue">{v.detalle}</p>
          {v.opciones.map((o, i) => <div key={o} className="barra-cat"><span>{o}</span><i style={{ width: `${v.votos[i] / Math.max(1, totalV) * 100}%`, background: i ? COLOR.rojo : COLOR.verde }} /><b className="mono">{v.votos[i]}</b></div>)}
          <p className="tenue">{totalV} de {calc.porCondo[0].total} casas han votado.</p>
          <p className="etq-mod">Reservas próximas</p>{calc.reservas.filter(r => r.condominio_id === 1).slice(0, 5).map(r => <div key={r.id} className="uso-fila"><span>{r.area} · casa {calc.casaPor[r.casa_id]?.clave}</span><span className="mono">{fecha(r.fecha)} {r.hora}</span></div>)}
        </section>
      </div>
    </>
  );
}
