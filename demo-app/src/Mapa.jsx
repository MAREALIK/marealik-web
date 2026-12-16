import { useEffect, useRef, useState } from "react";
import maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { posicion } from "./datos.js";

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
      const { p } = posicion(u);
      let mk = marcas.current[u.id];
      if (!mk) {
        const el = document.createElement("button");
        el.type = "button"; el.setAttribute("aria-label", u.nombre);
        el.onclick = () => alElegir(u.id);
        mk = new maplibregl.Marker({ element: el }).setLngLat([p[1], p[0]]).addTo(m);
        marcas.current[u.id] = mk;
      }
      const el = mk.getElement();
      el.className = "marcador" + (u.estado === "en taller" ? " taller" : u.estado === "en patio" ? " patio" : "") + (u.id === 14 ? " mia" : "");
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
      const { p } = posicion(u);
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
