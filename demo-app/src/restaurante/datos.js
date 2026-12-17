import { sb } from "../sb.js";

const TZ = "America/Mexico_City";
export const hoyMX = () => new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(new Date());
export const hora = (t) => t ? new Date(t).toLocaleTimeString("es-MX", { timeZone: TZ, hour: "2-digit", minute: "2-digit" }) : "—";
export const pesos = (n) => "$" + Math.round(n || 0).toLocaleString("es-MX");
export const num = (n, d = 1) => Number(n || 0).toLocaleString("es-MX", { minimumFractionDigits: 0, maximumFractionDigits: d });
export const cant = (n, u) => `${num(n, u === "pza" || u === "hoja" ? 0 : 2)} ${u}`;
const fechaMX = (t) => new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(new Date(t));
const minutosMX = (d) => { const [h, m] = new Intl.DateTimeFormat("en-GB", { timeZone: TZ, hour: "2-digit", minute: "2-digit", hour12: false }).format(d).split(":"); return +h * 60 + +m; };

export const EMPRESA_R = { nombre: "Kaiyō Sushi & Ramen", rfc: "KSR190315JP4", dir: "Blvd. del Niño Poblano 2510, Puebla, Pue.", tel: "222 555 0188", banco: "Banorte · CLABE 0726 5000 9876 5432 10" };
export const COCINERO = { id: 2, nombre: "Diego Morales", puesto: "Cocinero", sucursal: 1 };
export const MESERA = { nombre: "Paola Méndez" };
export const GERENTE = { nombre: "Andrea Solís" };
export const EQUIPOS = [{ n: "Cámara fría", min: 0, max: 5 }, { n: "Refrigerador de barra", min: 0, max: 5 }, { n: "Congelador", min: -25, max: -15 }];

export async function cargarBase() {
  const t = (n, q) => q ? sb.from(n).select("*").order(q) : sb.from(n).select("*");
  const res = await Promise.all([
    t("r_sucursales", "id"), t("r_proveedores", "id"), t("r_insumos", "id"), t("r_platillos", "id"), t("r_receta"), t("r_empleados", "id"),
    t("r_stock_inicio"), sb.from("r_ventas_base").select("*").order("hora"), t("r_asistencias"), t("r_pedidos_compra", "id"),
    t("r_merma_base", "hora"), t("r_temperaturas_base", "hora"), t("r_conteo_ayer"), t("r_ventas_dia", "fecha"), t("r_platillo_mes")
  ]);
  const e = res.find(r => r.error); if (e) throw e.error;
  const [suc, prov, ins, pla, rec, emp, stock, ventas, asis, ped, merma, temps, conteo, dias, mes] = res.map(r => r.data);
  const receta = {}; rec.forEach(r => (receta[r.platillo_id] ||= []).push(r));
  return { hoy: hoyMX(), sucursales: suc, proveedores: prov, insumos: ins, platillos: pla, receta, empleados: emp, stockInicio: stock,
    ventasBase: ventas, asistencias: asis, pedidos: ped, mermaBase: merma, tempsBase: temps, conteoAyer: conteo, ventasDia: dias, platilloMes: mes };
}

export async function cargarEventos() {
  const { data, error } = await sb.from("r_eventos").select("*").order("creado", { ascending: false }).limit(300);
  if (error) throw error;
  return data;
}

const junta = (items) => { const m = {}; items.forEach(i => { m[i.p] = (m[i.p] || 0) + i.c; }); return Object.entries(m).map(([p, c]) => ({ p: +p, c })); };
export const costoPlatillo = (base, pid) => (base.receta[pid] || []).reduce((s, r) => s + r.cantidad * base.insumos.find(i => i.id === r.insumo_id).costo, 0);

/* Junta los datos de ejemplo (que avanzan con el reloj) con lo que capturó este visitante */
export function calcular(base, eventos, ahora = new Date()) {
  const hoy = base.hoy;
  const evHoy = eventos.filter(e => fechaMX(e.creado) === hoy);
  const T = ahora.getTime();
  const ins = Object.fromEntries(base.insumos.map(i => [i.id, i]));
  const pla = Object.fromEntries(base.platillos.map(p => [p.id, p]));

  // Ventas: las de ejemplo hasta este minuto + las que capturó el visitante como mesero
  const ventas = [
    ...base.ventasBase.filter(v => new Date(v.hora).getTime() <= T).map(v => ({ ...v, items: junta(v.items), propia: false })),
    ...evHoy.filter(e => e.tipo === "venta").map(e => ({ id: e.id, sucursal_id: e.sucursal_id, hora: e.creado, mesa: e.datos.mesa, mesero: e.datos.mesero, items: e.datos.items, total: e.datos.total, propia: true }))
  ].sort((a, b) => new Date(b.hora) - new Date(a.hora));

  const S = {}; // por sucursal
  base.sucursales.forEach(s => { S[s.id] = { id: s.id, nombre: s.nombre, ventas: 0, tickets: 0, consumo: {}, entradas: {}, merma: {}, mermaPesos: 0, costoVendido: 0, porHora: Array(24).fill(0), platillos: {} }; });
  ventas.forEach(v => {
    const s = S[v.sucursal_id]; if (!s) return;
    s.ventas += +v.total; s.tickets += 1;
    s.porHora[+new Intl.DateTimeFormat("en-GB", { timeZone: TZ, hour: "2-digit", hour12: false }).format(new Date(v.hora)) % 24] += +v.total;
    v.items.forEach(it => {
      s.platillos[it.p] = (s.platillos[it.p] || 0) + it.c;
      (base.receta[it.p] || []).forEach(r => { if ((it.sin || []).includes(r.insumo_id)) return; s.consumo[r.insumo_id] = (s.consumo[r.insumo_id] || 0) + r.cantidad * it.c; s.costoVendido += r.cantidad * it.c * ins[r.insumo_id].costo; });
    });
  });

  // Entradas de proveedor: las ya recibidas hoy + las que recibió el visitante
  const recibidos = new Set(evHoy.filter(e => e.tipo === "recepcion").map(e => e.datos.pedido_id));
  base.pedidos.filter(p => p.estado === "recibido" && p.fecha === hoy).forEach(p => p.items.forEach(it => { S[p.sucursal_id].entradas[it.i] = (S[p.sucursal_id].entradas[it.i] || 0) + it.c; }));
  evHoy.filter(e => e.tipo === "recepcion").forEach(e => (e.datos.items || []).forEach(it => { S[e.sucursal_id].entradas[it.i] = (S[e.sucursal_id].entradas[it.i] || 0) + +it.c; }));
  const pendientes = base.pedidos.filter(p => p.estado === "pendiente" && !recibidos.has(p.id));

  // Mermas
  const mermas = [
    ...base.mermaBase.filter(m => new Date(m.hora).getTime() <= T).map(m => ({ ...m, creado: m.hora, propia: false })),
    ...evHoy.filter(e => e.tipo === "merma").map(e => ({ id: e.id, sucursal_id: e.sucursal_id, insumo_id: e.datos.i, cantidad: +e.datos.c, motivo: e.datos.motivo, creado: e.creado, quien: e.datos.quien, foto_path: e.foto_path, propia: true }))
  ];
  mermas.forEach(m => { const s = S[m.sucursal_id]; s.merma[m.insumo_id] = (s.merma[m.insumo_id] || 0) + m.cantidad; s.mermaPesos += m.cantidad * ins[m.insumo_id].costo; });

  // Pronóstico: lo que se espera vender el resto del día (patrón de un día normal), en orden de hora
  const futuras = base.ventasBase.filter(v => new Date(v.hora).getTime() > T);
  const usoFuturo = {}; // "suc-insumo" -> [{t, c}]
  futuras.forEach(v => v.items.forEach(it => (base.receta[it.p] || []).forEach(r => {
    (usoFuturo[v.sucursal_id + "-" + r.insumo_id] ||= []).push({ t: v.hora, c: r.cantidad * it.c });
  })));
  // Lo que falta por vender hoy según el patrón del día (para no exagerar el pronóstico a deshoras)
  const minAhora = minutosMX(ahora);
  const inventario = [];
  base.sucursales.forEach(s => base.insumos.forEach(i => {
    const ini = +(base.stockInicio.find(x => x.sucursal_id === s.id && x.insumo_id === i.id)?.cantidad || 0);
    const sx = S[s.id];
    const stock = ini + (sx.entradas[i.id] || 0) - (sx.consumo[i.id] || 0) - (sx.merma[i.id] || 0);
    let seAcaba = null, faltaHoy = 0, acum = 0;
    for (const u of usoFuturo[s.id + "-" + i.id] || []) { acum += u.c; if (!seAcaba && acum > stock) seAcaba = hora(u.t); }
    if (acum > stock) faltaHoy = acum - Math.max(0, stock);
    const r = acum;
    inventario.push({ sucursal_id: s.id, insumo: i, inicio: ini, entradas: sx.entradas[i.id] || 0, consumo: sx.consumo[i.id] || 0, merma: sx.merma[i.id] || 0,
      stock: Math.max(0, stock), bajo: stock <= i.minimo, agotado: stock <= 0, seAcaba, faltaHoy, porVender: r, valor: Math.max(0, stock) * i.costo });
  }));

  // Asistencia: el cocinero (visitante) aparece solo cuando registra su entrada
  const entradaPropia = [...evHoy].reverse().find(e => e.tipo === "entrada");
  const asistencia = base.empleados.map(e => {
    const a = base.asistencias.find(x => x.empleado_id === e.id) || {};
    const llegada = e.id === COCINERO.id ? (entradaPropia ? entradaPropia.creado : null) : (a.entrada && new Date(a.entrada).getTime() <= T ? a.entrada : null);
    const [hh, mm] = e.entra.split(":").map(Number);
    const yaDebia = minAhora > hh * 60 + mm + 20;
    const retardo = e.id === COCINERO.id ? (llegada ? minutosMX(new Date(llegada)) > hh * 60 + mm + 10 : false) : a.retardo;
    const estado = llegada ? (retardo ? "retardo" : "presente") : (a.falta && yaDebia ? "falta" : yaDebia ? "sin registro" : "por llegar");
    return { ...e, llegada, estado, propia: e.id === COCINERO.id && !!entradaPropia };
  });

  // Temperaturas
  const temps = [
    ...base.tempsBase.filter(t => new Date(t.hora).getTime() <= T).map(t => ({ ...t, creado: t.hora })),
    ...evHoy.filter(e => e.tipo === "temperatura").map(e => ({ id: e.id, sucursal_id: e.sucursal_id, equipo: e.datos.equipo, grados: +e.datos.grados, creado: e.creado, quien: e.datos.quien, foto_path: e.foto_path, propia: true }))
  ].sort((a, b) => new Date(b.creado) - new Date(a.creado));
  const fueraRango = temps.filter(t => { const q = EQUIPOS.find(x => x.n === t.equipo); return q && (t.grados > q.max || t.grados < q.min); });

  // Conteo de anoche: diferencia entre lo que debía haber y lo contado
  const conteo = base.conteoAyer.map(c => ({ ...c, insumo: ins[c.insumo_id], dif: c.contado - c.teorico, pesos: (c.contado - c.teorico) * ins[c.insumo_id].costo }));

  // Totales
  const tot = Object.values(S).reduce((a, s) => ({ ventas: a.ventas + s.ventas, tickets: a.tickets + s.tickets, costo: a.costo + s.costoVendido, merma: a.merma + s.mermaPesos }), { ventas: 0, tickets: 0, costo: 0, merma: 0 });
  const platillosHoy = {}; Object.values(S).forEach(s => Object.entries(s.platillos).forEach(([p, c]) => { platillosHoy[p] = (platillosHoy[p] || 0) + c; }));
  const menu = base.platillos.map(p => {
    const costo = costoPlatillo(base, p.id), mes = base.platilloMes.find(x => x.platillo_id === p.id)?.vendidos || 0;
    return { ...p, costo, margen: p.precio - costo, margenPct: (p.precio - costo) / p.precio * 100, mes, hoy: platillosHoy[p.id] || 0 };
  });
  const popMedia = menu.reduce((s, p) => s + p.mes, 0) / menu.length, margenMedio = menu.reduce((s, p) => s + p.margenPct, 0) / menu.length;
  menu.forEach(p => { p.cuadrante = p.mes >= popMedia ? (p.margenPct >= margenMedio ? "estrella" : "caballo") : (p.margenPct >= margenMedio ? "enigma" : "perro"); });

  const alertas = [];
  inventario.filter(x => x.agotado).forEach(x => alertas.push({ c: "rojo", t: `${x.insumo.nombre} agotado en ${S[x.sucursal_id].nombre}`, d: "Ya no alcanza para los platillos que lo usan" }));
  inventario.filter(x => !x.agotado && x.seAcaba).forEach(x => alertas.push({ c: "rojo", t: `${x.insumo.nombre} se acaba a las ${x.seAcaba} en ${S[x.sucursal_id].nombre}`, d: `Quedan ${cant(x.stock, x.insumo.unidad)}; para la noche faltan ${cant(x.faltaHoy, x.insumo.unidad)}` }));
  inventario.filter(x => x.bajo && !x.agotado && !x.seAcaba).forEach(x => alertas.push({ c: "ambar", t: `${x.insumo.nombre} bajo el mínimo en ${S[x.sucursal_id].nombre}`, d: `${cant(x.stock, x.insumo.unidad)} · mínimo ${cant(x.insumo.minimo, x.insumo.unidad)}` }));
  fueraRango.slice(0, 2).forEach(t => alertas.push({ c: "rojo", t: `${t.equipo} a ${num(t.grados)} °C en ${S[t.sucursal_id].nombre}`, d: `Fuera de rango a las ${hora(t.creado)}` }));
  conteo.filter(c => c.pesos < -150).forEach(c => alertas.push({ c: "ambar", t: `Faltaron ${cant(-c.dif, c.insumo.unidad)} de ${c.insumo.nombre.toLowerCase()} en el conteo de anoche`, d: `${S[c.sucursal_id].nombre} · ${pesos(-c.pesos)}` }));
  pendientes.forEach(p => alertas.push({ c: "azul", t: `Pedido pendiente de ${base.proveedores.find(x => x.id === p.proveedor_id).nombre}`, d: `${S[p.sucursal_id].nombre} · llega a las ${p.llega.slice(0, 5)}` }));
  asistencia.filter(a => a.estado === "falta").forEach(a => alertas.push({ c: "ambar", t: `${a.nombre} no vino hoy`, d: `${a.puesto} · ${S[a.sucursal_id].nombre}` }));

  // Comandas de cocina (Angelópolis): las del visitante con su estado + las de ejemplo que avanzan solas
  const estados = {};
  [...evHoy].filter(e => e.tipo === "comanda").sort((a, b) => new Date(a.creado) - new Date(b.creado)).forEach(e => { (estados[e.datos.venta_id] ||= []).push({ estado: e.datos.estado, creado: e.creado, quien: e.datos.quien }); });
  const comandas = [
    ...ventas.filter(v => v.propia && v.sucursal_id === 1).map(v => {
      const h = estados[v.id] || [], ult = h[h.length - 1];
      const lista = h.find(x => x.estado === "lista");
      return { ...v, estado: ult?.estado || "nueva", desde: ult?.creado || v.hora, historial: h, minutos: lista ? Math.round((new Date(lista.creado) - new Date(v.hora)) / 60000) : null };
    }),
    ...base.ventasBase.filter(v => v.sucursal_id === 1 && new Date(v.hora).getTime() <= T && T - new Date(v.hora).getTime() < 16 * 60000).map(v => {
      const edad = (T - new Date(v.hora).getTime()) / 60000;
      return { ...v, items: junta(v.items), ejemplo: true, estado: edad < 3 ? "nueva" : edad < 11 ? "preparando" : "lista", desde: v.hora, historial: [] };
    })
  ].filter(c => c.estado !== "entregada").sort((a, b) => new Date(a.hora) - new Date(b.hora));

  // Lo que pasó hoy, para el panel en vivo
  const feed = [
    ...ventas.slice(0, 12).map(v => ({ k: "venta", id: "v" + v.id, creado: v.hora, v })),
    ...mermas.map(m => ({ k: "merma", id: "m" + m.id, creado: m.creado, m })),
    ...evHoy.filter(e => ["recepcion", "temperatura", "entrada", "checklist", "conteo", "corte", "pedido"].includes(e.tipo) || (e.tipo === "comanda" && e.datos.estado === "lista")).map(e => ({ k: e.tipo, id: e.id, creado: e.creado, e }))
  ].sort((a, b) => new Date(b.creado) - new Date(a.creado)).slice(0, 14);

  return { ahora, hoy, S, ventas, comandas, tot, inventario, pendientes, mermas, asistencia, temps, fueraRango, conteo, menu, alertas, feed, evHoy, ins, pla,
    costoPct: tot.ventas ? tot.costo / tot.ventas * 100 : 0, abierto: minAhora >= 11 * 60 && minAhora < 23 * 60, minAhora };
}

/* Qué se descuenta del inventario por un pedido */
export const EXTRAS = ["Picante extra", "Sin picante", "Salsa aparte", "Para llevar", "Alergia a mariscos", "Sin gluten si se puede"];
export const textoItem = (ins, pla, it) => [`${it.c}× ${pla[it.p].nombre}`, ...(it.sin || []).map(i => `sin ${ins[i].nombre.toLowerCase()}`), ...(it.extras || []).map(x => x.toLowerCase()), ...(it.nota ? [`“${it.nota}”`] : [])].join(" · ");
export function descuento(base, items) {
  const r = {};
  items.forEach(it => (base.receta[it.p] || []).forEach(x => { if ((it.sin || []).includes(x.insumo_id)) return; r[x.insumo_id] = (r[x.insumo_id] || 0) + x.cantidad * it.c; }));
  return Object.entries(r).map(([i, c]) => ({ insumo: base.insumos.find(x => x.id === +i), c })).sort((a, b) => b.c * b.insumo.costo - a.c * a.insumo.costo);
}
