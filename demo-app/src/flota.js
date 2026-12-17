/* Estado de cada camión para el mapa de la flotilla */
export const PUEBLA = { lat: 19.0414, lng: -98.2063 };
export const BASES = { taller: { lat: 19.0414, lng: -98.2063, dx: -3.4, dz: 2.2 }, patio: { lat: 19.0414, lng: -98.2063, dx: 3.4, dz: 2.2 } };

export const SEM = {
  ok: { hex: 0x2bd48a, css: "#2BD48A", t: "A tiempo", corto: "" },
  retraso: { hex: 0xffb547, css: "#FFB547", t: "Retrasadas", corto: "retraso" },
  detenida: { hex: 0xff5c7a, css: "#FF5C7A", t: "Detenidas", corto: "detenida" },
  taller: { hex: 0xb48cff, css: "#B48CFF", t: "En taller", corto: "taller" },
  patio: { hex: 0x6ec1ff, css: "#6EC1FF", t: "En patio", corto: "patio" },
  entregado: { hex: 0x00d1c1, css: "#00D1C1", t: "Entregaron", corto: "entregó" }
};

// w = tamaño de las luces; etq = lleva nombre en el mapa
export const CIUDADES = [
  { n: "Ciudad de México", lat: 19.43, lng: -99.13, w: 3.2, etq: 1, siempre: 1 }, { n: "Puebla", lat: 19.04, lng: -98.21, w: 1.8, etq: 1, siempre: 1 },
  { n: "Monterrey", lat: 25.67, lng: -100.31, w: 2.2, etq: 1, siempre: 1 }, { n: "Guadalajara", lat: 20.67, lng: -103.35, w: 2.3, etq: 1, siempre: 1 },
  { n: "Mérida", lat: 20.97, lng: -89.62, w: 1.1, etq: 1, siempre: 1 }, { n: "Veracruz", lat: 19.17, lng: -96.13, w: 0.9, etq: 1 },
  { n: "Oaxaca", lat: 17.06, lng: -96.72, w: 0.7, etq: 1 }, { n: "Querétaro", lat: 20.59, lng: -100.39, w: 1.1, etq: 1 },
  { n: "Acapulco", lat: 16.85, lng: -99.88, w: 0.8, etq: 1 }, { n: "Tijuana", lat: 32.51, lng: -117.04, w: 1.6, etq: 1, siempre: 1 },
  { n: "Cancún", lat: 21.16, lng: -86.85, w: 0.9, etq: 1, siempre: 1 }, { n: "Chihuahua", lat: 28.63, lng: -106.07, w: 0.9, etq: 1 },
  { n: "Hermosillo", lat: 29.07, lng: -110.96, w: 0.9, etq: 1 }, { n: "San Luis Potosí", lat: 22.15, lng: -100.98, w: 1, etq: 1 },
  { n: "Villahermosa", lat: 17.99, lng: -92.93, w: 0.8, etq: 1 }, { n: "Toluca", lat: 19.29, lng: -99.66, w: 1.2 },
  { n: "León", lat: 21.12, lng: -101.68, w: 1.4 }, { n: "Cuernavaca", lat: 18.92, lng: -99.23, w: 0.8 }, { n: "Tlaxcala", lat: 19.31, lng: -98.24, w: 0.5 },
  { n: "Pachuca", lat: 20.1, lng: -98.76, w: 0.6 }, { n: "Xalapa", lat: 19.54, lng: -96.91, w: 0.6 }, { n: "Córdoba", lat: 18.88, lng: -96.93, w: 0.5 },
  { n: "Orizaba", lat: 18.85, lng: -97.1, w: 0.5 }, { n: "Tehuacán", lat: 18.46, lng: -97.39, w: 0.5 }, { n: "Celaya", lat: 20.52, lng: -100.81, w: 0.7 },
  { n: "Irapuato", lat: 20.68, lng: -101.35, w: 0.6 }, { n: "Morelia", lat: 19.7, lng: -101.19, w: 0.9 }, { n: "Aguascalientes", lat: 21.88, lng: -102.29, w: 1 },
  { n: "Saltillo", lat: 25.42, lng: -101.0, w: 1 }, { n: "Matehuala", lat: 23.65, lng: -100.65, w: 0.3 }, { n: "Torreón", lat: 25.54, lng: -103.41, w: 1 },
  { n: "Durango", lat: 24.02, lng: -104.67, w: 0.7 }, { n: "Zacatecas", lat: 22.77, lng: -102.58, w: 0.6 }, { n: "Culiacán", lat: 24.81, lng: -107.39, w: 0.9 },
  { n: "Mazatlán", lat: 23.25, lng: -106.41, w: 0.6 }, { n: "Ciudad Juárez", lat: 31.69, lng: -106.42, w: 1.4 }, { n: "Mexicali", lat: 32.62, lng: -115.45, w: 1 },
  { n: "Ensenada", lat: 31.87, lng: -116.6, w: 0.5 }, { n: "La Paz", lat: 24.14, lng: -110.31, w: 0.4 }, { n: "Los Cabos", lat: 22.9, lng: -109.9, w: 0.4 },
  { n: "Nuevo Laredo", lat: 27.48, lng: -99.51, w: 0.6 }, { n: "Reynosa", lat: 26.08, lng: -98.29, w: 0.8 }, { n: "Matamoros", lat: 25.87, lng: -97.5, w: 0.6 },
  { n: "Tampico", lat: 22.25, lng: -97.86, w: 0.8 }, { n: "Ciudad Victoria", lat: 23.74, lng: -99.15, w: 0.5 }, { n: "Coatzacoalcos", lat: 18.15, lng: -94.45, w: 0.6 },
  { n: "Ciudad del Carmen", lat: 18.65, lng: -91.83, w: 0.4 }, { n: "Campeche", lat: 19.85, lng: -90.53, w: 0.4 }, { n: "Tuxtla Gutiérrez", lat: 16.75, lng: -93.12, w: 0.7 },
  { n: "Chilpancingo", lat: 17.55, lng: -99.5, w: 0.4 }, { n: "Iguala", lat: 18.35, lng: -99.53, w: 0.3 }, { n: "Tepic", lat: 21.5, lng: -104.89, w: 0.5 },
  { n: "Colima", lat: 19.24, lng: -103.72, w: 0.4 }, { n: "Puerto Vallarta", lat: 20.65, lng: -105.23, w: 0.5 }, { n: "Chetumal", lat: 18.5, lng: -88.3, w: 0.3 },
  { n: "Playa del Carmen", lat: 20.63, lng: -87.08, w: 0.4 }, { n: "Tapachula", lat: 14.9, lng: -92.26, w: 0.4 }, { n: "Los Mochis", lat: 25.79, lng: -108.99, w: 0.5 },
  { n: "Ciudad Obregón", lat: 27.49, lng: -109.94, w: 0.5 }, { n: "Monclova", lat: 26.9, lng: -101.42, w: 0.4 }, { n: "Poza Rica", lat: 20.53, lng: -97.46, w: 0.4 }
];

const RETRASO = 50 * 60e3;

/* sem: color del semáforo · f: avance sobre la ruta (0 a 1) · oculto: aún no sale (solo al repetir el día) */
export function estadoUnidad(u, T = Date.now(), replay = false) {
  if (u.estado === "en taller") return { sem: "taller", f: 0 };
  if (u.estado === "en patio") return { sem: "patio", f: 0 };
  if (u.estado === "entregado") return { sem: "entregado", f: 1 };
  const s = new Date(u.salida).getTime(), l = new Date(u.llegada).getTime(), dur = Math.max(l - s, 1);
  const tarde = u.incidente === "retraso" ? RETRASO : 0;
  let f = (T - s - tarde) / dur;
  const llegada = l + tarde;
  if (replay) {
    if (T < s) return { sem: "ok", f: 0, oculto: true, llegada };
    if (u.incidente === "detenida" && f >= 0.25) return { sem: "detenida", f: 0.25, llegada: null };
    if (f >= 1) return { sem: "entregado", f: 1, llegada };
    return { sem: u.incidente === "retraso" && f > 0.4 ? "retraso" : "ok", f: Math.max(f, 0), llegada };
  }
  if (u.incidente === "detenida") return { sem: "detenida", f: Math.min(Math.max(f, 0.04), 0.25), llegada: null };
  f = Math.max(f, 0);
  const ciclo = f % 2, regreso = ciclo > 1;
  return { sem: u.incidente === "retraso" ? "retraso" : "ok", f: regreso ? 2 - ciclo : ciclo, regreso, llegada };
}

/* Punto aproximado (lat, lng) de la unidad y ciudad más cercana */
export function dondeVa(u, f) {
  const pts = u.puntos || [];
  if (pts.length < 2) return { lat: PUEBLA.lat, lng: PUEBLA.lng, cerca: "Puebla" };
  const segs = []; let tot = 0;
  for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); segs.push(d); tot += d; }
  let o = f * tot, i = 0;
  while (i < segs.length - 1 && o > segs[i]) { o -= segs[i]; i++; }
  const k = segs[i] ? Math.min(1, o / segs[i]) : 0, a = pts[i], b = pts[i + 1];
  const lat = a[0] + (b[0] - a[0]) * k, lng = a[1] + (b[1] - a[1]) * k;
  let mejor = null, md = 1e9;
  CIUDADES.forEach(c => { const d = Math.hypot(c.lat - lat, (c.lng - lng) * 0.92); if (d < md) { md = d; mejor = c.n; } });
  return { lat, lng, cerca: mejor, km: Math.round(md * 111) };
}

export const conteo = (unidades, T, replay) => {
  const c = { todas: 0, ok: 0, retraso: 0, detenida: 0, taller: 0, patio: 0, entregado: 0 };
  unidades.forEach(u => { const e = estadoUnidad(u, T, replay); if (e.oculto) return; c[e.sem]++; c.todas++; });
  return c;
};
