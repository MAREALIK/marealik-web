import { useState } from "react";
import Ico from "../Iconos.jsx";
import { Quiero, AppAviso, BotonWA, Modal, registraUso } from "../Extras.jsx";
import { pesos, cant, descuento, MESERA, EXTRAS, textoItem } from "./datos.js";
import { guardaEvento } from "./Cocina.jsx";

const ESTADO = { nueva: ["En cola", "pendiente"], preparando: ["Preparando", "retardo"], lista: ["Lista para llevar", "presente"] };
const minDesde = (t, ahora) => Math.max(0, Math.floor((ahora - new Date(t).getTime()) / 60000));

export default function Mesero({ base, calc, alGuardar, irDueno }) {
  const cats = [...new Set(base.platillos.map(p => p.categoria))];
  const [cat, setCat] = useState(cats[3] || cats[0]);
  const [mesa, setMesa] = useState(7);
  const [lineas, setLineas] = useState([]); // { k, p, c, sin, extras, nota }
  const [editar, setEditar] = useState(null);
  const [enviando, setEnviando] = useState(false);
  const [ultimo, setUltimo] = useState(null);
  const [err, setErr] = useState("");
  const total = lineas.reduce((s, l) => s + calc.pla[l.p].precio * l.c, 0);
  const deMesa = (p) => lineas.filter(l => l.p === p).reduce((s, l) => s + l.c, 0);
  const agotado = (pid) => (base.receta[pid] || []).some(r => (calc.inventario.find(x => x.sucursal_id === 1 && x.insumo.id === r.insumo_id)?.stock || 0) < r.cantidad);
  const simple = (l) => !l.sin.length && !l.extras.length && !l.nota;
  const sumaRapido = (p) => setLineas(ls => { const i = ls.findIndex(l => l.p === p && simple(l)); if (i >= 0) return ls.map((l, j) => j === i ? { ...l, c: l.c + 1 } : l); return [...ls, { k: crypto.randomUUID(), p, c: 1, sin: [], extras: [], nota: "" }]; });
  const quita = (k) => setLineas(ls => ls.flatMap(l => l.k !== k ? [l] : l.c > 1 ? [{ ...l, c: l.c - 1 }] : []));

  const enviar = async () => {
    setEnviando(true); setErr("");
    try {
      const items = lineas.map(({ p, c, sin, extras, nota }) => ({ p, c, ...(sin.length ? { sin } : {}), ...(extras.length ? { extras } : {}), ...(nota ? { nota } : {}) }));
      const ev = await guardaEvento("venta", { mesa, mesero: MESERA.nombre, items, total });
      setUltimo({ mesa, total, baja: descuento(base, items).slice(0, 6), quitados: items.flatMap(it => (it.sin || []).map(i => calc.ins[i].nombre)) });
      setLineas([]); registraUso("tomar pedido con indicaciones"); alGuardar(ev);
    } catch (e) { setErr("No se pudo enviar el pedido. Revisa tu conexión."); }
    setEnviando(false);
  };
  const entregar = async (c) => { const ev = await guardaEvento("comanda", { venta_id: c.id, estado: "entregada", quien: MESERA.nombre, mesa: c.mesa }); alGuardar(ev); };

  const mias = calc.comandas.filter(c => !c.ejemplo);
  const ahora = calc.ahora.getTime();

  return (
    <main className="mesero">
      <div className="col-m">
        <div className="perfil cristal"><span className="avatar">PM</span><div><strong>{MESERA.nombre}</strong><p>Mesera · Kaiyō Angelópolis</p></div>
          <label className="mesa-sel">Mesa<select value={mesa} onChange={e => setMesa(+e.target.value)}>{Array.from({ length: 18 }, (_, i) => <option key={i} value={i + 1}>{i + 1}</option>)}</select></label></div>

        {mias.length > 0 && <section className="tarjeta cristal"><div className="cab"><h2>Mis mesas en cocina</h2><span>se actualiza solo</span></div>
          {mias.map(c => <div key={c.id} className={"mi-comanda e-" + c.estado}>
            <span><strong>Mesa {c.mesa}</strong><span className="tenue">{c.items.map(it => `${it.c}× ${calc.pla[it.p].nombre.replace(/\s*\(.*\)/, "")}`).join(", ")}</span></span>
            <span className={"estado " + ESTADO[c.estado][1]}>{ESTADO[c.estado][0]} · {minDesde(c.desde, ahora)} min</span>
            {c.estado === "lista" && <button className="btn chico lleno" onClick={() => entregar(c)}>Entregada</button>}
          </div>)}
        </section>}

        <div className="filtros cats">{cats.map(c => <button key={c} aria-pressed={cat === c} onClick={() => setCat(c)}>{c}</button>)}</div>
        <div className="platillos">{base.platillos.filter(p => p.categoria === cat).map(p => {
          const n = deMesa(p.id), sin = agotado(p.id);
          return <div key={p.id} className={"platillo cristal" + (n ? " en" : "") + (sin ? " sin" : "")}>
            <button className="nombre-p" onClick={() => !sin && setEditar({ p: p.id, c: 1, sin: [], extras: [], nota: "" })} disabled={sin}>
              <strong>{p.nombre}</strong><span className="mono">{pesos(p.precio)}</span>{sin ? <em>Se acabó un ingrediente</em> : <span className="personaliza">Con indicaciones</span>}
            </button>
            <div className="contador">{n > 0 && <b>{n}</b>}<button onClick={() => sumaRapido(p.id)} disabled={sin} aria-label={`Agregar ${p.nombre}`}><Ico n="mas" /></button></div>
          </div>;
        })}</div>

        {ultimo && <section className="tarjeta cristal impacto"><div className="cab"><h2>Mesa {ultimo.mesa} enviada a cocina · {pesos(ultimo.total)}</h2></div>
          <p className="tenue">Se descontó del inventario en este momento{ultimo.quitados.length ? ` (sin ${[...new Set(ultimo.quitados)].join(", ").toLowerCase()}, que no se descontó)` : ""}:</p>
          {ultimo.baja.map(b => <div key={b.insumo.id} className="uso-fila"><span>{b.insumo.nombre}</span><span className="mono rojo">−{cant(b.c, b.insumo.unidad)}</span></div>)}
          <button className="btn" onClick={irDueno}>Ver el inventario como dueño</button>
        </section>}
        <div className="pie-seccion"><Quiero /><BotonWA texto="WhatsApp" origen="demo-r-mesero" /><AppAviso /></div>
      </div>

      <div className={"carrito cristal" + (lineas.length ? " lleno" : "")}>
        <div className="lineas">
          <strong>Mesa {mesa}</strong>
          {lineas.length ? lineas.map(l => <span key={l.k} className="linea-c"><button onClick={() => quita(l.k)} aria-label={`Quitar uno de ${calc.pla[l.p].nombre}`}>−</button>{textoItem(calc.ins, calc.pla, l)}</span>)
            : <span className="tenue">Toca un platillo para agregar indicaciones, o + para agregarlo tal cual</span>}
        </div>
        {err && <p className="aviso-error">{err}</p>}
        <button className="btn lleno" disabled={!lineas.length || enviando} onClick={enviar}>{enviando ? "Enviando…" : `Enviar a cocina · ${pesos(total)}`}</button>
      </div>

      {editar && <Modal titulo={calc.pla[editar.p].nombre} alCerrar={() => setEditar(null)}>
        <p className="tenue">Lo que pida el cliente le llega tal cual a la cocina.</p>
        <p className="etq-mod">Quitar ingrediente</p>
        <div className="filtros">{(base.receta[editar.p] || []).map(r => { const on = editar.sin.includes(r.insumo_id); return <button key={r.insumo_id} aria-pressed={on} onClick={() => setEditar(e => ({ ...e, sin: on ? e.sin.filter(x => x !== r.insumo_id) : [...e.sin, r.insumo_id] }))}>Sin {calc.ins[r.insumo_id].nombre.toLowerCase()}</button>; })}</div>
        <p className="etq-mod">Indicaciones</p>
        <div className="filtros">{EXTRAS.map(x => { const on = editar.extras.includes(x); return <button key={x} aria-pressed={on} onClick={() => setEditar(e => ({ ...e, extras: on ? e.extras.filter(y => y !== x) : [...e.extras, x] }))}>{x}</button>; })}</div>
        <div className="campo"><label htmlFor="nota-p">Nota para cocina</label><input id="nota-p" maxLength={80} value={editar.nota} onChange={e => setEditar({ ...editar, nota: e.target.value })} placeholder="Ej. cortar en 10 piezas, es para niño" /></div>
        <div className="confirma-fila"><span><strong>Cantidad</strong></span>
          <div className="contador"><button onClick={() => setEditar(e => ({ ...e, c: Math.max(1, e.c - 1) }))} aria-label="Menos"><Ico n="menos" /></button><b>{editar.c}</b><button onClick={() => setEditar(e => ({ ...e, c: e.c + 1 }))} aria-label="Más"><Ico n="mas" /></button></div></div>
        <button className="btn lleno" onClick={() => { setLineas(ls => [...ls, { ...editar, k: crypto.randomUUID(), nota: editar.nota.trim() }]); setEditar(null); }}>Agregar a la mesa {mesa} · {pesos(calc.pla[editar.p].precio * editar.c)}</button>
      </Modal>}
    </main>
  );
}
