import { useEffect, useRef, useState } from "react";
import Ico from "./Iconos.jsx";
import { sb, WEB_URL, WEB_KEY } from "./sb.js";
import { exportar } from "./documentos.js";

const lee = (k) => { try { return localStorage.getItem(k) || ""; } catch (e) { return ""; } };
export const esEquipo = () => lee("demo-equipo") === "1";

/* Lleva la cuenta de lo que probó el visitante, para el aviso de "Quiero esto" */
export function registraUso(cosa) {
  try { const s = new Set(JSON.parse(localStorage.getItem("demo-uso") || "[]")); s.add(cosa); localStorage.setItem("demo-uso", JSON.stringify([...s])); } catch (e) {}
}

/* Ventana modal sencilla */
export function Modal({ titulo, alCerrar, children, ancho = 520 }) {
  const caja = useRef(null);
  useEffect(() => {
    const esc = (e) => { if (e.key === "Escape") alCerrar(); };
    document.addEventListener("keydown", esc);
    caja.current?.querySelector("button, input, select, textarea, a")?.focus();
    return () => document.removeEventListener("keydown", esc);
  }, []);
  return (
    <div className="modal-fondo" onClick={e => { if (e.target === e.currentTarget) alCerrar(); }}>
      <div className="modal cristal" role="dialog" aria-modal="true" aria-label={titulo} ref={caja} style={{ maxWidth: ancho }}>
        <div className="modal-cab"><h2>{titulo}</h2><button className="btn chico" onClick={alCerrar} aria-label="Cerrar"><Ico n="cerrar" style={{ width: 16, height: 16 }} /></button></div>
        {children}
      </div>
    </div>
  );
}

/* Bajar cualquier tabla a Excel o PDF */
export function Exportar({ nombre, columnas, filas }) {
  const [abierto, setAbierto] = useState(false);
  const [haciendo, setHaciendo] = useState("");
  const ref = useRef(null);
  useEffect(() => {
    if (!abierto) return;
    const fuera = (e) => { if (!ref.current?.contains(e.target)) setAbierto(false); };
    document.addEventListener("pointerdown", fuera); return () => document.removeEventListener("pointerdown", fuera);
  }, [abierto]);
  const baja = async (f) => {
    setHaciendo(f);
    try { await exportar(nombre, columnas, filas, f); registraUso(f === "xlsx" ? "bajar a Excel" : "bajar a PDF"); } finally { setHaciendo(""); setAbierto(false); }
  };
  return (
    <div className="exportar-m" ref={ref}>
      <button className="btn chico" onClick={() => setAbierto(a => !a)} aria-expanded={abierto} aria-haspopup="menu"><Ico n="descarga" style={{ width: 15, height: 15 }} />Bajar</button>
      {abierto && <div className="menu-baja cristal" role="menu">
        <button role="menuitem" onClick={() => baja("xlsx")} disabled={!!haciendo}>{haciendo === "xlsx" ? "Preparando…" : "Excel (.xlsx)"}</button>
        <button role="menuitem" onClick={() => baja("pdf")} disabled={!!haciendo}>{haciendo === "pdf" ? "Preparando…" : "PDF"}</button>
      </div>}
    </div>
  );
}

/* Probarlo en la vida real: el celular se enlaza con este panel */
const VR_TEXTO = { quien: "el chofer", pasos: [["Escanea el código", " con la cámara de tu celular."], ["Registra tu entrada", " con una selfie, inicia el viaje o sube un ticket."], ["Mira esta pantalla:", " aparece al instante con tu foto, hora y ubicación."]] };
export function VidaReal({ compacto = false, texto = VR_TEXTO }) {
  const [codigo, setCodigo] = useState(null);
  const [qr, setQr] = useState("");
  const [error, setError] = useState("");
  const [abierto, setAbierto] = useState(!compacto);
  const genera = async () => {
    setError(""); setQr("");
    const { data, error: e } = await sb.rpc("crear_codigo");
    if (e || !data) { setError("No se pudo generar el código. Intenta de nuevo."); return; }
    setCodigo(data);
    const url = `${location.origin}${location.pathname}?unir=${data}`;
    const QR = await import("qrcode");
    setQr(await QR.toDataURL(url, { margin: 1, width: 360, color: { dark: "#0A1F44", light: "#FFFFFF" } }));
  };
  useEffect(() => { if (abierto && !codigo) genera(); }, [abierto]);
  const url = codigo ? `${location.host}${location.pathname}?unir=${codigo}` : "";
  if (!abierto) return <button className="btn chico" onClick={() => setAbierto(true)}><Ico n="chofer" style={{ width: 15, height: 15 }} />Pruébalo con tu celular</button>;
  return (
    <section className="vida-real cristal" aria-labelledby="t-vida">
      <div className="vr-texto">
        <p className="prompt mono" style={{ fontSize: 12, color: "var(--turquesa)" }}>pruébalo en la vida real</p>
        <h2 id="t-vida">¿Quieres ver cómo funciona de verdad?</h2>
        <p className="tenue">Usa tu celular como si fueras {texto.quien} y mira cómo llega todo aquí, al panel del dueño.</p>
        <ol className="vr-pasos">{texto.pasos.map(([b, t]) => <li key={b}><b>{b}</b>{t}</li>)}</ol>
      </div>
      <div className="vr-qr">
        {qr ? <img src={qr} alt={`Código QR para abrir la demo en tu celular: ${url}`} width="180" height="180" /> : <span className="vr-cargando">{error || "~> generando código…"}</span>}
        {codigo && <p className="mono">Código <b>{codigo}</b></p>}
        {codigo && <p className="tenue" style={{ fontSize: 11.5 }}>o abre {url}</p>}
        {error && <button className="btn chico" onClick={genera}>Intentar de nuevo</button>}
      </div>
    </section>
  );
}

/* WhatsApp de MAREALIK: el número no se muestra, solo abre el chat con el mensaje escrito */
export const ENLACE_WA = "https://wa.me/522225491050?text=" + encodeURIComponent("Hola, vi la demo de MAREALIK Systems y me interesa un sistema para mi empresa.");
const medir = (e, d) => { try { window.medir && window.medir(e, d); } catch (x) {} };
export function BotonWA({ clase = "", texto = "Escríbenos por WhatsApp", origen = "demo" }) {
  return <a className={"wa-btn " + clase} href={ENLACE_WA} target="_blank" rel="noopener" onClick={() => medir("clic_whatsapp", { origen })}><Ico n="chat" style={{ width: 15, height: 15 }} />{texto}</a>;
}

/* "Quiero esto para mi empresa": discreto, abre un formulario corto */
export function Quiero({ clase = "" }) {
  const [abierto, setAbierto] = useState(false);
  const [f, setF] = useState({ empresa: lee("demo-empresa"), whatsapp: lee("demo-wa"), que: "" });
  const [estado, setEstado] = useState("");
  const [enviando, setEnviando] = useState(false);
  const abrir = () => {
    let uso = []; try { uso = JSON.parse(localStorage.getItem("demo-uso") || "[]"); } catch (e) {}
    setF(x => ({ ...x, que: x.que || (uso.length ? `En la demo probé: ${uso.join(", ")}.\nMe gustaría controlar: ` : "Me gustaría controlar: ") }));
    setEstado(""); setAbierto(true);
  };
  const enviar = async (e) => {
    e.preventDefault();
    const tel = f.whatsapp.replace(/[^\d+]/g, "");
    if (!esEquipo() && tel.replace("+", "").length < 10) { setEstado("Escribe tu WhatsApp a 10 dígitos."); return; }
    setEnviando(true);
    try {
      if (!esEquipo()) {
        const r = await fetch(WEB_URL + "/rest/v1/prospectos", { method: "POST", headers: { "Content-Type": "application/json", apikey: WEB_KEY, Prefer: "return=minimal" },
          body: JSON.stringify({ nombre: lee("demo-nombre") || "Visitante de la demo", empresa: f.empresa.trim() || "Sin empresa (demo)", whatsapp: tel, que_controlar: f.que.trim().slice(0, 1900) || null, origen: "demo-quiero" }) });
        if (!r.ok) throw new Error("no");
      }
      setEstado("ok"); medir("generate_lead", { origen: "demo-quiero" });
    } catch (e2) { setEstado("No se pudo enviar. Escríbenos a marealiksystems@gmail.com"); }
    setEnviando(false);
  };
  return (
    <>
      <button className={"quiero-btn " + clase} onClick={() => { abrir(); medir("abrir_quiero"); }}><Ico n="asistente" style={{ width: 15, height: 15 }} />Quiero esto para mi empresa</button>
      {abierto && <Modal titulo="Un sistema así para tu empresa" alCerrar={() => setAbierto(false)}>
        {estado === "ok" ? (
          <div className="listo-q"><p className="prompt mono">solicitud recibida</p><h3>Te escribimos por WhatsApp el mismo día hábil.</h3><p className="tenue">Te armamos una muestra con los datos de tu empresa en 72 horas.{esEquipo() ? " (Modo equipo: no se envió nada.)" : ""}</p><div className="acciones-q"><button className="btn lleno" onClick={() => setAbierto(false)}>Seguir probando la demo</button><BotonWA texto="O escríbenos ya por WhatsApp" origen="demo-quiero-listo" /></div></div>
        ) : (
          <form onSubmit={enviar} className="form-q" noValidate>
            <p className="tenue">Lo construimos a la medida de cómo trabaja tu empresa. Cuéntanos qué te gustaría controlar.</p>
            <div className="campo"><label htmlFor="q-emp">Empresa</label><input id="q-emp" value={f.empresa} onChange={e => setF({ ...f, empresa: e.target.value })} autoComplete="organization" /></div>
            {!esEquipo() && <div className="campo"><label htmlFor="q-wa">WhatsApp</label><input id="q-wa" type="tel" inputMode="tel" value={f.whatsapp} onChange={e => setF({ ...f, whatsapp: e.target.value })} autoComplete="tel" /></div>}
            <div className="campo"><label htmlFor="q-que">¿Qué quieres controlar?</label><textarea id="q-que" rows="4" value={f.que} onChange={e => setF({ ...f, que: e.target.value })} /></div>
            {estado && <p className="aviso-error" role="alert">{estado}</p>}
            <button className="btn lleno" type="submit" disabled={enviando}>{enviando ? "Enviando…" : "Quiero mi muestra"}</button>
            <p className="o-wa">¿Prefieres platicarlo? <BotonWA texto="Escríbenos por WhatsApp" origen="demo-quiero" /></p>
          </form>
        )}
      </Modal>}
    </>
  );
}

/* Aviso: tu sistema se instala como app (la demo no) */
export function AppAviso({ clase = "" }) {
  const [abierto, setAbierto] = useState(false);
  return (
    <>
      <button className={"app-btn " + clase} onClick={() => { setAbierto(true); registraUso("app en el celular"); }}><Ico n="chofer" style={{ width: 15, height: 15 }} />Tenerla como app</button>
      {abierto && <Modal titulo="Tu sistema, como app en el celular" alCerrar={() => setAbierto(false)} ancho={560}>
        <div className="app-aviso">
          <div className="mini-tel" aria-hidden="true"><div className="mini-pantalla"><span /><span /><span /><span className="activo" /><span /><span /></div></div>
          <div>
            <p>Cuando construimos tu sistema, tu equipo y tú lo instalan en el celular <b>como cualquier app</b>:</p>
            <ul>
              <li>Ícono con el logo de tu empresa en la pantalla de inicio.</li>
              <li>Abre directo, sin navegador, en Android y iPhone.</li>
              <li>Notificaciones al dueño cuando algo pasa.</li>
              <li>Funciona aunque no haya señal y sube todo cuando regresa.</li>
            </ul>
            <p className="tenue" style={{ fontSize: 13 }}>Esta demo no se instala para que siempre se vea limpia para cada visitante.</p>
          </div>
        </div>
      </Modal>}
    </>
  );
}
