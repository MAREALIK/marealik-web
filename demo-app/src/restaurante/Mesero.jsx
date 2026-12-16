import { useState } from "react";
import Ico from "../Iconos.jsx";
import { Quiero, AppAviso, BotonWA, registraUso } from "../Extras.jsx";
import { pesos, cant, descuento, MESERA } from "./datos.js";
import { guardaEvento } from "./Cocina.jsx";

export default function Mesero({ base, calc, alGuardar, irDueno }) {
  const cats = [...new Set(base.platillos.map(p => p.categoria))];
  const [cat, setCat] = useState(cats[0]);
  const [mesa, setMesa] = useState(7);
  const [carrito, setCarrito] = useState({});
  const [enviando, setEnviando] = useState(false);
  const [ultimo, setUltimo] = useState(null);
  const [err, setErr] = useState("");
  const items = Object.entries(carrito).filter(([, c]) => c > 0).map(([p, c]) => ({ p: +p, c }));
  const total = items.reduce((s, it) => s + calc.pla[it.p].precio * it.c, 0);
  const suma = (p, d) => setCarrito(c => ({ ...c, [p]: Math.max(0, (c[p] || 0) + d) }));
  const agotado = (pid) => (base.receta[pid] || []).some(r => (calc.inventario.find(x => x.sucursal_id === 1 && x.insumo.id === r.insumo_id)?.stock || 0) < r.cantidad);

  const enviar = async () => {
    setEnviando(true); setErr("");
    try {
      const ev = await guardaEvento("venta", { mesa, mesero: MESERA.nombre, items, total });
      setUltimo({ mesa, total, baja: descuento(base, items).slice(0, 6) });
      setCarrito({}); registraUso("tomar pedido y ver bajar inventario"); alGuardar(ev);
    } catch (e) { setErr("No se pudo enviar el pedido. Revisa tu conexión."); }
    setEnviando(false);
  };

  return (
    <main className="mesero">
      <div className="col-m">
        <div className="perfil cristal"><span className="avatar">PM</span><div><strong>{MESERA.nombre}</strong><p>Mesera · Kaiyō Angelópolis</p></div>
          <label className="mesa-sel">Mesa<select value={mesa} onChange={e => setMesa(+e.target.value)}>{Array.from({ length: 18 }, (_, i) => <option key={i} value={i + 1}>{i + 1}</option>)}</select></label></div>
        <div className="filtros cats">{cats.map(c => <button key={c} aria-pressed={cat === c} onClick={() => setCat(c)}>{c}</button>)}</div>
        <div className="platillos">{base.platillos.filter(p => p.categoria === cat).map(p => {
          const n = carrito[p.id] || 0, sin = agotado(p.id);
          return <div key={p.id} className={"platillo cristal" + (n ? " en" : "") + (sin ? " sin" : "")}>
            <div><strong>{p.nombre}</strong><span className="mono">{pesos(p.precio)}</span>{sin && <em>Se acabó un ingrediente</em>}</div>
            <div className="contador">
              {n > 0 && <><button onClick={() => suma(p.id, -1)} aria-label={`Quitar ${p.nombre}`}><Ico n="menos" /></button><b>{n}</b></>}
              <button onClick={() => suma(p.id, 1)} disabled={sin} aria-label={`Agregar ${p.nombre}`}><Ico n="mas" /></button>
            </div>
          </div>;
        })}</div>
        {ultimo && <section className="tarjeta cristal impacto"><div className="cab"><h2>Mesa {ultimo.mesa} enviada · {pesos(ultimo.total)}</h2></div>
          <p className="tenue">Esto se descontó del inventario en este momento:</p>
          {ultimo.baja.map(b => <div key={b.insumo.id} className="uso-fila"><span>{b.insumo.nombre}</span><span className="mono rojo">−{cant(b.c, b.insumo.unidad)}</span></div>)}
          <button className="btn" onClick={irDueno}>Ver el inventario como dueño</button>
        </section>}
        <div className="pie-seccion"><Quiero /><BotonWA texto="WhatsApp" origen="demo-r-mesero" /><AppAviso /></div>
      </div>
      <div className={"carrito cristal" + (items.length ? " lleno" : "")}>
        <div><strong>Mesa {mesa}</strong><span className="tenue">{items.length ? items.map(it => `${it.c}× ${calc.pla[it.p].nombre.replace(/\s*\(.*\)/, "")}`).join(", ") : "Agrega platillos al pedido"}</span></div>
        {err && <p className="aviso-error">{err}</p>}
        <button className="btn lleno" disabled={!items.length || enviando} onClick={enviar}>{enviando ? "Enviando…" : `Enviar a cocina · ${pesos(total)}`}</button>
      </div>
    </main>
  );
}
