import { sb } from "../sb.js";

const TZ = "America/Mexico_City";
export const hoyMX = () => new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(new Date());
export const hora = (t) => t ? new Date(t).toLocaleTimeString("es-MX", { timeZone: TZ, hour: "2-digit", minute: "2-digit" }) : "—";
export const fecha = (d) => d ? new Date((d.length === 10 ? d + "T12:00:00" : d)).toLocaleDateString("es-MX", { timeZone: TZ, day: "numeric", month: "short" }) : "—";
export const pesos = (n) => (n < 0 ? "-$" : "$") + Math.abs(Math.round(n || 0)).toLocaleString("es-MX");
const fechaMX = (t) => new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(new Date(t));
const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
export const nombreMes = (ym) => { const [y, m] = ym.split("-"); return `${MESES[+m - 1]} ${y}`; };

export const EMPRESA_C = { nombre: "Altavista Administración", rfc: "AAD180620KM2", dir: "Av. Juárez 2915, Puebla, Pue.", tel: "222 555 0177", banco: "BBVA · CLABE 0126 5000 5555 1234 77" };
export const RESIDENTE = { casa: 24, nombre: "Familia Ortega Ruiz", corto: "Fam. Ortega Ruiz" };
export const VIGILANTE = { nombre: "Roberto Sánchez" };
export const MANT = { nombre: "Javier Cruz" };
export const ADMIN = { nombre: "Claudia Ferrer" };

export async function guarda(tipo, datos, extra = {}) {
  const { data, error } = await sb.from("c_eventos").insert({ tipo, condominio_id: 1, datos, ...extra }).select().single();
  if (error) throw error;
  return data;
}

export async function cargarBase() {
  const q = (n, o) => o ? sb.from(n).select("*").order(o) : sb.from(n).select("*");
  const res = await Promise.all([q("c_condominios", "id"), q("c_casas", "id"), q("c_pagos", "fecha"), q("c_reportes", "creado"), q("c_visitas_base", "hora"),
    q("c_gastos", "fecha"), q("c_reservas", "fecha"), q("c_avisos", "fecha"), q("c_votaciones", "id"), q("c_personal", "id")]);
  const e = res.find(r => r.error); if (e) throw e.error;
  const [condos, casas, pagos, reportes, visitas, gastos, reservas, avisos, votaciones, personal] = res.map(r => r.data);
  return { hoy: hoyMX(), condos, casas, pagos, reportes, visitas, gastos, reservas, avisos, votaciones, personal };
}
export async function cargarEventos() {
  const { data, error } = await sb.from("c_eventos").select("*").order("creado", { ascending: false }).limit(300);
  if (error) throw error;
  return data;
}

/* Junta los datos de ejemplo con lo que capturó el visitante */
export function calcular(base, eventos, ahora = new Date()) {
  const hoy = base.hoy, T = ahora.getTime(), mesActual = hoy.slice(0, 7);
  const evHoy = eventos.filter(e => fechaMX(e.creado) === hoy);
  const C = Object.fromEntries(base.condos.map(c => [c.id, c]));

  // Pagos del visitante (como residente o como administración)
  const pagosEv = evHoy.filter(e => e.tipo === "pago");
  const pagadoExtra = {};
  pagosEv.forEach(e => { pagadoExtra[e.casa_id] = (pagadoExtra[e.casa_id] || 0) + (+e.datos.meses || 1); });
  const casas = base.casas.map(c => {
    const meses = Math.max(0, c.meses_debe - (pagadoExtra[c.id] || 0));
    const cuota = +C[c.condominio_id].cuota;
    const recargo = meses >= 2 ? (meses - 1) * cuota * 0.05 : 0;
    const ult = pagosEv.filter(e => e.casa_id === c.id)[0];
    return { ...c, meses, cuota, adeudo: meses * cuota + recargo, recargo, estado: meses === 0 ? "verde" : meses === 1 ? "amarillo" : "rojo", ultimo: ult ? ult.creado.slice(0, 10) : c.ultimo_pago, pagoHoy: !!ult };
  });
  const casaPor = Object.fromEntries(casas.map(c => [c.id, c]));

  // Reportes: los de ejemplo + los del visitante, con su último estado
  const cambios = {};
  [...evHoy].filter(e => e.tipo === "reporte_estado").sort((a, b) => new Date(a.creado) - new Date(b.creado)).forEach(e => { cambios[e.datos.reporte] = e; });
  const reportes = [
    ...base.reportes.map(r => ({ ...r, key: "b" + r.id, propio: false })),
    ...evHoy.filter(e => e.tipo === "reporte").map(e => ({ id: e.id, key: e.id, condominio_id: e.condominio_id, casa_id: e.casa_id, categoria: e.datos.categoria, descripcion: e.datos.descripcion, estado: "abierto", prioridad: e.datos.prioridad || "media", creado: e.creado, asignado: null, foto_path: e.foto_path, propio: true }))
  ].map(r => { const c = cambios[r.key]; return c ? { ...r, estado: c.datos.estado, asignado: c.datos.asignado || r.asignado, cierre: c.datos.estado === "resuelto" ? c : r.cierre, foto_cierre: c.datos.estado === "resuelto" ? c.foto_path : null } : r; })
    .sort((a, b) => new Date(b.creado) - new Date(a.creado));

  // Caseta: visitas del día que ya llegaron + las que pre-registró el residente
  const entradas = evHoy.filter(e => e.tipo === "entrada_visita");
  const preregistros = evHoy.filter(e => e.tipo === "visita").map(e => ({ id: e.id, key: e.id, condominio_id: e.condominio_id, casa_id: e.casa_id, nombre: e.datos.nombre, tipo: e.datos.tipo, codigo: e.datos.codigo, creado: e.creado, propio: true,
    llego: entradas.find(x => x.datos.visita === e.id) || null }));
  const visitas = [
    ...base.visitas.filter(v => new Date(v.hora).getTime() <= T).map(v => ({ ...v, key: "b" + v.id, llego: { creado: v.hora, datos: { placa: v.placa } } })),
    ...preregistros
  ].sort((a, b) => new Date(b.llego?.creado || b.creado) - new Date(a.llego?.creado || a.creado));
  const paquetes = evHoy.filter(e => e.tipo === "paquete");
  const reservas = [...base.reservas, ...evHoy.filter(e => e.tipo === "reserva").map(e => ({ id: e.id, condominio_id: e.condominio_id, casa_id: e.casa_id, area: e.datos.area, fecha: e.datos.fecha, hora: e.datos.hora, propio: true }))]
    .sort((a, b) => a.fecha < b.fecha ? -1 : 1);
  const votos = evHoy.filter(e => e.tipo === "voto");
  const votaciones = base.votaciones.map(v => { const vs = [...v.votos]; votos.filter(e => e.datos.votacion === v.id).forEach(e => { vs[e.datos.opcion] += 1; }); return { ...v, votos: vs, miVoto: votos.find(e => e.datos.votacion === v.id)?.datos.opcion }; });
  const avisos = [...evHoy.filter(e => e.tipo === "aviso").map(e => ({ id: e.id, condominio_id: e.condominio_id, titulo: e.datos.titulo, texto: e.datos.texto, fecha: hoy, propio: true })), ...base.avisos.sort((a, b) => a.fecha < b.fecha ? 1 : -1)];

  // Por condominio
  const porCondo = base.condos.map(c => {
    const cs = casas.filter(x => x.condominio_id === c.id);
    const recaudadoMes = base.pagos.filter(p => p.mes === mesActual && casaPor[p.casa_id]?.condominio_id === c.id).reduce((s, p) => s + +p.monto, 0)
      + pagosEv.filter(e => casaPor[e.casa_id]?.condominio_id === c.id).reduce((s, e) => s + +e.datos.monto, 0);
    const gastos = base.gastos.filter(g => g.condominio_id === c.id);
    return { ...c, casas: cs, total: cs.length, verdes: cs.filter(x => x.estado === "verde").length, amarillas: cs.filter(x => x.estado === "amarillo").length, rojas: cs.filter(x => x.estado === "rojo").length,
      adeudo: cs.reduce((s, x) => s + x.adeudo, 0), esperado: cs.length * +c.cuota, recaudadoMes, gastosMes: gastos.reduce((s, g) => s + +g.monto, 0), gastos,
      reportesAbiertos: reportes.filter(r => r.condominio_id === c.id && r.estado !== "resuelto").length, visitasHoy: visitas.filter(v => v.condominio_id === c.id && v.llego).length };
  });
  const tot = porCondo.reduce((a, c) => ({ casas: a.casas + c.total, verdes: a.verdes + c.verdes, amarillas: a.amarillas + c.amarillas, rojas: a.rojas + c.rojas, adeudo: a.adeudo + c.adeudo, esperado: a.esperado + c.esperado, recaudado: a.recaudado + c.recaudadoMes, gastos: a.gastos + c.gastosMes, reportes: a.reportes + c.reportesAbiertos }),
    { casas: 0, verdes: 0, amarillas: 0, rojas: 0, adeudo: 0, esperado: 0, recaudado: 0, gastos: 0, reportes: 0 });

  const alertas = [];
  casas.filter(c => c.meses >= 4).sort((a, b) => b.adeudo - a.adeudo).slice(0, 3).forEach(c => alertas.push({ c: "rojo", t: `${C[c.condominio_id].nombre} ${c.clave} debe ${c.meses} meses`, d: `${c.propietario} · ${pesos(c.adeudo)}` }));
  reportes.filter(r => r.estado !== "resuelto" && (T - new Date(r.creado).getTime()) > 72 * 3600e3).slice(0, 3).forEach(r => alertas.push({ c: "ambar", t: `Reporte sin resolver hace ${Math.floor((T - new Date(r.creado).getTime()) / 864e5)} días: ${r.categoria}`, d: `${C[r.condominio_id].nombre} · ${casaPor[r.casa_id]?.clave || ""}` }));
  reportes.filter(r => r.estado === "abierto" && r.prioridad === "alta").slice(0, 2).forEach(r => alertas.push({ c: "rojo", t: `Prioridad alta sin asignar: ${r.categoria}`, d: `${C[r.condominio_id].nombre} · ${casaPor[r.casa_id]?.clave || ""}` }));
  porCondo.filter(c => c.recaudadoMes < c.gastosMes).forEach(c => alertas.push({ c: "ambar", t: `${c.nombre}: lo cobrado este mes aún no cubre los gastos`, d: `${pesos(c.recaudadoMes)} de ${pesos(c.gastosMes)}` }));

  const feed = [
    ...evHoy.filter(e => e.tipo !== "voto").map(e => ({ k: e.tipo, id: e.id, creado: e.creado, e })),
    ...base.visitas.filter(v => new Date(v.hora).getTime() <= T).slice(-6).map(v => ({ k: "visita_base", id: "v" + v.id, creado: v.hora, v }))
  ].sort((a, b) => new Date(b.creado) - new Date(a.creado)).slice(0, 12);

  return { ahora, hoy, mesActual, C, casas, casaPor, reportes, visitas, preregistros, paquetes, reservas, votaciones, avisos, porCondo, tot, alertas, feed, evHoy };
}
