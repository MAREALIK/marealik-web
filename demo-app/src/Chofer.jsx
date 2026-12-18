import { useState } from "react";
import Ico from "./Iconos.jsx";
import Camara from "./Camara.jsx";
import { sb, CHOFER } from "./sb.js";
import { hora, pesos } from "./datos.js";
import { VidaReal, Quiero, AppAviso, registraUso, BotonWA } from "./Extras.jsx";

const PASOS = [
  { tipo: "entrada", t: "Registrar entrada", d: "Selfie con hora y ubicación", ico: "selfie", frente: true },
  { tipo: "inicio_viaje", t: "Iniciar viaje", d: "Foto del odómetro · Puebla → Veracruz", ico: "ruta" },
  { tipo: "ticket", t: "Cargar diesel", d: "Foto del ticket: la IA lo lee", ico: "ticket", repetible: true },
  { tipo: "fin_viaje", t: "Registrar entrega", d: "Foto de la entrega al cliente", ico: "entrega" },
  { tipo: "salida", t: "Registrar salida", d: "Selfie de salida", ico: "salida", frente: true }
];

export default function Chofer({ calc, alCapturar, irDueno }) {
  const [abierto, setAbierto] = useState(null);
  const hechos = new Set(calc.deHoy.map(c => c.tipo));
  const sig = PASOS.find(p => !p.repetible && !hechos.has(p.tipo))?.tipo;
  const permitido = (p) => {
    if (p.tipo === "entrada") return !hechos.has("entrada");
    if (!hechos.has("entrada")) return false;
    if (p.tipo === "inicio_viaje") return !hechos.has("inicio_viaje");
    if (p.tipo === "ticket") return hechos.has("inicio_viaje") && !hechos.has("salida");
    if (p.tipo === "fin_viaje") return hechos.has("inicio_viaje") && !hechos.has("fin_viaje");
    if (p.tipo === "salida") return !hechos.has("salida");
    return true;
  };

  const enviar = async (blob, gps, datos) => {
    const { data: u } = await sb.auth.getUser();
    const ruta = `${u.user.id}/${crypto.randomUUID()}.jpg`;
    const up = await sb.storage.from("capturas").upload(ruta, blob, { contentType: "image/jpeg" });
    if (up.error) throw up.error;
    const { data, error } = await sb.from("capturas").insert({ tipo: abierto.tipo, foto_path: ruta, lat: gps?.lat ?? null, lng: gps?.lng ?? null, precision_m: gps?.prec ?? null,
      datos: { ...datos, chofer: CHOFER.nombre, unidad: CHOFER.unidad, aprox: !!gps?.aprox } }).select().single();
    if (error) throw error;
    setAbierto(null);
    registraUso({ entrada: "registrar entrada con selfie", inicio_viaje: "iniciar viaje", ticket: "ticket de diesel con IA", fin_viaje: "registrar entrega", salida: "registrar salida" }[data.tipo]);
    alCapturar(data);
  };

  return (
    <main className="chofer">
      <div className="col">
        <div className="perfil cristal"><span className="avatar">LH</span><div><strong>Luis Herrera</strong><p>Chofer · Unidad 14 · International LT</p></div></div>
        <p className="prompt mono" style={{ fontSize: 13, color: "var(--gris)" }}>{sig ? "lo siguiente: " + PASOS.find(p => p.tipo === sig).t.toLowerCase() : "jornada completa"}</p>
        <div className="pasos-chofer">
          {PASOS.map(p => {
            const hecho = hechos.has(p.tipo) && !p.repetible, ok = permitido(p);
            const ultimo = calc.deHoy.find(c => c.tipo === p.tipo);
            return (
              <button key={p.tipo} className={"accion" + (p.tipo === sig ? " sig" : "") + (hecho ? " hecha" : "")} aria-disabled={!ok} onClick={() => ok && setAbierto(p)}>
                <span className="ico-g"><Ico n={p.ico} /></span>
                <span><strong>{p.t}</strong><p>{hecho ? `Hecho a las ${hora(ultimo.creado)}` : p.tipo === "ticket" && ultimo ? `Último: ${pesos(ultimo.datos?.total || 0)} a las ${hora(ultimo.creado)}` : p.d}</p></span>
                <Ico n="flecha" className="ico flecha" />
              </button>
            );
          })}
        </div>
        {calc.deHoy.length > 0 && <button className="btn" onClick={irDueno}>Ver lo que recibió el dueño</button>}
        {window.matchMedia("(pointer: fine)").matches && <VidaReal compacto />}
        <p className="nota-chofer">La cámara pide permiso la primera vez. Funciona mejor desde el celular.</p>
        <div className="pie-seccion"><Quiero /><BotonWA texto="WhatsApp" origen="demo-pie" /><AppAviso /></div>
      </div>
      {abierto && <Camara titulo={abierto.t} frente={!!abierto.frente} esTicket={abierto.tipo === "ticket"} quien={`${CHOFER.nombre} · Unidad ${CHOFER.unidad}`}
        alEnviar={enviar} alCerrar={() => setAbierto(null)} />}
    </main>
  );
}
