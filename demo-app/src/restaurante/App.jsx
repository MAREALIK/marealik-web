import { useEffect, useMemo, useRef, useState } from "react";
import { sb, WEB_URL, WEB_KEY } from "../sb.js";
import { cargarBase, cargarEventos, calcular, pesos, EMPRESA_R } from "./datos.js";
import { ponEmpresa } from "../documentos.js";
import Recorrido from "../Recorrido.jsx";
import Ico from "../Iconos.jsx";
import Dueno from "./Dueno.jsx";
import Gerente from "./Gerente.jsx";
import Cocina from "./Cocina.jsx";
import Mesero from "./Mesero.jsx";

ponEmpresa(EMPRESA_R);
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

const ROLES = [["dueno", "Dueño", "dueno"], ["gerente", "Gerente", "check"], ["cocina", "Cocina", "cocina"], ["mesero", "Mesero", "mesero"]];

const PASOS_TOUR = [
  { sel: null, t: "Bienvenido a Kaiyō", d: "Un restaurante de ejemplo de sushi y ramen con 2 sucursales en Puebla. Los pedidos del día van entrando solos, y el inventario baja con cada platillo." },
  { sel: ".rol", t: "Cuatro puntos de vista", d: "Dueño ve todo. Gerente revisa temperaturas, pedidos y corte. Cocina recibe proveedores y registra merma. Mesero toma pedidos." },
  { sel: ".resumen-ia", t: "Tu restaurante en un párrafo", d: "El asistente te dice cuánto llevas vendido, qué se está acabando y qué necesita tu atención." },
  { sel: ".mapa-r", t: "Tus sucursales en el mapa", d: "La columna de luz crece con lo que vende cada sucursal. Toca una para entrar y ver sus mesas en 3D: gris libre, turquesa ocupada, amarillo esperando comida, rojo esperando la cuenta." },
  { sel: ".vida-real", t: "Pruébalo con tu celular", d: "Escanea el código, recibe el pedido del proveedor con una foto y mira cómo sube el inventario aquí al instante." },
  { sel: ".flotante", t: "Pregúntale lo que quieras", d: "¿Qué platillo me deja más? ¿Cuánto se perdió en merma? Contesta con los datos del restaurante." },
  { sel: ".quiero-btn", t: "¿Te gustó?", d: "Desde aquí pides un sistema así para tu restaurante. Te armamos una muestra con tu menú en 72 horas." }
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
        body: JSON.stringify({ nombre: f.nombre.trim(), empresa: f.empresa.trim() || "Sin empresa (demo)", giro: "Restaurante", whatsapp: tel, que_controlar: "Entró a la demo de restaurante (Kaiyō).", origen: "demo-restaurante" }) }).catch(() => {});
      const { error } = await sb.auth.signInAnonymously({ options: { data: { nombre: f.nombre.trim() } } });
      if (error) throw error;
      guarda("demo-nombre", f.nombre.trim()); guarda("demo-wa", tel); guarda("demo-empresa", f.empresa.trim());
    } catch (e2) { setEstado("No pudimos abrir la demo en este momento. Intenta de nuevo en unos minutos."); setEnviando(false); }
  };
  return (
    <main className="entrada">
      <form className="caja cristal" onSubmit={enviar} noValidate>
        <img className="logo" src="/img/logo-oscuro.svg" alt="MAREALIK Systems" />
        <p className="prompt mono" style={{ fontSize: 13 }}>demo en vivo · restaurante</p>
        <h1>Kaiyō Sushi &amp; Ramen</h1>
        {esEquipo && <p className="ia-leyo"><b>~&gt; modo equipo</b> Entras sin registrarte como prospecto y no te llega aviso.</p>}
        <p className="tenue">Un restaurante de ejemplo con 2 sucursales en Puebla. Mira cómo cada platillo que se vende descuenta su receta del inventario, y cómo sube cuando llega el proveedor.</p>
        <div className="campo"><label htmlFor="e-nombre">Tu nombre</label><input id="e-nombre" autoComplete="name" value={f.nombre} onChange={e => setF({ ...f, nombre: e.target.value })} aria-invalid={!!err.nombre} />{err.nombre && <span className="error">{err.nombre}</span>}</div>
        {!esEquipo && <div className="campo"><label htmlFor="e-wa">WhatsApp</label><input id="e-wa" type="tel" inputMode="tel" autoComplete="tel" placeholder="222 123 4567" value={f.whatsapp} onChange={e => setF({ ...f, whatsapp: e.target.value })} aria-invalid={!!err.whatsapp} />{err.whatsapp && <span className="error">{err.whatsapp}</span>}</div>}
        {!esEquipo && <div className="campo"><label htmlFor="e-emp">Tu restaurante o empresa (opcional)</label><input id="e-emp" autoComplete="organization" value={f.empresa} onChange={e => setF({ ...f, empresa: e.target.value })} /></div>}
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
  const [rol, setRol] = useState(lee("demo-r-rol") || "dueno");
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
        if (ok) { setRol("cocina"); guarda("demo-r-rol", "cocina"); guarda("demo-r-tour", "visto"); }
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
    Promise.all([cargarBase(), cargarEventos()]).then(([b, e]) => { if (vivo) { setBase(b); setEventos(e); if (!lee("demo-r-tour") && !codigoUnir) setTour(true); } })
      .catch(() => setError("No se pudieron cargar los datos. Recarga la página."));
    const canal = sb.channel("r-eventos").on("postgres_changes", { event: "INSERT", schema: "public", table: "r_eventos" }, (p) => {
      agrega(p.new, false);
      if (p.new.tipo === "venta" && rolRef.current === "cocina") setToast({ t: `Nueva comanda · Mesa ${p.new.datos.mesa}`, accion: false });
      if (p.new.tipo === "comanda" && p.new.datos.estado === "lista" && rolRef.current === "mesero") setToast({ t: `La mesa ${p.new.datos.mesa} está lista para llevar`, accion: false });
    }).subscribe();
    return () => { vivo = false; sb.removeChannel(canal); };
  }, [sesion?.user?.id]);

  // El reloj hace avanzar el día: entran los pedidos de ejemplo y baja el inventario
  const ultimoAviso = useRef(Date.now());
  useEffect(() => {
    const id = setInterval(() => {
      const n = new Date(); setAhora(n);
      if (!base) return;
      const nuevos = base.ventasBase.filter(v => { const t = new Date(v.hora).getTime(); return t > ultimoAviso.current && t <= n.getTime(); });
      ultimoAviso.current = n.getTime();
      if (nuevos.length && rolRef.current === "dueno") {
        const v = nuevos[nuevos.length - 1];
        const it = v.items[0], p = base.platillos.find(x => x.id === it.p);
        setNuevas(prev => new Set(prev).add("v" + v.id));
        setToast({ t: `Nuevo pedido · Mesa ${v.mesa} ${base.sucursales.find(s => s.id === v.sucursal_id).nombre}: ${it.c}× ${p.nombre}${v.items.length > 1 ? ` y ${v.items.length - 1} más` : ""} · ${pesos(v.total)}`, accion: false });
      }
    }, 15000);
    return () => clearInterval(id);
  }, [base]);

  const agrega = (e, propio) => {
    setEventos(prev => prev.some(x => x.id === e.id) ? prev : [e, ...prev]);
    setNuevas(prev => new Set(prev).add(e.id));
    if (propio) setToast({ t: textoEvento(e), accion: rolRef.current !== "dueno" });
  };
  useEffect(() => { if (!toast) return; const id = setTimeout(() => setToast(null), 6500); return () => clearTimeout(id); }, [toast]);
  const cambiaRol = (r) => { setRol(r); guarda("demo-r-rol", r); window.scrollTo({ top: 0 }); };

  const calc = useMemo(() => base ? calcular(base, eventos, ahora) : null, [base, eventos, ahora]);
  const terminaTour = () => { setTour(false); guarda("demo-r-tour", "visto"); };
  const verTour = () => { cambiaRol("dueno"); try { sessionStorage.setItem("demo-r-sec", "inicio"); } catch (e) {} setTour(true); };

  if (sesion === undefined) return <div className="carga">~&gt; conectando…</div>;
  if (!sesion) return <Entrada />;
  if (error) return <div className="carga">{error}</div>;
  if (!calc) return <div className="carga">{enlace === "uniendo" ? "~> enlazando tu celular…" : "~> abriendo Kaiyō Sushi & Ramen…"}</div>;

  const props = { base, calc, alGuardar: (e) => agrega(e, true), irDueno: () => cambiaRol("dueno") };
  return (
    <div className="app restaurante">
      <header className="barra">
        <a className="marca" href="/" aria-label="MAREALIK Systems"><img src="/img/icono.png" alt="" width="22" height="22" /></a>
        <span className="empresa">Kaiyō Sushi &amp; Ramen</span>
        <span className="chip-demo">{esEquipo ? "EQUIPO" : "DEMO"}</span>
        <Selector rol={rol} cambia={cambiaRol} />
      </header>
      {enlace === "ok" && <div className="aviso-enlace" role="status"><span>✓ Tu celular quedó enlazado como Cocina. Recibe el pedido del proveedor y mira la otra pantalla.</span><button className="borrar" onClick={() => setEnlace("")}>Cerrar</button></div>}
      {enlace === "fallo" && <div className="aviso-enlace mal" role="alert"><span>El código ya venció. Genera otro en el panel del dueño y vuelve a escanear.</span><button className="borrar" onClick={() => setEnlace("")}>Cerrar</button></div>}
      {rol === "dueno" && <Dueno {...props} nuevas={nuevas} verTour={verTour} />}
      {rol === "gerente" && <Gerente {...props} />}
      {rol === "cocina" && <Cocina {...props} />}
      {rol === "mesero" && <Mesero {...props} />}
      {tour && rol === "dueno" && <Recorrido alTerminar={terminaTour} pasos={PASOS_TOUR} />}
      {toast && (
        <div className="toast" role="status">
          <Ico n="enviar" /><span>{toast.t}</span>
          {toast.accion && rol !== "dueno" && <button className="btn chico lleno" onClick={() => { setToast(null); cambiaRol("dueno"); }}>Verlo como dueño</button>}
        </div>
      )}
    </div>
  );
}

export const textoEvento = (e) => ({
  venta: `Pedido de la mesa ${e.datos.mesa} enviado: el inventario ya bajó`,
  recepcion: "Entrega recibida: el inventario ya subió",
  merma: "Merma registrada y enviada al dueño",
  temperatura: "Temperatura registrada",
  entrada: "Entrada registrada y enviada al dueño",
  checklist: "Punto de la revisión guardado",
  conteo: "Conteo guardado",
  corte: "Corte de caja guardado",
  pedido: "Pedido al proveedor guardado",
  comanda: e.datos.estado === "preparando" ? `Cocina empezó la mesa ${e.datos.mesa}` : e.datos.estado === "lista" ? `La mesa ${e.datos.mesa} está lista para llevar` : `Mesa ${e.datos.mesa} entregada`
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
      {ROLES.map(([r, t, i]) => <button key={r} data-r={r} aria-pressed={rol === r} onClick={() => cambia(r)}><Ico n={i} className="ico" style={{ width: 16, height: 16 }} />{t}</button>)}
    </div>
  );
}
