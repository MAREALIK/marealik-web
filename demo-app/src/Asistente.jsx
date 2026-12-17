import { useEffect, useRef, useState } from "react";
import Ico from "./Iconos.jsx";
import { sb } from "./sb.js";
import { pesos, num, hora } from "./datos.js";

const LIMITE = 10;

/* Respuestas preparadas por sección: salen de los datos reales de la demo */
function preparadas(calc, base, contexto, cob) {
  const u = calc.unidades;
  const porKm = [...u].filter(x => x.costoKm).sort((a, b) => b.costoKm - a.costoKm);
  const mant = calc.areas["Mantenimiento"], pm = mant / calc.presup["Mantenimiento"] * 100;
  const rep = [...u].sort((a, b) => b.repTotal - a.repTotal).slice(0, 3);
  const tarde = calc.filas.filter(f => f.retardo), faltan = calc.filas.filter(f => f.estado === "falta");
  const u14 = u.find(x => x.id === 14);
  const viajes = base.metas.find(m => m.id === 1), metaCob = base.metas.find(m => m.id === 4);
  const orden = Object.entries(calc.areas).sort((a, b) => b[1] - a[1]);
  const pasados = orden.filter(([a, v]) => v > calc.presup[a]);
  const adminBase = base.gastos.filter(g => g.area === "Administración");
  const adminTodo = [...adminBase, ...calc.oficina.filter(g => g.area === "Administración")];
  const porProv = {}; adminTodo.forEach(g => { const k = g.proveedor || "Sin proveedor"; porProv[k] = (porProv[k] || 0) + +g.monto; });
  const provs = Object.entries(porProv).sort((a, b) => b[1] - a[1]).slice(0, 4);
  const pAdmin = calc.areas["Administración"] / calc.presup["Administración"] * 100;
  const diasMes = base.avance.length, ritmo = viajes.avance / Math.max(diasMes, 1), proy = Math.round(ritmo * 30);
  const P = {
    tarde: { q: "¿Quién llegó tarde hoy?", r: tarde.length ? `Hoy hubo **${tarde.length} retardos**: ${tarde.slice(0, 5).map(f => `${f.nombre} (${hora(f.entrada)})`).join(", ")}${tarde.length > 5 ? " y otros más" : ""}.` : "Hoy nadie llegó tarde.", f: "asistencias de hoy" },
    faltas: { q: "¿Quién faltó hoy?", r: faltan.length ? `Hoy faltaron **${faltan.length}**: ${faltan.map(f => `${f.nombre} (${f.area})`).join(", ")}. ${calc.filas.filter(f => f.estado === "pendiente").length ? `Además falta que registre su entrada ${calc.filas.filter(f => f.estado === "pendiente").map(f => f.nombre).join(", ")}.` : ""}` : "Hoy no faltó nadie.", f: "asistencias de hoy" },
    mes: { q: "¿Cómo va la asistencia del mes?", r: (() => { const d = base.asisDia; const pres = d.reduce((s, x) => s + x.presentes, 0), tot = d.reduce((s, x) => s + x.presentes + x.faltas, 0), ret = d.reduce((s, x) => s + x.retardos, 0); return `En los últimos 30 días la asistencia fue de **${num(pres / tot * 100, 1)}%**, con **${ret} retardos** en total, unos ${num(ret / d.length, 0)} por día.`; })(), f: "asistencias de 30 días" },
    mant: { q: "¿Cuánto llevamos en mantenimiento?", r: `En los últimos 30 días llevas **${pesos(mant)}** en mantenimiento, el **${Math.round(pm)}%** de tu presupuesto. Las unidades con más reparaciones son:`, barras: rep.map(x => [x.nombre, x.repTotal]), f: "gastos y reparaciones" },
    km: { q: "¿Qué unidad me cuesta más por kilómetro?", r: `La **${porKm[0].nombre}** es la más cara: **$${num(porKm[0].costoKm, 2)} por km** entre diesel y reparaciones. La sigue la ${porKm[1].nombre} con $${num(porKm[1].costoKm, 2)}. La más eficiente es la ${porKm[porKm.length - 1].nombre} con $${num(porKm[porKm.length - 1].costoKm, 2)}.`, f: "cargas de diesel y reparaciones · 30 días" },
    cambiar: { q: "¿Conviene cambiar la unidad 14?", r: `La unidad 14 ya suma **${pesos(u14.repTotal)}** en reparaciones y rinde **${num(u14.rend, 2)} km/L** contra una meta de ${num(u14.rend_meta, 1)}. Si sigue así, en un año podría costarte más que el enganche de una unidad nueva. **Sí conviene cotizar un reemplazo**; te armo la comparación con dos opciones.`, f: "reparaciones y rendimiento de la unidad 14" },
    taller: { q: "¿Qué unidades no están trabajando?", r: `${u.filter(x => x.estado !== "en ruta").map(x => `**${x.nombre}** ${x.estado}${x.reparaciones[0] ? ` (${x.reparaciones[0].concepto})` : ""}`).join(", ")}. Las otras **${calc.enRuta}** están en ruta.`, f: "estado de la flotilla" },
    diesel: { q: "¿Cuánto diesel gastamos en 30 días?", r: `Llevas **${pesos(calc.areas["Combustible"])}** en diesel, **${num(u.reduce((s, x) => s + x.litros30, 0), 0)} litros**. Las que más consumen:`, barras: [...u].sort((a, b) => b.diesel30 - a.diesel30).slice(0, 3).map(x => [x.nombre, x.diesel30]), f: "cargas de diesel · 30 días" },
    area: { q: "¿En qué área gasto más?", r: `Tu gasto más grande es **${orden[0][0]}** con **${pesos(orden[0][1])}** (${Math.round(orden[0][1] / calc.totalGastos * 100)}% del total), seguido de ${orden[1][0]} con ${pesos(orden[1][1])}.`, barras: orden.slice(0, 4), f: "gastos de 30 días" },
    pasados: { q: "¿Qué áreas van arriba del presupuesto?", r: pasados.length ? `Van arriba: ${pasados.map(([a, v]) => `**${a}** al ${Math.round(v / calc.presup[a] * 100)}%`).join(", ")}. Las demás van dentro de su presupuesto.` : "Todas las áreas van dentro de su presupuesto.", f: "gastos contra presupuesto" },
    admin: { q: "¿Cuánto llevamos de administración?", r: `En los últimos 30 días administración suma **${pesos(calc.areas["Administración"])}**, el **${Math.round(pAdmin)}%** de su presupuesto de ${pesos(calc.presup["Administración"])}.${calc.oficina.length ? ` De eso, **${pesos(calc.oficina.filter(g => g.area === "Administración").reduce((s, g) => s + +g.monto, 0))}** lo capturó hoy la oficina.` : ""}`, f: "gastos de administración" },
    prov: { q: "¿A qué proveedor le pagamos más?", r: `En administración el proveedor con más gasto es **${provs[0][0]}** con **${pesos(provs[0][1])}** en 30 días.`, barras: provs, f: "gastos de administración por proveedor" },
    factura: { q: "¿Qué gastos no tienen factura?", r: calc.sinFactura.length ? `Hay **${calc.sinFactura.length}** ${calc.sinFactura.length === 1 ? "gasto" : "gastos"} sin factura por **${pesos(calc.sinFactura.reduce((s, g) => s + +g.monto, 0))}**: ${calc.sinFactura.slice(0, 4).map(g => `${g.concepto} (${pesos(g.monto)})`).join(", ")}. Pídeles la factura para poder deducirlos.` : "Todos los gastos que capturaste hoy tienen factura.", f: "gastos capturados por la oficina" },
    plan: { q: "¿Cómo va el mes contra lo planeado?", r: `Vas **${num(calc.sobrePlan, 0)}% arriba** de lo planeado. Llevas **${viajes.avance} de ${viajes.meta} viajes** (el plan a hoy era ${viajes.proyectado}) y has cobrado **${pesos(metaCob.avance)}** de ${pesos(metaCob.meta)}.`, f: "metas y avance diario" },
    meta: { q: "¿Vamos a llegar a la meta de viajes?", r: `Al ritmo actual (**${num(ritmo, 1)} viajes por día**) cerrarías el mes con unos **${proy} viajes** contra una meta de ${viajes.meta}. ${proy >= viajes.meta ? "**Sí llegas** a la meta." : `Te faltarían unos **${viajes.meta - proy}**; conviene sumar una unidad a las rutas más largas.`}`, f: "metas y avance diario" },
    debe: cob ? { q: "¿Quién nos debe más?", r: `Tienes **${pesos(cob.porCobrar)}** por cobrar y **${pesos(cob.vencido)}** ya vencido. Los clientes con más saldo vencido son:`, barras: cob.porCliente.filter(c => c.vencido > 0).slice(0, 3).map(c => [c.nombre.split(" ").slice(0, 2).join(" "), c.vencido]), f: "facturas por cobrar" } : null,
    hitos: { q: "¿Qué pendientes tiene el mes?", r: `${base.hitos.filter(h => !h.hecho).map(h => `**${h.nombre}**`).join(", ") || "Ningún hito"} sigue pendiente. Ya cumpliste: ${base.hitos.filter(h => h.hecho).map(h => h.nombre).join(", ")}.`, f: "hitos del mes" }
  };
  const por = {
    inicio: ["tarde", "debe", "mant", "plan", "cambiar"], personal: ["tarde", "faltas", "mes"], unidades: ["km", "cambiar", "taller", "diesel"],
    gastos: ["area", "pasados", "mant", "admin"], avance: ["plan", "meta", "hitos"], asistente: ["tarde", "debe", "mant", "km", "plan", "cambiar"],
    oficina: ["debe", "admin", "prov", "factura"]
  };
  return (por[contexto] || por.inicio).map(k => P[k]).filter(Boolean);
}

function Texto({ t, animar }) {
  const [n, setN] = useState(animar ? 0 : t.length);
  useEffect(() => {
    if (!animar || window.matchMedia("(prefers-reduced-motion: reduce)").matches) { setN(t.length); return; }
    const id = setInterval(() => setN(x => (x >= t.length ? (clearInterval(id), x) : x + 3)), 18);
    return () => clearInterval(id);
  }, [t]);
  const html = t.slice(0, n).replace(/[<>&]/g, c => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;" }[c])).replace(/\*\*(.+?)\*\*/g, "<b>$1</b>").replace(/\*\*[^*]*$/, "").replace(/\n/g, "<br>");
  return <span dangerouslySetInnerHTML={{ __html: html }} />;
}

const NOMBRE_SEC = { inicio: "Inicio", personal: "Personal", unidades: "Unidades", gastos: "Gastos", avance: "Avance", asistente: "Asistente", oficina: "Oficina" };

export default function Asistente({ calc, base, cob, contexto = "asistente", rol = "dueno", compacto = false }) {
  return <Chat preps={preparadas(calc, base, contexto, cob)} contexto={contexto} etiqueta={NOMBRE_SEC[contexto]} rol={rol} compacto={compacto}
    saludo={`${rol === "oficina" ? "Hola, Sofía." : "Hola."} Soy el asistente de **Transportes del Valle**. Conozco el personal, las unidades, los gastos y las metas. Pregúntame lo que quieras o elige una pregunta.`} />;
}

/* Chat genérico: preguntas preparadas + preguntas libres a la IA (sirve para cualquier demo) */
export function Chat({ preps, saludo, contexto, etiqueta, rol = "dueno", demo, compacto = false }) {
  const [msjs, setMsjs] = useState([{ de: "ia", t: saludo, viejo: true }]);
  const [txt, setTxt] = useState("");
  const [pensando, setPensando] = useState(false);
  const [usadas, setUsadas] = useState(0);
  const caja = useRef(null);
  useEffect(() => { caja.current?.scrollTo({ top: caja.current.scrollHeight, behavior: "smooth" }); }, [msjs, pensando]);

  const pregunta = async (q) => {
    if (!q.trim() || pensando) return;
    setMsjs(m => [...m, { de: "yo", t: q }]); setTxt(""); setPensando(true);
    const p = preps.find(x => x.q === q);
    if (p) {
      await new Promise(r => setTimeout(r, 900));
      setMsjs(m => [...m, { de: "ia", t: p.r, f: p.f, barras: p.barras }]); setPensando(false); return;
    }
    try {
      const { data, error } = await sb.functions.invoke(demo === "condominios" ? "asistente-condominios" : "asistente", { body: { modo: "chat", pregunta: q, contexto: etiqueta, rol, demo } });
      if (error) {
        const cuerpo = await error.context?.json?.().catch(() => null);
        throw new Error(cuerpo?.error || "falla");
      }
      setUsadas(data.usadas ?? usadas + 1);
      setMsjs(m => [...m, { de: "ia", t: data.respuesta }]);
    } catch (e) {
      const msg = e.message === "limite" ? `Ya usaste tus ${LIMITE} preguntas libres de la demo. En tu propio sistema no hay límite. Puedes seguir con las preguntas sugeridas.`
        : e.message === "sin_llave" ? "El asistente libre se está configurando. Mientras tanto, prueba las preguntas sugeridas."
        : "No pude responder en este momento. Intenta con una de las preguntas sugeridas.";
      setMsjs(m => [...m, { de: "ia", t: msg }]);
    }
    setPensando(false);
  };

  return (
    <>
      {!compacto && <div className="titulo-sec"><div><h1 className="prompt">Pregúntale a tu empresa</h1><p>Responde con tus datos y te dice de dónde salió cada cifra.</p></div></div>}
      <section className={"chat cristal" + (compacto ? " compacto" : "")}>
        <div className="mensajes" ref={caja} aria-live="polite">
          {msjs.map((m, i) => (
            <div key={i} className={"msj " + m.de}>
              <Texto t={m.t} animar={m.de === "ia" && !m.viejo} />
              {m.barras && <div className="barritas">{m.barras.map(([n, v]) => <div key={n}><span>{n}</span><i style={{ width: `${v / m.barras[0][1] * 100}%` }} /><b className="mono">{pesos(v)}</b></div>)}</div>}
              {m.f && <span className="fuente">~&gt; fuente: {m.f}</span>}
            </div>
          ))}
          {pensando && <div className="msj ia"><span className="escribiendo"><i /><i /><i /></span></div>}
        </div>
        <div>
          <div className="sugeridas">{preps.map(p => <button key={p.q} onClick={() => pregunta(p.q)} disabled={pensando}>{p.q}</button>)}</div>
          <form className="escribir" onSubmit={e => { e.preventDefault(); pregunta(txt); }}>
            <label htmlFor={"pregunta-" + contexto} className="sr" style={{ position: "absolute", left: -9999 }}>Tu pregunta</label>
            <input id={"pregunta-" + contexto} value={txt} onChange={e => setTxt(e.target.value)} maxLength={300} placeholder="Escribe tu pregunta…" autoComplete="off" />
            <button className="btn lleno" type="submit" disabled={pensando || !txt.trim()} aria-label="Enviar"><Ico n="enviar" /></button>
          </form>
          <p className="restantes">Preguntas libres en la demo: {Math.max(LIMITE - usadas, 0)} de {LIMITE}. Las sugeridas no cuentan.</p>
        </div>
      </section>
    </>
  );
}

/* Botón flotante: el asistente disponible en cada sección */
export function Pregunta({ calc, base, cob, contexto, rol = "dueno" }) {
  return <Cajon etiqueta={NOMBRE_SEC[contexto]}><Asistente calc={calc} base={base} cob={cob} contexto={contexto} rol={rol} compacto /></Cajon>;
}

export function Cajon({ etiqueta, children }) {
  const [abierto, setAbierto] = useState(false);
  useEffect(() => {
    if (!abierto) return;
    const esc = (e) => { if (e.key === "Escape") setAbierto(false); };
    document.addEventListener("keydown", esc); return () => document.removeEventListener("keydown", esc);
  }, [abierto]);
  return (
    <>
      <button className="flotante" onClick={() => setAbierto(true)} aria-label="Pregúntale al asistente"><Ico n="asistente" /><span>Pregúntale</span></button>
      {abierto && (
        <div className="cajon-fondo" onClick={e => { if (e.target === e.currentTarget) setAbierto(false); }}>
          <aside className="cajon" role="dialog" aria-modal="true" aria-label="Asistente">
            <div className="cajon-cab"><p className="prompt mono">asistente · {etiqueta?.toLowerCase()}</p><button className="btn chico" onClick={() => setAbierto(false)} aria-label="Cerrar"><Ico n="cerrar" style={{ width: 16, height: 16 }} /></button></div>
            {children}
          </aside>
        </div>
      )}
    </>
  );
}
