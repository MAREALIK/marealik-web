import { useEffect, useState } from "react";
import Ico from "../Iconos.jsx";
import { Chat, Cajon } from "../Asistente.jsx";
import { urlFoto } from "../datos.js";
import { Exportar, VidaReal, Quiero, AppAviso, BotonWA, Modal } from "../Extras.jsx";
import { hora, pesos, num, cant, COCINERO } from "./datos.js";
import { preguntasR } from "./preguntas.js";
import MapaPanel from "./MapaPanel.jsx";

const SECCIONES = [["inicio", "Inicio", "inicio"], ["inventario", "Inventario", "inventario"], ["menu", "Menú", "menu"], ["sucursales", "Sucursales", "sucursal"], ["personal", "Personal", "personal"], ["asistente", "Asistente", "asistente"]];
const NOMBRES = Object.fromEntries(SECCIONES.map(([a, b]) => [a, b]));
const VR = { quien: "alguien de la cocina", pasos: [["Escanea el código", " con la cámara de tu celular."], ["Recibe el pedido del proveedor", " con una foto de la remisión, o registra una merma."], ["Mira esta pantalla:", " el inventario sube o baja al instante, con tu foto y la hora."]] };
const SALUDO = "Hola. Soy el asistente de **Kaiyō Sushi & Ramen**. Conozco las ventas, el inventario, las recetas y al personal de las dos sucursales. Pregúntame lo que quieras o elige una pregunta.";

export default function Dueno({ base, calc, nuevas, verTour }) {
  const [sec, setSec] = useState(() => { try { return sessionStorage.getItem("demo-r-sec") || "inicio"; } catch (e) { return "inicio"; } });
  const ir = (s) => { setSec(s); try { sessionStorage.setItem("demo-r-sec", s); } catch (e) {} window.scrollTo({ top: 0 }); };
  const nav = SECCIONES.map(([id, t, i]) => <button key={id} aria-current={sec === id ? "page" : undefined} onClick={() => ir(id)}><Ico n={i} />{t}</button>);
  return (
    <div className="dueno">
      <nav className="lateral" aria-label="Secciones">{nav}<div className="extra-lat"><Quiero /><BotonWA texto="WhatsApp" origen="demo-r-lateral" /><AppAviso /><button className="ver-tour" onClick={verTour}>Ver el recorrido otra vez</button></div><p className="pie-lat">Datos de ejemplo · se reinician cada noche</p></nav>
      <main className="contenido" key={sec}>
        {sec === "inicio" && <Inicio base={base} calc={calc} nuevas={nuevas} ir={ir} />}
        {sec === "inventario" && <Inventario base={base} calc={calc} />}
        {sec === "menu" && <Menu base={base} calc={calc} />}
        {sec === "sucursales" && <Sucursales base={base} calc={calc} />}
        {sec === "personal" && <Personal calc={calc} />}
        {sec === "asistente" && <Chat preps={preguntasR(calc, base, "asistente")} saludo={SALUDO} contexto="asistente" etiqueta="Asistente" demo="restaurante" />}
        <div className="pie-seccion solo-cel"><Quiero /><BotonWA texto="WhatsApp" origen="demo-r-pie" /><AppAviso /><button className="ver-tour" onClick={verTour}>Ver el recorrido</button></div>
        {sec !== "asistente" && <Cajon etiqueta={NOMBRES[sec]}><Chat preps={preguntasR(calc, base, sec)} saludo={SALUDO} contexto={sec} etiqueta={NOMBRES[sec]} demo="restaurante" compacto /></Cajon>}
      </main>
      <nav className="inferior" aria-label="Secciones">{nav}</nav>
    </div>
  );
}

export function Foto({ path, className = "mini", alt = "" }) {
  const [u, setU] = useState(null);
  useEffect(() => { let v = true; urlFoto(path).then(x => v && setU(x)); return () => { v = false; }; }, [path]);
  return u ? <img className={className} src={u} alt={alt} /> : <span className={className} />;
}

function Escribe({ texto }) {
  const [n, setN] = useState(0);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) { setN(texto.length); return; }
    setN(0); const id = setInterval(() => setN(x => { if (x >= texto.length) { clearInterval(id); return x; } return x + 2; }), 16);
    return () => clearInterval(id);
  }, [texto.slice(0, 40)]);
  const vis = texto.slice(0, Math.max(n, 0));
  return <p dangerouslySetInnerHTML={{ __html: vis.replace(/\*\*(.+?)\*\*/g, "<b>$1</b>").replace(/\*\*[^*]*$/, "") }} />;
}

const FiltroSuc = ({ suc, setSuc, todas = true }) => (
  <div className="filtros">{[...(todas ? [[0, "Ambas"]] : []), [1, "Angelópolis"], [2, "Juárez"]].map(([v, t]) => <button key={v} aria-pressed={suc === v} onClick={() => setSuc(v)}>{t}</button>)}</div>
);

function Inicio({ base, calc, nuevas, ir }) {
  const [suc, setSuc] = useState(0);
  const sel = suc ? [calc.S[suc]] : Object.values(calc.S);
  const ventas = sel.reduce((s, x) => s + x.ventas, 0), tickets = sel.reduce((s, x) => s + x.tickets, 0);
  const costo = sel.reduce((s, x) => s + x.costoVendido, 0), merma = sel.reduce((s, x) => s + x.mermaPesos, 0);
  const porHora = Array(24).fill(0); sel.forEach(x => x.porHora.forEach((v, h) => { porHora[h] += v; }));
  const rec = calc.evHoy.find(e => e.tipo === "recepcion");
  const acaba = calc.inventario.filter(x => x.seAcaba && (!suc || x.sucursal_id === suc)).sort((a, b) => a.seAcaba < b.seAcaba ? -1 : 1)[0];
  const h = calc.minAhora / 60;
  const saludo = h < 12 ? "Buen día" : h < 19 ? "Buenas tardes" : "Buenas noches";
  const texto = !calc.abierto && !tickets
    ? `${saludo}. Las sucursales abren a las **11:00**. Ayer vendieron **${pesos(base.ventasDia.slice(-2).reduce((s, d) => s + +d.ventas, 0))}** entre las dos. Hoy hay **${calc.pendientes.length} pedidos de proveedor** por recibir y el costo de alimentos de la semana va en **31%**, arriba de la meta de 30%.`
    : `${saludo}. Llevas **${pesos(ventas)}** en **${tickets} cuentas**${suc ? "" : `: Angelópolis ${pesos(calc.S[1].ventas)} y Juárez ${pesos(calc.S[2].ventas)}`}. El costo de alimentos va en **${num(ventas ? costo / ventas * 100 : 0, 1)}%**.${acaba ? ` Ojo: el **${acaba.insumo.nombre.toLowerCase()}** se acaba a las **${acaba.seAcaba}** en ${calc.S[acaba.sucursal_id].nombre}${calc.pendientes.some(p => p.sucursal_id === acaba.sucursal_id && p.items.some(i => i.i === acaba.insumo.id)) ? " y el pedido del proveedor todavía no se recibe" : ""}.` : ""}${rec ? ` ${rec.datos.quien || COCINERO.nombre} recibió a las **${hora(rec.creado)}** la entrega de ${rec.datos.proveedor}.` : ""} Hoy van **${pesos(merma)}** en merma.`;
  const maxH = Math.max(...porHora.slice(11, 24), 1);
  return (
    <>
      <div className="titulo-sec"><div><h1>{saludo}</h1><p>{new Date().toLocaleDateString("es-MX", { timeZone: "America/Mexico_City", weekday: "long", day: "numeric", month: "long" })} · {calc.abierto ? <span className="en-vivo">abierto · en vivo</span> : "cerrado"}</p></div>
        <button className="btn chico" onClick={() => ir("asistente")}><Ico n="asistente" style={{ width: 16, height: 16 }} />Pregúntale</button></div>
      <FiltroSuc suc={suc} setSuc={setSuc} />
      <div className="resumen-ia cristal"><span className="ia-ico"><Ico n="asistente" /></span><Escribe texto={texto} /></div>
      <MapaPanel base={base} calc={calc} />
      <div className="kpis">
        <div className="kpi cristal vivo"><p>Ventas de hoy</p><strong>{pesos(ventas)}</strong><span className="sub">{tickets} cuentas</span></div>
        <div className="kpi cristal"><p>Ticket promedio</p><strong>{pesos(tickets ? ventas / tickets : 0)}</strong><span className="sub">por mesa</span></div>
        <button className="kpi cristal" onClick={() => ir("menu")}><p>Costo de alimentos</p><strong>{num(ventas ? costo / ventas * 100 : 0, 1)}<small>%</small></strong><span className="sub">meta: <b>30%</b></span></button>
        <button className="kpi cristal" onClick={() => ir("inventario")}><p>Merma de hoy</p><strong>{pesos(merma)}</strong><span className="sub">{calc.mermas.filter(m => !suc || m.sucursal_id === suc).length} registros con foto</span></button>
      </div>
      <VidaReal texto={VR} />
      <div className="rejilla">
        <section className="tarjeta cristal"><div className="cab"><h2>En vivo</h2><span>pedidos, entregas y cocina</span></div>
          <Feed calc={calc} nuevas={nuevas} suc={suc} />
        </section>
        <section className="tarjeta cristal"><div className="cab"><h2>Necesita tu atención</h2></div>
          <div>{calc.alertas.filter(a => !suc || a.t.includes(calc.S[suc].nombre) || a.d.includes(calc.S[suc].nombre)).slice(0, 7).map((a, i) => <p key={i} className="alerta" style={{ "--c": a.c === "rojo" ? "var(--rojo)" : a.c === "ambar" ? "var(--ambar)" : "var(--cielo)" }}>{a.t}<span>{a.d}</span></p>)}</div>
        </section>
      </div>
      <section className="tarjeta cristal"><div className="cab"><h2>Ventas por hora</h2><span>{suc ? calc.S[suc].nombre : "ambas sucursales"}</span></div>
        <div className="barras-h">{porHora.slice(11, 24).map((v, i) => <div key={i} title={`${11 + i}:00 · ${pesos(v)}`}><i style={{ height: `${v / maxH * 100}%` }} className={11 + i === Math.floor(h) ? "ahora" : ""} /><span>{11 + i}</span></div>)}</div>
      </section>
    </>
  );
}

function Feed({ calc, nuevas, suc }) {
  const items = calc.feed.filter(f => !suc || (f.v?.sucursal_id ?? f.m?.sucursal_id ?? f.e?.sucursal_id) === suc).slice(0, 9);
  if (!items.length) return <p className="vacio">Aún no hay movimientos hoy. Cambia a <b>Mesero</b> o <b>Cocina</b> arriba, registra algo y regresa: aparece aquí al instante.</p>;
  return (
    <div className="feed">
      {items.map(f => {
        if (f.k === "venta") {
          const v = f.v, p = calc.pla[v.items[0].p];
          return <div key={f.id} className={"evento" + (nuevas.has(f.id) || nuevas.has(v.id) ? " nuevo" : "")}>
            <span className="mini ico-ev venta"><Ico n="mesero" /></span>
            <p><strong>Mesa {v.mesa} · {calc.S[v.sucursal_id].nombre}{v.propia ? " · tú" : ""}</strong>{v.items.map(i => `${i.c}× ${calc.pla[i.p].nombre.replace(/\s*\(.*\)/, "")}${i.sin?.length ? ` (sin ${i.sin.map(x => calc.ins[x].nombre.toLowerCase()).join(", ")})` : ""}`).join(", ")} · {pesos(v.total)}</p><time>{hora(v.hora)}</time></div>;
        }
        if (f.k === "merma") {
          const m = f.m, i = calc.ins[m.insumo_id];
          return <div key={f.id} className={"evento" + (nuevas.has(m.id) ? " nuevo" : "")}>
            {m.foto_path ? <Foto path={m.foto_path} /> : <span className="mini ico-ev merma"><Ico n="merma" /></span>}
            <p><strong>Merma · {i.nombre}</strong>{m.quien} · {cant(m.cantidad, i.unidad)} · {m.motivo} · {pesos(m.cantidad * i.costo)}</p><time>{hora(m.creado)}</time></div>;
        }
        const e = f.e, d = e.datos;
        const t = { recepcion: [`Entrega recibida · ${d.proveedor}`, `${d.quien} · ${(d.items || []).map(x => `+${cant(x.c, calc.ins[x.i].unidad)} ${calc.ins[x.i].nombre.toLowerCase()}`).join(", ")}`],
          temperatura: [`Temperatura · ${d.equipo}`, `${d.quien} · ${num(d.grados)} °C`], entrada: ["Entrada con selfie", `${d.quien} · ${d.puesto || "Cocina"}`],
          checklist: [`Revisión de ${d.lista}`, `${d.quien} · ${d.punto}`], conteo: ["Conteo de inventario", `${d.quien} · ${d.n} insumos · diferencia ${pesos(d.dif)}`],
          corte: ["Corte de caja", `${d.quien} · diferencia ${pesos(d.dif)}`], pedido: [`Pedido a ${d.proveedor}`, `${d.quien} · ${pesos(d.total)}`],
          comanda: [`Mesa ${d.mesa} lista en cocina`, `${d.quien}${(() => { const c = calc.ventas.find(v => v.id === d.venta_id); return c ? ` · en ${Math.max(1, Math.round((new Date(e.creado) - new Date(c.hora)) / 60000))} min` : ""; })()}`] }[e.tipo];
        return <div key={f.id} className={"evento" + (nuevas.has(e.id) ? " nuevo" : "")}>
          {e.foto_path ? <Foto path={e.foto_path} /> : <span className="mini ico-ev"><Ico n="check" /></span>}
          <p><strong>{t[0]}</strong>{t[1]}</p><time>{hora(e.creado)}</time></div>;
      })}
    </div>
  );
}

function Inventario({ base, calc }) {
  const [suc, setSuc] = useState(1);
  const [cat, setCat] = useState("Todos");
  const cats = ["Todos", ...new Set(base.insumos.map(i => i.categoria))];
  const filas = calc.inventario.filter(x => x.sucursal_id === suc && (cat === "Todos" || x.insumo.categoria === cat))
    .sort((a, b) => (b.agotado - a.agotado) || (!!b.seAcaba - !!a.seAcaba) || (b.bajo - a.bajo) || b.valor - a.valor);
  const valor = calc.inventario.filter(x => x.sucursal_id === suc).reduce((s, x) => s + x.valor, 0);
  const pend = calc.pendientes.filter(p => p.sucursal_id === suc);
  const conteo = calc.conteo.filter(c => c.sucursal_id === suc);
  return (
    <>
      <div className="titulo-sec"><div><h1 className="prompt">¿Qué hay en la cocina?</h1><p>Cada platillo vendido descuenta su receta. Cada entrega del proveedor suma. Todo en tiempo real.</p></div></div>
      <FiltroSuc suc={suc} setSuc={setSuc} todas={false} />
      <div className="kpis">
        <div className="kpi cristal vivo"><p>Valor del inventario</p><strong>{pesos(valor)}</strong><span className="sub">{calc.S[suc].nombre}</span></div>
        <div className="kpi cristal"><p>Bajo el mínimo</p><strong>{calc.inventario.filter(x => x.sucursal_id === suc && x.bajo).length}</strong><span className="sub">insumos</span></div>
        <div className="kpi cristal"><p>Se usó hoy</p><strong>{pesos(calc.S[suc].costoVendido)}</strong><span className="sub">en platillos vendidos</span></div>
        <div className="kpi cristal"><p>Faltante de anoche</p><strong>{pesos(-conteo.filter(c => c.pesos < 0).reduce((s, c) => s + c.pesos, 0))}</strong><span className="sub">conteo vs. sistema</span></div>
      </div>
      <section className="tarjeta cristal">
        <div className="cab"><h2>Inventario en vivo</h2><Exportar nombre={`Inventario ${calc.S[suc].nombre}`} filas={filas} columnas={[{ t: "Insumo", v: x => x.insumo.nombre, ancho: 24 }, { t: "Unidad", v: x => x.insumo.unidad }, { t: "Al abrir", v: x => +x.inicio.toFixed(2) }, { t: "Entradas", v: x => +x.entradas.toFixed(2) }, { t: "Usado en platillos", v: x => +x.consumo.toFixed(2) }, { t: "Merma", v: x => +x.merma.toFixed(2) }, { t: "Existencia", v: x => +x.stock.toFixed(2) }, { t: "Mínimo", v: x => x.insumo.minimo }, { t: "Valor", v: x => Math.round(x.valor) }]} /></div>
        <div className="filtros">{cats.map(c => <button key={c} aria-pressed={cat === c} onClick={() => setCat(c)}>{c}</button>)}</div>
        <div className="desplaza"><table className="tabla inv"><thead><tr><th>Insumo</th><th>Existencia</th><th></th><th>Usado hoy</th><th>Entradas</th><th>Pronóstico</th></tr></thead>
          <tbody>{filas.map(x => {
            const ref = Math.max(x.inicio + x.entradas, x.insumo.minimo * 2, 0.01);
            return <tr key={x.insumo.id} className={x.agotado || x.seAcaba ? "fila-roja" : x.bajo ? "fila-ambar" : ""}>
              <td><strong>{x.insumo.nombre}</strong><span className="tenue sub-c">{x.insumo.categoria}</span></td>
              <td className="mono">{cant(x.stock, x.insumo.unidad)}</td>
              <td style={{ minWidth: 110 }}><span className="nivel"><i style={{ width: `${Math.min(100, x.stock / ref * 100)}%` }} /><b style={{ left: `${Math.min(100, x.insumo.minimo / ref * 100)}%` }} title="Mínimo" /></span></td>
              <td className="mono tenue">−{cant(x.consumo + x.merma, x.insumo.unidad)}</td>
              <td className="mono">{x.entradas ? <span style={{ color: "var(--turquesa)" }}>+{cant(x.entradas, x.insumo.unidad)}</span> : <span className="tenue">—</span>}</td>
              <td>{x.agotado ? <span className="estado falta">Agotado</span> : x.seAcaba ? <span className="estado falta">Se acaba {x.seAcaba}</span> : x.bajo ? <span className="estado retardo">Bajo mínimo</span> : <span className="estado presente">Alcanza</span>}</td>
            </tr>;
          })}</tbody></table></div>
      </section>
      <div className="rejilla">
        <section className="tarjeta cristal"><div className="cab"><h2>Pedidos por recibir</h2><span>{pend.length}</span></div>
          {pend.length ? pend.map(p => <div key={p.id} className="pedido-r"><strong>{base.proveedores.find(x => x.id === p.proveedor_id).nombre}</strong><span className="tenue">Llega a las {p.llega.slice(0, 5)} · {p.items.map(i => `${cant(i.c, calc.ins[i.i].unidad)} ${calc.ins[i.i].nombre.toLowerCase()}`).join(", ")}</span></div>)
            : <p className="vacio">Todo lo pedido ya se recibió.</p>}
          <p className="tenue" style={{ fontSize: 13 }}>Desde <b>Cocina</b> se recibe con una foto de la remisión y el inventario sube solo.</p>
        </section>
        <section className="tarjeta cristal"><div className="cab"><h2>Conteo de anoche</h2><span>lo que debía haber vs. lo contado</span></div>
          <table className="tabla"><thead><tr><th>Insumo</th><th>Sistema</th><th>Contado</th><th>Diferencia</th></tr></thead>
            <tbody>{conteo.map(c => <tr key={c.insumo_id}><td>{c.insumo.nombre}</td><td className="mono">{num(c.teorico, 2)}</td><td className="mono">{num(c.contado, 2)}</td><td className="mono" style={{ color: c.pesos < -100 ? "var(--rojo)" : "var(--gris)" }}>{c.dif ? `${num(c.dif, 2)} · ${pesos(c.pesos)}` : "—"}</td></tr>)}</tbody></table>
        </section>
      </div>
    </>
  );
}

const CUAD = { estrella: ["Estrellas", "Se venden mucho y dejan mucho: cuídalas", "var(--turquesa)"], caballo: ["Caballos de batalla", "Se venden mucho, dejan poco: revisa receta o precio", "var(--cielo)"], enigma: ["Joyas escondidas", "Dejan mucho pero se venden poco: promuévelas", "var(--ambar)"], perro: ["Por revisar", "Se venden poco y dejan poco: cámbialos o quítalos", "var(--rojo)"] };

function Menu({ base, calc }) {
  const [ver, setVer] = useState(null);
  const m = calc.menu;
  const maxV = Math.max(...m.map(p => p.mes)) * 1.08, minPct = Math.min(...m.map(p => p.margenPct)) - 3, maxPct = Math.max(...m.map(p => p.margenPct)) + 3;
  const popMedia = m.reduce((s, p) => s + p.mes, 0) / m.length, margenMedio = m.reduce((s, p) => s + p.margenPct, 0) / m.length;
  const W = 640, H = 380, P = 44;
  const x = v => P + v / maxV * (W - P - 16), y = v => H - P - (v - minPct) / (maxPct - minPct) * (H - P - 16);
  return (
    <>
      <div className="titulo-sec"><div><h1 className="prompt">¿Qué platillo te deja más?</h1><p>Costo real de cada receta contra su precio y lo que se vendió en el mes.</p></div></div>
      <section className="tarjeta cristal"><div className="cab"><h2>Rentabilidad del menú</h2><span>toca un punto para ver su receta</span></div>
        <div className="grafica-menu">
          <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Platillos según lo vendido y su margen">
            <line x1={x(popMedia)} x2={x(popMedia)} y1={16} y2={H - P} className="media" /><line x1={P} x2={W - 16} y1={y(margenMedio)} y2={y(margenMedio)} className="media" />
            <text x={W - 20} y={30} textAnchor="end" className="cuad">Estrellas</text><text x={P + 6} y={30} className="cuad">Joyas escondidas</text>
            <text x={W - 20} y={H - P - 10} textAnchor="end" className="cuad">Caballos de batalla</text><text x={P + 6} y={H - P - 10} className="cuad">Por revisar</text>
            <text x={(W + P) / 2} y={H - 10} textAnchor="middle" className="eje-t">vendidos en el mes →</text>
            <text x={14} y={(H - P) / 2} transform={`rotate(-90 14 ${(H - P) / 2})`} textAnchor="middle" className="eje-t">margen % →</text>
            {m.map(p => <g key={p.id} className="punto" onClick={() => setVer(p)} tabIndex={0} role="button" aria-label={`${p.nombre}: ${p.mes} vendidos, margen ${num(p.margenPct, 0)}%`} onKeyDown={e => e.key === "Enter" && setVer(p)}>
              <circle cx={x(p.mes)} cy={y(p.margenPct)} r={7} fill={CUAD[p.cuadrante][2]} />
              <text x={x(p.mes) + 10} y={y(p.margenPct) + 4}>{p.nombre.replace(/\s*\(.*\)/, "").replace("Roll ", "").replace("Ramen ", "R. ")}</text>
            </g>)}
          </svg>
        </div>
        <div className="leyenda-cuad">{Object.entries(CUAD).map(([k, [t, d, c]]) => <p key={k}><i style={{ background: c }} /><b>{t}</b> {d}</p>)}</div>
      </section>
      <section className="tarjeta cristal"><div className="cab"><h2>Costo por platillo</h2><Exportar nombre="Rentabilidad del menu" filas={m} columnas={[{ t: "Platillo", k: "nombre", ancho: 26 }, { t: "Categoría", k: "categoria" }, { t: "Precio", k: "precio" }, { t: "Costo receta", v: p => +p.costo.toFixed(2) }, { t: "Margen", v: p => +p.margen.toFixed(2) }, { t: "Margen %", v: p => +p.margenPct.toFixed(1) }, { t: "Vendidos mes", k: "mes" }, { t: "Vendidos hoy", k: "hoy" }]} /></div>
        <div className="desplaza"><table className="tabla"><thead><tr><th>Platillo</th><th>Precio</th><th>Costo</th><th>Margen</th><th>Hoy</th><th>Mes</th></tr></thead>
          <tbody>{[...m].sort((a, b) => b.margen * b.mes - a.margen * a.mes).map(p => <tr key={p.id} onClick={() => setVer(p)} style={{ cursor: "pointer" }}><td><span className="punto-c" style={{ background: CUAD[p.cuadrante][2] }} />{p.nombre}</td><td className="mono">{pesos(p.precio)}</td><td className="mono tenue">{pesos(p.costo)}</td><td className="mono">{num(p.margenPct, 0)}%</td><td className="mono">{p.hoy}</td><td className="mono">{p.mes}</td></tr>)}</tbody></table></div>
      </section>
      {ver && <Modal titulo={ver.nombre} alCerrar={() => setVer(null)}>
        <p className="tenue">{CUAD[ver.cuadrante][0]} · {CUAD[ver.cuadrante][1]}</p>
        <table className="tabla"><thead><tr><th>Insumo</th><th>Cantidad</th><th>Costo</th></tr></thead>
          <tbody>{base.receta[ver.id].map(r => { const i = calc.ins[r.insumo_id]; return <tr key={r.insumo_id}><td>{i.nombre}</td><td className="mono">{cant(r.cantidad, i.unidad)}</td><td className="mono">{pesos(r.cantidad * i.costo)}</td></tr>; })}</tbody></table>
        <p>Costo de la receta <b>{pesos(ver.costo)}</b> · precio {pesos(ver.precio)} · te deja <b style={{ color: "var(--turquesa)" }}>{pesos(ver.margen)}</b> por platillo.</p>
      </Modal>}
    </>
  );
}

function Sucursales({ base, calc }) {
  const dias = base.ventasDia;
  const fechas = [...new Set(dias.map(d => d.fecha))];
  const serie = s => fechas.map(f => +(dias.find(d => d.fecha === f && d.sucursal_id === s)?.ventas || 0));
  const a = serie(1), b = serie(2), max = Math.max(...a, ...b) * 1.1;
  const W = 640, H = 200, X = i => 10 + i / (fechas.length - 1) * (W - 20), Y = v => H - 20 - v / max * (H - 30);
  const linea = s => s.map((v, i) => `${i ? "L" : "M"}${X(i).toFixed(1)},${Y(v).toFixed(1)}`).join(" ");
  return (
    <>
      <div className="titulo-sec"><div><h1 className="prompt">¿Cómo van tus sucursales?</h1><p>Las dos sucursales lado a lado, con los mismos números.</p></div></div>
      <div className="comparar">{Object.values(calc.S).map(s => {
        const asis = calc.asistencia.filter(e => e.sucursal_id === s.id);
        const mes = dias.filter(d => d.sucursal_id === s.id);
        return <section key={s.id} className="tarjeta cristal">
          <div className="cab"><h2>{s.nombre}</h2><span>{s.tickets} cuentas hoy</span></div>
          <div className="mini-kpis">
            <p><span>Ventas hoy</span><b>{pesos(s.ventas)}</b></p>
            <p><span>Ticket promedio</span><b>{pesos(s.tickets ? s.ventas / s.tickets : 0)}</b></p>
            <p><span>Costo de alimentos</span><b>{num(s.ventas ? s.costoVendido / s.ventas * 100 : 0, 1)}%</b></p>
            <p><span>Merma hoy</span><b>{pesos(s.mermaPesos)}</b></p>
            <p><span>Personal presente</span><b>{asis.filter(e => e.llegada).length} / {asis.length}</b></p>
            <p><span>Ventas 30 días</span><b>{pesos(mes.reduce((x, d) => x + +d.ventas, 0))}</b></p>
          </div>
        </section>;
      })}</div>
      <section className="tarjeta cristal"><div className="cab"><h2>Ventas de los últimos 30 días</h2><span><i className="lg a" />Angelópolis <i className="lg b" />Juárez</span></div>
        <svg viewBox={`0 0 ${W} ${H}`} className="linea-r" role="img" aria-label="Ventas diarias por sucursal">
          <path d={linea(a)} className="la" /><path d={linea(b)} className="lb" />
        </svg>
        <div className="eje"><span>hace 30 días</span><span>ayer</span></div>
      </section>
    </>
  );
}

function Personal({ calc }) {
  const [suc, setSuc] = useState(0);
  const filas = calc.asistencia.filter(e => !suc || e.sucursal_id === suc);
  const et = { presente: "A tiempo", retardo: "Retardo", falta: "Falta", "sin registro": "Sin registro", "por llegar": "Por llegar" };
  const cl = { presente: "presente", retardo: "retardo", falta: "falta", "sin registro": "falta", "por llegar": "pendiente" };
  return (
    <>
      <div className="titulo-sec"><div><h1 className="prompt">¿Quién llegó hoy?</h1><p>Entrada con selfie, hora y ubicación desde el celular de cada empleado.</p></div></div>
      <FiltroSuc suc={suc} setSuc={setSuc} />
      <div className="kpis">
        <div className="kpi cristal vivo"><p>Presentes</p><strong>{filas.filter(f => f.llegada).length}<small> / {filas.length}</small></strong></div>
        <div className="kpi cristal"><p>Retardos</p><strong>{filas.filter(f => f.estado === "retardo").length}</strong></div>
        <div className="kpi cristal"><p>Faltas</p><strong>{filas.filter(f => f.estado === "falta").length}</strong></div>
        <div className="kpi cristal"><p>Por llegar</p><strong>{filas.filter(f => f.estado === "por llegar" || f.estado === "sin registro").length}</strong></div>
      </div>
      <section className="tarjeta cristal"><div className="cab"><h2>Registro de hoy</h2><Exportar nombre="Asistencia de hoy" filas={filas} columnas={[{ t: "Empleado", k: "nombre", ancho: 22 }, { t: "Puesto", k: "puesto" }, { t: "Sucursal", v: f => calc.S[f.sucursal_id].nombre }, { t: "Entra", v: f => f.entra.slice(0, 5) }, { t: "Llegó", v: f => hora(f.llegada) }, { t: "Estado", v: f => et[f.estado] }]} /></div>
        <div className="desplaza"><table className="tabla"><thead><tr><th>Empleado</th><th>Sucursal</th><th>Entra</th><th>Llegó</th><th>Estado</th></tr></thead>
          <tbody>{filas.map(f => <tr key={f.id} className={f.id === COCINERO.id ? "resalta" : ""}>
            <td><div className="persona"><span className="avatar">{f.nombre.split(" ").map(p => p[0]).slice(0, 2).join("")}</span><span>{f.nombre}<span className="tenue sub-c">{f.puesto}</span></span></div></td>
            <td className="tenue">{calc.S[f.sucursal_id].nombre}</td><td className="mono">{f.entra.slice(0, 5)}</td><td className="mono">{hora(f.llegada)}</td>
            <td><span className={"estado " + cl[f.estado]}>{et[f.estado]}</span></td></tr>)}</tbody></table></div>
      </section>
    </>
  );
}
