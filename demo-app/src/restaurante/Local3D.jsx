import { useEffect, useRef } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { Line2 } from "three/examples/jsm/lines/Line2.js";
import { LineGeometry } from "three/examples/jsm/lines/LineGeometry.js";
import { LineMaterial } from "three/examples/jsm/lines/LineMaterial.js";
import { SUCURSALES_MAPA, COLOR_MESA, MESAS } from "./mesas.js";

/* Mapa estilizado de Puebla con las sucursales y, al entrar, el restaurante en 3D */
const LAT0 = 19.045, LNG0 = -98.24, U = 1000 / 100; // 1 unidad = 100 m
const pr = (lat, lng, y = 0) => new THREE.Vector3((lng - LNG0) * Math.cos(LAT0 * Math.PI / 180) * 111.32 * U, y, -(lat - LAT0) * 110.57 * U);
const AVENIDAS = [
  [[19.105, -98.29], [19.075, -98.29], [19.04, -98.275], [19.005, -98.25], [18.985, -98.215], [18.982, -98.17]],
  [[19.046, -98.212], [19.031, -98.234], [19.014, -98.262], [18.996, -98.292]],
  [[19.054, -98.224], [19.059, -98.262], [19.0625, -98.31]],
  [[19.0438, -98.205], [19.0505, -98.2168], [19.055, -98.226]],
  [[19.085, -98.192], [19.044, -98.195], [19.005, -98.205]],
  [[19.105, -98.31], [19.078, -98.235], [19.07, -98.19], [19.062, -98.14]],
  [[19.044, -98.25], [19.044, -98.14]],
  [[19.02, -98.235], [19.0, -98.19], [18.995, -98.15]]
];
const ZONAS = [["Centro", 19.0434, -98.1975], ["Angelópolis", 19.017, -98.245], ["La Paz", 19.058, -98.228], ["Periférico", 19.09, -98.285]];
// posiciones de las 18 mesas dentro del local
const LUGAR = Array.from({ length: MESAS }, (_, i) => { const fila = Math.floor(i / 6), col = i % 6; return { x: -14 + col * 5.5, z: -0.5 + fila * 4.6, tipo: fila === 1 ? "redonda" : "cuadrada" }; });

function circulo() {
  const c = document.createElement("canvas"); c.width = c.height = 64;
  const g = c.getContext("2d"), r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, "rgba(255,255,255,1)"); r.addColorStop(0.3, "rgba(255,255,255,.6)"); r.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = r; g.fillRect(0, 0, 64, 64); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const azar = (s) => () => { s = (s * 16807) % 2147483647; return s / 2147483647; };

export default function Local3D({ datos, abierto, alAbrir, alSalir, mesaSel, alMesa, filtro = "todas", alFallar }) {
  const caja = useRef(null), etiquetas = useRef(null);
  const props = useRef({}); props.current = { datos, abierto, alAbrir, alSalir, mesaSel, alMesa, filtro };

  useEffect(() => {
    const el = caja.current;
    let renderer;
    try { renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true }); } catch (e) { alFallar?.(); return; }
    const quieto = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const W = () => el.clientWidth, H = () => el.clientHeight;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2)); renderer.setSize(W(), H());
    renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.1;
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    el.appendChild(renderer.domElement);
    const camara = new THREE.PerspectiveCamera(38, W() / H(), 0.5, 3000);
    const mat = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.8, metalness: 0.05, ...extra });
    const punto = circulo(), lineas = [];

    /* ---------- Ciudad ---------- */
    const ciudad = new THREE.Scene();
    ciudad.fog = new THREE.Fog(0x040b1a, 160, 420);
    ciudad.add(new THREE.HemisphereLight(0xbcd6ff, 0x0b1830, 1.3));
    const luzC = new THREE.DirectionalLight(0xffffff, 1.6); luzC.position.set(-50, 120, 60); ciudad.add(luzC);
    const suelo = new THREE.Mesh(new THREE.PlaneGeometry(900, 900), mat(0x07142c, { roughness: 1 }));
    suelo.rotation.x = -Math.PI / 2; ciudad.add(suelo);
    const camino = AVENIDAS.map(a => a.map(([la, lo]) => pr(la, lo)));
    AVENIDAS.forEach(a => {
      [[0x6ec1ff, 2, 0.55, 0.08], [0x6ec1ff, 9, 0.08, 0.06]].forEach(([c, w, o, y]) => {
        const g = new LineGeometry(); g.setPositions(a.flatMap(([la, lo]) => { const v = pr(la, lo, y); return [v.x, v.y, v.z]; }));
        const m = new LineMaterial({ color: c, linewidth: w, transparent: true, opacity: o, depthWrite: false }); m.resolution.set(W(), H()); lineas.push(m);
        ciudad.add(new Line2(g, m));
      });
    });
    // manzanas de la ciudad (sin tapar las avenidas)
    const cerca = (x, z) => camino.some(c => c.some((p, i) => { if (!i) return false; const a = c[i - 1], dx = p.x - a.x, dz = p.z - a.z, L = dx * dx + dz * dz; const t = Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / L)); return Math.hypot(x - a.x - dx * t, z - a.z - dz * t) < 3.2; }));
    const rnd = azar(11), centro = pr(19.0434, -98.1975), suc = SUCURSALES_MAPA.map(s => pr(s.lat, s.lng));
    const cajas = [], lucesC = [];
    for (let i = 0; i < 2600 && cajas.length < 1500; i++) {
      const x = (rnd() - 0.5) * 230, z = (rnd() - 0.5) * 190;
      if (cerca(x, z) || suc.some(p => Math.hypot(p.x - x, p.z - z) < 6)) continue;
      const dC = Math.hypot(x - centro.x, z - centro.z), alto = 0.4 + rnd() * (dC < 25 ? 3.4 : 1.6) + (rnd() < 0.03 ? 5 : 0);
      const w = 1.4 + rnd() * 2.6, d = 1.4 + rnd() * 2.6;
      cajas.push([x, z, w, d, alto]);
      if (rnd() < 0.7) lucesC.push(x + (rnd() - 0.5) * w, alto + 0.2, z + (rnd() - 0.5) * d);
    }
    const geoM = new THREE.BoxGeometry(1, 1, 1); geoM.translate(0, 0.5, 0);
    const manz = new THREE.InstancedMesh(geoM, mat(0x10264a, { emissive: 0x0a1c3a, emissiveIntensity: 0.5, roughness: 0.9 }), cajas.length);
    const o3 = new THREE.Object3D();
    cajas.forEach(([x, z, w, d, h], i) => { o3.position.set(x, 0, z); o3.scale.set(w, h, d); o3.updateMatrix(); manz.setMatrixAt(i, o3.matrix); });
    ciudad.add(manz);
    const gL = new THREE.BufferGeometry(); gL.setAttribute("position", new THREE.Float32BufferAttribute(lucesC, 3));
    ciudad.add(new THREE.Points(gL, new THREE.PointsMaterial({ size: 1.1, map: punto, color: 0xffd28a, transparent: true, opacity: 0.75, depthWrite: false, blending: THREE.AdditiveBlending })));
    // sucursales: columna de luz con la venta del día
    const pines = SUCURSALES_MAPA.map((s, i) => {
      const g = new THREE.Group(); g.position.copy(suc[i]);
      const color = s.proxima ? 0x8da2c0 : 0x00d1c1;
      const base = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.6, 1.4, 6), mat(color, { emissive: color, emissiveIntensity: s.proxima ? 0.1 : 0.45, transparent: true, opacity: s.proxima ? 0.5 : 1 }));
      base.position.y = 0.7;
      const haz = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 1, 16, 1, true), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: s.proxima ? 0.12 : 0.5, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
      haz.geometry.translate(0, 0.5, 0);
      const anillo = new THREE.Mesh(new THREE.RingGeometry(3.4, 4.2, 40), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.5, depthWrite: false }));
      anillo.rotation.x = -Math.PI / 2; anillo.position.y = 0.1;
      const toque = new THREE.Mesh(new THREE.CylinderGeometry(5, 5, 14, 8), new THREE.MeshBasicMaterial({ visible: false })); toque.position.y = 7; toque.userData.suc = s.id;
      g.add(base, haz, anillo, toque); ciudad.add(g);
      return { g, haz, anillo, s, alto: 4 };
    });

    /* ---------- Local ---------- */
    const local = new THREE.Scene();
    local.add(new THREE.HemisphereLight(0xffe8cc, 0x1a1a2e, 1.4));
    const luzL = new THREE.DirectionalLight(0xffefd6, 2.4); luzL.position.set(-14, 30, 18); luzL.castShadow = true;
    luzL.shadow.mapSize.set(2048, 2048); Object.assign(luzL.shadow.camera, { left: -26, right: 26, top: 20, bottom: -20, near: 1, far: 80 }); local.add(luzL);
    const piso = new THREE.Mesh(new THREE.BoxGeometry(38, 0.4, 26), mat(0x3b2a1e, { roughness: 0.7 })); piso.position.y = -0.2; piso.receiveShadow = true; local.add(piso);
    const exterior = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), mat(0x07142c, { roughness: 1 })); exterior.rotation.x = -Math.PI / 2; exterior.position.y = -0.41; local.add(exterior);
    const banq = new THREE.Mesh(new THREE.BoxGeometry(44, 0.2, 6), mat(0x2a3650)); banq.position.set(0, -0.3, 16); local.add(banq);
    const muro = mat(0x1c2c48, { roughness: 0.9 }), vidrio = new THREE.MeshStandardMaterial({ color: 0x6ec1ff, transparent: true, opacity: 0.18, roughness: 0.1, metalness: 0.3 });
    const pared = (w, h, d, x, y, z, m = muro) => { const p = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); p.position.set(x, y, z); p.castShadow = m === muro; p.receiveShadow = true; local.add(p); return p; };
    pared(38, 3, 0.4, 0, 1.5, -13); pared(0.4, 3, 26, -19, 1.5, 0); pared(0.4, 3, 26, 19, 1.5, 0);
    pared(16, 3, 0.15, -10.5, 1.5, 13, vidrio); pared(16, 3, 0.15, 10.5, 1.5, 13, vidrio);
    pared(1, 3, 0.4, -2.5, 1.5, 13); pared(1, 3, 0.4, 2.5, 1.5, 13);
    // cortina noren en la entrada
    const noren = new THREE.Mesh(new THREE.BoxGeometry(4, 1, 0.05), mat(0x0a1f44, { emissive: 0x00d1c1, emissiveIntensity: 0.12 })); noren.position.set(0, 2.5, 13.2); local.add(noren);
    // barra de sushi con bancos y vitrina
    const barra = pared(19, 1.1, 1.6, -8.5, 0.55, -7.2, mat(0x8a6a4a, { roughness: 0.5 }));
    pared(19, 0.12, 2, -8.5, 1.16, -7.2, mat(0xd9c3a0, { roughness: 0.4 }));
    pared(17, 0.5, 0.9, -8.5, 1.45, -7.6, new THREE.MeshStandardMaterial({ color: 0x9fd8ff, emissive: 0x6ec1ff, emissiveIntensity: 0.4, transparent: true, opacity: 0.45 }));
    pared(19, 2.4, 0.8, -8.5, 1.2, -12.2, mat(0x24344f));
    for (let i = 0; i < 7; i++) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.36, 0.85, 12), mat(0x2a1d14)); b.position.set(-16.5 + i * 2.6, 0.43, -5.4); b.castShadow = true; local.add(b); }
    // linternas de papel sobre la barra
    const linternas = [];
    for (let i = 0; i < 5; i++) { const l = new THREE.Mesh(new THREE.SphereGeometry(0.55, 16, 12), new THREE.MeshStandardMaterial({ color: 0xff7a5c, emissive: 0xff5c3a, emissiveIntensity: 1.2 })); l.scale.y = 1.25; l.position.set(-16 + i * 3.8, 3.4, -7.2); local.add(l); linternas.push(l); const pl = new THREE.PointLight(0xff9a6a, 6, 7, 2); pl.position.copy(l.position); local.add(pl); }
    // cocina
    pared(0.3, 3, 10, 6.5, 1.5, -8); pared(5, 3, 0.3, 16.5, 1.5, -3);
    const pisoCocina = new THREE.Mesh(new THREE.BoxGeometry(12.4, 0.05, 9.6), mat(0x4a5568, { roughness: 0.4, metalness: 0.2 })); pisoCocina.position.set(12.8, 0.03, -8); pisoCocina.receiveShadow = true; local.add(pisoCocina);
    const acero = mat(0xaab6c8, { roughness: 0.3, metalness: 0.7 });
    pared(11, 1.1, 1.4, 12.8, 0.55, -11.9, acero); pared(1.4, 1.1, 6, 18, 0.55, -8, acero);
    const fogones = [];
    for (let i = 0; i < 4; i++) { const f = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.06, 16), new THREE.MeshStandardMaterial({ color: 0xff7a2a, emissive: 0xff5a1a, emissiveIntensity: 1.5 })); f.position.set(8.8 + i * 2.2, 1.14, -11.9); local.add(f); fogones.push(f); }
    const pase = pared(9, 1.1, 1.2, 11.5, 0.55, -3.4, acero);
    const tickets = Array.from({ length: 8 }, (_, i) => { const t = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.05, 1), new THREE.MeshStandardMaterial({ color: 0x111111, emissive: 0xffb547, emissiveIntensity: 1 })); t.position.set(7.8 + i * 1.05, 1.15, -3.4); t.visible = false; local.add(t); return t; });
    // caja y plantas
    pared(3, 1.2, 1.4, -15.5, 0.6, 10, mat(0x8a6a4a, { roughness: 0.5 }));
    const pantallaCaja = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.6, 0.06), new THREE.MeshStandardMaterial({ color: 0x0a1f44, emissive: 0x00d1c1, emissiveIntensity: 0.8 })); pantallaCaja.position.set(-15.5, 1.55, 9.7); local.add(pantallaCaja);
    [[-18, -11.5], [-18, 11.5], [18, 11.5], [4.8, -11.5]].forEach(([x, z]) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.4, 0.8, 10), mat(0x2a1d14)); m.position.set(x, 0.4, z); local.add(m); const h = new THREE.Mesh(new THREE.IcosahedronGeometry(0.9, 0), mat(0x2e8b57, { roughness: 1 })); h.position.set(x, 1.4, z); h.castShadow = true; local.add(h); });
    // mesas
    const geoTabla = new THREE.BoxGeometry(2.4, 0.16, 2.4), geoRedonda = new THREE.CylinderGeometry(1.15, 1.15, 0.16, 28), geoPata = new THREE.CylinderGeometry(0.12, 0.2, 0.9, 8);
    const geoSilla = new THREE.BoxGeometry(0.75, 0.5, 0.75), geoCabeza = new THREE.SphereGeometry(0.3, 14, 10), geoCuerpo = new THREE.CylinderGeometry(0.28, 0.36, 0.7, 10);
    const geoAro = new THREE.RingGeometry(1.9, 2.4, 36), geoPick = new THREE.CylinderGeometry(2.3, 2.3, 2.5, 10);
    const madera = mat(0x5a3d28, { roughness: 0.6 }), persona = mat(0xd8c7b0, { roughness: 0.8 }), ropa = [0x6ec1ff, 0xff9f6a, 0xb48cff, 0x2bd48a, 0xe8eef8].map(c => mat(c, { roughness: 0.8 }));
    const mesas = LUGAR.map((L, i) => {
      const g = new THREE.Group(); g.position.set(L.x, 0, L.z);
      const mT = mat(COLOR_MESA.libre.hex, { roughness: 0.35, emissive: COLOR_MESA.libre.hex, emissiveIntensity: 0.1, transparent: true });
      const top = new THREE.Mesh(L.tipo === "redonda" ? geoRedonda : geoTabla, mT); top.position.y = 0.98; top.castShadow = true; top.receiveShadow = true;
      const pata = new THREE.Mesh(geoPata, madera); pata.position.y = 0.45;
      const aro = new THREE.Mesh(geoAro, new THREE.MeshBasicMaterial({ color: COLOR_MESA.libre.hex, transparent: true, opacity: 0.25, depthWrite: false })); aro.rotation.x = -Math.PI / 2; aro.position.y = 0.03;
      const pick = new THREE.Mesh(geoPick, new THREE.MeshBasicMaterial({ visible: false })); pick.position.y = 1.2; pick.userData.mesa = i + 1;
      g.add(top, pata, aro, pick);
      const lugares = L.tipo === "redonda" ? [[0, 1.75], [0, -1.75]] : [[0, 1.85], [0, -1.85], [1.85, 0], [-1.85, 0]];
      const gente = lugares.map(([x, z], k) => {
        const s = new THREE.Mesh(geoSilla, madera); s.position.set(x, 0.25, z); s.castShadow = true; g.add(s);
        const p = new THREE.Group(); const cu = new THREE.Mesh(geoCuerpo, ropa[(i + k) % ropa.length]); cu.position.y = 0.85; const ca = new THREE.Mesh(geoCabeza, persona); ca.position.y = 1.45;
        cu.castShadow = true; p.add(cu, ca); p.position.set(x * 0.92, 0, z * 0.92); p.visible = false; g.add(p); return p;
      });
      g.userData = { n: i + 1, mT, aro, gente, estado: "libre", aparece: 0.9 + (i % 6) * 0.08 + Math.floor(i / 6) * 0.15 };
      local.add(g); return g;
    });
    const techo = new THREE.Mesh(new THREE.BoxGeometry(39, 0.5, 27), mat(0x1a2338, { transparent: true })); techo.position.y = 3.25; local.add(techo);

    /* ---------- Cámara y controles ---------- */
    const controles = new OrbitControls(camara, renderer.domElement);
    controles.enableDamping = true; controles.dampingFactor = 0.08; controles.screenSpacePanning = false;
    const vistaCiudad = () => { const a = W() / H(); const d = a < 1 ? 230 : 150; return { t: new THREE.Vector3(-3, 0, 4), p: new THREE.Vector3(-3, 0, 4).add(new THREE.Vector3(0.1, 0.78, 0.62).normalize().multiplyScalar(d)) }; };
    const vistaLocal = () => { const a = W() / H(); const d = a < 1 ? 66 : 44; return { t: new THREE.Vector3(0, 0, 1), p: new THREE.Vector3(0, 0, 1).add(new THREE.Vector3(0.05, 0.92, 0.62).normalize().multiplyScalar(d)) }; };
    const limites = (esLocal) => { controles.minDistance = esLocal ? 14 : 30; controles.maxDistance = esLocal ? 135 : 380; controles.maxPolarAngle = esLocal ? 1.2 : 1.15; controles.minPolarAngle = 0.12; };
    let salida = false, ultimo = 1, escena = ciudad, enLocal = false, vuelo = null, fundido = null, abiertoPrevio = null, tLocal = 0;
    const reloj = new THREE.Clock();
    const volar = (aT, aP, dur = 1.1) => { vuelo = { t0: reloj.getElapsedTime(), dP: camara.position.clone(), dT: controles.target.clone(), aP: aP.clone(), aT: aT.clone(), dur: quieto ? 0.01 : dur }; };
    let v0 = vistaCiudad();
    const altoInicio = v0.t.clone().add(new THREE.Vector3(-0.3, 1.4, 0.4).normalize().multiplyScalar(v0.p.distanceTo(v0.t) * 2));
    camara.position.copy(quieto ? v0.p : altoInicio); controles.target.copy(v0.t); limites(false);
    if (!quieto) volar(v0.t, v0.p, 2.6);

    const cambiaA = (aLocal) => {
      escena = aLocal ? local : ciudad; enLocal = aLocal; limites(aLocal);
      if (aLocal) { ultimo = abiertoPrevio || ultimo; const v = vistaLocal(); tLocal = reloj.getElapsedTime(); controles.target.copy(v.t); camara.position.copy(v.t.clone().add(new THREE.Vector3(-0.2, 1, 0.25).normalize().multiplyScalar(90))); volar(v.t, v.p, quieto ? 0.01 : 1.6); techo.position.y = 3.25; techo.material.opacity = 1; }
      else { const p = pines.find(x => x.s.id === ultimo) || pines[0]; controles.target.copy(p.g.position); camara.position.copy(p.g.position.clone().add(new THREE.Vector3(0, 30, 22))); const v = vistaCiudad(); volar(v.t, v.p, 1.3); }
    };

    // toques
    const ray = new THREE.Raycaster(), ptr = new THREE.Vector2();
    let abajo = null, encima = null;
    const pick = (e) => {
      const r = renderer.domElement.getBoundingClientRect();
      ptr.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); ray.setFromCamera(ptr, camara);
      if (enLocal) { const h = ray.intersectObjects(mesas, true).find(x => x.object.userData.mesa); return h ? { mesa: h.object.userData.mesa } : null; }
      const h = ray.intersectObjects(pines.map(p => p.g), true).find(x => x.object.userData.suc); return h ? { suc: h.object.userData.suc } : null;
    };
    const pd = (e) => { abajo = { x: e.clientX, y: e.clientY }; };
    const pu = (e) => { if (abajo && Math.hypot(e.clientX - abajo.x, e.clientY - abajo.y) < 6) { const h = pick(e); if (h?.mesa) props.current.alMesa(h.mesa); else if (h?.suc) props.current.alAbrir(h.suc); else if (enLocal) props.current.alMesa(null); } abajo = null; };
    const pm = (e) => { if (e.pointerType !== "mouse") return; const h = pick(e); encima = h ? (h.mesa ? "m" + h.mesa : "s" + h.suc) : null; renderer.domElement.style.cursor = encima ? "pointer" : "grab"; };
    renderer.domElement.addEventListener("pointerdown", pd); renderer.domElement.addEventListener("pointerup", pu); renderer.domElement.addEventListener("pointermove", pm);
    const ajusta = () => { renderer.setSize(W(), H()); camara.aspect = W() / H(); camara.updateProjectionMatrix(); lineas.forEach(m => m.resolution.set(W(), H())); };
    const ro = new ResizeObserver(ajusta); ro.observe(el);

    const v = new THREE.Vector3();
    let raf;
    const ciclo = () => {
      const t = reloj.getElapsedTime(), P = props.current;
      // entrar o salir de una sucursal: vuela hacia el pin, funde y cambia de escena
      if (P.abierto !== abiertoPrevio && !fundido) {
        const destino = P.abierto;
        if (destino && !enLocal) { const p = pines.find(x => x.s.id === destino); if (p && !p.s.proxima) { volar(p.g.position, p.g.position.clone().add(new THREE.Vector3(0, 9, 7)), quieto ? 0.01 : 0.9); fundido = { t0: t + (quieto ? 0 : 0.75), a: true }; } abiertoPrevio = destino; }
        else if (!destino && enLocal) { fundido = { t0: t, a: false }; abiertoPrevio = destino; }
        else { abiertoPrevio = destino; if (destino && enLocal) { tLocal = t; } }
      }
      if (fundido && t >= fundido.t0) {
        const k = (t - fundido.t0) / 0.28;
        el.style.setProperty("--fundido", String(Math.min(1, k < 1 ? k : 2 - k)));
        if (k >= 1 && !fundido.hecho) { fundido.hecho = true; cambiaA(fundido.a); }
        if (k >= 2) { fundido = null; el.style.setProperty("--fundido", "0"); }
      }
      if (vuelo) {
        const a = Math.min(1, (t - vuelo.t0) / vuelo.dur), e = a < 0.5 ? 4 * a * a * a : 1 - Math.pow(-2 * a + 2, 3) / 2;
        camara.position.lerpVectors(vuelo.dP, vuelo.aP, e); controles.target.lerpVectors(vuelo.dT, vuelo.aT, e); if (a >= 1) vuelo = null;
      }
      controles.update();
      // alejarse del local (rueda o pellizco) regresa al mapa de sucursales
      if (enLocal && !vuelo && !fundido && t - tLocal > 2 && camara.position.distanceTo(controles.target) > 105 && !salida) { salida = true; P.alSalir?.(); }
      if (!enLocal) salida = false;

      if (!enLocal) {
        pines.forEach(p => {
          const d = P.datos[p.s.id], max = Math.max(1, ...Object.values(P.datos).map(x => x.ventasHoy)), meta = p.s.proxima ? 3 : 8 + 24 * (d ? d.ventasHoy / max : 0);
          p.alto += (meta - p.alto) * 0.05; p.haz.scale.set(1, Math.max(0.01, p.alto * Math.min(1, t / 2.2)), 1);
          const s = 1 + 0.12 * Math.sin(t * 2 + p.s.id); p.anillo.scale.setScalar(s); p.anillo.material.opacity = p.s.proxima ? 0.25 : 0.35 + 0.2 * Math.sin(t * 2 + p.s.id);
          p.g.scale.setScalar(encima === "s" + p.s.id ? 1.12 : 1);
        });
      } else {
        const d = P.datos[P.abierto] || P.datos[abiertoPrevio];
        const tt = t - tLocal;
        // el techo se levanta y se desvanece; las mesas aparecen
        const r = quieto ? 1 : Math.min(1, Math.max(0, (tt - 0.3) / 1.2)); const er = 1 - Math.pow(1 - r, 3);
        techo.position.y = 3.25 + er * 26; techo.material.opacity = 1 - er; techo.visible = er < 0.99;
        mesas.forEach((g, i) => {
          const u = g.userData, m = d?.mesas[i]; if (!m) return;
          if (m.estado !== u.estado) { if (u.estado !== undefined && tt > 1) u.flash = t; u.estado = m.estado; }
          if (m.cocina === "lista" && u.cocina !== "lista") u.flash = t; u.cocina = m.cocina;
          const s = quieto ? 1 : Math.min(1, Math.max(0, (tt - u.aparece) / 0.45)); g.scale.setScalar(Math.max(0.001, 1 - Math.pow(1 - s, 3)));
          const c = new THREE.Color(COLOR_MESA[m.estado].hex);
          u.mT.color.lerp(c, 0.1); u.mT.emissive.lerp(c, 0.1); u.aro.material.color.lerp(c, 0.1);
          const flash = u.flash ? Math.max(0, 1 - (t - u.flash) / 1.6) : 0;
          const pulso = m.estado === "cuenta" ? 0.5 + 0.5 * Math.sin(t * 4 + i) : m.estado === "espera" ? 0.3 + 0.3 * Math.sin(t * 3 + i) : 0;
          const sel = P.mesaSel === i + 1, hov = encima === "m" + (i + 1);
          u.mT.emissiveIntensity = (m.estado === "libre" ? 0.05 : 0.3) + pulso * 0.6 + flash * 1.2 + (sel ? 0.4 : 0);
          u.aro.scale.setScalar(1 + pulso * 0.25 + flash * 0.8 + (sel || hov ? 0.2 : 0));
          const fuera = P.filtro !== "todas" && P.filtro !== m.estado && !sel;
          u.mT.opacity += ((fuera ? 0.2 : 1) - u.mT.opacity) * 0.15;
          u.aro.material.opacity = fuera ? 0 : (m.estado === "libre" ? 0.15 : 0.35) + pulso * 0.3 + flash * 0.5 + (sel ? 0.35 : 0);
          u.gente.forEach((p, k) => { p.visible = m.estado !== "libre" && k < Math.min(u.gente.length, m.personas || 0); });
          g.position.y += ((sel ? 0.35 : 0) - g.position.y) * 0.15;
        });
        // comandas en el pase de cocina
        const cocina = (d?.mesas || []).filter(m => m.cocina).sort((a, b) => (a.cocina === "lista") - (b.cocina === "lista"));
        tickets.forEach((k, i) => { const m = cocina[i]; k.visible = !!m && tt > 1; if (m) { k.material.emissive.setHex(m.cocina === "lista" ? 0x2bd48a : 0xffb547); k.material.emissiveIntensity = 0.8 + 0.4 * Math.sin(t * 3 + i); } });
        fogones.forEach((f, i) => { f.material.emissiveIntensity = 1.1 + 0.5 * Math.sin(t * 7 + i * 1.7); });
        linternas.forEach((l, i) => { l.position.y = 3.4 + Math.sin(t * 1.2 + i) * 0.06; });
      }
      renderer.render(escena, camara);

      const lab = etiquetas.current;
      if (lab) {
        const w = W(), h = H();
        for (const n of lab.children) {
          const tipo = n.dataset.t;
          let q = null, ver = true;
          if (tipo === "s") { if (enLocal) ver = false; else { const p = pines.find(x => x.s.id === +n.dataset.id); q = v.copy(p.g.position); q.y = p.alto + 3; ver = t > 1.8; } }
          else if (tipo === "z") { if (enLocal) ver = false; else { const z = ZONAS[+n.dataset.id]; q = v.copy(pr(z[1], z[2], 3)); ver = t > 1.8; } }
          else if (tipo === "m") {
            if (!enLocal) ver = false; else {
              const g = mesas[+n.dataset.id - 1], u = g.userData; q = v.copy(g.position); q.y = 3.2;
              ver = g.scale.x > 0.8 && (n.dataset.fija === "1" || P.mesaSel === u.n || encima === "m" + u.n) && !(P.filtro !== "todas" && P.filtro !== u.estado && P.mesaSel !== u.n);
            }
          } else if (tipo === "k") { if (!enLocal) ver = false; else { q = v.set(12, 4.4, -6); ver = t - tLocal > 1.2; } }
          if (!ver || !q) { n.style.opacity = 0; continue; }
          q.project(camara);
          if (q.z > 1) { n.style.opacity = 0; continue; }
          n.style.opacity = 1;
          n.style.transform = `translate(-50%,-100%) translate(${(q.x * 0.5 + 0.5) * w}px,${(-q.y * 0.5 + 0.5) * h}px)`;
        }
      }
      raf = requestAnimationFrame(ciclo);
    };
    ciclo();
    return () => {
      cancelAnimationFrame(raf); ro.disconnect(); controles.dispose();
      renderer.domElement.removeEventListener("pointerdown", pd); renderer.domElement.removeEventListener("pointerup", pu); renderer.domElement.removeEventListener("pointermove", pm);
      [ciudad, local].forEach(s => s.traverse(o => { o.geometry?.dispose?.(); (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => { m?.map?.dispose?.(); m?.dispose?.(); }); }));
      renderer.dispose(); el.removeChild(renderer.domElement);
    };
  }, []);

  const d = abierto ? datos[abierto] : null;
  const corto = (n) => n >= 1000 ? `$${(n / 1000).toFixed(1).replace(".0", "")}k` : `$${Math.round(n)}`;
  return (
    <div className="local3d" ref={caja}>
      <div className="etiquetas-3d" ref={etiquetas} aria-hidden="true">
        {SUCURSALES_MAPA.map(s => <span key={s.id} data-t="s" data-id={s.id} className={"etq-suc" + (s.proxima ? " proxima" : "")}><b>{s.nombre}</b>{s.proxima ? s.proxima : `${corto(datos[s.id]?.ventasHoy || 0)} hoy · ${datos[s.id]?.ocupadas || 0}/18 mesas`}</span>)}
        {ZONAS.map((z, i) => <span key={z[0]} data-t="z" data-id={i} className="etq-zona">{z[0]}</span>)}
        {Array.from({ length: MESAS }, (_, i) => { const m = d?.mesas[i]; const fija = m && (m.estado === "espera" || m.estado === "cuenta") ? "1" : "0";
          return <span key={i} data-t="m" data-id={i + 1} data-fija={fija} className={"etq-3d etq-mesa " + (m?.estado || "libre")}>M{i + 1}{m && m.estado !== "libre" ? (m.estado === "cuenta" ? " · cuenta" : m.estado === "espera" ? ` · ${Math.round(m.edad)} min` : "") : ""}</span>; })}
        <span data-t="k" className="etq-3d etq-cocina">Cocina · {d?.enCocina || 0} preparando · {d?.listas || 0} lista{d?.listas === 1 ? "" : "s"}</span>
      </div>
      {abierto && <button className="ver-todo" onClick={() => alSalir?.()}>← Todas las sucursales</button>}
      <p className="ayuda-3d">{abierto ? "Arrastra para girar · toca una mesa · aleja para salir" : "Arrastra para girar · toca una sucursal para entrar"}</p>
    </div>
  );
}
