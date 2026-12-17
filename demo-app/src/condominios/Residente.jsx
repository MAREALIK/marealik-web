import { useEffect, useState } from "react";
import Ico from "../Iconos.jsx";
import Camara from "../Camara.jsx";
import { VidaReal, Quiero, AppAviso, BotonWA, Modal, registraUso } from "../Extras.jsx";
import { subeFoto } from "../restaurante/Cocina.jsx";
import { COLOR } from "./Plano.jsx";
import { hora, fecha, pesos, nombreMes, guarda, RESIDENTE, EMPRESA_C } from "./datos.js";

const CATS = ["Fuga de agua", "Alumbrado", "Basura", "Ruido", "Áreas comunes", "Portón", "Jardinería", "Otro"];
const AREAS = ["Salón de eventos", "Asador", "Alberca"];

export default function Residente({ base, calc, alGuardar, irAdmin }) {
  const k = calc.casaPor[RESIDENTE.casa], c = calc.C[k.condominio_id];
  const [paso, setPaso] = useState(null);
  const [cam, setCam] = useState(null);
  const [qr, setQr] = useState(null);
  const misReportes = calc.reportes.filter(r => r.casa_id === k.id);
  const misVisitas = calc.preregistros.filter(v => v.casa_id === k.id);
  const misPaquetes = calc.paquetes.filter(p => p.casa_id === k.id);
  const v = calc.votaciones.find(x => x.condominio_id === 1);

  const tomada = async (blob, gps) => {
    const foto = await subeFoto(blob), g = gps ? { lat: gps.lat, lng: gps.lng } : {};
    if (cam.tipo === "pago") {
      const ev = await guarda("pago", { meses: k.meses, monto: k.meses * k.cuota, metodo: "Transferencia", quien: RESIDENTE.nombre, casa: k.clave, comprobante: true }, { casa_id: k.id, foto_path: foto, ...g });
      setCam(null); setPaso({ tipo: "pagado", monto: k.meses * k.cuota }); registraUso("pagar cuota con comprobante"); alGuardar(ev); return;
    }
    if (cam.tipo === "reporte") {
      const ev = await guarda("reporte", { categoria: cam.datos.categoria, descripcion: cam.datos.descripcion, prioridad: cam.datos.categoria === "Fuga de agua" ? "alta" : "media", quien: RESIDENTE.nombre }, { casa_id: k.id, foto_path: foto, ...g });
      setCam(null); setPaso(null); registraUso("reporte con foto"); alGuardar(ev);
    }
  };
  const registraVisita = async () => {
    const codigo = Math.random().toString(36).slice(2, 8).toUpperCase();
    const ev = await guarda("visita", { nombre: paso.nombre.trim(), tipo: paso.tipoV, codigo, quien: RESIDENTE.nombre }, { casa_id: k.id });
    const QR = await import("qrcode");
    setQr({ codigo, nombre: paso.nombre.trim(), img: await QR.toDataURL(`VISITA ${codigo} · ${c.nombre} · casa ${k.clave}`, { margin: 1, width: 300, color: { dark: "#0A1F44", light: "#FFFFFF" } }) });
    setPaso(null); registraUso("QR de visita"); alGuardar(ev);
  };
  const reserva = async () => { const ev = await guarda("reserva", { area: paso.area, fecha: paso.fecha, hora: paso.hora, quien: RESIDENTE.nombre }, { casa_id: k.id }); setPaso(null); registraUso("reservar área común"); alGuardar(ev); };
  const vota = async (i) => { const ev = await guarda("voto", { votacion: v.id, opcion: i, quien: RESIDENTE.nombre }, { casa_id: k.id }); registraUso("votar"); alGuardar(ev); };

  const acciones = [
    { k: "pago", t: k.meses ? `Pagar mi cuota · ${pesos(k.adeudo)}` : "Mi cuota está pagada", d: k.meses ? "Transferencia + foto del comprobante" : `Último pago ${fecha(k.ultimo)}`, ico: "cobro", sig: k.meses > 0 },
    { k: "reporte", t: "Levantar un reporte", d: misReportes.length ? `${misReportes.length} ${misReportes.length === 1 ? "reporte" : "reportes"} · ${misReportes[0].estado}` : "Fuga, luminaria, ruido… con foto", ico: "merma" },
    { k: "visita", t: "Registrar una visita", d: misVisitas.length ? `${misVisitas.length} hoy · la caseta ya la espera` : "Le llega un QR y entra sin esperar", ico: "check" },
    { k: "reserva", t: "Reservar área común", d: "Salón, asador o alberca", ico: "sucursal" }
  ];
  const abre = (x) => {
    if (x === "pago" && k.meses) setPaso({ tipo: "pago" });
    if (x === "reporte") setPaso({ tipo: "reporte", categoria: CATS[0], descripcion: "" });
    if (x === "visita") setPaso({ tipo: "visita", nombre: "", tipoV: "Visita" });
    if (x === "reserva") setPaso({ tipo: "reserva", area: AREAS[0], fecha: calc.hoy, hora: "14:00 a 19:00" });
  };

  return (
    <main className="chofer">
      <div className="col">
        <div className="perfil cristal"><span className="avatar">OR</span><div><strong>{RESIDENTE.nombre}</strong><p>Casa {k.clave} · {c.nombre}</p></div></div>
        <section className="mi-casa cristal" style={{ "--c": COLOR[k.estado] }}>
          <span className="semaforo grande" style={{ background: COLOR[k.estado] }} />
          <div><p className="tenue">Mi estado de cuenta</p><strong>{k.meses ? `Debo ${pesos(k.adeudo)}` : "Al corriente"}</strong><span className="tenue">{k.meses ? `${k.meses} ${k.meses === 1 ? "mes" : "meses"} · cuota ${pesos(k.cuota)}` : "Gracias por tu pago"}</span></div>
        </section>
        <div className="pasos-chofer">{acciones.map(a => (
          <button key={a.k} className={"accion" + (a.sig ? " sig" : "") + (a.k === "pago" && !k.meses ? " hecha" : "")} aria-disabled={a.k === "pago" && !k.meses} onClick={() => abre(a.k)}>
            <span className="ico-g"><Ico n={a.ico} /></span><span><strong>{a.t}</strong><p>{a.d}</p></span><Ico n="flecha" className="ico flecha" /></button>
        ))}</div>
        {misPaquetes.length > 0 && <section className="tarjeta cristal"><div className="cab"><h2>Tienes paquetes en caseta</h2></div>{misPaquetes.map(p => <div key={p.id} className="uso-fila"><span>{p.datos.paqueteria}</span><span className="mono">{hora(p.creado)}</span></div>)}</section>}
        <section className="tarjeta cristal"><div className="cab"><h2>Votación</h2><span>cierra {fecha(v.cierra)}</span></div>
          <strong className="voto-t">{v.pregunta}</strong><p className="tenue">{v.detalle}</p>
          {v.miVoto === undefined ? <div className="acciones-q">{v.opciones.map((o, i) => <button key={o} className={"btn" + (i ? "" : " lleno")} onClick={() => vota(i)}>{o}</button>)}</div>
            : <p className="ia-leyo"><b>~&gt;</b> Votaste "{v.opciones[v.miVoto]}". Van {v.votos[0]} a favor y {v.votos[1]} en contra.</p>}
        </section>
        <section className="tarjeta cristal"><div className="cab"><h2>Avisos</h2></div>{calc.avisos.filter(a => a.condominio_id === 1).slice(0, 3).map(a => <div key={a.id} className="pedido-r"><strong>{a.titulo}</strong><span className="tenue">{fecha(a.fecha)} · {a.texto}</span></div>)}</section>
        {calc.evHoy.length > 0 && <button className="btn" onClick={irAdmin}>Ver lo que recibió la administración</button>}
        {window.matchMedia("(pointer: fine)").matches && <VidaReal compacto texto={{ quien: "un residente", pasos: [["Escanea el código", " con tu celular."], ["Paga o levanta un reporte", " con foto."], ["Mira el plano:", " tu casa cambia de color al instante."]] }} />}
        <div className="pie-seccion"><Quiero /><BotonWA texto="WhatsApp" origen="demo-c-residente" /><AppAviso /></div>
      </div>

      {paso?.tipo === "pago" && <Modal titulo="Pagar mi cuota" alCerrar={() => setPaso(null)}>
        <p>Debes <b>{k.meses} {k.meses === 1 ? "mes" : "meses"}</b>: {pesos(k.adeudo)}.</p>
        <div className="wa-burbuja">Transfiere a {EMPRESA_C.banco}{"\n"}Referencia: {c.id}-{k.clave}{"\n"}Monto: {pesos(k.adeudo)}</div>
        <p className="tenue" style={{ fontSize: 13 }}>Después toma foto del comprobante. En tu sistema también se puede pagar con tarjeta desde la app.</p>
        <button className="btn lleno" onClick={() => { setPaso(null); setCam({ tipo: "pago", titulo: "Foto del comprobante" }); }}>Ya transferí: subir comprobante</button>
      </Modal>}
      {paso?.tipo === "pagado" && <Modal titulo="Pago recibido" alCerrar={() => setPaso(null)}>
        <p className="ia-leyo"><b>~&gt;</b> Recibimos tu pago de {pesos(paso.monto)}. Tu casa ya aparece en verde en el plano de la administración.</p>
        <div className="acciones-q"><button className="btn lleno" onClick={() => { setPaso(null); irAdmin(); }}>Ver el plano como administración</button><button className="btn" onClick={() => setPaso(null)}>Cerrar</button></div>
      </Modal>}
      {paso?.tipo === "reporte" && <Modal titulo="Levantar un reporte" alCerrar={() => setPaso(null)}>
        <div className="filtros">{CATS.map(x => <button key={x} aria-pressed={paso.categoria === x} onClick={() => setPaso({ ...paso, categoria: x })}>{x}</button>)}</div>
        <div className="campo"><label htmlFor="r-d">¿Qué pasa?</label><textarea id="r-d" rows="3" value={paso.descripcion} onChange={e => setPaso({ ...paso, descripcion: e.target.value })} placeholder="Ej. la luminaria frente a mi casa no prende" /></div>
        <button className="btn lleno" disabled={paso.descripcion.trim().length < 4} onClick={() => { setCam({ tipo: "reporte", titulo: "Foto del problema", datos: paso }); setPaso(null); }}>Tomar foto y enviar</button>
      </Modal>}
      {paso?.tipo === "visita" && <Modal titulo="Registrar una visita" alCerrar={() => setPaso(null)}>
        <div className="campo"><label htmlFor="v-n">Nombre de quien viene</label><input id="v-n" value={paso.nombre} onChange={e => setPaso({ ...paso, nombre: e.target.value })} placeholder="Ej. Mariana López" /></div>
        <div className="filtros">{["Visita", "Proveedor", "Servicio"].map(x => <button key={x} aria-pressed={paso.tipoV === x} onClick={() => setPaso({ ...paso, tipoV: x })}>{x}</button>)}</div>
        <button className="btn lleno" disabled={paso.nombre.trim().length < 3} onClick={registraVisita}>Generar QR de acceso</button>
      </Modal>}
      {qr && <Modal titulo="QR de acceso" alCerrar={() => setQr(null)}>
        <div className="qr-visita"><img src={qr.img} alt={`QR de acceso para ${qr.nombre}`} width="200" height="200" /><p className="mono">Código {qr.codigo}</p></div>
        <p className="tenue">Mándaselo a {qr.nombre} por WhatsApp. La caseta ya lo tiene en su lista: al llegar, lo escanean y entra sin llamar a tu casa.</p>
      </Modal>}
      {paso?.tipo === "reserva" && <Modal titulo="Reservar área común" alCerrar={() => setPaso(null)}>
        <div className="filtros">{AREAS.map(x => <button key={x} aria-pressed={paso.area === x} onClick={() => setPaso({ ...paso, area: x })}>{x}</button>)}</div>
        <div className="campo"><label htmlFor="rs-f">Fecha</label><input id="rs-f" type="date" value={paso.fecha} min={calc.hoy} onChange={e => setPaso({ ...paso, fecha: e.target.value })} /></div>
        <div className="filtros">{["10:00 a 14:00", "14:00 a 19:00", "17:00 a 22:00"].map(x => <button key={x} aria-pressed={paso.hora === x} onClick={() => setPaso({ ...paso, hora: x })}>{x}</button>)}</div>
        {calc.reservas.some(r => r.condominio_id === 1 && r.area === paso.area && r.fecha === paso.fecha) ? <p className="aviso-error">Ese día ya está reservado. Elige otra fecha.</p>
          : <button className="btn lleno" onClick={reserva}>Reservar</button>}
      </Modal>}
      {cam && <Camara titulo={cam.titulo} quien={`${RESIDENTE.nombre} · Casa ${k.clave}`} textoEnviar="Enviar a la administración" alEnviar={tomada} alCerrar={() => setCam(null)} />}
    </main>
  );
}
