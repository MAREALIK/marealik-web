import { useEffect, useMemo, useRef, useState } from "react";
import { sb, WEB_URL, WEB_KEY } from "../sb.js";
import { cargarBase, cargarEventos, calcular, pesos, EMPRESA_C } from "./datos.js";
import { ponEmpresa } from "../documentos.js";
import Recorrido from "../Recorrido.jsx";
import Ico from "../Iconos.jsx";
import Admin from "./Admin.jsx";
import Residente from "./Residente.jsx";
import { Caseta, Mantenimiento } from "./Caseta.jsx";

ponEmpresa(EMPRESA_C);
const guarda = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };
const lee = (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } };
const esEquipo = (() => {
  try {
    const q = new URLSearchParams(location.search);
    if (q.has("equipo")) localStorage.setItem("demo-equipo", "1");
    if (q.has("salir-equipo")) localStorage.removeItem("demo-equipo");
    return localStorage.getItem("demo-equipo") === "1";
  } catch (e) { return false; }
})();
const codigoUnir = (() => { try { return new URLSearchParams(location.search).get("unir"); } catch (e) { return null; } })();

const CORTO = { admin: "Admin", mantenimiento: "Mant." };
const ROLES = [["admin", "Administración", "dueno"], ["residente", "Residente", "inicio"], ["caseta", "Caseta", "check"], ["mantenimiento", "Mantenimiento", "merma"]];

const PASOS_TOUR = [
  { sel: null, t: "Bienvenido a Altavista", d: "Una administradora de ejemplo con 3 condominios y 108 casas en Puebla. Funciona igual para la mesa directiva de un solo fraccionamiento." },
  { sel: ".rol", t: "Cuatro puntos de vista", d: "Administración ve todo. Residente paga y levanta reportes. Caseta registra visitas. Mantenimiento cierra reportes con foto." },
  { sel: ".vista-plano", t: "La maqueta de las casas", d: "Verde al corriente, amarillo debe un mes, rojo dos o más. Toca cualquier casa para ver qué debe y mandarle un recordatorio." },
  { sel: ".vida-real", t: "Pruébalo con tu celular", d: "Escanea el código, paga la cuota de la casa B-12 y mira cómo se pone verde aquí al instante." },
  { sel: ".flotante", t: "Pregúntale lo que quieras", d: "¿Quién debe más? ¿Cuánto llevo cobrado? Contesta con los datos de tus condominios." },
  { sel: ".quiero-btn", t: "¿Te gustó?", d: "Desde aquí pides un sistema así para tu administración o tu fraccionamiento." }
];

function Entrada() {
  const [f, setF] = useState({ nombre: esEquipo ? "Equipo MAREALIK" : (lee("demo-nombre") || ""), whatsapp: lee("demo-wa") || "", empresa: lee("demo-empresa") || "" });
  const [err, setErr] = useState({});
  const [estado, setEstado] = useState("");
  const [enviando, setEnviando] = useState(false);
  const enviar = async (e) => {
    e.preventDefault();
    const tel = f.whatsapp.replace(/[^\d+]/g, "");
    const er = {};
    if (f.nombre.trim().length < 2) er.nombre = "Escribe tu nombre.";
    if (!esEquipo && tel.replace("+", "").length < 10) er.whatsapp = "Escribe tu WhatsApp a 10 dígitos.";
    setErr(er); if (Object.keys(er).length) return;
    setEnviando(true); setEstado("");
    try {
      if (!esEquipo) fetch(WEB_URL + "/rest/v1/prospectos", { method: "POST", headers: { "Content-Type": "application/json", apikey: WEB_KEY, Prefer: "return=minimal" },
        body: JSON.stringify({ nombre: f.nombre.trim(), empresa: f.empresa.trim() || "Sin empresa (demo)", giro: "Condominios", whatsapp: tel, que_controlar: "Entró a la demo de condominios (Altavista).", origen: "demo-condominios" }) }).catch(() => {});
      const { error } = await sb.auth.signInAnonymously({ options: { data: { nombre: f.nombre.trim() } } });
      if (error) throw error;
      guarda("demo-nombre", f.nombre.trim()); guarda("demo-wa", tel); guarda("demo-empresa", f.empresa.trim());
    } catch (e2) { setEstado("No pudimos abrir la demo en este momento. Intenta de nuevo en unos minutos."); setEnviando(false); }
  };
  return (
    <main className="entrada">
      <form className="caja cristal" onSubmit={enviar} noValidate>
        <img className="logo" src="/img/logo-oscuro.svg" alt="MAREALIK Systems" />
        <p className="prompt mono" style={{ fontSize: 13 }}>demo en vivo · condominios</p>
        <h1>Altavista Administración</h1>
        {esEquipo && <p className="ia-leyo"><b>~&gt; modo equipo</b> Entras sin registrarte como prospecto y no te llega aviso.</p>}
        <p className="tenue">Una administradora de ejemplo con 3 condominios en Puebla. Mira el plano de casas al corriente y morosas, y cómo cambia cuando un residente paga desde su celular.</p>
        <div className="campo"><label htmlFor="e-nombre">Tu nombre</label><input id="e-nombre" autoComplete="name" value={f.nombre} onChange={e => setF({ ...f, nombre: e.target.value })} aria-invalid={!!err.nombre} />{err.nombre && <span className="error">{err.nombre}</span>}</div>
        {!esEquipo && <div className="campo"><label htmlFor="e-wa">WhatsApp</label><input id="e-wa" type="tel" inputMode="tel" autoComplete="tel" placeholder="222 123 4567" value={f.whatsapp} onChange={e => setF({ ...f, whatsapp: e.target.value })} aria-invalid={!!err.whatsapp} />{err.whatsapp && <span className="error">{err.whatsapp}</span>}</div>}
        {!esEquipo && <div className="campo"><label htmlFor="e-emp">Tu administración o fraccionamiento (opcional)</label><input id="e-emp" autoComplete="organization" value={f.empresa} onChange={e => setF({ ...f, empresa: e.target.value })} /></div>}
        <button className="btn lleno" type="submit" disabled={enviando}>{enviando ? "Abriendo la demo…" : "Entrar a la demo"}</button>
        {estado && <p className="aviso-error" role="alert">{estado}</p>}
        <p className="tenue" style={{ fontSize: 12 }}>Todos los datos son de ejemplo. Al entrar aceptas nuestro <a href="/aviso-de-privacidad.html">aviso de privacidad</a>. <a href="/demo/">Ver otras demos</a></p>
      </form>
    </main>
  );
}

export default function App() {
  const [sesion, setSesion] = useState(undefined);
  const [base, setBase] = useState(null);
  const [eventos, setEventos] = useState([]);
  const [ahora, setAhora] = useState(new Date());
  const [error, setError] = useState("");
  const [rol, setRol] = useState(lee("demo-c-rol") || "admin");
  const [toast, setToast] = useState(null);
  const [nuevas, setNuevas] = useState(new Set());
  const [enlace, setEnlace] = useState(codigoUnir ? "uniendo" : "");
  const [tour, setTour] = useState(false);
  const rolRef = useRef(rol); rolRef.current = rol;

  useEffect(() => {
    (async () => {
      let { data } = await sb.auth.getSession();
      if (codigoUnir) {
        if (!data.session) { const r = await sb.auth.signInAnonymously({ options: { data: { nombre: "Celular enlazado" } } }); data = { session: r.data?.session }; }
        const { data: ok } = await sb.rpc("unir_grupo", { p_codigo: codigoUnir });
        setEnlace(ok ? "ok" : "fallo");
        if (ok) { setRol("residente"); guarda("demo-c-rol", "residente"); guarda("demo-c-tour", "visto"); }
        history.replaceState(null, "", location.pathname);
      }
      setSesion(data.session ?? null);
    })();
    const { data: sub } = sb.auth.onAuthStateChange((_e, s) => setSesion(s));
    return () => sub.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!sesion) return;
    let vivo = true;
    Promise.all([cargarBase(), cargarEventos()]).then(([b, e]) => { if (vivo) { setBase(b); setEventos(e); if (!lee("demo-c-tour") && !codigoUnir) setTour(true); } })
      .catch(() => setError("No se pudieron cargar los datos. Recarga la página."));
    const canal = sb.channel("c-eventos").on("postgres_changes", { event: "INSERT", schema: "public", table: "c_eventos" }, (p) => {
      agrega(p.new, false);
      if (p.new.tipo === "pago" && rolRef.current === "admin") setToast({ t: `Pago recibido de la casa ${p.new.datos.casa}: ${pesos(p.new.datos.monto)}`, accion: false });
      if (p.new.tipo === "reporte" && rolRef.current !== "residente") setToast({ t: `Reporte nuevo: ${p.new.datos.categoria}`, accion: false });
      if (p.new.tipo === "visita" && rolRef.current === "caseta") setToast({ t: `Visita esperada: ${p.new.datos.nombre}`, accion: false });
    }).subscribe();
    return () => { vivo = false; sb.removeChannel(canal); };
  }, [sesion?.user?.id]);

  // El reloj hace avanzar el día (visitas de ejemplo que van llegando)
  useEffect(() => { const id = setInterval(() => setAhora(new Date()), 20000); return () => clearInterval(id); }, []);

  const agrega = (e, propio) => {
    setEventos(prev => prev.some(x => x.id === e.id) ? prev : [e, ...prev]);
    setNuevas(prev => new Set(prev).add(e.id));
    if (propio) setToast({ t: textoEvento(e), accion: rolRef.current !== "admin" });
  };
  useEffect(() => { if (!toast) return; const id = setTimeout(() => setToast(null), 6500); return () => clearTimeout(id); }, [toast]);
  const cambiaRol = (r) => { setRol(r); guarda("demo-c-rol", r); window.scrollTo({ top: 0 }); };

  const calc = useMemo(() => base ? calcular(base, eventos, ahora) : null, [base, eventos, ahora]);
  const terminaTour = () => { setTour(false); guarda("demo-c-tour", "visto"); };
  const verTour = () => { cambiaRol("admin"); try { sessionStorage.setItem("demo-c-sec", "inicio"); } catch (e) {} setTour(true); };

  if (sesion === undefined) return <div className="carga">~&gt; conectando…</div>;
  if (!sesion) return <Entrada />;
  if (error) return <div className="carga">{error}</div>;
  if (!calc) return <div className="carga">{enlace === "uniendo" ? "~> enlazando tu celular…" : "~> abriendo Altavista Administración…"}</div>;

    return (
    <div className="app restaurante condominios">
      <header className="barra">
        <a className="marca" href="/" aria-label="MAREALIK Systems"><img src="/img/icono.png" alt="" width="22" height="22" /></a>
        <span className="empresa">Altavista Administración</span>
        <span className="chip-demo">{esEquipo ? "EQUIPO" : "DEMO"}</span>
        <Selector rol={rol} cambia={cambiaRol} />
      </header>
      {enlace === "ok" && <div className="aviso-enlace" role="status"><span>✓ Tu celular quedó enlazado como residente de la casa B-12. Paga tu cuota o levanta un reporte y mira la otra pantalla.</span><button className="borrar" onClick={() => setEnlace("")}>Cerrar</button></div>}
      {enlace === "fallo" && <div className="aviso-enlace mal" role="alert"><span>El código ya venció. Genera otro en el panel de administración y vuelve a escanear.</span><button className="borrar" onClick={() => setEnlace("")}>Cerrar</button></div>}
      {rol === "admin" && <Admin base={base} calc={calc} nuevas={nuevas} verTour={verTour} alGuardar={(e) => agrega(e, true)} />}
      {rol === "residente" && <Residente base={base} calc={calc} alGuardar={(e) => agrega(e, true)} irAdmin={() => cambiaRol("admin")} />}
      {rol === "caseta" && <Caseta calc={calc} alGuardar={(e) => agrega(e, true)} />}
      {rol === "mantenimiento" && <Mantenimiento calc={calc} alGuardar={(e) => agrega(e, true)} />}
      {tour && rol === "admin" && <Recorrido alTerminar={terminaTour} pasos={PASOS_TOUR} />}
      {toast && (
        <div className="toast" role="status">
          <Ico n="enviar" /><span>{toast.t}</span>
          {toast.accion && rol !== "admin" && <button className="btn chico lleno" onClick={() => { setToast(null); cambiaRol("admin"); }}>Verlo como administración</button>}
        </div>
      )}
    </div>
  );
}

export const textoEvento = (e) => ({
  pago: "Pago registrado: la casa ya cambió de color en el plano",
  reporte: "Reporte enviado a la administración",
  reporte_estado: e.datos.estado === "resuelto" ? "Reporte cerrado con foto" : `Reporte ${e.datos.estado}`,
  visita: "Visita registrada: la caseta ya la espera",
  entrada_visita: "Acceso registrado",
  paquete: "Paquete registrado: se le avisó al residente",
  reserva: "Área reservada",
  voto: "Voto registrado",
  aviso: "Aviso enviado a los residentes",
  recordatorio: "Recordatorio registrado",
  rondin: "Punto del rondín registrado",
  entrada: "Entrada registrada"
})[e.tipo];

function Selector({ rol, cambia }) {
  const ref = useRef(null);
  const [pista, setPista] = useState({ left: 4, width: 0 });
  useEffect(() => {
    // se vuelve a medir cuando cargan las fuentes o cambia el tamaño, para que la pastilla no se desfase
    const mide = () => { const b = ref.current?.querySelector(`[data-r="${rol}"]`); if (b) setPista({ left: b.offsetLeft, width: b.offsetWidth }); };
    mide(); document.fonts?.ready.then(mide);
    const ro = new ResizeObserver(mide); if (ref.current) ro.observe(ref.current);
    return () => ro.disconnect();
  }, [rol]);
  return (
    <div className="rol" ref={ref} role="group" aria-label="Ver como">
      <span className="pista" style={pista} />
      {ROLES.map(([r, t, i]) => <button key={r} data-r={r} aria-pressed={rol === r} onClick={() => cambia(r)}><Ico n={i} className="ico" style={{ width: 16, height: 16 }} /><span className="largo">{t}</span><span className="corto">{CORTO[r] || t}</span></button>)}
    </div>
  );
}
