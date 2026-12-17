import { useEffect, useLayoutEffect, useState } from "react";

/* Recorrido guiado la primera vez: resalta cada parte y explica qué hacer */
const PASOS = [
  { sel: null, t: "Bienvenido a la demo", d: "Esta es la app del dueño de Transportes del Valle, una empresa de ejemplo con 50 empleados y 14 unidades. Te muestro lo importante en 30 segundos." },
  { sel: ".rol", t: "Tres puntos de vista", d: "Dueño ve todo. Oficina registra gastos y cobranza. Chofer captura desde su celular con fotos." },
  { sel: ".resumen-ia", t: "Tu empresa en un párrafo", d: "Cada mañana el asistente te resume cómo va: asistencia, unidades, dinero y lo que necesita tu atención." },
  { sel: ".flota", t: "Tu flotilla en vivo", d: "Cada camión en el mapa de México con su color: verde a tiempo, amarillo con retraso, rojo detenido. Tócalo y ves a dónde va, qué lleva y a qué hora llega." },
  { sel: ".vida-real", t: "Pruébalo en la vida real", d: "Escanea el código con tu celular, registra una entrada como chofer y mira cómo aparece aquí al instante." },
  { sel: ".flotante", t: "Pregúntale lo que quieras", d: "En cada sección hay un asistente. Contesta con los datos de la empresa y te dice de dónde salió cada cifra." },
  { sel: ".quiero-btn", t: "¿Te gustó?", d: "Desde aquí pides un sistema así para tu empresa. Te armamos una muestra con tus datos en 72 horas." }
];

export default function Recorrido({ alTerminar, pasos = PASOS }) {
  const PASOS_ = pasos;
  const [i, setI] = useState(0);
  const [caja, setCaja] = useState(null);
  const paso = PASOS_[i];

  useLayoutEffect(() => {
    if (!paso.sel) { setCaja(null); return; }
    const el = [...document.querySelectorAll(paso.sel)].find(e => e.offsetParent !== null || getComputedStyle(e).position === "fixed");
    if (!el) { setCaja(null); return; }
    el.scrollIntoView({ block: "center", behavior: "smooth" });
    const mide = () => { const r = el.getBoundingClientRect(); setCaja({ x: r.left - 8, y: r.top - 8, w: r.width + 16, h: r.height + 16 }); };
    mide(); const t = setTimeout(mide, 450);
    window.addEventListener("resize", mide); window.addEventListener("scroll", mide, { passive: true });
    return () => { clearTimeout(t); window.removeEventListener("resize", mide); window.removeEventListener("scroll", mide); };
  }, [i]);

  useEffect(() => {
    const tecla = (e) => { if (e.key === "Escape") alTerminar(); if (e.key === "ArrowRight") sig(); };
    document.addEventListener("keydown", tecla); return () => document.removeEventListener("keydown", tecla);
  });

  const sig = () => i < PASOS_.length - 1 ? setI(i + 1) : alTerminar();
  const vw = window.innerWidth, vh = window.innerHeight;
  let estilo = { left: "50%", top: "50%", transform: "translate(-50%,-50%)" };
  if (caja) {
    const abajo = caja.y + caja.h + 16, ancho = Math.min(340, vw - 24);
    const left = Math.min(Math.max(12, caja.x + caja.w / 2 - ancho / 2), vw - ancho - 12);
    estilo = abajo + 190 < vh ? { left, top: abajo, width: ancho } : { left, top: Math.max(12, caja.y - 16 - 190), width: ancho };
  }
  return (
    <div className="recorrido" role="dialog" aria-modal="true" aria-label="Recorrido de la demo">
      {caja ? <div className="foco" style={{ left: caja.x, top: caja.y, width: caja.w, height: caja.h }} /> : <div className="velo" />}
      <div className="globo cristal" style={estilo}>
        <p className="mono paso-n">{i + 1} de {PASOS_.length}</p>
        <h3>{paso.t}</h3>
        <p>{paso.d}</p>
        <div className="globo-acc">
          <button className="btn chico" onClick={alTerminar}>Saltar</button>
          <button className="btn chico lleno" onClick={sig} autoFocus>{i === 0 ? "Empezar" : i < PASOS_.length - 1 ? "Siguiente" : "Listo, a probar"}</button>
        </div>
      </div>
    </div>
  );
}
