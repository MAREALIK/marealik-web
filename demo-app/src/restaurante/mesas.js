/* Estado de las mesas de cada sucursal en un momento dado */
const TZ = "America/Mexico_City";
const minutosMX = (t) => { const [h, m] = new Intl.DateTimeFormat("en-GB", { timeZone: TZ, hour: "2-digit", minute: "2-digit", hour12: false }).format(new Date(t)).split(":"); return +h * 60 + +m; };

export const SUCURSALES_MAPA = [
  { id: 1, nombre: "Angelópolis", lat: 19.0262, lng: -98.2335, zona: "Vía Atlixcáyotl" },
  { id: 2, nombre: "Juárez", lat: 19.0505, lng: -98.2168, zona: "Av. Juárez, La Paz" },
  { id: 3, nombre: "Cholula", lat: 19.0628, lng: -98.3035, zona: "Recta a Cholula", proxima: "Abre en febrero" }
];
export const MESAS = 18;

export const COLOR_MESA = {
  libre: { hex: 0x5d7192, css: "#8DA2C0", t: "Libre" },
  ocupada: { hex: 0x00d1c1, css: "#00D1C1", t: "Ocupada" },
  espera: { hex: 0xffb547, css: "#FFB547", t: "Esperando comida" },
  cuenta: { hex: 0xff5c7a, css: "#FF5C7A", t: "Esperando la cuenta" }
};

// Cuando el restaurante está cerrado, la maqueta muestra la hora pico (3:00 p.m.)
export function momento(hoy, pico = false) {
  if (pico) return { T: new Date(hoy + "T15:00:00-06:00").getTime(), muestra: false, pico: true };
  const m = minutosMX(Date.now());
  if (m >= 13 * 60 && m < 23 * 60) return { T: Date.now(), muestra: false };
  if (m >= 11 * 60 && m < 13 * 60) return { T: new Date(hoy + "T15:00:00-06:00").getTime(), muestra: true, temprano: true };
  return { T: new Date(hoy + "T15:00:00-06:00").getTime(), muestra: true };
}

const junta = (items) => { const m = {}; items.forEach(i => { m[i.p] = (m[i.p] || 0) + i.c; }); return Object.entries(m).map(([p, c]) => ({ p: +p, c })); };

export function mesasDe(base, calc, sucId, T) {
  // comandas del visitante (mesero → cocina)
  const etapas = {};
  calc.evHoy.filter(e => e.tipo === "comanda").sort((a, b) => new Date(a.creado) - new Date(b.creado))
    .forEach(e => { (etapas[e.datos.venta_id] ||= []).push(e); });
  const ventas = [
    ...base.ventasBase.filter(v => v.sucursal_id === sucId).map(v => ({ ...v, items: junta(v.items), ejemplo: true })),
    ...calc.evHoy.filter(e => e.tipo === "venta" && e.sucursal_id === sucId).map(e => ({ id: e.id, sucursal_id: sucId, hora: e.creado, mesa: e.datos.mesa, mesero: e.datos.mesero, items: e.datos.items, total: e.datos.total, propia: true }))
  ].filter(v => { const h = new Date(v.hora).getTime(), ref = v.propia ? Date.now() : T; return h <= ref && ref - h < (v.propia ? 90 : 52) * 60000; })
    .sort((a, b) => new Date(a.hora) - new Date(b.hora));

  const mesas = Array.from({ length: MESAS }, (_, i) => ({ n: i + 1, estado: "libre" }));
  ventas.forEach(v => {
    // los pedidos que toma el visitante siempre van con la hora real, para que se vean al instante
    const ahora = v.propia ? Date.now() : T, edad = (ahora - new Date(v.hora).getTime()) / 60000;
    const m = mesas[(v.mesa - 1) % MESAS];
    const personas = Math.max(2, Math.min(6, v.items.reduce((s, x) => s + x.c, 0)));
    let estado, detalle, cocina = null;
    if (v.propia) {
      const h = etapas[v.id] || [], ult = h[h.length - 1]?.datos.estado || "nueva";
      if (ult === "entregada") { const t = (ahora - new Date(h[h.length - 1].creado).getTime()) / 60000; if (t > 50) return; estado = "ocupada"; detalle = `Comiendo · servida hace ${Math.round(t)} min`; }
      else if (ult === "lista") { estado = "ocupada"; detalle = "Lista en cocina · por servir"; cocina = "lista"; }
      else { estado = edad > 15 ? "espera" : "ocupada"; detalle = `En cocina · pidió hace ${Math.round(edad)} min`; cocina = ult === "preparando" ? "preparando" : "nueva"; }
    } else {
      const k = v.id % 7, cook = k === 5 ? 34 : 11;
      if (edad < cook) { estado = edad > 15 ? "espera" : "ocupada"; detalle = `En cocina · pidió hace ${Math.round(edad)} min`; cocina = edad < 3 ? "nueva" : "preparando"; }
      else if (edad < cook + 2) { estado = "ocupada"; detalle = "Lista en cocina · por servir"; cocina = "lista"; }
      else if (k === 3 && edad >= 25) { estado = "cuenta"; detalle = `Pidió la cuenta hace ${Math.round(edad - 21)} min`; }
      else if (edad < 40) { estado = "ocupada"; detalle = `Comiendo · llegaron hace ${Math.round(edad + 4)} min`; }
      else { const espera = edad - 40; estado = espera > 6 ? "cuenta" : "ocupada"; detalle = espera > 6 ? `Pidió la cuenta hace ${Math.round(espera)} min` : "Pidió la cuenta"; }
    }
    Object.assign(m, { estado, detalle, cocina, venta: v, personas, desde: v.hora, edad });
  });
  const ocupadas = mesas.filter(m => m.estado !== "libre").length;
  const enCocina = mesas.filter(m => m.cocina === "nueva" || m.cocina === "preparando").length;
  const listas = mesas.filter(m => m.cocina === "lista").length;
  // tiempo promedio de cocina en las últimas 2 horas
  const rec = base.ventasBase.filter(v => v.sucursal_id === sucId && new Date(v.hora).getTime() <= T && T - new Date(v.hora).getTime() < 120 * 60000);
  const prom = rec.length ? rec.reduce((s, v) => s + (v.id % 7 === 5 ? 34 : 11), 0) / rec.length : 0;
  const ventasHoy = base.ventasBase.filter(v => v.sucursal_id === sucId && new Date(v.hora).getTime() <= T).reduce((s, v) => s + +v.total, 0)
    + calc.evHoy.filter(e => e.tipo === "venta" && e.sucursal_id === sucId && new Date(e.creado).getTime() <= T).reduce((s, e) => s + +e.datos.total, 0);
  return { mesas, ocupadas, enCocina, listas, prom, ventasHoy, atencion: mesas.filter(m => m.estado === "espera" || m.estado === "cuenta").length };
}
