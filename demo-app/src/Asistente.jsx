import { useEffect, useRef, useState } from "react";
import Ico from "./Iconos.jsx";
import { sb } from "./sb.js";
import { pesos, num, hora } from "./datos.js";

const LIMITE = 10;

/* Respuestas preparadas: salen de los datos reales de la demo */
function preparadas(calc, base) {
  const u = calc.unidades;
  const porKm = [...u].filter(x => x.costoKm).sort((a, b) => b.costoKm - a.costoKm);
  const mant = calc.areas["Mantenimiento"], pm = mant / calc.presup["Mantenimiento"] * 100;
  const rep = [...u].sort((a, b) => b.repTotal - a.repTotal).slice(0, 3);
  const tarde = calc.filas.filter(f => f.retardo);
  const u14 = u.find(x => x.id === 14);
  const viajes = base.metas.find(m => m.id === 1), cob = base.metas.find(m => m.id === 4);
  return [
    { q: "¿Quién llegó tarde hoy?", r: tarde.length ? `Hoy hubo **${tarde.length} retardos**: ${tarde.slice(0, 5).map(f => `${f.nombre} (${hora(f.entrada)})`).join(", ")}${tarde.length > 5 ? " y otros más" : ""}. ${calc.faltas} personas faltaron.` : "Hoy nadie llegó tarde.", f: "asistencias de hoy" },
    { q: "¿Cuánto llevamos en mantenimiento?", r: `En los últimos 30 días llevas **${pesos(mant)}** en mantenimiento, el **${Math.round(pm)}%** de tu presupuesto. Las unidades con más reparaciones son:`, barras: rep.map(x => [x.nombre, x.repTotal]), f: "gastos y reparaciones" },
    { q: "¿Qué unidad me cuesta más por kilómetro?", r: `La **${porKm[0].nombre}** es la más cara: **$${num(porKm[0].costoKm, 2)} por km** entre diesel y reparaciones. La sigue la ${porKm[1].nombre} con $${num(porKm[1].costoKm, 2)}. La más eficiente es la ${porKm[porKm.length - 1].nombre} con $${num(porKm[porKm.length - 1].costoKm, 2)}.`, f: "cargas de diesel y reparaciones · 30 días" },
    { q: "¿Cómo va el mes contra lo planeado?", r: `Vas **${num(calc.sobrePlan, 0)}% arriba** de lo planeado. Llevas **${viajes.avance} de ${viajes.meta} viajes** (el plan a hoy era ${viajes.proyectado}) y has cobrado **${pesos(cob.avance)}** de ${pesos(cob.meta)}.`, f: "metas y avance diario" },
    { q: "¿Conviene cambiar la unidad 14?", r: `La unidad 14 ya suma **${pesos(u14.repTotal)}** en reparaciones y rinde **${num(u14.rend, 2)} km/L** contra una meta de ${num(u14.rend_meta, 1)}. Si sigue así, en un año podría costarte más que el enganche de una unidad nueva. **Sí conviene cotizar un reemplazo**; te armo la comparación con dos opciones.`, f: "reparaciones y rendimiento de la unidad 14" }
  ];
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

export default function Asistente({ calc, base }) {
  const preps = preparadas(calc, base);
  const [msjs, setMsjs] = useState([{ de: "ia", t: "Hola. Soy el asistente de **Transportes del Valle**. Conozco tu personal, tus unidades, tus gastos y tus metas. Pregúntame lo que quieras o elige una pregunta.", viejo: true }]);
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
      const { data, error } = await sb.functions.invoke("asistente", { body: { modo: "chat", pregunta: q } });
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
      <div className="titulo-sec"><div><h1 className="prompt">Pregúntale a tu empresa</h1><p>Responde con tus datos y te dice de dónde salió cada cifra.</p></div></div>
      <section className="chat cristal">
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
            <label htmlFor="pregunta" className="sr" style={{ position: "absolute", left: -9999 }}>Tu pregunta</label>
            <input id="pregunta" value={txt} onChange={e => setTxt(e.target.value)} maxLength={300} placeholder="Escribe tu pregunta…" autoComplete="off" />
            <button className="btn lleno" type="submit" disabled={pensando || !txt.trim()} aria-label="Enviar"><Ico n="enviar" /></button>
          </form>
          <p className="restantes">Preguntas libres en la demo: {Math.max(LIMITE - usadas, 0)} de {LIMITE}. Las sugeridas no cuentan.</p>
        </div>
      </section>
    </>
  );
}
