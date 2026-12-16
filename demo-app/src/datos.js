import { sb, CHOFER } from "./sb.js";

const TZ = "America/Mexico_City";
export const hoyMX = () => new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(new Date());
export const hora = (t) => t ? new Date(t).toLocaleTimeString("es-MX", { timeZone: TZ, hour: "2-digit", minute: "2-digit" }) : "—";
export const fechaCorta = (t) => new Date(t + (t.length === 10 ? "T12:00:00" : "")).toLocaleDateString("es-MX", { timeZone: TZ, day: "numeric", month: "short" });
export const pesos = (n) => "$" + Math.round(n).toLocaleString("es-MX");
export const num = (n, d = 0) => Number(n).toLocaleString("es-MX", { minimumFractionDigits: d, maximumFractionDigits: d });

/* Carga todo lo que la demo necesita en una sola vuelta */
export async function cargarBase() {
  const hoy = hoyMX();
  const hace30 = new Date(Date.now() - 30 * 864e5).toISOString();
  const d30 = new Date(Date.now() - 30 * 864e5).toISOString().slice(0, 10);
  const [emp, uni, asisHoy, asisDia, cargas, rep, gas, pres, metas, hitos, avance] = await Promise.all([
    sb.from("empleados").select("*").order("id"),
    sb.from("unidades").select("*").order("id"),
    sb.from("asistencias").select("*").eq("fecha", hoy),
    sb.from("v_asistencia_dia").select("*"),
    sb.from("cargas_diesel").select("*").gte("fecha", hace30).order("fecha", { ascending: false }),
    sb.from("reparaciones").select("*").order("fecha", { ascending: false }),
    sb.from("gastos").select("*").gte("fecha", d30).order("fecha", { ascending: false }),
    sb.from("presupuestos").select("*"),
    sb.from("metas").select("*").order("id"),
    sb.from("hitos").select("*").order("id"),
    sb.from("avance_diario").select("*").order("fecha")
  ]);
  const err = [emp, uni, asisHoy, asisDia, cargas, rep, gas, pres, metas, hitos, avance].find(r => r.error);
  if (err) throw err.error;
  return { hoy, empleados: emp.data, unidades: uni.data, asisHoy: asisHoy.data, asisDia: asisDia.data, cargas: cargas.data,
    reparaciones: rep.data, gastos: gas.data, presupuestos: pres.data, metas: metas.data, hitos: hitos.data, avance: avance.data };
}

export async function cargarOficina() {
  const { data, error } = await sb.from("gastos_oficina").select("*").order("creado", { ascending: false }).limit(100);
  if (error) throw error;
  return data;
}

export async function cargarCapturas() {
  const { data, error } = await sb.from("capturas").select("*").order("creado", { ascending: false }).limit(50);
  if (error) throw error;
  return data;
}

const urls = new Map();
export async function urlFoto(path) {
  if (!path) return null;
  if (urls.has(path)) return urls.get(path);
  const { data } = await sb.storage.from("capturas").createSignedUrl(path, 3600);
  urls.set(path, data?.signedUrl || null);
  return data?.signedUrl || null;
}

/* Une los datos base con lo que capturó este visitante como chofer */
export function calcular(base, capturas, oficina = []) {
  const hoy = base.hoy;
  const deHoy = capturas.filter(c => new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(new Date(c.creado)) === hoy);
  const entrada = [...deHoy].reverse().find(c => c.tipo === "entrada");
  const salida = deHoy.find(c => c.tipo === "salida");
  const inicio = [...deHoy].reverse().find(c => c.tipo === "inicio_viaje");
  const fin = deHoy.find(c => c.tipo === "fin_viaje");
  const tickets = capturas.filter(c => c.tipo === "ticket");

  // Personal
  const empById = Object.fromEntries(base.empleados.map(e => [e.id, e]));
  const filas = base.empleados.map(e => {
    const a = base.asisHoy.find(x => x.empleado_id === e.id);
    if (e.id === CHOFER.id) {
      if (entrada) return { ...e, estado: "presente", entrada: entrada.creado, salida: salida?.creado, retardo: false, captura: entrada };
      return { ...e, estado: "pendiente" };
    }
    if (!a) return { ...e, estado: "pendiente" };
    return { ...e, estado: a.falta ? "falta" : "presente", entrada: a.entrada, salida: a.salida, retardo: a.retardo };
  });
  const presentes = filas.filter(f => f.estado === "presente").length;
  const faltas = filas.filter(f => f.estado === "falta").length;
  const retardos = filas.filter(f => f.retardo).length;

  // Unidades
  const unidades = base.unidades.map(u => {
    const r = { ...u, chofer: empById[u.chofer_id]?.nombre };
    if (u.id === CHOFER.unidad) {
      if (inicio && !fin) { r.estado = "en ruta"; r.salida = inicio.creado; r.llegada = new Date(new Date(inicio.creado).getTime() + 4.5 * 36e5).toISOString(); }
      if (fin) { r.estado = "entregado"; }
    }
    const rep = base.reparaciones.filter(x => x.unidad_id === u.id);
    const car = base.cargas.filter(x => x.unidad_id === u.id);
    const tk = u.id === CHOFER.unidad ? tickets : [];
    const litros = car.reduce((s, x) => s + +x.litros, 0) + tk.reduce((s, x) => s + (+x.datos?.litros || 0), 0);
    const diesel = car.reduce((s, x) => s + x.litros * x.precio, 0) + tk.reduce((s, x) => s + (+x.datos?.total || 0), 0);
    const kmRec = car.length > 1 ? car[0].km - car[car.length - 1].km : 0;
    r.litros30 = litros; r.diesel30 = diesel; r.km30 = kmRec;
    r.rend = car.length > 1 ? kmRec / car.slice(0, -1).reduce((s, x) => s + +x.litros, 0) : 0;
    r.reparaciones = rep; r.repTotal = rep.reduce((s, x) => s + +x.costo, 0);
    r.costoKm = kmRec ? (diesel + r.repTotal) / kmRec : 0;
    return r;
  });

  // Gastos (30 días) con combustible incluido
  const areas = {};
  base.gastos.forEach(g => { areas[g.area] = (areas[g.area] || 0) + +g.monto; });
  oficina.forEach(g => { areas[g.area] = (areas[g.area] || 0) + +g.monto; });
  areas["Combustible"] = unidades.reduce((s, u) => s + u.diesel30, 0);
  const presup = Object.fromEntries(base.presupuestos.map(p => [p.area, +p.mensual]));
  presup["Combustible"] = 1450000;
  const totalGastos = Object.values(areas).reduce((a, b) => a + b, 0);

  // Avance
  const ultimo = base.avance[base.avance.length - 1];
  const sobrePlan = ultimo ? (ultimo.real / ultimo.plan - 1) * 100 : 0;

  // Alertas
  const alertas = [];
  const pm = areas["Mantenimiento"] / presup["Mantenimiento"] * 100;
  if (pm > 100) alertas.push({ c: "rojo", t: `Mantenimiento al ${Math.round(pm)}% del presupuesto`, d: "últimos 30 días" });
  const u14 = unidades.find(u => u.id === 14);
  if (u14 && u14.rend < u14.rend_meta) alertas.push({ c: "ambar", t: `Unidad 14 rinde ${num(u14.rend, 2)} km/L`, d: `meta ${num(u14.rend_meta, 1)}` });
  const taller = unidades.filter(u => u.estado === "en taller");
  taller.forEach(u => alertas.push({ c: "ambar", t: `${u.nombre} en taller`, d: u.reparaciones[0]?.concepto || "" }));
  if (retardos) alertas.push({ c: "ambar", t: `${retardos} retardos hoy`, d: "personal" });
  base.hitos.filter(h => h.hecho).slice(-1).forEach(h => alertas.push({ c: "verde", t: h.nombre, d: "hito cumplido" }));

  const admin30 = areas["Administración"] || 0;
  const ofiHoy = oficina.filter(g => new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(new Date(g.creado)) === hoy);
  const sinFactura = oficina.filter(g => !g.factura);
  if (sinFactura.length) alertas.push({ c: "ambar", t: `${sinFactura.length} gasto${sinFactura.length > 1 ? "s" : ""} de oficina sin factura`, d: "administración" });
  return { oficina, ofiHoy, admin30, sinFactura, filas, presentes, faltas, retardos, total: base.empleados.length, unidades, areas, presup, totalGastos, sobrePlan,
    alertas, deHoy, entrada, salida, inicio, fin, tickets, enRuta: unidades.filter(u => u.estado === "en ruta").length };
}

/* Posición de una unidad sobre su ruta: va y viene para que el mapa siempre se vea vivo */
export function posicion(u, ahora = Date.now()) {
  const pts = u.puntos || [];
  if (pts.length < 2 || u.estado !== "en ruta") return { p: pts[0] || [19.0414, -98.2063], avance: u.estado === "entregado" ? 1 : 0 };
  const s = new Date(u.salida).getTime(), l = new Date(u.llegada).getTime(), dur = Math.max(l - s, 1);
  let f = (ahora - s) / dur;
  if (f < 0) f = 0;
  const ciclo = f % 2, ida = ciclo <= 1, t = ida ? ciclo : 2 - ciclo;
  const segs = []; let tot = 0;
  for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); segs.push(d); tot += d; }
  let objetivo = t * tot, i = 0;
  while (i < segs.length - 1 && objetivo > segs[i]) { objetivo -= segs[i]; i++; }
  const k = segs[i] ? objetivo / segs[i] : 0;
  const a = pts[i], b = pts[i + 1];
  return { p: [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k], avance: t, regreso: !ida };
}

/* ===== Cobranza ===== */
export async function cargarCobranza() {
  const [cli, fac, pag] = await Promise.all([
    sb.from("clientes").select("*").order("id"),
    sb.from("facturas_cobrar").select("*").order("vence"),
    sb.from("pagos_visita").select("*").order("creado", { ascending: false })
  ]);
  const err = [cli, fac, pag].find(r => r.error);
  if (err) throw err.error;
  return { clientes: cli.data, facturas: fac.data, pagos: pag.data };
}

export function calcularCobranza(cob, hoy) {
  const h = new Date(hoy + "T12:00:00").getTime();
  const pagadoVisita = {};
  cob.pagos.forEach(p => { pagadoVisita[p.factura_id] = (pagadoVisita[p.factura_id] || 0) + +p.monto; });
  const facturas = cob.facturas.map(f => {
    const saldo = Math.max(0, +f.monto - +f.pagado - (pagadoVisita[f.id] || 0));
    const diasVencida = Math.round((h - new Date(f.vence + "T12:00:00").getTime()) / 864e5);
    return { ...f, saldo, diasVencida, cobradaHoy: !!pagadoVisita[f.id] };
  });
  const tramo = (d) => d <= 0 ? "Al corriente" : d <= 30 ? "1 a 30 días" : d <= 60 ? "31 a 60 días" : "Más de 60 días";
  const tramos = { "Al corriente": 0, "1 a 30 días": 0, "31 a 60 días": 0, "Más de 60 días": 0 };
  facturas.filter(f => f.saldo > 0.5).forEach(f => { tramos[tramo(f.diasVencida)] += f.saldo; });
  const porCliente = cob.clientes.map(c => {
    const fs = facturas.filter(f => f.cliente_id === c.id);
    const pend = fs.filter(f => f.saldo > 0.5);
    return { ...c, facturas: fs, pendientes: pend.length, saldo: pend.reduce((s, f) => s + f.saldo, 0),
      vencido: pend.filter(f => f.diasVencida > 0).reduce((s, f) => s + f.saldo, 0), maxDias: Math.max(0, ...pend.map(f => f.diasVencida)) };
  }).sort((a, b) => b.vencido - a.vencido || b.saldo - a.saldo);
  const porCobrar = facturas.reduce((s, f) => s + f.saldo, 0);
  const vencido = facturas.filter(f => f.diasVencida > 0).reduce((s, f) => s + f.saldo, 0);
  const hoyMs = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Mexico_City" });
  const cobradoHoy = cob.pagos.filter(p => hoyMs.format(new Date(p.creado)) === hoy).reduce((s, p) => s + +p.monto, 0);
  return { facturas, porCliente, porCobrar, vencido, tramos, cobradoHoy, mas60: tramos["Más de 60 días"] };
}
