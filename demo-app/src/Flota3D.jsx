import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { Line2 } from "three/examples/jsm/lines/Line2.js";
import { LineGeometry } from "three/examples/jsm/lines/LineGeometry.js";
import { LineMaterial } from "three/examples/jsm/lines/LineMaterial.js";
import GEO from "./mexico.json";
import { CIUDADES, PUEBLA, BASES, estadoUnidad, SEM } from "./flota.js";

/* Mapa 3D de México con la flotilla moviéndose por sus rutas */
const LAT0 = 23.5, LNG0 = -102, K = 6, COS = Math.cos(LAT0 * Math.PI / 180);
const pr = (lat, lng, y = 0) => new THREE.Vector3((lng - LNG0) * COS * K, y, -(lat - LAT0) * K);
const SUELO = 1.2, ALTO = 1.25;

function circulo() {
  const c = document.createElement("canvas"); c.width = c.height = 64;
  const g = c.getContext("2d"), r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, "rgba(255,255,255,1)"); r.addColorStop(0.25, "rgba(255,255,255,.75)"); r.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = r; g.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
// números pseudoaleatorios fijos para que las luces de las ciudades no cambien
const azar = (s) => () => { s = (s * 16807) % 2147483647; return s / 2147483647; };

export default function Flota3D({ unidades, sel, alElegir, filtro = "todas", reloj, alFallar }) {
  const caja = useRef(null), etiquetas = useRef(null), vivo = useRef({});
  const props = useRef({}); props.current = { unidades, sel, alElegir, filtro, reloj };

  useEffect(() => {
    const el = caja.current;
    let renderer;
    try { renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true }); } catch (e) { alFallar?.(); return; }
    const quieto = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const W = () => el.clientWidth, H = () => el.clientHeight;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(W(), H());
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.1;
    el.appendChild(renderer.domElement);

    const escena = new THREE.Scene();
    const camara = new THREE.PerspectiveCamera(38, W() / H(), 1, 2000);
    escena.add(new THREE.HemisphereLight(0xbcd6ff, 0x0b1830, 1.5));
    const luz = new THREE.DirectionalLight(0xffffff, 2.2); luz.position.set(-60, 160, 90); escena.add(luz);

    const mat = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.8, metalness: 0.05, ...extra });
    const punto = circulo();
    const lineas = [];
    const linea = (pts, color, ancho, opacidad, y) => {
      const g = new LineGeometry(); g.setPositions(pts.flatMap(([lng, lat]) => { const v = pr(lat, lng, y); return [v.x, v.y, v.z]; }));
      const m = new LineMaterial({ color, linewidth: ancho, transparent: true, opacity: opacidad, depthWrite: false });
      m.resolution.set(W(), H());
      const l = new Line2(g, m); escena.add(l); lineas.push(m); return l;
    };

    // Mar con retícula de meridianos y paralelos
    const mar = new THREE.Mesh(new THREE.PlaneGeometry(900, 700), mat(0x061430, { roughness: 1 }));
    mar.rotation.x = -Math.PI / 2; mar.position.y = -0.2; escena.add(mar);
    const ret = [];
    for (let lng = -124; lng <= -80; lng += 4) { const a = pr(8, lng, 0), b = pr(38, lng, 0); ret.push(a.x, 0, a.z, b.x, 0, b.z); }
    for (let lat = 8; lat <= 38; lat += 4) { const a = pr(lat, -124, 0), b = pr(lat, -80, 0); ret.push(a.x, 0, a.z, b.x, 0, b.z); }
    const gr = new THREE.BufferGeometry(); gr.setAttribute("position", new THREE.Float32BufferAttribute(ret, 3));
    escena.add(new THREE.LineSegments(gr, new THREE.LineBasicMaterial({ color: 0x1b3a66, transparent: true, opacity: 0.35 })));

    // Países vecinos (planos y apagados) y México en relieve
    const forma = (ring) => new THREE.Shape(ring.map(([lng, lat]) => { const v = pr(lat, lng); return new THREE.Vector2(v.x, -v.z); }));
    GEO.vec.forEach(r => {
      const m = new THREE.Mesh(new THREE.ShapeGeometry(forma(r)), mat(0x0c1c38, { roughness: 1 }));
      m.rotation.x = -Math.PI / 2; m.position.y = 0.05; escena.add(m);
      linea(r, 0x2a4a78, 1, 0.5, 0.1);
    });
    const mMx = mat(0x14305a, { roughness: 0.7, emissive: 0x0a2246, emissiveIntensity: 0.6 });
    const mLado = mat(0x0b2147, { emissive: 0x00d1c1, emissiveIntensity: 0.12 });
    GEO.mx.forEach(r => {
      const g = new THREE.ExtrudeGeometry(forma(r), { depth: SUELO, bevelEnabled: false });
      const m = new THREE.Mesh(g, [mMx, mLado]); m.rotation.x = -Math.PI / 2; escena.add(m);
      linea(r, 0x00d1c1, 2, 0.9, SUELO + 0.02);
      linea(r, 0x00d1c1, 7, 0.12, SUELO + 0.01);
    });

    // Luces de las ciudades (como la Tierra de noche)
    const rnd = azar(7), pos = [], col = [];
    const calida = new THREE.Color(0xffd28a), fria = new THREE.Color(0x9fd8ff);
    CIUDADES.forEach(c => {
      const n = Math.round(c.w * 34), s = 0.12 + c.w * 0.09;
      for (let i = 0; i < n; i++) {
        const a = rnd() * Math.PI * 2, d = Math.sqrt(-2 * Math.log(rnd() + 1e-6)) * s * 0.6;
        const v = pr(c.lat + Math.sin(a) * d, c.lng + Math.cos(a) * d, SUELO + 0.15);
        pos.push(v.x, v.y, v.z); const k = calida.clone().lerp(fria, rnd() * 0.5); col.push(k.r, k.g, k.b);
      }
    });
    const gl = new THREE.BufferGeometry();
    gl.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); gl.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
    const luces = new THREE.Points(gl, new THREE.PointsMaterial({ size: 1.6, map: punto, vertexColors: true, transparent: true, opacity: 0.85, depthWrite: false, blending: THREE.AdditiveBlending }));
    escena.add(luces);

    // Base en Puebla con anillo que late
    const pBase = pr(PUEBLA.lat, PUEBLA.lng, SUELO + 0.05);
    const anilloBase = new THREE.Mesh(new THREE.RingGeometry(2.2, 2.7, 48), new THREE.MeshBasicMaterial({ color: 0x00d1c1, transparent: true, opacity: 0.8, depthWrite: false }));
    anilloBase.rotation.x = -Math.PI / 2; anilloBase.position.copy(pBase); escena.add(anilloBase);

    // Rutas: una curva por destino
    const curvas = {}, rutas = [];
    props.current.unidades.forEach(u => {
      const pts = u.puntos || [];
      if (pts.length < 2 || curvas[u.ruta]) return;
      const c = new THREE.CatmullRomCurve3(pts.map(([lat, lng]) => pr(lat, lng, ALTO + 0.1)), false, "centripetal");
      curvas[u.ruta] = c;
      const tubo = new THREE.Mesh(new THREE.TubeGeometry(c, 220, 0.16, 6), new THREE.MeshBasicMaterial({ color: 0x00d1c1, transparent: true, opacity: 0.6, depthWrite: false }));
      const halo = new THREE.Mesh(new THREE.TubeGeometry(c, 220, 0.7, 8), new THREE.MeshBasicMaterial({ color: 0x00d1c1, transparent: true, opacity: 0.07, depthWrite: false, blending: THREE.AdditiveBlending }));
      const chispas = [0, 1, 2].map(i => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: punto, color: 0xbffcff, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); s.scale.setScalar(1.4); s.userData.o = i / 3; escena.add(s); return s; });
      escena.add(tubo, halo);
      rutas.push({ nombre: u.ruta, curva: c, tubo, halo, chispas, largo: c.getLength() });
    });

    // Camiones
    const geoCaja = new THREE.BoxGeometry(0.9, 0.85, 2.3), geoCabina = new THREE.BoxGeometry(0.9, 0.7, 0.75), geoFaro = new THREE.BoxGeometry(0.7, 0.14, 0.06);
    const geoAnillo = new THREE.RingGeometry(1.1, 1.6, 32), geoToque = new THREE.SphereGeometry(2.1, 8, 6);
    const faro = new THREE.MeshBasicMaterial({ color: 0xfff3c4 });
    const camiones = props.current.unidades.map(u => {
      const g = new THREE.Group(), cuerpo = new THREE.Group();
      const color = SEM[estadoUnidad(u).sem].hex;
      const mC = mat(color, { roughness: 0.45, emissive: color, emissiveIntensity: 0.25, transparent: true });
      const mK = mat(new THREE.Color(color).multiplyScalar(0.55), { roughness: 0.4, emissive: color, emissiveIntensity: 0.1, transparent: true });
      const caja_ = new THREE.Mesh(geoCaja, mC); caja_.position.set(0, 0.55, -0.35);
      const cab = new THREE.Mesh(geoCabina, mK); cab.position.set(0, 0.47, 1.25);
      const f = new THREE.Mesh(geoFaro, faro); f.position.set(0, 0.35, 1.64);
      cuerpo.add(caja_, cab, f);
      const anillo = new THREE.Mesh(geoAnillo, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.35, depthWrite: false }));
      anillo.rotation.x = -Math.PI / 2; anillo.position.y = 0.08;
      const toque = new THREE.Mesh(geoToque, new THREE.MeshBasicMaterial({ visible: false })); toque.userData.unidad = u.id;
      g.add(cuerpo, anillo, toque);
      g.userData = { id: u.id, mC, mK, anillo, cuerpo, sem: estadoUnidad(u).sem, aparece: 1.4 + Math.random() * 0.8 };
      escena.add(g); return g;
    });

    // Cámara: vista general de México, ajustada al ancho de la pantalla
    const controles = new OrbitControls(camara, renderer.domElement);
    controles.enableDamping = true; controles.dampingFactor = 0.08;
    controles.maxPolarAngle = 1.15; controles.minPolarAngle = 0.15;
    controles.minDistance = 18; controles.maxDistance = 520; controles.screenSpacePanning = false;
    const general = () => {
      const a = W() / H(), angosto = a < 1;
      const hfov = 2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(19)) * a);
      const ancho = angosto ? 95 : 175, d = (ancho / 2) / Math.tan(hfov / 2) * 1.02;
      const t = angosto ? new THREE.Vector3(18, 0, 18) : new THREE.Vector3(4, 0, 8);
      return { t, p: t.clone().add(new THREE.Vector3(0.08, 0.8, 0.6).normalize().multiplyScalar(d)) };
    };
    let g0 = general();
    const inicio = g0.t.clone().add(new THREE.Vector3(-0.5, 1.6, 0.3).normalize().multiplyScalar(g0.p.distanceTo(g0.t) * 1.9));
    camara.position.copy(quieto ? g0.p : inicio); controles.target.copy(g0.t); camara.lookAt(g0.t);
    let vuelo = null; // { t0, desdeP, desdeT, aP, aT, dur }
    const volar = (aT, dist, dur = 1.1) => {
      const dir = camara.position.clone().sub(controles.target).normalize();
      if (dist) dir.y = Math.max(dir.y, 0.55), dir.normalize();
      const aP = aT.clone().add(dir.multiplyScalar(dist || camara.position.distanceTo(controles.target)));
      vuelo = { t0: reloj3.getElapsedTime(), desdeP: camara.position.clone(), desdeT: controles.target.clone(), aP, aT: aT.clone(), dur: quieto ? 0.01 : dur };
    };

    // Tocar un camión (sin confundir con arrastrar)
    const ray = new THREE.Raycaster(), ptr = new THREE.Vector2();
    let abajo = null, encima = null;
    const pick = (e) => {
      const r = renderer.domElement.getBoundingClientRect();
      ptr.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
      ray.setFromCamera(ptr, camara);
      const hit = ray.intersectObjects(camiones.filter(c => c.visible), true).find(h => h.object.userData.unidad);
      return hit ? hit.object.userData.unidad : null;
    };
    const pd = (e) => { abajo = { x: e.clientX, y: e.clientY }; };
    const pu = (e) => { if (abajo && Math.hypot(e.clientX - abajo.x, e.clientY - abajo.y) < 6) { const id = pick(e); if (id) props.current.alElegir(id); } abajo = null; };
    const pm = (e) => { if (e.pointerType !== "mouse") return; encima = pick(e); renderer.domElement.style.cursor = encima ? "pointer" : "grab"; };
    renderer.domElement.addEventListener("pointerdown", pd);
    renderer.domElement.addEventListener("pointerup", pu);
    renderer.domElement.addEventListener("pointermove", pm);

    const ajusta = () => { renderer.setSize(W(), H()); camara.aspect = W() / H(); camara.updateProjectionMatrix(); lineas.forEach(m => m.resolution.set(W(), H())); g0 = general(); };
    const ro = new ResizeObserver(ajusta); ro.observe(el);

    const reloj3 = new THREE.Clock();
    const lugar = (u, e) => {
      if (u.estado === "en taller" || u.estado === "en patio") {
        const b = BASES[u.estado === "en taller" ? "taller" : "patio"]; return { p: pr(b.lat, b.lng, ALTO).add(new THREE.Vector3(b.dx, 0, b.dz)), dir: new THREE.Vector3(1, 0, 0.3) };
      }
      const c = curvas[u.ruta];
      if (!c) return { p: pBase.clone(), dir: new THREE.Vector3(1, 0, 0) };
      const f = THREE.MathUtils.clamp(e.f, 0.0001, 0.9999);
      const p = c.getPointAt(f), q = c.getPointAt(Math.min(0.9999, f + 0.002 * (e.regreso ? -1 : 1)));
      const pAtras = c.getPointAt(Math.max(0.0001, f - 0.002 * (e.regreso ? -1 : 1)));
      return { p: p.setY(ALTO), dir: q.sub(pAtras).setY(0).normalize() };
    };
    vivo.current = { camiones, reloj3, volar, general: () => g0, posDe: (id) => camiones.find(c => c.userData.id === id)?.position };

    const v = new THREE.Vector3();
    let raf, selPrevio = null;
    const ciclo = () => {
      const t = reloj3.getElapsedTime();
      const P = props.current, T = P.reloj?.T ?? Date.now(), replay = !!P.reloj?.replay;
      // entrada: la cámara baja desde lo alto y las rutas se "dibujan"
      if (!quieto && t < 2.8 && !vuelo) { const a = 1 - Math.pow(1 - t / 2.8, 3); camara.position.lerpVectors(inicio, g0.p, a); }
      // selección: vuela al camión y lo sigue
      if (P.sel !== selPrevio) {
        selPrevio = P.sel;
        if (P.sel) { const c = camiones.find(x => x.userData.id === P.sel); if (c) volar(c.position, 42); }
        else if (t > 2.8) volar(g0.t, g0.p.distanceTo(g0.t));
      }
      if (vuelo) {
        const a = Math.min(1, (t - vuelo.t0) / vuelo.dur), e = a < 0.5 ? 4 * a * a * a : 1 - Math.pow(-2 * a + 2, 3) / 2;
        camara.position.lerpVectors(vuelo.desdeP, vuelo.aP, e); controles.target.lerpVectors(vuelo.desdeT, vuelo.aT, e);
        if (a >= 1) vuelo = null;
      }
      const dist = camara.position.distanceTo(controles.target);
      const escala = THREE.MathUtils.clamp(dist / 95, 0.5, 2.2);
      const prog = quieto ? 1 : THREE.MathUtils.clamp((t - 0.5) / 1.6, 0, 1);

      const selU = P.unidades.find(u => u.id === P.sel);
      rutas.forEach(r => {
        const n = r.tubo.geometry.index.count, paso = 6 * 6;
        r.tubo.geometry.setDrawRange(0, Math.floor(n * prog / paso) * paso);
        r.halo.geometry.setDrawRange(0, Math.floor(r.halo.geometry.index.count * prog / 48) * 48);
        const activa = !selU || selU.ruta === r.nombre;
        r.tubo.material.opacity += ((activa ? (selU ? 1 : 0.55) : 0.12) - r.tubo.material.opacity) * 0.1;
        r.halo.material.opacity = r.tubo.material.opacity * (selU && activa ? 0.22 : 0.12);
        r.chispas.forEach(s => {
          const f = ((t * 14 / r.largo) + s.userData.o) % 1;
          s.position.copy(r.curva.getPointAt(f)); s.position.y += 0.1;
          s.material.opacity = prog >= 1 ? r.tubo.material.opacity * 1.2 : 0; s.scale.setScalar(1.3 * escala);
        });
      });
      anilloBase.scale.setScalar(1 + 0.25 * Math.sin(t * 2.2)); anilloBase.material.opacity = 0.55 + 0.3 * Math.sin(t * 2.2);

      camiones.forEach(g => {
        const d = g.userData, u = P.unidades.find(x => x.id === d.id); if (!u) return;
        const e = estadoUnidad(u, T, replay);
        if (e.sem !== d.sem) { d.sem = e.sem; d.flash = t; }
        const { p, dir } = lugar(u, e);
        g.visible = !e.oculto;
        g.position.lerp(p, g.position.lengthSq() ? 0.25 : 1);
        if (dir.lengthSq()) { const ang = Math.atan2(dir.x, dir.z); d.cuerpo.rotation.y += Math.atan2(Math.sin(ang - d.cuerpo.rotation.y), Math.cos(ang - d.cuerpo.rotation.y)) * 0.2; }
        const s = quieto ? 1 : THREE.MathUtils.clamp((t - d.aparece) / 0.5, 0, 1);
        const sel = P.sel === d.id, hov = encima === d.id;
        g.scale.setScalar(Math.max(0.001, (1 - Math.pow(1 - s, 3)) * escala * (sel ? 1.35 : hov ? 1.15 : 1)));
        const meta = new THREE.Color(SEM[e.sem].hex);
        d.mC.color.lerp(meta, 0.08); d.mC.emissive.lerp(meta, 0.08);
        d.mK.color.lerp(meta.clone().multiplyScalar(0.55), 0.08); d.anillo.material.color.lerp(meta, 0.08);
        const flash = d.flash ? Math.max(0, 1 - (t - d.flash) / 1.8) : 0;
        const pulso = e.sem === "detenida" ? 0.5 + 0.5 * Math.sin(t * 4 + d.id) : 0;
        d.mC.emissiveIntensity = 0.22 + pulso * 0.5 + flash + (sel ? 0.3 : 0);
        d.anillo.scale.setScalar(1 + pulso * 0.6 + flash * 1.5 + (sel ? 0.4 : 0));
        const fuera = P.filtro !== "todas" && P.filtro !== e.sem && !sel;
        const op = fuera ? 0.12 : 1;
        d.mC.opacity += (op - d.mC.opacity) * 0.15; d.mK.opacity = d.mC.opacity;
        d.anillo.material.opacity = fuera ? 0 : 0.3 + pulso * 0.35 + flash * 0.5 + (sel ? 0.3 : 0);
        d.fuera = fuera;
      });
      // la cámara sigue al camión elegido
      if (P.sel && !vuelo) {
        const c = camiones.find(x => x.userData.id === P.sel);
        if (c) {
          v.copy(c.position);
          // en celular la ficha tapa la parte de abajo: deja el camión en la parte de arriba
          if (W() < 620) { const h = camara.position.clone().sub(controles.target).setY(0); if (h.lengthSq()) v.add(h.normalize().multiplyScalar(dist * 0.3)); }
          v.sub(controles.target).multiplyScalar(0.12); controles.target.add(v); camara.position.add(v);
        }
      }
      controles.update();
      renderer.render(escena, camara);

      // etiquetas HTML proyectadas
      const lab = etiquetas.current;
      if (lab) {
        const w = W(), h = H();
        for (const n of lab.children) {
          let q;
          if (n.dataset.c !== undefined) { const ci = CIUDADES[+n.dataset.c]; q = v.copy(pr(ci.lat, ci.lng, SUELO + 1.6)); n.style.opacity = prog < 1 ? 0 : dist > 330 && !ci.siempre ? 0 : 1; }
          else {
            const g = camiones.find(x => x.userData.id === +n.dataset.u); if (!g) continue;
            q = v.copy(g.position); q.y += 2.4 * g.scale.x;
            const ver = g.visible && g.scale.x > 0.3 && !g.userData.fuera && (n.dataset.fija === "1" || P.sel === g.userData.id || encima === g.userData.id);
            n.style.opacity = ver ? 1 : 0;
          }
          q.project(camara);
          if (q.z > 1) { n.style.opacity = 0; continue; }
          n.style.transform = `translate(-50%,-100%) translate(${(q.x * 0.5 + 0.5) * w}px,${(-q.y * 0.5 + 0.5) * h}px)`;
        }
      }
      raf = requestAnimationFrame(ciclo);
    };
    ciclo();

    return () => {
      cancelAnimationFrame(raf); ro.disconnect(); controles.dispose();
      renderer.domElement.removeEventListener("pointerdown", pd); renderer.domElement.removeEventListener("pointerup", pu); renderer.domElement.removeEventListener("pointermove", pm);
      escena.traverse(o => { o.geometry?.dispose?.(); (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => { m?.map?.dispose?.(); m?.dispose?.(); }); });
      renderer.dispose(); el.removeChild(renderer.domElement); vivo.current = {};
    };
  }, []);

  const [, tic] = useState(0);
  useEffect(() => { const id = setInterval(() => tic(x => x + 1), 1000); return () => clearInterval(id); }, []);
  const verTodo = () => { if (sel) alElegir(null); else { const v = vivo.current; if (v.volar) { const g = v.general(); v.volar(g.t, g.p.distanceTo(g.t)); } } };
  const T = reloj?.T ?? Date.now();

  return (
    <div className="flota3d" ref={caja}>
      <div className="etiquetas-3d" ref={etiquetas} aria-hidden="true">
        {CIUDADES.map((c, i) => c.etq ? <span key={c.n} data-c={i} className={"etq-ciudad" + (c.n === "Puebla" ? " base" : "")}>{c.n === "Puebla" ? "Base · Puebla" : c.n}</span> : null)}
        {unidades.map(u => { const e = estadoUnidad(u, T, reloj?.replay); const fija = ["retraso", "detenida", "taller"].includes(e.sem) ? "1" : "0";
          return <span key={u.id} data-u={u.id} data-fija={fija} className={"etq-3d etq-u " + e.sem}>U-{String(u.id).padStart(2, "0")}{e.sem !== "ok" ? " · " + SEM[e.sem].corto : ""}</span>; })}
      </div>
      <button className="ver-todo" onClick={verTodo}>Ver todo México</button>
      <p className="ayuda-3d">Arrastra para girar · pellizca o usa la rueda para acercar · toca un camión</p>
    </div>
  );
}
