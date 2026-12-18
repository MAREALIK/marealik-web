import { Component, lazy, Suspense, useEffect, useMemo, useState } from "react";
import { SUCURSALES_MAPA, COLOR_MESA, momento, mesasDe } from "./mesas.js";
import { hora, pesos, textoItem } from "./datos.js";
const Local3D = lazy(() => import("./Local3D.jsx"));

class Respaldo extends Component {
  constructor(p) { super(p); this.state = { fallo: false }; }
  static getDerivedStateFromError() { return { fallo: true }; }
  componentDidCatch() { this.props.alFallar?.(); }
  render() { return this.state.fallo ? null : this.props.children; }
}
const soporta3D = (() => { try { const c = document.createElement("canvas"); return !!(c.getContext("webgl2") || c.getContext("webgl")); } catch (e) { return false; } })();

export default function MapaPanel({ base, calc }) {
  const [modo, setModo] = useState(() => { try { return localStorage.getItem("demo-r-vista") || (soporta3D ? "3d" : "plano"); } catch (e) { return "3d"; } });
  const cambia = (m) => { setModo(m); try { localStorage.setItem("demo-r-vista", m); } catch (e) {} };
  const [abierto, setAbierto] = useState(null);
  const [mesa, setMesa] = useState(null);
  const [filtro, setFiltro] = useState("todas");
  const [aviso, setAviso] = useState("");
  const [pico, setPico] = useState(false);
  const [tic, setTic] = useState(0);
  useEffect(() => { const id = setInterval(() => setTic(x => x + 1), 5000); return () => clearInterval(id); }, []);
  const mom = momento(base.hoy, pico);
  const datos = useMemo(() => ({ 1: mesasDe(base, calc, 1, mom.T), 2: mesasDe(base, calc, 2, mom.T) }), [calc, tic, pico]);
  const abrir = (id) => {
    const s = SUCURSALES_MAPA.find(x => x.id === id);
    if (s?.proxima) { setAviso(`${s.nombre}: ${s.proxima.toLowerCase()}. Cuando abra aparece aquí con sus mesas.`); setTimeout(() => setAviso(""), 3500); return; }
    setMesa(null); setFiltro("todas"); setAbierto(id);
  };
  const d = abierto ? datos[abierto] : null;
  const s = SUCURSALES_MAPA.find(x => x.id === abierto);
  const m = d && mesa ? d.mesas[mesa - 1] : null;
  const cuenta = d ? Object.fromEntries(Object.keys(COLOR_MESA).map(k => [k, d.mesas.filter(x => x.estado === k).length])) : null;

  return (
    <section className="tarjeta cristal mapa-r">
      <div className="cab">
        {abierto ? <button className="volver" onClick={() => { setAbierto(null); setMesa(null); }}>← Todas las sucursales</button> : <h2>Tus sucursales ahora</h2>}
        <div className="vista-tabs" role="group" aria-label="Vista">{soporta3D && <button aria-pressed={modo === "3d"} onClick={() => cambia("3d")}>3D</button>}<button aria-pressed={modo === "plano"} onClick={() => cambia("plano")}>Plano</button></div>
      </div>
      {mom.muestra && <p className="nota-muestra">{mom.temprano ? "Todavía es temprano y casi no hay mesas ocupadas: te mostramos cómo se ve a las 3:00 p.m., en hora pico." : "El restaurante está cerrado ahorita: te mostramos cómo se veía hoy a las 3:00 p.m., en hora pico."}</p>}
      {abierto && d && <>
        <div className="kpis-local">
          <div><p>Sucursal</p><strong>{s.nombre}</strong></div>
          <div><p>Ventas de hoy</p><strong>{pesos(d.ventasHoy)}</strong></div>
          <div><p>Mesas ocupadas</p><strong>{d.ocupadas}<small> / 18</small></strong></div>
          <div><p>Cocina</p><strong>{d.enCocina}<small> preparando · {d.listas} lista{d.listas === 1 ? "" : "s"}</small></strong></div>
          <div><p>Tiempo de cocina</p><strong>{Math.round(d.prom)}<small> min promedio</small></strong></div>
        </div>
        <div className="filtros-flota" role="group" aria-label="Filtrar mesas">
          <button aria-pressed={filtro === "todas"} onClick={() => setFiltro("todas")}>Todas · 18</button>
          {Object.entries(COLOR_MESA).map(([k, c]) => <button key={k} aria-pressed={filtro === k} onClick={() => { setFiltro(filtro === k ? "todas" : k); setMesa(null); }}><i style={{ background: c.css }} />{c.t} · {cuenta[k]}</button>)}
        </div>
      </>}
      <div className="flota-caja">
        {modo === "3d" && soporta3D
          ? <Respaldo alFallar={() => cambia("plano")}><Suspense fallback={<div className="local3d cargando-3d">~&gt; armando el mapa…</div>}><Local3D datos={datos} abierto={abierto} alAbrir={abrir} alSalir={() => { setAbierto(null); setMesa(null); setFiltro("todas"); }} mesaSel={mesa} alMesa={(n) => setMesa(x => x === n ? null : n)} filtro={filtro} alFallar={() => cambia("plano")} /></Suspense></Respaldo>
          : <Plano datos={datos} abierto={abierto} abrir={abrir} mesa={mesa} setMesa={setMesa} filtro={filtro} />}
        {aviso && <p className="aviso-3d">{aviso}</p>}
        {modo === "3d" && !mom.muestra && <button className={"repetir" + (pico ? " activo" : "")} onClick={() => setPico(x => !x)}>{pico ? "■ Hora pico 3:00 p.m. · volver a ahora" : "▶ Ver la hora pico"}</button>}
        {m && <FichaMesa m={m} calc={calc} alCerrar={() => setMesa(null)} />}
      </div>
      {!abierto && <div className="comparativo">
        {SUCURSALES_MAPA.map(x => { const k = datos[x.id]; return (
          <button key={x.id} onClick={() => abrir(x.id)} className={x.proxima ? "proxima" : ""}>
            <b>{x.nombre}</b><span className="tenue">{x.zona}</span>
            {x.proxima ? <span className="tenue">{x.proxima}</span> : <span className="cifras">
              <span><small>Ventas</small>{pesos(k.ventasHoy)}</span><span><small>Mesas</small>{k.ocupadas}/18</span><span><small>Cocina</small>{Math.round(k.prom)} min</span>
              {k.atencion > 0 && <span className="atn"><small>Atender</small>{k.atencion} mesa{k.atencion > 1 ? "s" : ""}</span>}
            </span>}
          </button>); })}
      </div>}
    </section>
  );
}

function FichaMesa({ m, calc, alCerrar }) {
  const c = COLOR_MESA[m.estado];
  return (
    <div className="ficha-u" role="dialog" aria-label={`Mesa ${m.n}`}>
      <div className="ficha-cab">
        <span className="num" style={{ "--c": c.css }}>{m.n}</span>
        <div><strong>Mesa {m.n}</strong><p>{m.estado === "libre" ? "Lista para recibir clientes" : `${m.personas} personas · ${m.venta.mesero}`}</p></div>
        <button className="cerrar" onClick={alCerrar} aria-label="Cerrar">×</button>
      </div>
      <p className="estado-f" style={{ "--c": c.css }}>{c.t}</p>
      {m.estado !== "libre" && <>
        <p className="nota-f" style={{ "--c": c.css }}>{m.detalle}</p>
        <div className="datos-f"><div><p>Pidieron a las</p><strong className="mono">{hora(m.desde)}</strong></div><div><p>Cuenta</p><strong>{pesos(m.venta.total)}</strong></div></div>
        <ul className="pedido-mesa">{m.venta.items.map((it, i) => <li key={i}>{textoItem(calc.ins, calc.pla, it)}</li>)}</ul>
        {m.venta.propia && <p className="tenue" style={{ fontSize: 12 }}>Este pedido lo tomaste tú como mesero.</p>}
      </>}
    </div>
  );
}

/* Respaldo sin 3D: sucursales y mesas como cuadros de color */
function Plano({ datos, abierto, abrir, mesa, setMesa, filtro }) {
  if (!abierto) return <div className="plano-r">{SUCURSALES_MAPA.filter(s => !s.proxima).map(s => <button key={s.id} className="suc-plano" onClick={() => abrir(s.id)}><b>{s.nombre}</b><span>{datos[s.id].ocupadas}/18 mesas ocupadas · toca para entrar</span></button>)}</div>;
  return <div className="plano-r mesas">{datos[abierto].mesas.map(m => <button key={m.n} aria-pressed={mesa === m.n} onClick={() => setMesa(mesa === m.n ? null : m.n)} style={{ "--c": COLOR_MESA[m.estado].css, opacity: filtro !== "todas" && filtro !== m.estado ? 0.25 : 1 }}><b>M{m.n}</b><span>{COLOR_MESA[m.estado].t}</span></button>)}</div>;
}
