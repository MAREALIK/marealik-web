import { lazy, Suspense, useEffect, useState } from "react";
import Ico from "./Iconos.jsx";
const Mapa = lazy(() => import("./Mapa.jsx"));
import FlotaPanel from "./FlotaPanel.jsx";
import Asistente, { Pregunta } from "./Asistente.jsx";
import { hora, pesos, num, fechaCorta, urlFoto, posicion } from "./datos.js";
import { CHOFER } from "./sb.js";
import { Exportar, VidaReal, Quiero, AppAviso, BotonWA } from "./Extras.jsx";

const SECCIONES = [
  ["inicio", "Inicio"], ["personal", "Personal"], ["unidades", "Unidades"], ["gastos", "Gastos"], ["avance", "Avance"], ["asistente", "Asistente"]
];

export default function Dueno({ base, calc, cob, capturas, nuevas, verTour }) {
  const [sec, setSec] = useState(() => { try { return sessionStorage.getItem("demo-sec") || "inicio"; } catch (e) { return "inicio"; } });
  const ir = (s) => { setSec(s); try { sessionStorage.setItem("demo-sec", s); } catch (e) {} window.scrollTo({ top: 0 }); };
  const nav = SECCIONES.map(([id, t]) => (
    <button key={id} aria-current={sec === id ? "page" : undefined} onClick={() => ir(id)}><Ico n={id} />{t}</button>
  ));
  return (
    <div className="dueno">
      <nav className="lateral" aria-label="Secciones">{nav}<div className="extra-lat"><Quiero /><BotonWA texto="WhatsApp" origen="demo-lateral" /><AppAviso /><button className="ver-tour" onClick={verTour}>Ver el recorrido otra vez</button></div><p className="pie-lat">Datos de ejemplo · se reinician cada noche</p></nav>
      <main className="contenido" key={sec}>
        {sec === "inicio" && <Inicio base={base} calc={calc} cob={cob} capturas={capturas} nuevas={nuevas} ir={ir} />}
        {sec === "personal" && <Personal base={base} calc={calc} />}
        {sec === "unidades" && <Unidades calc={calc} />}
        {sec === "gastos" && <Gastos calc={calc} base={base} />}
        {sec === "avance" && <Avance base={base} calc={calc} />}
        {sec === "asistente" && <Asistente calc={calc} base={base} cob={cob} contexto="asistente" />}
        <div className="pie-seccion solo-cel"><Quiero /><BotonWA texto="WhatsApp" origen="demo-pie" /><AppAviso /><button className="ver-tour" onClick={verTour}>Ver el recorrido</button></div>
        {sec !== "asistente" && <Pregunta calc={calc} base={base} cob={cob} contexto={sec} />}
      </main>
      <nav className="inferior" aria-label="Secciones">{nav}</nav>
    </div>
  );
}

function Foto({ path, className = "mini", alt = "" }) {
  const [u, setU] = useState(null);
  useEffect(() => { let v = true; urlFoto(path).then(x => v && setU(x)); return () => { v = false; }; }, [path]);
  return u ? <img className={className} src={u} alt={alt} /> : <span className={className} />;
}

const TIPO = { entrada: ["Entrada con selfie", "selfie"], salida: ["Salida", "salida"], inicio_viaje: ["Inició viaje · Unidad 14", "ruta"], fin_viaje: ["Entrega registrada", "entrega"], ticket: ["Ticket de diesel · Unidad 14", "ticket"] };

function Feed({ capturas, oficina = [], nuevas }) {
  if (!capturas.length && !oficina.length) return <p className="vacio">Aún no hay capturas de hoy. Cambia a <b>Chofer</b> u <b>Oficina</b> arriba, registra algo y regresa: aparece aquí al instante.</p>;
  const eventos = [...capturas.map(c => ({ ...c, k: "c" })), ...oficina.map(g => ({ ...g, k: "o" }))].sort((a, b) => new Date(b.creado) - new Date(a.creado));
  return (
    <div className="feed">
      {eventos.slice(0, 8).map(c => c.k === "o" ? (
        <div key={c.id} className={"evento" + (nuevas.has(c.id) ? " nuevo" : "")}>
          {c.foto_path ? <Foto path={c.foto_path} /> : <span className="mini" style={{ display: "grid", placeItems: "center", color: "var(--cielo)" }}><Ico n="gastos" /></span>}
          <p><strong>Gasto de oficina · {c.area}</strong>Sofía Méndez · {c.concepto} · {pesos(c.monto)}{c.factura ? "" : " · sin factura"}</p>
          <time>{hora(c.creado)}</time>
        </div>
      ) : (
        <div key={c.id} className={"evento" + (nuevas.has(c.id) ? " nuevo" : "")}>
          <Foto path={c.foto_path} />
          <p><strong>{TIPO[c.tipo][0]}</strong>Luis Herrera{c.datos?.total ? ` · ${pesos(c.datos.total)}` : ""}{c.lat ? ` · ${c.lat.toFixed(3)}, ${c.lng.toFixed(3)}` : ""}</p>
          <time>{hora(c.creado)}</time>
        </div>
      ))}
    </div>
  );
}

function Escribe({ texto }) {
  const [n, setN] = useState(0);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) { setN(texto.length); return; }
    setN(0); const id = setInterval(() => setN(x => { if (x >= texto.length) { clearInterval(id); return x; } return x + 2; }), 16);
    return () => clearInterval(id);
  }, [texto]);
  const vis = texto.slice(0, n);
  return <p dangerouslySetInnerHTML={{ __html: vis.replace(/\*\*(.+?)\*\*/g, "<b>$1</b>").replace(/\*\*[^*]*$/, "") }} />;
}

function Inicio({ base, calc, cob, capturas, nuevas, ir }) {
  const u14 = calc.unidades.find(u => u.id === 14);
  const pm = calc.areas["Mantenimiento"] / calc.presup["Mantenimiento"] * 100;
  const luis = calc.entrada ? `Luis Herrera registró su entrada a las **${hora(calc.entrada.creado)}** con foto y ubicación.` : `Falta que **Luis Herrera** registre su entrada.`;
  const texto = `Buen día. Hoy llegaron **${calc.presentes} de ${calc.total}** y hay **${calc.retardos} retardos**. ${luis} Tienes **${calc.enRuta} unidades en ruta** y el mes va **${num(calc.sobrePlan, 0)}% arriba** de lo planeado. Ojo con mantenimiento: va al **${Math.round(pm)}%** del presupuesto, y la unidad 14 ya suma **${pesos(u14.repTotal)}** en reparaciones.`;
  return (
    <>
      <div className="titulo-sec"><div><h1>Buen día</h1><p>{new Date().toLocaleDateString("es-MX", { timeZone: "America/Mexico_City", weekday: "long", day: "numeric", month: "long" })}</p></div>
        <button className="btn chico" onClick={() => ir("asistente")}><Ico n="asistente" style={{ width: 16, height: 16 }} />Pregúntale</button></div>
      <div className="resumen-ia cristal"><span className="ia-ico"><Ico n="asistente" /></span><Escribe texto={texto} /></div>
      <FlotaPanel calc={calc} hoy={base.hoy} ir={ir} />
      <div className="kpis">
        <button className="kpi cristal vivo" onClick={() => ir("personal")}><p>Asistencia hoy</p><strong>{calc.presentes}<small> / {calc.total}</small></strong><span className="sub">{calc.faltas} faltas · {calc.retardos} retardos</span></button>
        <div className="kpi cristal"><p>Unidades en ruta</p><strong>{calc.enRuta}<small> / {calc.unidades.length}</small></strong><span className="sub">{calc.unidades.filter(u => u.estado === "en taller").length} en taller</span></div>
        <div className="kpi cristal"><p>Gasto · 30 días</p><strong>{pesos(calc.totalGastos / 1000)}<small>k</small></strong><span className="sub">combustible {Math.round(calc.areas["Combustible"] / calc.totalGastos * 100)}%</span></div>
        <div className="kpi cristal"><p>Avance del mes</p><strong>+{num(calc.sobrePlan, 0)}%</strong><span className="sub"><b>sobre lo planeado</b></span></div>
      </div>
      <VidaReal />
      <div className="rejilla">
        <section className="tarjeta cristal"><div className="cab"><h2>Lo que capturó tu equipo hoy</h2><span>en tiempo real</span></div><Feed capturas={calc.deHoy} oficina={calc.ofiHoy} nuevas={nuevas} /></section>
        <section className="tarjeta cristal"><div className="cab"><h2>Necesita tu atención</h2></div>
          <div>{[...(cob.vencido ? [{ c: "ambar", t: `${pesos(cob.vencido)} vencidos por cobrar`, d: `${cob.porCliente.filter(c => c.vencido > 0).length} clientes` }] : []), ...calc.alertas].map((a, i) => <p key={i} className="alerta" style={{ "--c": a.c === "rojo" ? "var(--rojo)" : a.c === "ambar" ? "var(--ambar)" : "var(--verde)" }}>{a.t}<span>{a.d}</span></p>)}</div>
        </section>
      </div>
    </>
  );
}

function Personal({ base, calc }) {
  const [filtro, setFiltro] = useState("Todos");
  const areas = ["Todos", ...new Set(base.empleados.map(e => e.area))];
  const filas = calc.filas.filter(f => filtro === "Todos" || f.area === filtro);
  const max = Math.max(...base.asisDia.map(d => d.presentes + d.faltas), 1);
  return (
    <>
      <div className="titulo-sec"><div><h1 className="prompt">¿Quién llegó hoy?</h1><p>Entrada con foto, hora y ubicación desde el celular de cada empleado.</p></div></div>
      <div className="kpis">
        <div className="kpi cristal vivo"><p>Presentes</p><strong>{calc.presentes}<small> / {calc.total}</small></strong></div>
        <div className="kpi cristal"><p>Faltas</p><strong>{calc.faltas}</strong></div>
        <div className="kpi cristal"><p>Retardos</p><strong>{calc.retardos}</strong><span className="sub">después de 8:10</span></div>
        <div className="kpi cristal"><p>Por llegar</p><strong>{calc.filas.filter(f => f.estado === "pendiente").length}</strong></div>
      </div>
      <section className="tarjeta cristal"><div className="cab"><h2>Asistencia de los últimos 30 días</h2><span>presentes por día</span></div>
        <div className="barras">{base.asisDia.map((d, i) => <i key={d.fecha} title={`${fechaCorta(d.fecha)}: ${d.presentes}`} style={{ height: `${d.presentes / max * 100}%`, animationDelay: `${i * 18}ms` }} />)}</div>
        <div className="eje"><span>{fechaCorta(base.asisDia[0]?.fecha || base.hoy)}</span><span>hoy</span></div>
      </section>
      <section className="tarjeta cristal">
        <div className="cab"><h2>Registro de hoy</h2><Exportar nombre="Asistencia de hoy" filas={filas} columnas={[{ t: "Empleado", k: "nombre", ancho: 24 }, { t: "Puesto", k: "puesto" }, { t: "Área", k: "area" }, { t: "Entrada", v: f => hora(f.entrada) }, { t: "Salida", v: f => hora(f.salida) }, { t: "Estado", v: f => f.estado === "presente" ? (f.retardo ? "Retardo" : "A tiempo") : f.estado === "falta" ? "Falta" : "Por llegar" }]} /></div>
        <div className="filtros">{areas.map(a => <button key={a} aria-pressed={filtro === a} onClick={() => setFiltro(a)}>{a}</button>)}</div>
        <div className="desplaza"><table className="tabla"><thead><tr><th>Empleado</th><th>Área</th><th>Entrada</th><th>Salida</th><th>Estado</th></tr></thead>
          <tbody>{filas.map(f => (
            <tr key={f.id} className={f.id === CHOFER.id ? "resalta" : ""}>
              <td><div className="persona"><span className="avatar">{f.captura?.foto_path ? <Foto path={f.captura.foto_path} className="" alt="" /> : f.nombre.split(" ").map(p => p[0]).slice(0, 2).join("")}</span>{f.nombre}</div></td>
              <td className="tenue">{f.area}</td><td className="mono">{hora(f.entrada)}</td><td className="mono">{hora(f.salida)}</td>
              <td><span className={"estado " + (f.estado === "presente" ? (f.retardo ? "retardo" : "presente") : f.estado)}>{f.estado === "presente" ? (f.retardo ? "Retardo" : "A tiempo") : f.estado === "falta" ? "Falta" : "Por llegar"}</span></td>
            </tr>))}</tbody></table></div>
      </section>
    </>
  );
}

function Unidades({ calc }) {
  const [sel, setSel] = useState(() => { try { const v = +sessionStorage.getItem("demo-u-sel"); sessionStorage.removeItem("demo-u-sel"); return v || 14; } catch (e) { return 14; } });
  const [, tic] = useState(0);
  useEffect(() => { const id = setInterval(() => tic(x => x + 1), 2000); return () => clearInterval(id); }, []);
  const u = calc.unidades.find(x => x.id === sel);
  const p = posicion(u);
  return (
    <>
      <div className="titulo-sec"><div><h1 className="prompt">¿Dónde están mis unidades?</h1><p>Ubicación en vivo, viajes, diesel y reparaciones de cada unidad.</p></div></div>
      <Suspense fallback={<div className="mapa" />}><Mapa unidades={calc.unidades} sel={sel} alElegir={setSel} /></Suspense>
      <div className="rejilla">
        <section className="tarjeta cristal"><div className="cab"><h2>Flotilla</h2><Exportar nombre="Flotilla" filas={calc.unidades} columnas={[{ t: "Unidad", k: "nombre" }, { t: "Modelo", k: "modelo" }, { t: "Placas", k: "placas" }, { t: "Chofer", k: "chofer", ancho: 20 }, { t: "Estado", k: "estado" }, { t: "Ruta", k: "ruta", ancho: 30 }, { t: "Rendimiento km/L", v: u => u.rend ? +u.rend.toFixed(2) : "" }, { t: "Diesel 30 días", v: u => Math.round(u.diesel30) }, { t: "Reparaciones", v: u => u.repTotal }, { t: "Costo por km", v: u => u.costoKm ? +u.costoKm.toFixed(2) : "" }]} /></div>
          <div className="lista-u">{calc.unidades.map(x => { const px = posicion(x); return (
            <button key={x.id} className="unidad" aria-pressed={sel === x.id} onClick={() => setSel(x.id)}>
              <span className="num">{String(x.id).padStart(2, "0")}</span>
              <span style={{ minWidth: 0 }}><strong>{x.nombre} · {x.chofer}</strong><p>{x.estado === "en ruta" ? x.ruta : x.estado === "entregado" ? "Entrega registrada" : x.ruta}</p>{x.estado === "en ruta" && <span className="progreso"><i style={{ width: `${Math.round(px.avance * 100)}%` }} /></span>}</span>
              <span className={"estado " + (x.estado === "en ruta" || x.estado === "entregado" ? "presente" : x.estado === "en taller" ? "retardo" : "pendiente")}>{x.estado}</span>
            </button>); })}</div>
        </section>
        <section className="tarjeta cristal detalle-u"><div className="cab"><h2>{u.nombre} · {u.modelo}</h2><span>{u.placas}</span></div>
          <p className="tenue">{u.chofer} · {u.estado === "en ruta" ? `${u.ruta} · ${p.regreso ? "regresando" : "en camino"}` : u.ruta}</p>
          <div className="datos-u">
            <div><p>Rendimiento</p><strong className={u.rend && u.rend < u.rend_meta ? "mal" : ""}>{u.rend ? num(u.rend, 2) : "—"} <small className="tenue" style={{ fontSize: 12 }}>km/L</small></strong></div>
            <div><p>Diesel · 30 días</p><strong>{pesos(u.diesel30)}</strong></div>
            <div><p>Reparaciones</p><strong className={u.repTotal > 30000 ? "mal" : ""}>{pesos(u.repTotal)}</strong></div>
            <div><p>Costo por km</p><strong>{u.costoKm ? "$" + num(u.costoKm, 2) : "—"}</strong></div>
          </div>
          {u.reparaciones.length > 0 && <div>{u.reparaciones.map(r => <p key={r.id} className="alerta" style={{ "--c": "var(--cielo)" }}>{r.concepto} · {r.taller}<span>{pesos(r.costo)} · {fechaCorta(r.fecha)}</span></p>)}</div>}
        </section>
      </div>
    </>
  );
}

const COLORES = { "Combustible": "#00D1C1", "Nómina": "#6EC1FF", "Operación": "#3E7BD6", "Mantenimiento": "#FFB547", "Marketing": "#B48CFF", "Administración": "#5D7192" };

function Gastos({ calc, base }) {
  const orden = Object.entries(calc.areas).sort((a, b) => b[1] - a[1]);
  const R = 70, C = 2 * Math.PI * R; let acc = 0;
  const tickets = calc.tickets.map(t => ({ id: t.id, fecha: t.creado, area: "Combustible", concepto: "Ticket de diesel · Unidad 14 (chofer)", monto: +t.datos?.total || 0, nuevo: true }));
  const ofi = calc.oficina.map(g => ({ id: g.id, fecha: g.fecha, area: g.area, concepto: `${g.concepto} (oficina${g.factura ? "" : ", sin factura"})`, monto: +g.monto, nuevo: true }));
  const recientes = [...ofi, ...tickets, ...base.gastos.slice(0, 12)];
  return (
    <>
      <div className="titulo-sec"><div><h1 className="prompt">¿En qué se va mi dinero?</h1><p>Últimos 30 días contra el presupuesto de cada área.</p></div></div>
      <div className="rejilla">
        <section className="tarjeta cristal"><div className="cab"><h2>Gasto por área</h2><span>{pesos(calc.totalGastos)}</span></div>
          <div className="dona">
            <svg viewBox="0 0 180 180" role="img" aria-label="Gráfica de gasto por área">
              <circle cx="90" cy="90" r={R} fill="none" stroke="rgba(255,255,255,.06)" strokeWidth="18" />
              {orden.map(([a, v]) => { const l = v / calc.totalGastos * C; const el = <circle key={a} className="seg" cx="90" cy="90" r={R} stroke={COLORES[a]} strokeDasharray={`${Math.max(l - 2, 0)} ${C}`} strokeDashoffset={-acc} transform="rotate(-90 90 90)" />; acc += l; return el; })}
              <text x="90" y="86" textAnchor="middle" fill="#fff" style={{ font: "600 20px Space Grotesk" }}>{pesos(calc.totalGastos / 1000)}k</text>
              <text x="90" y="106" textAnchor="middle" fill="#8DA2C0" style={{ font: "400 11px Inter" }}>30 días</text>
            </svg>
            <div className="leyenda">{orden.map(([a, v]) => <div key={a}><i style={{ background: COLORES[a] }} />{a}<b>{Math.round(v / calc.totalGastos * 100)}%</b></div>)}</div>
          </div>
        </section>
        <section className="tarjeta cristal"><div className="cab"><h2>Presupuesto</h2><span>mensual</span></div>
          <div className="presupuesto">{orden.map(([a, v]) => { const pct = v / calc.presup[a] * 100; return (
            <div className="fila-p" key={a}><div><span>{a}</span><b>{Math.round(pct)}%</b></div><div className="barra-p"><i className={pct > 100 ? "pasado" : ""} style={{ width: `${Math.min(pct, 100)}%` }} /></div></div>); })}</div>
        </section>
      </div>
      <section className="tarjeta cristal"><div className="cab"><h2>Últimos gastos</h2><Exportar nombre="Gastos 30 dias" filas={[...calc.oficina.map(g => ({ ...g })), ...base.gastos]} columnas={[{ t: "Fecha", k: "fecha" }, { t: "Área", k: "area" }, { t: "Concepto", k: "concepto", ancho: 26 }, { t: "Proveedor", k: "proveedor", ancho: 22 }, { t: "Monto", v: g => +g.monto }]} /></div>
        <div className="desplaza"><table className="tabla"><thead><tr><th>Fecha</th><th>Área</th><th>Concepto</th><th style={{ textAlign: "right" }}>Monto</th></tr></thead>
          <tbody>{recientes.map((g, i) => <tr key={g.id || i} className={g.nuevo ? "resalta" : ""}><td className="mono">{fechaCorta(g.fecha)}</td><td><span style={{ color: COLORES[g.area] }}>●</span> {g.area}</td><td>{g.concepto}</td><td className="mono" style={{ textAlign: "right" }}>{pesos(g.monto)}</td></tr>)}</tbody></table></div>
      </section>
    </>
  );
}

function Avance({ base, calc }) {
  const d = base.avance; const W = 600, H = 200;
  const max = Math.max(...d.map(x => Math.max(x.real, x.plan))) * 1.08;
  const pt = (v, i) => `${i / (d.length - 1) * W},${H - v / max * H}`;
  const real = d.map((x, i) => pt(x.real, i)).join(" "), plan = d.map((x, i) => pt(x.plan, i)).join(" ");
  return (
    <>
      <div className="titulo-sec"><div><h1 className="prompt">¿Mi empresa va como la planeé?</h1><p>Avance real contra lo proyectado este mes.</p></div></div>
      <section className="tarjeta cristal linea-g"><div className="cab"><h2>Avance acumulado del mes</h2><span style={{ color: "var(--turquesa)" }}>+{num(calc.sobrePlan, 0)}% sobre el plan</span></div>
        <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" role="img" aria-label="Avance real contra planeado">
          <defs><linearGradient id="gradReal" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#00D1C1" stopOpacity=".45" /><stop offset="1" stopColor="#00D1C1" stopOpacity="0" /></linearGradient></defs>
          <polygon className="area" points={`0,${H} ${real} ${W},${H}`} />
          <polyline className="plan" points={plan} /><polyline className="real" points={real} />
        </svg>
        <div className="eje"><span>{fechaCorta(d[0].fecha)}</span><span>— real &nbsp; ‒ ‒ planeado</span><span>hoy</span></div>
      </section>
      <div className="metas">{base.metas.map(m => { const pct = Math.min(m.avance / m.meta * 100, 100); const sobre = m.avance >= m.proyectado; return (
        <div className="meta cristal" key={m.id}><p className="tenue">{m.nombre}</p>
          <p className="valor">{m.unidad === "MXN" ? pesos(m.avance) : num(m.avance, m.unidad === "km/L" ? 2 : m.unidad === "%" ? 1 : 0)} <small>de {m.unidad === "MXN" ? pesos(m.meta) : num(m.meta, m.unidad === "km/L" ? 1 : 0)} {m.unidad !== "MXN" ? m.unidad : ""}</small></p>
          <div className="barra-p"><i className={sobre ? "" : "pasado"} style={{ width: `${pct}%` }} /></div>
          <p className="tenue" style={{ fontSize: 13 }}>{sobre ? "Va arriba de lo proyectado" : "Va abajo de lo proyectado"}</p></div>); })}</div>
      <section className="tarjeta cristal"><div className="cab"><h2>Hitos del mes</h2></div>
        {base.hitos.map(h => <p key={h.id} className={"hito" + (h.hecho ? " hecho" : "")}><span className="caja" />{h.nombre}<span className="tenue" style={{ marginLeft: "auto", fontSize: 12 }}>{h.fecha ? fechaCorta(h.fecha) : "pendiente"}</span></p>)}
      </section>
    </>
  );
}
