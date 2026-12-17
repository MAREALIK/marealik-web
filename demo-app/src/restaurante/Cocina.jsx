import { useState } from "react";
import Ico from "../Iconos.jsx";
import Camara from "../Camara.jsx";
import { sb } from "../sb.js";
import { VidaReal, Quiero, AppAviso, BotonWA, Modal, registraUso } from "../Extras.jsx";
import { hora, pesos, num, cant, COCINERO, EQUIPOS } from "./datos.js";

const ETAPA = { nueva: ["Nueva", "Empezar a preparar", "preparando"], preparando: ["Preparando", "Marcar lista", "lista"], lista: ["Lista · esperando mesero", null, null] };

export async function subeFoto(blob) {
  const { data: u } = await sb.auth.getUser();
  const ruta = `${u.user.id}/${crypto.randomUUID()}.jpg`;
  const up = await sb.storage.from("capturas").upload(ruta, blob, { contentType: "image/jpeg" });
  if (up.error) throw up.error;
  return ruta;
}
export async function guardaEvento(tipo, datos, extra = {}) {
  const { data, error } = await sb.from("r_eventos").insert({ tipo, sucursal_id: 1, datos, ...extra }).select().single();
  if (error) throw error;
  return data;
}
async function aBase64(blob) {
  const img = await createImageBitmap(blob);
  const k = Math.min(1, 900 / Math.max(img.width, img.height));
  const c = document.createElement("canvas"); c.width = img.width * k; c.height = img.height * k;
  c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
  return c.toDataURL("image/jpeg", 0.75).split(",")[1];
}
const MOTIVOS = ["Se echó a perder", "Se cayó", "Corte mal hecho", "Platillo devuelto", "Caducó"];
const QUIEN = `${COCINERO.nombre} · Cocina Angelópolis`;

function Comandas({ calc, alGuardar }) {
  const [moviendo, setMoviendo] = useState(null);
  const ahora = calc.ahora.getTime();
  const avanza = async (c) => {
    setMoviendo(c.id);
    try { const ev = await guardaEvento("comanda", { venta_id: c.id, estado: ETAPA[c.estado][2], quien: COCINERO.nombre, mesa: c.mesa }); registraUso("comandas en cocina"); alGuardar(ev); }
    finally { setMoviendo(null); }
  };
  if (!calc.comandas.length) return <section className="tarjeta cristal comandas"><div className="cab"><h2>Comandas</h2><span>Angelópolis</span></div><p className="vacio">No hay pedidos en cocina. Cambia a <b>Mesero</b>, toma un pedido con indicaciones y aparece aquí al instante.</p></section>;
  return (
    <section className="tarjeta cristal comandas" aria-live="polite">
      <div className="cab"><h2>Comandas</h2><span>{calc.comandas.length} en cocina · Angelópolis</span></div>
      {calc.comandas.map(c => {
        const min = Math.max(0, Math.floor((ahora - new Date(c.hora).getTime()) / 60000));
        return <div key={c.id} className={"comanda e-" + c.estado + (c.ejemplo ? "" : " propia")}>
          <div className="comanda-cab"><strong>Mesa {c.mesa}</strong><span className="tenue">{c.mesero}{c.ejemplo ? "" : " · tú"}</span><span className={"reloj" + (min >= 15 && c.estado !== "lista" ? " tarde" : "")}>{min} min</span></div>
          <ul>{c.items.map((it, i) => <li key={i}><b>{it.c}×</b> {calc.pla[it.p].nombre}
            {(it.sin?.length || it.extras?.length || it.nota) ? <span className="mods">{(it.sin || []).map(x => <em key={x} className="mod-sin">SIN {calc.ins[x].nombre.toUpperCase()}</em>)}{(it.extras || []).map(x => <em key={x}>{x}</em>)}{it.nota && <em className="mod-nota">“{it.nota}”</em>}</span> : null}</li>)}</ul>
          <div className="comanda-pie"><span className={"etapa " + c.estado}>{ETAPA[c.estado][0]}</span>
            {!c.ejemplo && ETAPA[c.estado][1] && <button className="btn chico lleno" disabled={moviendo === c.id} onClick={() => avanza(c)}>{moviendo === c.id ? "…" : ETAPA[c.estado][1]}</button>}</div>
        </div>;
      })}
    </section>
  );
}

export default function Cocina({ base, calc, alGuardar, irDueno }) {
  const [paso, setPaso] = useState(null); // { tipo, ... }
  const [cam, setCam] = useState(null);
  const entrada = calc.evHoy.find(e => e.tipo === "entrada");
  const pend = calc.pendientes.filter(p => p.sucursal_id === 1);
  const recibidas = calc.evHoy.filter(e => e.tipo === "recepcion");
  const ultimaTemp = calc.temps.find(t => t.sucursal_id === 1 && t.propia);
  const mermasHoy = calc.mermas.filter(m => m.propia);

  const acciones = [
    { k: "entrada", t: "Registrar mi entrada", d: entrada ? `Hecho a las ${hora(entrada.creado)}` : "Selfie con hora y ubicación", ico: "selfie", hecho: !!entrada },
    { k: "recepcion", t: "Recibir entrega del proveedor", d: pend.length ? `${pend.length} ${pend.length === 1 ? "pedido por recibir" : "pedidos por recibir"} · foto de la remisión` : `Todo recibido${recibidas.length ? ` · última a las ${hora(recibidas[0].creado)}` : ""}`, ico: "camion", sig: !!entrada && pend.length > 0 },
    { k: "merma", t: "Registrar merma", d: mermasHoy.length ? `${mermasHoy.length} hoy · ${pesos(mermasHoy.reduce((s, m) => s + m.cantidad * calc.ins[m.insumo_id].costo, 0))}` : "Lo que se tiró, con foto y motivo", ico: "merma" },
    { k: "temperatura", t: "Temperatura de refrigeradores", d: ultimaTemp ? `Última: ${ultimaTemp.equipo} ${num(ultimaTemp.grados)} °C a las ${hora(ultimaTemp.creado)}` : "Foto del termómetro, como pide la norma", ico: "termometro" }
  ];

  const abre = (k) => {
    if (k === "entrada") { if (!entrada) setCam({ tipo: "entrada", titulo: "Registrar entrada", frente: true }); return; }
    if (k === "recepcion") { if (pend.length) setPaso({ tipo: "elige-pedido" }); return; }
    if (k === "merma") setPaso({ tipo: "merma", i: 9, c: "", motivo: MOTIVOS[0] });
    if (k === "temperatura") setPaso({ tipo: "temperatura", equipo: EQUIPOS[0].n, grados: "" });
  };

  const tomada = async (blob, gps) => {
    const g = gps ? { lat: gps.lat, lng: gps.lng } : {};
    if (cam.tipo === "entrada") {
      const foto = await subeFoto(blob);
      const ev = await guardaEvento("entrada", { quien: COCINERO.nombre, puesto: "Cocinero" }, { foto_path: foto, ...g });
      setCam(null); registraUso("entrada con selfie"); alGuardar(ev); return;
    }
    if (cam.tipo === "remision") {
      const foto = await subeFoto(blob);
      setCam(null);
      setPaso({ tipo: "confirma", pedido: cam.pedido, foto, g, leyendo: true, items: cam.pedido.items.map(i => ({ ...i, recibido: i.c })) });
      try {
        const nombres = cam.pedido.items.map(i => calc.ins[i.i].nombre);
        const { data } = await sb.functions.invoke("asistente", { body: { modo: "remision", imagen: await aBase64(blob), insumos: nombres } });
        const leidos = data?.remision?.items || [];
        setPaso(p => ({ ...p, leyendo: false, ia: leidos.length > 0,
          items: p.items.map((it, k) => { const l = leidos.find(x => x.indice === k && +x.cantidad > 0); return l ? { ...it, recibido: +l.cantidad, leido: true } : it; }) }));
      } catch (e) { setPaso(p => ({ ...p, leyendo: false, ia: false })); }
      return;
    }
    if (cam.tipo === "merma") {
      const foto = await subeFoto(blob);
      const ev = await guardaEvento("merma", { i: cam.datos.i, c: +cam.datos.c, motivo: cam.datos.motivo, quien: COCINERO.nombre }, { foto_path: foto, ...g });
      setCam(null); registraUso("registrar merma con foto"); alGuardar(ev); return;
    }
    if (cam.tipo === "temperatura") {
      const foto = await subeFoto(blob);
      const ev = await guardaEvento("temperatura", { equipo: cam.datos.equipo, grados: +cam.datos.grados, quien: COCINERO.nombre }, { foto_path: foto, ...g });
      setCam(null); registraUso("temperatura con foto"); alGuardar(ev);
    }
  };

  const confirmaRecepcion = async () => {
    const p = paso; setPaso({ ...p, guardando: true });
    try {
      const prov = base.proveedores.find(x => x.id === p.pedido.proveedor_id).nombre;
      const ev = await guardaEvento("recepcion", { pedido_id: p.pedido.id, proveedor: prov, quien: COCINERO.nombre, ia: !!p.ia,
        items: p.items.map(i => ({ i: i.i, c: +i.recibido, pedido: i.c, p: i.p })) }, { foto_path: p.foto, ...p.g });
      setPaso({ tipo: "listo", antes: p.items.map(i => { const inv = calc.inventario.find(x => x.sucursal_id === 1 && x.insumo.id === i.i); return { ins: calc.ins[i.i], antes: inv.stock, despues: inv.stock + +i.recibido }; }) });
      registraUso("recibir proveedor con foto"); alGuardar(ev);
    } catch (e) { setPaso({ ...p, guardando: false, error: "No se pudo guardar. Revisa tu conexión." }); }
  };

  return (
    <main className="chofer">
      <div className="col">
        <div className="perfil cristal"><span className="avatar">DM</span><div><strong>{COCINERO.nombre}</strong><p>Cocinero · Kaiyō Angelópolis · entra 10:30</p></div></div>
        <p className="prompt mono" style={{ fontSize: 13, color: "var(--gris)" }}>{!entrada ? "lo siguiente: registrar tu entrada" : pend.length ? "lo siguiente: recibir al proveedor" : "todo al día"}</p>
        <Comandas calc={calc} alGuardar={alGuardar} />
        <div className="pasos-chofer">
          {acciones.map(a => (
            <button key={a.k} className={"accion" + ((!entrada && a.k === "entrada") || a.sig ? " sig" : "") + (a.hecho ? " hecha" : "")} aria-disabled={a.hecho || (a.k === "recepcion" && !pend.length)} onClick={() => abre(a.k)}>
              <span className="ico-g"><Ico n={a.ico} /></span><span><strong>{a.t}</strong><p>{a.d}</p></span><Ico n="flecha" className="ico flecha" />
            </button>
          ))}
        </div>
        <section className="tarjeta cristal">
          <div className="cab"><h2>Lo que más se está usando hoy</h2><span>Angelópolis</span></div>
          {calc.inventario.filter(x => x.sucursal_id === 1).sort((a, b) => b.consumo * b.insumo.costo - a.consumo * a.insumo.costo).slice(0, 5).map(x => (
            <div key={x.insumo.id} className="uso-fila"><span>{x.insumo.nombre}</span><span className={"mono " + (x.seAcaba || x.bajo ? "rojo" : "")}>{cant(x.stock, x.insumo.unidad)}{x.seAcaba ? ` · se acaba ${x.seAcaba}` : ""}</span></div>
          ))}
        </section>
        {calc.evHoy.length > 0 && <button className="btn" onClick={irDueno}>Ver lo que recibió el dueño</button>}
        {window.matchMedia("(pointer: fine)").matches && <VidaReal compacto texto={{ quien: "alguien de la cocina", pasos: [["Escanea el código", " con tu celular."], ["Recibe la entrega", " con una foto de la remisión."], ["Mira el panel del dueño:", " el inventario sube al instante."]] }} />}
        <p className="nota-chofer">La cámara pide permiso la primera vez. Funciona mejor desde el celular.</p>
        <div className="pie-seccion"><Quiero /><BotonWA texto="WhatsApp" origen="demo-r-cocina" /><AppAviso /></div>
      </div>

      {paso?.tipo === "elige-pedido" && <Modal titulo="¿Qué entrega llegó?" alCerrar={() => setPaso(null)}>
        <div className="lista-pedidos">{pend.map(p => {
          const prov = base.proveedores.find(x => x.id === p.proveedor_id);
          return <button key={p.id} className="pedido-btn" onClick={() => { setPaso(null); setCam({ tipo: "remision", titulo: "Foto de la remisión", pedido: p }); }}>
            <strong>{prov.nombre}</strong><span>{p.items.map(i => `${cant(i.c, calc.ins[i.i].unidad)} ${calc.ins[i.i].nombre.toLowerCase()}`).join(" · ")}</span><span className="tenue">Pedido #{p.id} · llega a las {p.llega.slice(0, 5)}</span>
          </button>;
        })}</div>
        <p className="tenue" style={{ fontSize: 13 }}>Toma foto de la remisión o factura que trae el proveedor. La IA lee las cantidades y tú solo confirmas.</p>
      </Modal>}

      {paso?.tipo === "confirma" && <Modal titulo="Confirma lo que llegó" alCerrar={() => !paso.guardando && setPaso(null)}>
        {paso.leyendo ? <p className="leyendo">la IA está leyendo la remisión…</p>
          : <p className="ia-leyo"><b>~&gt;</b> {paso.ia ? "Leí la remisión. Revisa las cantidades y confirma." : "No encontré cantidades claras en la foto, así que usé lo que se pidió. Corrige si llegó distinto."}</p>}
        <div className="confirma-lista">{paso.items.map((it, k) => {
          const i = calc.ins[it.i];
          return <div key={it.i} className="confirma-fila"><span><strong>{i.nombre}</strong><span className="tenue">pedido: {cant(it.c, i.unidad)}{it.leido ? " · leído por IA" : ""}</span></span>
            <label className="campo-in"><span className="sr" style={{ position: "absolute", left: -9999 }}>Recibido de {i.nombre}</span>
              <input inputMode="decimal" value={it.recibido} onChange={e => setPaso(p => ({ ...p, items: p.items.map((x, j) => j === k ? { ...x, recibido: e.target.value } : x) }))} /><em>{i.unidad}</em></label></div>;
        })}</div>
        {paso.error && <p className="aviso-error" role="alert">{paso.error}</p>}
        <button className="btn lleno" onClick={confirmaRecepcion} disabled={paso.leyendo || paso.guardando}>{paso.guardando ? "Guardando…" : "Recibir y sumar al inventario"}</button>
      </Modal>}

      {paso?.tipo === "listo" && <Modal titulo="Entrega recibida" alCerrar={() => setPaso(null)}>
        <p className="ia-leyo"><b>~&gt;</b> El inventario de Angelópolis ya se actualizó y el dueño lo ve en este momento.</p>
        <div className="confirma-lista">{paso.antes.map(a => <div key={a.ins.id} className="confirma-fila"><strong>{a.ins.nombre}</strong><span className="mono">{cant(a.antes, a.ins.unidad)} → <b style={{ color: "var(--turquesa)" }}>{cant(a.despues, a.ins.unidad)}</b></span></div>)}</div>
        <div className="acciones-q"><button className="btn lleno" onClick={() => { setPaso(null); irDueno(); }}>Verlo como dueño</button><button className="btn" onClick={() => setPaso(null)}>Seguir en cocina</button></div>
      </Modal>}

      {paso?.tipo === "merma" && <Modal titulo="Registrar merma" alCerrar={() => setPaso(null)}>
        <div className="campo"><label htmlFor="m-ins">¿Qué se tiró?</label>
          <select id="m-ins" value={paso.i} onChange={e => setPaso({ ...paso, i: +e.target.value })}>{base.insumos.map(i => <option key={i.id} value={i.id}>{i.nombre} ({i.unidad})</option>)}</select></div>
        <div className="campo"><label htmlFor="m-c">Cantidad ({calc.ins[paso.i].unidad})</label><input id="m-c" inputMode="decimal" value={paso.c} onChange={e => setPaso({ ...paso, c: e.target.value })} placeholder={calc.ins[paso.i].unidad === "kg" ? "0.5" : "2"} /></div>
        <div className="filtros">{MOTIVOS.map(m => <button key={m} aria-pressed={paso.motivo === m} onClick={() => setPaso({ ...paso, motivo: m })}>{m}</button>)}</div>
        {+paso.c > 0 && <p className="tenue">Equivale a <b>{pesos(+paso.c * calc.ins[paso.i].costo)}</b>.</p>}
        <button className="btn lleno" disabled={!(+paso.c > 0)} onClick={() => { setCam({ tipo: "merma", titulo: "Foto de la merma", datos: paso }); setPaso(null); }}>Tomar foto y registrar</button>
      </Modal>}

      {paso?.tipo === "temperatura" && <Modal titulo="Temperatura" alCerrar={() => setPaso(null)}>
        <div className="filtros">{EQUIPOS.map(q => <button key={q.n} aria-pressed={paso.equipo === q.n} onClick={() => setPaso({ ...paso, equipo: q.n })}>{q.n}</button>)}</div>
        <div className="campo"><label htmlFor="t-g">Grados (°C)</label><input id="t-g" inputMode="decimal" value={paso.grados} onChange={e => setPaso({ ...paso, grados: e.target.value })} placeholder={paso.equipo === "Congelador" ? "-18" : "3"} /></div>
        {paso.grados !== "" && (() => { const q = EQUIPOS.find(x => x.n === paso.equipo), g = +paso.grados; return g > q.max || g < q.min ? <p className="aviso-error">Fuera de rango ({q.min} a {q.max} °C): se avisará al gerente y al dueño.</p> : <p className="tenue">Dentro de rango.</p>; })()}
        <button className="btn lleno" disabled={paso.grados === "" || isNaN(+paso.grados)} onClick={() => { setCam({ tipo: "temperatura", titulo: "Foto del termómetro", datos: paso }); setPaso(null); }}>Tomar foto y registrar</button>
      </Modal>}

      {cam && <Camara titulo={cam.titulo} frente={!!cam.frente} quien={QUIEN} textoEnviar={cam.tipo === "remision" ? "Leer remisión" : "Enviar al dueño"} alEnviar={tomada} alCerrar={() => setCam(null)} />}
    </main>
  );
}
