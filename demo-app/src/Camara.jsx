import { useEffect, useRef, useState } from "react";
import Ico from "./Iconos.jsx";
import { sb } from "./sb.js";

const ahoraTxt = () => new Date().toLocaleString("es-MX", { timeZone: "America/Mexico_City", day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", second: "2-digit" });

/* Cámara de la app: solo toma fotos en vivo (no galería) y les pega hora, ubicación y quién */
export default function Camara({ titulo, frente, quien, esTicket, alEnviar, alCerrar, textoEnviar = "Enviar al dueño" }) {
  const video = useRef(null), stream = useRef(null);
  const [fase, setFase] = useState("abriendo"); // abriendo | vivo | foto | error
  const [foto, setFoto] = useState(null); // { blob, url }
  const [gps, setGps] = useState(null);
  const [flash, setFlash] = useState(false);
  const [ticket, setTicket] = useState({ litros: "", precio: "", total: "", estacion: "" });
  const [leyendo, setLeyendo] = useState(false);
  const [leyo, setLeyo] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [err, setErr] = useState("");
  const [lado, setLado] = useState(frente ? "user" : "environment");

  useEffect(() => {
    navigator.geolocation?.getCurrentPosition(
      p => setGps({ lat: p.coords.latitude, lng: p.coords.longitude, prec: p.coords.accuracy }),
      () => setGps({ lat: 19.0414, lng: -98.2063, prec: null, aprox: true }), { enableHighAccuracy: true, timeout: 8000 });
    const esc = (e) => { if (e.key === "Escape") cerrar(); };
    document.addEventListener("keydown", esc); document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", esc); document.body.style.overflow = ""; apaga(); };
  }, []);

  useEffect(() => { abre(); }, [lado]);

  const apaga = () => stream.current?.getTracks().forEach(t => t.stop());
  const abre = async () => {
    apaga(); setFase("abriendo");
    try {
      const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: lado, width: { ideal: 1280 }, height: { ideal: 1280 } }, audio: false });
      stream.current = s; video.current.srcObject = s; await video.current.play(); setFase("vivo");
    } catch (e) { setFase("error"); }
  };
  const cerrar = () => { apaga(); alCerrar(); };

  const dispara = async () => {
    const v = video.current; if (!v?.videoWidth) return;
    setFlash(true); setTimeout(() => setFlash(false), 360);
    const max = 1280, k = Math.min(1, max / Math.max(v.videoWidth, v.videoHeight));
    const w = Math.round(v.videoWidth * k), h = Math.round(v.videoHeight * k);
    const c = document.createElement("canvas"); c.width = w; c.height = h;
    const g = c.getContext("2d");
    if (lado === "user") { g.translate(w, 0); g.scale(-1, 1); }
    g.drawImage(v, 0, 0, w, h); g.setTransform(1, 0, 0, 1, 0, 0);
    // Sello de evidencia
    const lineas = [ahoraTxt(), gps ? `${gps.lat.toFixed(5)}, ${gps.lng.toFixed(5)}${gps.aprox ? " (aprox.)" : ""}` : "ubicación pendiente", quien];
    const fs = Math.round(w / 34), pad = fs * 0.8, alto = lineas.length * fs * 1.45 + pad * 2;
    g.fillStyle = "rgba(4,11,26,.78)"; g.fillRect(0, h - alto, w, alto);
    g.fillStyle = "#00D1C1"; g.fillRect(0, h - alto, w, Math.max(2, fs / 8));
    g.font = `500 ${fs}px "JetBrains Mono", monospace`; g.fillStyle = "#fff";
    lineas.forEach((l, i) => g.fillText(l, pad, h - alto + pad + fs * (i + 1) * 1.3));
    const blob = await new Promise(r => c.toBlob(r, "image/jpeg", 0.82));
    apaga();
    setFoto({ blob, url: URL.createObjectURL(blob), b64: c.toDataURL("image/jpeg", 0.7).split(",")[1] });
    setFase("foto");
    if (esTicket) lee(c);
  };

  const lee = async (canvas) => {
    setLeyendo(true); setLeyo("");
    try {
      const k = Math.min(1, 900 / Math.max(canvas.width, canvas.height));
      const c2 = document.createElement("canvas"); c2.width = canvas.width * k; c2.height = canvas.height * k;
      c2.getContext("2d").drawImage(canvas, 0, 0, c2.width, c2.height);
      const { data, error } = await sb.functions.invoke("asistente", { body: { modo: "ticket", imagen: c2.toDataURL("image/jpeg", 0.75).split(",")[1] } });
      if (error || !data?.ticket) throw new Error("no");
      const t = data.ticket;
      setTicket({ litros: t.litros ?? "", precio: t.precio_litro ?? "", total: t.total ?? "", estacion: t.estacion ?? "" });
      setLeyo(t.litros || t.total ? `Leí el ticket: ${t.litros ? t.litros + " L" : ""}${t.total ? " · $" + t.total : ""}${t.estacion ? " · " + t.estacion : ""}. Revisa y envía.` : "No encontré un ticket claro en la foto. Llena los datos a mano.");
    } catch (e) { setLeyo("Llena los datos del ticket; en tu sistema la IA los lee de la foto."); }
    setLeyendo(false);
  };

  const cambia = (k, v) => {
    const t = { ...ticket, [k]: v };
    const l = parseFloat(t.litros), p = parseFloat(t.precio);
    if ((k === "litros" || k === "precio") && l && p) t.total = (l * p).toFixed(2);
    setTicket(t);
  };

  const enviar = async () => {
    if (esTicket && !(parseFloat(ticket.total) > 0)) { setErr("Escribe el total del ticket."); return; }
    setEnviando(true); setErr("");
    try {
      await alEnviar(foto.blob, gps, esTicket ? { litros: +ticket.litros || null, precio: +ticket.precio || null, total: +ticket.total, estacion: ticket.estacion || null } : {});
    } catch (e) { setErr("No se pudo enviar. Revisa tu conexión e intenta de nuevo."); setEnviando(false); }
  };

  return (
    <div className="camara" role="dialog" aria-modal="true" aria-label={titulo}>
      <div className="vista">
        <video ref={video} playsInline muted className={lado === "user" ? "espejo" : ""} style={fase === "foto" ? { display: "none" } : undefined} />
        {fase === "foto" && <img className="previa" src={foto.url} alt="Foto tomada" />}
        {fase === "vivo" && <><span className="esq a" /><span className="esq b" /><span className="esq c" /><span className="esq d" /></>}
        <span className="etiqueta-c">{titulo} · solo cámara</span>
        {fase === "foto" && <div className="sellos" aria-hidden="true"><p className="sello">✓ Hora: {ahoraTxt()}</p><p className="sello">✓ Ubicación {gps?.aprox ? "aproximada" : "GPS"}{gps?.prec ? ` ±${Math.round(gps.prec)} m` : ""}</p><p className="sello">✓ {quien}</p></div>}
        {fase === "error" && <div className="error-c"><p>No pudimos abrir la cámara. Dale permiso de cámara a esta página en tu navegador y vuelve a intentar.</p><button className="btn" onClick={abre}>Intentar de nuevo</button></div>}
        {fase === "abriendo" && <p className="mono" style={{ color: "var(--turquesa)", position: "absolute" }}>~&gt; abriendo cámara…</p>}
        <div className={"flash" + (flash ? " si" : "")} />
        <button className="btn chico" onClick={cerrar} aria-label="Cerrar cámara" style={{ position: "absolute", top: "calc(10px + env(safe-area-inset-top))", left: 10, background: "rgba(4,11,26,.6)", borderColor: "transparent" }}><Ico n="cerrar" style={{ width: 16, height: 16 }} /></button>
      </div>
      {fase === "foto" ? (
        <div className="formulario-c">
          {esTicket && <>
            {leyendo ? <p className="leyendo">la IA está leyendo el ticket…</p> : leyo && <p className="ia-leyo"><b>~&gt;</b> {leyo}</p>}
            <div className="fila">
              <div className="campo"><label htmlFor="t-l">Litros</label><input id="t-l" inputMode="decimal" value={ticket.litros} onChange={e => cambia("litros", e.target.value)} /></div>
              <div className="campo"><label htmlFor="t-p">Precio por litro</label><input id="t-p" inputMode="decimal" value={ticket.precio} onChange={e => cambia("precio", e.target.value)} /></div>
            </div>
            <div className="campo"><label htmlFor="t-t">Total</label><input id="t-t" inputMode="decimal" value={ticket.total} onChange={e => cambia("total", e.target.value)} /></div>
          </>}
          {err && <p className="aviso-error" role="alert">{err}</p>}
          <div className="fila" style={{ display: "grid", gridTemplateColumns: "1fr 2fr", gap: 10 }}>
            <button className="btn" onClick={() => { setFoto(null); setLeyo(""); abre(); }} disabled={enviando}>Repetir</button>
            <button className="btn lleno" onClick={enviar} disabled={enviando || leyendo}>{enviando ? "Enviando…" : textoEnviar}</button>
          </div>
        </div>
      ) : (
        <div className="controles-c">
          <span style={{ width: 46 }} />
          <button className="disparo" onClick={dispara} disabled={fase !== "vivo"} aria-label="Tomar foto" />
          <button className="btn chico" onClick={() => setLado(l => l === "user" ? "environment" : "user")} aria-label="Cambiar de cámara" style={{ width: 46, padding: 0, borderColor: "rgba(255,255,255,.3)" }}><Ico n="girar" style={{ width: 18, height: 18 }} /></button>
        </div>
      )}
    </div>
  );
}
