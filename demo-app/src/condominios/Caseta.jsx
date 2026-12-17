import { useState } from "react";
import Ico from "../Iconos.jsx";
import Camara from "../Camara.jsx";
import { Quiero, AppAviso, BotonWA, Modal, registraUso } from "../Extras.jsx";
import { subeFoto } from "../restaurante/Cocina.jsx";
import { hora, guarda, VIGILANTE, MANT } from "./datos.js";
import { COLOR } from "./Plano.jsx";

const PUNTOS = ["Portón principal", "Andador norte", "Áreas comunes", "Barda trasera"];

/* Caseta de vigilancia (Residencial Los Encinos) */
export function Caseta({ calc, alGuardar }) {
  const [paso, setPaso] = useState(null);
  const [cam, setCam] = useState(null);
  const esperadas = calc.preregistros.filter(v => !v.llego);
  const rondines = calc.evHoy.filter(e => e.tipo === "rondin").map(e => e.datos.punto);
  const casas = calc.casas.filter(k => k.condominio_id === 1);
  const tomada = async (blob, gps) => {
    const foto = await subeFoto(blob), g = gps ? { lat: gps.lat, lng: gps.lng } : {};
    const d = cam.datos, casa = d.casa_id;
    const tipo = cam.tipo === "entrada" ? "entrada_visita" : cam.tipo;
    const ev = await guarda(tipo, { ...d.payload, quien: VIGILANTE.nombre }, { casa_id: casa ?? null, foto_path: foto, ...g });
    setCam(null); registraUso({ entrada_visita: "acceso con foto de placas", paquete: "paquete en caseta", rondin: "rondín con foto" }[tipo]); alGuardar(ev);
  };
  return (
    <main className="chofer">
      <div className="col">
        <div className="perfil cristal"><span className="avatar">RS</span><div><strong>{VIGILANTE.nombre}</strong><p>Vigilante · Caseta Los Encinos · turno 7:00</p></div></div>
        <section className="tarjeta cristal comandas"><div className="cab"><h2>Visitas esperadas</h2><span>registradas por los residentes</span></div>
          {esperadas.length ? esperadas.map(v => <div key={v.id} className="mi-comanda"><span><strong>{v.nombre}</strong><span className="tenue">{v.tipo} · casa {calc.casaPor[v.casa_id].clave} · código {v.codigo}</span></span>
            <button className="btn chico lleno" onClick={() => setPaso({ tipo: "entrada", visita: v, placa: "" })}>Dar acceso</button></div>)
            : <p className="vacio">No hay visitas esperadas. Cambia a <b>Residente</b>, registra una visita y aparece aquí.</p>}
        </section>
        <div className="pasos-chofer">
          <button className="accion" onClick={() => setPaso({ tipo: "entrada", visita: null, nombre: "", casa_id: casas[0].id, placa: "" })}><span className="ico-g"><Ico n="check" /></span><span><strong>Visita sin aviso</strong><p>Nombre, casa y foto de las placas</p></span><Ico n="flecha" className="ico flecha" /></button>
          <button className="accion" onClick={() => setPaso({ tipo: "paquete", casa_id: 24, paqueteria: "Mercado Libre" })}><span className="ico-g"><Ico n="inventario" /></span><span><strong>Llegó un paquete</strong><p>Foto y aviso al residente</p></span><Ico n="flecha" className="ico flecha" /></button>
          <button className="accion" onClick={() => setPaso({ tipo: "rondin" })}><span className="ico-g"><Ico n="ruta" /></span><span><strong>Rondín</strong><p>{rondines.length ? `${rondines.length} de ${PUNTOS.length} puntos hoy` : "Foto en cada punto, con hora y ubicación"}</p></span><Ico n="flecha" className="ico flecha" /></button>
        </div>
        <section className="tarjeta cristal"><div className="cab"><h2>Entradas de hoy</h2></div>
          {calc.visitas.filter(v => v.condominio_id === 1 && v.llego).slice(0, 8).map(v => <div key={v.key} className="uso-fila"><span>{v.nombre} → {calc.casaPor[v.casa_id]?.clave}</span><span className="mono">{hora(v.llego.creado)}</span></div>)}
        </section>
        <div className="pie-seccion"><Quiero /><BotonWA texto="WhatsApp" origen="demo-c-caseta" /><AppAviso /></div>
      </div>
      {paso?.tipo === "entrada" && <Modal titulo={paso.visita ? `Acceso: ${paso.visita.nombre}` : "Visita sin aviso"} alCerrar={() => setPaso(null)}>
        {paso.visita ? <p className="ia-leyo"><b>~&gt;</b> Código {paso.visita.codigo} válido · casa {calc.casaPor[paso.visita.casa_id].clave}. La registró el residente.</p> : <>
          <div className="campo"><label htmlFor="vs-n">Nombre</label><input id="vs-n" value={paso.nombre} onChange={e => setPaso({ ...paso, nombre: e.target.value })} /></div>
          <div className="campo"><label htmlFor="vs-c">Casa</label><select id="vs-c" value={paso.casa_id} onChange={e => setPaso({ ...paso, casa_id: +e.target.value })}>{casas.map(k => <option key={k.id} value={k.id}>{k.clave} · {k.propietario}</option>)}</select></div></>}
        <div className="campo"><label htmlFor="vs-p">Placas (opcional)</label><input id="vs-p" value={paso.placa} onChange={e => setPaso({ ...paso, placa: e.target.value.toUpperCase() })} placeholder="TXL-123-A" /></div>
        <button className="btn lleno" disabled={!paso.visita && paso.nombre.trim().length < 3} onClick={() => {
          const casa_id = paso.visita ? paso.visita.casa_id : paso.casa_id;
          setCam({ tipo: "entrada", titulo: "Foto de las placas", datos: { casa_id, payload: { visita: paso.visita?.id || null, nombre: paso.visita?.nombre || paso.nombre.trim(), placa: paso.placa || null } } }); setPaso(null);
        }}>Tomar foto y dar acceso</button>
      </Modal>}
      {paso?.tipo === "paquete" && <Modal titulo="Llegó un paquete" alCerrar={() => setPaso(null)}>
        <div className="campo"><label htmlFor="pq-c">Para la casa</label><select id="pq-c" value={paso.casa_id} onChange={e => setPaso({ ...paso, casa_id: +e.target.value })}>{casas.map(k => <option key={k.id} value={k.id}>{k.clave} · {k.propietario}</option>)}</select></div>
        <div className="filtros">{["Mercado Libre", "Amazon", "DHL", "Estafeta", "Otro"].map(x => <button key={x} aria-pressed={paso.paqueteria === x} onClick={() => setPaso({ ...paso, paqueteria: x })}>{x}</button>)}</div>
        <button className="btn lleno" onClick={() => { setCam({ tipo: "paquete", titulo: "Foto del paquete", datos: { casa_id: paso.casa_id, payload: { paqueteria: paso.paqueteria } } }); setPaso(null); }}>Tomar foto y avisar</button>
      </Modal>}
      {paso?.tipo === "rondin" && <Modal titulo="Rondín" alCerrar={() => setPaso(null)}>
        <div className="checklist">{PUNTOS.map(p => { const h = rondines.includes(p); return <div key={p} className={"punto-check" + (h ? " ok" : "")}><span className="caja-c">{h ? "✓" : ""}</span><span><strong>{p}</strong><span className="tenue">{h ? "Revisado hoy" : "Foto con hora y ubicación"}</span></span>
          {!h && <button className="btn chico" onClick={() => { setCam({ tipo: "rondin", titulo: p, datos: { payload: { punto: p } } }); setPaso(null); }}>Foto</button>}</div>; })}</div>
      </Modal>}
      {cam && <Camara titulo={cam.titulo} quien={`${VIGILANTE.nombre} · Caseta`} textoEnviar="Guardar" alEnviar={tomada} alCerrar={() => setCam(null)} />}
    </main>
  );
}

/* Mantenimiento: atiende los reportes y los cierra con foto */
export function Mantenimiento({ calc, alGuardar }) {
  const [cam, setCam] = useState(null);
  const pend = calc.reportes.filter(r => r.estado !== "resuelto" && r.condominio_id === 1);
  const hechos = calc.reportes.filter(r => r.estado === "resuelto" && r.condominio_id === 1 && r.cierre?.creado && r.cierre.datos.quien === MANT.nombre);
  const mueve = async (r, estado, foto) => {
    const ev = await guarda("reporte_estado", { reporte: r.key, estado, asignado: MANT.nombre, quien: MANT.nombre, nota: estado === "en proceso" ? "va en camino" : "cerrado con foto" }, { casa_id: r.casa_id, condominio_id: r.condominio_id, foto_path: foto || null });
    registraUso(estado === "resuelto" ? "cerrar reporte con foto" : "atender reporte"); alGuardar(ev);
  };
  return (
    <main className="chofer">
      <div className="col">
        <div className="perfil cristal"><span className="avatar">JC</span><div><strong>{MANT.nombre}</strong><p>Mantenimiento · Residencial Los Encinos</p></div></div>
        <section className="tarjeta cristal comandas"><div className="cab"><h2>Reportes por atender</h2><span>{pend.length}</span></div>
          {pend.map(r => <div key={r.key} className={"comanda " + (r.estado === "en proceso" ? "e-preparando" : "e-nueva") + (r.propio ? " propia" : "")}>
            <div className="comanda-cab"><strong>{r.categoria}</strong><span className="tenue">casa {calc.casaPor[r.casa_id]?.clave}</span><span className="reloj" style={r.prioridad === "alta" ? { color: COLOR.rojo } : undefined}>{r.prioridad}</span></div>
            <p style={{ fontSize: 14 }}>{r.descripcion}</p>
            <div className="comanda-pie"><span className="etapa">{r.estado}</span>
              {r.estado !== "en proceso" ? <button className="btn chico" onClick={() => mueve(r, "en proceso")}>Voy en camino</button>
                : <button className="btn chico lleno" onClick={() => setCam(r)}>Cerrar con foto</button>}</div>
          </div>)}
          {!pend.length && <p className="vacio">No hay reportes pendientes.</p>}
        </section>
        {hechos.length > 0 && <section className="tarjeta cristal"><div className="cab"><h2>Resueltos hoy</h2></div>{hechos.map(r => <div key={r.key} className="uso-fila"><span>{r.categoria} · {calc.casaPor[r.casa_id]?.clave}</span><span className="mono">{hora(r.cierre.creado)}</span></div>)}</section>}
        <div className="pie-seccion"><Quiero /><BotonWA texto="WhatsApp" origen="demo-c-mant" /><AppAviso /></div>
      </div>
      {cam && <Camara titulo={`Foto: ${cam.categoria} resuelto`} quien={`${MANT.nombre} · Mantenimiento`} textoEnviar="Cerrar reporte" alEnviar={async (blob) => { const f = await subeFoto(blob); await mueve(cam, "resuelto", f); setCam(null); }} alCerrar={() => setCam(null)} />}
    </main>
  );
}
