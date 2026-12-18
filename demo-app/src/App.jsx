import { useEffect, useMemo, useRef, useState } from "react";
import { sb, WEB_URL, WEB_KEY } from "./sb.js";
import { cargarBase, cargarCapturas, cargarOficina, cargarCobranza, calcularCobranza, calcular, pesos } from "./datos.js";
import Recorrido from "./Recorrido.jsx";
import Dueno from "./Dueno.jsx";
import Chofer from "./Chofer.jsx";
import Oficina from "./Oficina.jsx";
import Ico from "./Iconos.jsx";

const guarda = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };
const lee = (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } };

// Modo equipo: entrar con /demo/?equipo para probar sin registrarse como prospecto
const esEquipo = (() => {
  try {
    const q = new URLSearchParams(location.search);
    if (q.has("equipo")) localStorage.setItem("demo-equipo", "1");
    if (q.has("salir-equipo")) localStorage.removeItem("demo-equipo");
    return localStorage.getItem("demo-equipo") === "1";
  } catch (e) { return false; }
})();

// Celular que llega desde el QR: /demo/?unir=CODIGO
const codigoUnir = (() => { try { return new URLSearchParams(location.search).get("unir"); } catch (e) { return null; } })();

function Entrada({ alEntrar }) {
  const [f, setF] = useState({ nombre: esEquipo ? "Equipo MAREALIK" : "", whatsapp: "", empresa: "" });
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
      // Avisa a MAREALIK que alguien entró a la demo (no detiene la entrada si falla)
      if (!esEquipo) fetch(WEB_URL + "/rest/v1/prospectos", { method: "POST", headers: { "Content-Type": "application/json", apikey: WEB_KEY, Prefer: "return=minimal" },
        body: JSON.stringify({ nombre: f.nombre.trim(), empresa: f.empresa.trim() || "Sin empresa (demo)", whatsapp: tel, que_controlar: "Entró a la demo de Transportes del Valle.", origen: "demo" }) }).catch(() => {});
      const { error } = await sb.auth.signInAnonymously({ options: { data: { nombre: f.nombre.trim() } } });
      if (error) throw error;
      guarda("demo-nombre", f.nombre.trim()); guarda("demo-wa", tel); guarda("demo-empresa", f.empresa.trim());
      alEntrar();
    } catch (e2) {
      setEstado("No pudimos abrir la demo en este momento. Intenta de nuevo en unos minutos.");
      setEnviando(false);
    }
  };
  return (
    <main className="entrada">
      <form className="caja cristal" onSubmit={enviar} noValidate>
        <img className="logo" src="/img/logo-oscuro.svg" alt="MAREALIK Systems" />
        <p className="prompt mono" style={{ fontSize: 13 }}>demo en vivo</p>
        <h1>Transportes del Valle</h1>
        {esEquipo && <p className="ia-leyo"><b>~&gt; modo equipo</b> Entras sin registrarte como prospecto y no te llega aviso.</p>}
        <p className="tenue">Una empresa de ejemplo con 50 empleados y 14 unidades. Úsala como dueño y como chofer: lo que captures en el celular del chofer aparece al instante en el panel del dueño.</p>
        <div className="campo"><label htmlFor="e-nombre">Tu nombre</label><input id="e-nombre" autoComplete="name" value={f.nombre} onChange={e => setF({ ...f, nombre: e.target.value })} aria-invalid={!!err.nombre} />{err.nombre && <span className="error">{err.nombre}</span>}</div>
        {!esEquipo && <div className="campo"><label htmlFor="e-wa">WhatsApp</label><input id="e-wa" type="tel" inputMode="tel" autoComplete="tel" placeholder="222 123 4567" value={f.whatsapp} onChange={e => setF({ ...f, whatsapp: e.target.value })} aria-invalid={!!err.whatsapp} />{err.whatsapp && <span className="error">{err.whatsapp}</span>}</div>}
        {!esEquipo && <div className="campo"><label htmlFor="e-emp">Tu empresa (opcional)</label><input id="e-emp" autoComplete="organization" value={f.empresa} onChange={e => setF({ ...f, empresa: e.target.value })} /></div>}
        <button className="btn lleno" type="submit" disabled={enviando}>{enviando ? "Abriendo la demo…" : "Entrar a la demo"}</button>
        {estado && <p className="aviso-error" role="alert">{estado}</p>}
        <p className="tenue" style={{ fontSize: 12 }}>Todos los datos son de ejemplo. Al entrar aceptas nuestro <a href="/aviso-de-privacidad.html">aviso de privacidad</a>.</p>
      </form>
    </main>
  );
}

export default function App() {
  const [sesion, setSesion] = useState(undefined);
  const [base, setBase] = useState(null);
  const [capturas, setCapturas] = useState([]);
  const [oficina, setOficina] = useState([]);
  const [error, setError] = useState("");
  const [rol, setRol] = useState(lee("demo-rol") || "dueno");
  const [toast, setToast] = useState(null);
  const [nuevas, setNuevas] = useState(new Set());
  const rolRef = useRef(rol); rolRef.current = rol;

  const [enlace, setEnlace] = useState(codigoUnir ? "uniendo" : "");
  const [tour, setTour] = useState(false);
  const [cobBruto, setCobBruto] = useState(null);

  useEffect(() => {
    (async () => {
      let { data } = await sb.auth.getSession();
      if (codigoUnir) {
        // El celular entra directo como chofer, enlazado al panel de quien escaneó
        if (!data.session) { const r = await sb.auth.signInAnonymously({ options: { data: { nombre: "Celular enlazado" } } }); data = { session: r.data?.session }; }
        const { data: ok } = await sb.rpc("unir_grupo", { p_codigo: codigoUnir });
        setEnlace(ok ? "ok" : "fallo");
        if (ok) { setRol("chofer"); guarda("demo-rol", "chofer"); guarda("demo-tour", "visto"); }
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
    Promise.all([cargarBase(), cargarCapturas(), cargarOficina(), cargarCobranza()]).then(([b, c, o, k]) => { if (vivo) { setBase(b); setCapturas(c); setOficina(o); setCobBruto(k); if (!lee("demo-tour") && !codigoUnir) setTour(true); } })
      .catch(() => setError("No se pudieron cargar los datos. Recarga la página."));
    const canal = sb.channel("capturas").on("postgres_changes", { event: "INSERT", schema: "public", table: "capturas" },
      (p) => agrega(p.new, false))
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "gastos_oficina" }, (p) => agregaGasto(p.new, false))
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "pagos_visita" }, (p) => agregaPago(p.new, false))
      .on("postgres_changes", { event: "DELETE", schema: "public", table: "gastos_oficina" }, (p) => setOficina(prev => prev.filter(x => x.id !== p.old.id)))
      .subscribe();
    return () => { vivo = false; sb.removeChannel(canal); };
  }, [sesion?.user?.id]);

  const agrega = (c, propia) => {
    setCapturas(prev => prev.some(x => x.id === c.id) ? prev : [c, ...prev]);
    setNuevas(prev => new Set(prev).add(c.id));
    if (propia) setToast({ t: textoCaptura(c), accion: rolRef.current === "chofer" });
  };

  const agregaPago = (pg, propio) => {
    setCobBruto(prev => prev && !prev.pagos.some(x => x.id === pg.id) ? { ...prev, pagos: [pg, ...prev.pagos] } : prev);
    if (propio) setToast({ t: `Pago de ${pesos(pg.monto)} registrado; el saldo ya bajó`, accion: true });
  };
  const agregaGasto = (g, propio) => {
    setOficina(prev => prev.some(x => x.id === g.id) ? prev : [g, ...prev]);
    setNuevas(prev => new Set(prev).add(g.id));
    if (propio) setToast({ t: `Gasto de ${pesos(g.monto)} guardado y enviado al dueño`, accion: true });
  };

  useEffect(() => { if (!toast) return; const id = setTimeout(() => setToast(null), 6000); return () => clearTimeout(id); }, [toast]);
  const cambiaRol = (r) => { setRol(r); guarda("demo-rol", r); window.scrollTo({ top: 0 }); };

  const calc = useMemo(() => base ? calcular(base, capturas, oficina) : null, [base, capturas, oficina]);
  const cob = useMemo(() => base && cobBruto ? calcularCobranza(cobBruto, base.hoy) : null, [base, cobBruto]);
  const terminaTour = () => { setTour(false); guarda("demo-tour", "visto"); };
  const verTour = () => { setRol("dueno"); guarda("demo-rol", "dueno"); try { sessionStorage.setItem("demo-sec", "inicio"); } catch (e) {} setTour(true); };

  if (sesion === undefined) return <div className="carga">~&gt; conectando…</div>;
  if (!sesion) return <Entrada alEntrar={() => {}} />;
  if (error) return <div className="carga">{error}</div>;
  if (!calc || !cob) return <div className="carga">{enlace === "uniendo" ? "~> enlazando tu celular…" : "~> cargando Transportes del Valle…"}</div>;

  return (
    <div className="app">
      <header className="barra">
        <a className="marca" href="/" aria-label="MAREALIK Systems"><img src="/img/icono.png" alt="" width="22" height="22" /></a>
        <span className="empresa">Transportes del Valle</span>
        <span className="chip-demo">{esEquipo ? "EQUIPO" : "DEMO"}</span>
        <Selector rol={rol} cambia={cambiaRol} />
      </header>
      {enlace === "ok" && <div className="aviso-enlace" role="status"><span>✓ Tu celular quedó enlazado con tu panel. Registra tu entrada y mira la otra pantalla.</span><button className="borrar" onClick={() => setEnlace("")}>Cerrar</button></div>}
      {enlace === "fallo" && <div className="aviso-enlace mal" role="alert"><span>El código ya venció. Genera otro en el panel del dueño y vuelve a escanear.</span><button className="borrar" onClick={() => setEnlace("")}>Cerrar</button></div>}
      {rol === "dueno" && <Dueno base={base} calc={calc} cob={cob} capturas={capturas} nuevas={nuevas} verTour={verTour} />}
      {rol === "oficina" && <Oficina base={base} calc={calc} cob={cob} alGuardar={(g) => agregaGasto(g, true)} alBorrar={(id) => setOficina(prev => prev.filter(x => x.id !== id))} alPagar={(pg) => agregaPago(pg, true)} />}
      {rol === "chofer" && <Chofer calc={calc} alCapturar={(c) => agrega(c, true)} irDueno={() => cambiaRol("dueno")} />}
      {tour && rol === "dueno" && <Recorrido alTerminar={terminaTour} />}
      {toast && (
        <div className="toast" role="status">
          <Ico n="enviar" /><span>{toast.t}</span>
          {toast.accion && rol !== "dueno" && <button className="btn chico lleno" onClick={() => { setToast(null); cambiaRol("dueno"); }}>Verlo como dueño</button>}
        </div>
      )}
    </div>
  );
}

export const textoCaptura = (c) => ({
  entrada: "Entrada registrada y enviada al dueño",
  salida: "Salida registrada y enviada al dueño",
  inicio_viaje: "Viaje iniciado: la unidad 14 ya aparece en el mapa",
  fin_viaje: "Entrega registrada y enviada al dueño",
  ticket: "Ticket de diesel enviado al dueño"
})[c.tipo];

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
      <button data-r="dueno" aria-pressed={rol === "dueno"} onClick={() => cambia("dueno")}><Ico n="dueno" className="ico" style={{ width: 16, height: 16 }} />Dueño</button>
      <button data-r="oficina" aria-pressed={rol === "oficina"} onClick={() => cambia("oficina")}><Ico n="gastos" className="ico" style={{ width: 16, height: 16 }} />Oficina</button>
      <button data-r="chofer" aria-pressed={rol === "chofer"} onClick={() => cambia("chofer")}><Ico n="chofer" className="ico" style={{ width: 16, height: 16 }} />Chofer</button>
    </div>
  );
}
