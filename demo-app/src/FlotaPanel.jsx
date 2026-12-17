import { Component, lazy, Suspense, useEffect, useState } from "react";
import { estadoUnidad, dondeVa, conteo, SEM } from "./flota.js";
import { hora, pesos } from "./datos.js";
const Flota3D = lazy(() => import("./Flota3D.jsx"));
const Mapa = lazy(() => import("./Mapa.jsx"));

class Respaldo extends Component {
  constructor(p) { super(p); this.state = { fallo: false }; }
  static getDerivedStateFromError() { return { fallo: true }; }
  componentDidCatch() { this.props.alFallar?.(); }
  render() { return this.state.fallo ? null : this.props.children; }
}
const soporta3D = (() => { try { const c = document.createElement("canvas"); return !!(c.getContext("webgl2") || c.getContext("webgl")); } catch (e) { return false; } })();
const FILTROS = ["ok", "retraso", "detenida", "taller", "patio", "entregado"];
const DIA = 20000;
const dia = (t) => new Intl.DateTimeFormat("en-CA", { timeZone: "America/Mexico_City" }).format(new Date(t)); // repetir el día en 20 s

export default function FlotaPanel({ calc, hoy, ir }) {
  const [modo, setModo] = useState(() => { try { return localStorage.getItem("demo-t-vista") || (soporta3D ? "3d" : "plano"); } catch (e) { return "3d"; } });
  const cambia = (m) => { setModo(m); try { localStorage.setItem("demo-t-vista", m); } catch (e) {} };
  const [sel, setSel] = useState(null);
  const [filtro, setFiltro] = useState("todas");
  const [reloj, setReloj] = useState(null);

  const desde = new Date(hoy + "T05:00:00-06:00").getTime(), hasta = new Date(hoy + "T23:30:00-06:00").getTime();
  const repetir = () => {
    if (reloj) { setReloj(null); return; }
    setSel(null); setFiltro("todas");
    const t0 = performance.now();
    setReloj({ T: desde, replay: true, t0 });
  };
  useEffect(() => {
    if (!reloj) return;
    const id = setInterval(() => {
      const a = (performance.now() - reloj.t0) / DIA;
      if (a >= 1) { setReloj(null); return; }
      setReloj(r => r && { ...r, T: desde + a * (hasta - desde) });
    }, 80);
    return () => clearInterval(id);
  }, [reloj?.t0]);

  const T = reloj?.T ?? Date.now();
  const c = conteo(calc.unidades, T, !!reloj);
  const u = calc.unidades.find(x => x.id === sel);
  const alertas = calc.unidades.map(x => ({ x, e: estadoUnidad(x, T, !!reloj) })).filter(({ e }) => ["detenida", "retraso", "taller"].includes(e.sem))
    .sort((a, b) => ["detenida", "retraso", "taller"].indexOf(a.e.sem) - ["detenida", "retraso", "taller"].indexOf(b.e.sem));
  const elige = (id) => { setSel(s => s === id ? null : id); if (id) setFiltro("todas"); };

  return (
    <section className="tarjeta cristal flota">
      <div className="cab"><h2>Tu flotilla ahora</h2>
        <div className="vista-tabs" role="group" aria-label="Vista del mapa">{soporta3D && <button aria-pressed={modo === "3d"} onClick={() => cambia("3d")}>Mapa 3D</button>}<button aria-pressed={modo === "plano"} onClick={() => cambia("plano")}>Mapa plano</button></div>
      </div>
      <div className="filtros-flota" role="group" aria-label="Filtrar unidades">
        <button aria-pressed={filtro === "todas"} onClick={() => setFiltro("todas")}>Todas · {c.todas}</button>
        {FILTROS.filter(k => c[k] > 0).map(k => <button key={k} aria-pressed={filtro === k} onClick={() => { setFiltro(filtro === k ? "todas" : k); setSel(null); }}><i style={{ background: SEM[k].css }} />{SEM[k].t} · {c[k]}</button>)}
      </div>
      <div className="flota-caja">
        {modo === "3d" && soporta3D
          ? <Respaldo alFallar={() => cambia("plano")}><Suspense fallback={<div className="flota3d cargando-3d">~&gt; armando el mapa…</div>}><Flota3D unidades={calc.unidades} sel={sel} alElegir={elige} filtro={filtro} reloj={reloj} alFallar={() => cambia("plano")} /></Suspense></Respaldo>
          : <Suspense fallback={<div className="mapa" />}><Mapa unidades={calc.unidades} sel={sel} alElegir={elige} /></Suspense>}
        {modo === "3d" && <button className={"repetir" + (reloj ? " activo" : "")} onClick={repetir}>{reloj ? <>■ <b className="mono">{new Date(T).toLocaleTimeString("es-MX", { timeZone: "America/Mexico_City", hour: "2-digit", minute: "2-digit" })}</b> Detener</> : "▶ Repetir el día"}</button>}
        {u && <Ficha u={u} T={T} replay={!!reloj} alCerrar={() => setSel(null)} ir={ir} />}
      </div>
      {alertas.length > 0 && <div className="alertas-flota">
        {alertas.map(({ x, e }) => (
          <button key={x.id} onClick={() => elige(x.id)} style={{ "--c": SEM[e.sem].css }} aria-pressed={sel === x.id}>
            <b>U-{String(x.id).padStart(2, "0")} · {e.sem === "taller" ? "en taller" : e.sem === "detenida" ? "detenida" : "con retraso"}</b>
            <span>{e.sem === "taller" ? x.nota : e.sem === "detenida" ? `${x.nota} · cerca de ${dondeVa(x, e.f).cerca}` : `${x.ruta} · ${x.nota}`}</span>
          </button>))}
      </div>}
    </section>
  );
}

function Ficha({ u, T, replay, alCerrar, ir }) {
  const e = estadoUnidad(u, T, replay), d = dondeVa(u, e.f), s = SEM[e.sem];
  const verDetalle = () => { try { sessionStorage.setItem("demo-u-sel", String(u.id)); } catch (er) {} ir("unidades"); };
  const enRuta = ["ok", "retraso", "detenida"].includes(e.sem);
  return (
    <div className="ficha-u" role="dialog" aria-label={`Unidad ${u.id}`}>
      <div className="ficha-cab">
        <span className="num" style={{ "--c": s.css }}>{String(u.id).padStart(2, "0")}</span>
        <div><strong>{u.nombre} · {u.modelo}</strong><p>{u.chofer} · {u.placas}</p></div>
        <button className="cerrar" onClick={alCerrar} aria-label="Cerrar">×</button>
      </div>
      <p className="estado-f" style={{ "--c": s.css }}>{e.sem === "ok" ? (e.regreso ? "Regresando a Puebla" : "En ruta · a tiempo") : e.sem === "retraso" ? "En ruta · con retraso" : e.sem === "detenida" ? "Detenida" : e.sem === "taller" ? "En taller" : e.sem === "patio" ? "En patio" : "Entregó la carga"}</p>
      {enRuta && <>
        <p className="ruta-f">{u.ruta}</p>
        <div className="avance-f"><i style={{ width: `${Math.round(e.f * 100)}%`, background: s.css }} /></div>
        <div className="datos-f">
          <div><p>Avance</p><strong>{Math.round(e.f * 100)}%</strong></div>
          <div><p>Va por</p><strong>{d.km < 25 ? d.cerca : `cerca de ${d.cerca}`}</strong></div>
          <div><p>Salió</p><strong className="mono">{hora(u.salida)}</strong></div>
          <div><p>{e.regreso ? "Entregó" : "Llega"}</p><strong className="mono">{e.llegada ? (dia(e.llegada) !== dia(T) ? "mañana " : "") + hora(new Date(e.llegada).toISOString()) : "sin estimado"}</strong></div>
        </div>
      </>}
      {e.sem === "entregado" && <p className="ruta-f">{u.ruta}</p>}
      <div className="datos-f">
        <div><p>Carga</p><strong>{u.carga || "—"}</strong></div>
        <div><p>Cliente</p><strong>{u.cliente || "—"}</strong></div>
      </div>
      {u.nota && <p className="nota-f" style={{ "--c": s.css }}>{u.nota}{e.sem === "taller" && u.reparaciones?.[0] ? ` · ${u.reparaciones[0].taller}, ${pesos(u.reparaciones[0].costo)}` : ""}</p>}
      <button className="btn chico" onClick={verDetalle}>Ver diesel y reparaciones</button>
    </div>
  );
}
