import { useEffect, useRef, useState } from "react";
import maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { estadoUnidad, dondeVa } from "./flota.js";

/* Misma posición que el mapa 3D: en taller o patio se queda en su base, si no, sobre su ruta */
const donde = (u) => {
  const e = estadoUnidad(u), pts = u.puntos || [];
  if (!pts.length) return { p: [19.0414, -98.2063], e };
  if (e.sem === "taller" || e.sem === "patio") return { p: pts[0], e };
  if (e.sem === "entregado") return { p: pts[pts.length - 1], e };
  const d = dondeVa(u, e.f); return { p: [d.lat, d.lng], e };
};

const ESTILO = "https://tiles.openfreemap.org/styles/dark";

export default function Mapa({ unidades, sel, alElegir }) {
  const caja = useRef(null), mapa = useRef(null), marcas = useRef({}), datos = useRef(unidades);
  const [falla, setFalla] = useState(false);
  datos.current = unidades;

  useEffect(() => {
    let m;
    try {
      m = new maplibregl.Map({ container: caja.current, style: ESTILO, center: [-97.9, 19.1], zoom: 6.3, attributionControl: { compact: true }, cooperativeGestures: true });
    } catch (e) { setFalla(true); return; }
    mapa.current = m;
    m.addControl(new maplibregl.NavigationControl({ showCompass: false }), "top-right");
    // el estilo del mapa pide íconos que no trae: se ponen vacíos para no llenar la consola de avisos
    m.on("styleimagemissing", (e) => { if (!m.hasImage(e.id)) m.addImage(e.id, { width: 1, height: 1, data: new Uint8Array(4) }); });
    m.on("error", (e) => { if (!m.isStyleLoaded() && String(e?.error?.message || "").match(/style|fetch|load/i)) setFalla(true); });
    m.on("load", () => {
      m.addSource("ruta", { type: "geojson", data: { type: "FeatureCollection", features: [] } });
      m.addLayer({ id: "ruta-brillo", type: "line", source: "ruta", paint: { "line-color": "#00D1C1", "line-width": 8, "line-opacity": 0.18, "line-blur": 4 } });
      m.addLayer({ id: "ruta", type: "line", source: "ruta", paint: { "line-color": "#00D1C1", "line-width": 2.5, "line-dasharray": [2, 1.5] } });
      pinta();
    });
    const id = setInterval(pinta, 2000);
    return () => { clearInterval(id); m.remove(); marcas.current = {}; };
  }, []);

  const pinta = () => {
    const m = mapa.current; if (!m) return;
    datos.current.forEach(u => {
      const { p, e } = donde(u);
      let mk = marcas.current[u.id];
      if (!mk) {
        const el = document.createElement("button");
        el.type = "button"; el.setAttribute("aria-label", u.nombre);
        el.onclick = () => alElegir(u.id);
        mk = new maplibregl.Marker({ element: el }).setLngLat([p[1], p[0]]).addTo(m);
        marcas.current[u.id] = mk;
      }
      const el = mk.getElement();
      // classList, no className: maplibre necesita sus propias clases para fijar el marcador en su coordenada
      el.classList.add("marcador");
      ["taller", "patio", "retraso", "detenida", "entregado"].forEach(k => el.classList.toggle(k, e.sem === k));
      el.classList.toggle("mia", u.id === 14);
      el.textContent = String(u.id).padStart(2, "0");
      mk.setLngLat([p[1], p[0]]);
    });
  };

  useEffect(() => {
    const m = mapa.current; if (!m) return;
    const u = unidades.find(x => x.id === sel);
    const pon = () => {
      const src = m.getSource("ruta"); if (!src || !u) return;
      const pts = (u.puntos || []).map(([a, b]) => [b, a]);
      src.setData({ type: "FeatureCollection", features: pts.length > 1 ? [{ type: "Feature", geometry: { type: "LineString", coordinates: pts } }] : [] });
      const { p } = donde(u);
      m.easeTo({ center: [p[1], p[0]], zoom: pts.length > 1 ? 7 : 11, duration: 900 });
    };
    if (m.isStyleLoaded()) pon(); else m.once("load", pon);
    pinta();
  }, [sel, unidades]);

  return (
    <div className="mapa" role="region" aria-label="Mapa de unidades">
      <div ref={caja} style={{ position: "absolute", inset: 0 }} />
      {falla && <div className="vacio" style={{ position: "absolute", inset: 16, display: "grid", placeItems: "center" }}>El mapa no cargó. Revisa tu conexión y recarga.</div>}
    </div>
  );
}
