import { useEffect, useRef } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { RESIDENTE } from "./datos.js";

/* Maqueta 3D del fraccionamiento: cada casa se pinta según cómo va con sus cuotas */
const TONO = { verde: 0x2bd48a, amarillo: 0xffb547, rojo: 0xff5c7a };
const AMEN = { 1: ["Parque", "Alberca", "Salón", "Asador"], 2: ["Jardín", "Salón", "Asador"], 3: ["Parque", "Alberca", "Salón"] };
const corto = (n) => n >= 1000 ? `$${(n / 1000).toFixed(1).replace(".0", "")}k` : `$${Math.round(n)}`;
const LOTE_X = 11, LOTE_Z = 14, CALLE = 16;

export default function Plano3D({ calc, condoId, onCasa, filtro = "todas", alFallar }) {
  const caja = useRef(null), etiquetas = useRef(null);
  const estado = useRef({}); // mallas y datos vivos entre renders
  const onCasaRef = useRef(onCasa); onCasaRef.current = onCasa;

  // Construye la escena una vez por condominio
  useEffect(() => {
    const el = caja.current;
    let renderer;
    try { renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true }); } catch (e) { alFallar?.(); return; }
    const quieto = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const W = () => el.clientWidth, H = () => el.clientHeight;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(W(), H());
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
    el.appendChild(renderer.domElement);

    const escena = new THREE.Scene();
    escena.fog = new THREE.Fog(0x071733, 260, 560);
    const camara = new THREE.PerspectiveCamera(38, W() / H(), 1, 900);

    // Luz de atardecer
    escena.add(new THREE.HemisphereLight(0xcfe4ff, 0x23324d, 1.8));
    escena.add(new THREE.AmbientLight(0x6f8fbf, 0.6));
    const sol = new THREE.DirectionalLight(0xfff1dc, 3.2);
    sol.position.set(-70, 120, 60); sol.castShadow = true;
    sol.shadow.mapSize.set(2048, 2048);
    Object.assign(sol.shadow.camera, { left: -130, right: 130, top: 130, bottom: -130, near: 10, far: 400 });
    escena.add(sol);

    const c = calc.C[condoId];
    const cols = c.por_manzana / 2;
    const anchoMz = cols * LOTE_X, fondoMz = 2 * LOTE_Z;
    const nBloques = c.manzanas.length + 1, porFila = 2, filas = Math.ceil(nBloques / porFila);
    const anchoT = porFila * anchoMz + (porFila - 1) * CALLE, fondoT = filas * fondoMz + (filas - 1) * CALLE;
    const origen = (i) => ({ x: -anchoT / 2 + (i % porFila) * (anchoMz + CALLE), z: -fondoT / 2 + Math.floor(i / porFila) * (fondoMz + CALLE) });

    const mat = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.85, metalness: 0.02, ...extra });
    // Terreno, calles y banquetas
    const suelo = new THREE.Mesh(new THREE.PlaneGeometry(anchoT + 120, fondoT + 120), mat(0x16304d));
    suelo.rotation.x = -Math.PI / 2; suelo.receiveShadow = true; escena.add(suelo);
    const asfalto = new THREE.Mesh(new THREE.PlaneGeometry(anchoT + 2 * CALLE, fondoT + 2 * CALLE), mat(0x26324a, { roughness: 0.95 }));
    asfalto.rotation.x = -Math.PI / 2; asfalto.position.y = 0.02; asfalto.receiveShadow = true; escena.add(asfalto);
    // Líneas de las calles
    const linea = mat(0x5c6b85, { emissive: 0x111827 });
    for (let f = 0; f <= filas; f++) {
      const z = -fondoT / 2 - CALLE / 2 + f * (fondoMz + CALLE);
      for (let x = -anchoT / 2 - CALLE; x < anchoT / 2 + CALLE; x += 7) { const d = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.05, 0.35), linea); d.position.set(x, 0.05, z); escena.add(d); }
    }

    const casas = [], arboles = [];
    const tronco = mat(0x4a3424), copa = mat(0x1f7a52, { roughness: 1 });
    const arbol = (x, z, s = 1) => {
      const g = new THREE.Group();
      const t = new THREE.Mesh(new THREE.CylinderGeometry(0.25 * s, 0.35 * s, 2 * s, 6), tronco); t.position.y = s; t.castShadow = true; g.add(t);
      const k = new THREE.Mesh(new THREE.ConeGeometry(1.6 * s, 3.6 * s, 7), copa); k.position.y = 3.3 * s; k.castShadow = true; g.add(k);
      g.position.set(x, 0, z); escena.add(g); arboles.push(g); return g;
    };

    // Geometrías de la casa (compartidas)
    const geoCuerpo = new THREE.BoxGeometry(6.2, 4.2, 7);
    const forma = new THREE.Shape(); forma.moveTo(-3.6, 0); forma.lineTo(3.6, 0); forma.lineTo(0, 2.6); forma.lineTo(-3.6, 0);
    const geoTecho = new THREE.ExtrudeGeometry(forma, { depth: 7.6, bevelEnabled: false }); geoTecho.translate(0, 0, -3.8);
    const geoCochera = new THREE.BoxGeometry(3.2, 2.8, 5.6);
    const vidrio = mat(0x0a1a33, { emissive: 0xffd28a, emissiveIntensity: 0.35, roughness: 0.3 });
    const puertaM = mat(0x2a1d14);
    const geoVentana = new THREE.BoxGeometry(1.3, 1.1, 0.08), geoPuerta = new THREE.BoxGeometry(1.1, 2, 0.08);
    const geoAnillo = new THREE.RingGeometry(4.6, 6.4, 40);
    const banqueta = mat(0x55657f);

    const lotes = calc.casas.filter(k => k.condominio_id === condoId);
    c.manzanas.forEach((mz, i) => {
      const o = origen(i);
      const b = new THREE.Mesh(new THREE.BoxGeometry(anchoMz + 2, 0.35, fondoMz + 2), banqueta);
      b.position.set(o.x + anchoMz / 2, 0.17, o.z + fondoMz / 2); b.receiveShadow = true; escena.add(b);
      const pasto = new THREE.Mesh(new THREE.BoxGeometry(anchoMz - 0.5, 0.4, fondoMz - 0.5), mat(0x245c3f));
      pasto.position.copy(b.position); pasto.position.y = 0.22; pasto.receiveShadow = true; escena.add(pasto);
      lotes.filter(k => k.manzana === mz).forEach(k => {
        const j = k.numero - 1, fila = j < cols ? 0 : 1, col = fila === 0 ? j : j - cols;
        const g = new THREE.Group();
        const mCasa = mat(TONO[k.estado], { roughness: 0.55, transparent: true, emissive: TONO[k.estado], emissiveIntensity: 0.08 });
        const mTecho = mat(new THREE.Color(TONO[k.estado]).multiplyScalar(0.72), { roughness: 0.6, transparent: true, emissive: TONO[k.estado], emissiveIntensity: 0.06 });
        const cuerpo = new THREE.Mesh(geoCuerpo, mCasa); cuerpo.position.y = 2.1 + 0.4; cuerpo.castShadow = true; cuerpo.receiveShadow = true;
        const techo = new THREE.Mesh(geoTecho, mTecho); techo.position.y = 4.2 + 0.4; techo.castShadow = true;
        const cochera = new THREE.Mesh(geoCochera, mCasa); cochera.position.set(4.6, 1.4 + 0.4, 0.7); cochera.castShadow = true;
        // fachada hacia la calle
        const frente = fila === 0 ? -1 : 1;
        [[-1.6, 2.9], [1.4, 2.9]].forEach(([x, y]) => { const v = new THREE.Mesh(geoVentana, vidrio); v.position.set(x, y, frente * 3.54); g.add(v); });
        const p = new THREE.Mesh(geoPuerta, puertaM); p.position.set(0, 1.4, frente * 3.54); g.add(p);
        const anillo = new THREE.Mesh(geoAnillo, new THREE.MeshBasicMaterial({ color: TONO[k.estado], transparent: true, opacity: 0.22, depthWrite: false }));
        anillo.rotation.x = -Math.PI / 2; anillo.position.y = 0.45;
        g.add(cuerpo, techo, cochera, anillo);
        g.position.set(o.x + col * LOTE_X + LOTE_X / 2, 0, o.z + fila * LOTE_Z + LOTE_Z / 2);
        g.userData = { id: k.id, mCasa, mTecho, anillo, baseY: 0, estado: k.estado, aparece: Math.random() * 0.7 + (i * 0.15) };
        [cuerpo, techo, cochera].forEach(m => { m.userData.casa = k.id; });
        if (k.id === RESIDENTE.casa) {
          const pin = new THREE.Mesh(new THREE.SphereGeometry(0.75, 16, 12), mat(0xffffff, { emissive: 0xffffff, emissiveIntensity: 0.6 }));
          pin.position.set(0, 9.4, 0); g.add(pin); g.userData.pin = pin;
        }
        escena.add(g); casas.push(g);
      });
      // árboles en la banqueta
      for (let x = 2; x < anchoMz; x += LOTE_X * 2) { arbol(o.x + x, o.z - 2.2, 0.8); arbol(o.x + x + LOTE_X, o.z + fondoMz + 2.2, 0.8); }
    });

    // Áreas comunes
    const oa = origen(c.manzanas.length);
    const am = AMEN[condoId] || [];
    const anchoA = (anchoMz - (am.length - 1) * 3) / am.length;
    const amenPos = [];
    am.forEach((n, i) => {
      const x = oa.x + i * (anchoA + 3) + anchoA / 2, z = oa.z + fondoMz / 2;
      amenPos.push(new THREE.Vector3(x, 7, z));
      const base = new THREE.Mesh(new THREE.BoxGeometry(anchoA, 0.4, fondoMz), mat(n === "Parque" || n === "Jardín" ? 0x1d5a3c : 0x24324a));
      base.position.set(x, 0.2, z); base.receiveShadow = true; escena.add(base);
      if (n === "Alberca") {
        const agua = new THREE.Mesh(new THREE.BoxGeometry(anchoA - 4, 0.3, fondoMz - 8), mat(0x3fb7ff, { emissive: 0x1f7fd6, emissiveIntensity: 0.55, roughness: 0.15, metalness: 0.2 }));
        agua.position.set(x, 0.45, z); escena.add(agua); estado.current.agua = agua;
      } else if (n === "Parque" || n === "Jardín") {
        for (let t = 0; t < 5; t++) arbol(x - anchoA / 2 + 2.5 + Math.random() * (anchoA - 5), z - fondoMz / 2 + 3 + Math.random() * (fondoMz - 6), 0.9 + Math.random() * 0.4);
      } else {
        const ed = new THREE.Mesh(new THREE.BoxGeometry(anchoA - 5, n === "Asador" ? 2.2 : 4.6, fondoMz - 12), mat(0xc9d6ea, { roughness: 0.6 }));
        ed.position.set(x, n === "Asador" ? 1.5 : 2.7, z); ed.castShadow = true; escena.add(ed);
      }
    });
    // Caseta y pluma de acceso
    const zc = fondoT / 2 + CALLE * 0.9;
    amenPos.push(new THREE.Vector3(-5, 7, fondoT / 2 + CALLE * 0.9));
    const caseta = new THREE.Mesh(new THREE.BoxGeometry(5, 3.6, 4), mat(0x00d1c1, { emissive: 0x00d1c1, emissiveIntensity: 0.25 }));
    caseta.position.set(-5, 1.8, zc); caseta.castShadow = true; escena.add(caseta);
    const pluma = new THREE.Mesh(new THREE.BoxGeometry(12, 0.35, 0.35), mat(0xffffff, { emissive: 0xff5c7a, emissiveIntensity: 0.2 }));
    pluma.position.set(3.5, 1.6, zc); escena.add(pluma);

    // Cámara y controles
    const controles = new OrbitControls(camara, renderer.domElement);
    controles.enableDamping = true; controles.dampingFactor = 0.08;
    controles.maxPolarAngle = 1.2; controles.minPolarAngle = 0.35;
    const lado = Math.max(anchoT, fondoT);
    controles.minDistance = lado * 0.45; controles.maxDistance = lado * 2.2;
    controles.target.set(0, 0, 4);
    const vertical = W() / H() < 1;
    const k = vertical ? 1.05 : 0.68;
    const destino = new THREE.Vector3(lado * 0.12 * k, lado * 0.95 * k, lado * 1.05 * k);
    camara.position.copy(quieto ? destino : new THREE.Vector3(-lado * 0.9, lado * 1.9, lado * 1.9));
    camara.lookAt(controles.target);

    // Clic sobre una casa (sin confundir con girar)
    const ray = new THREE.Raycaster(), punto = new THREE.Vector2();
    let abajo = null, encima = null;
    const pick = (ev) => {
      const r = renderer.domElement.getBoundingClientRect();
      punto.set(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1);
      ray.setFromCamera(punto, camara);
      const hit = ray.intersectObjects(casas, true).find(h => h.object.userData.casa);
      return hit ? hit.object.userData.casa : null;
    };
    const pd = (e) => { abajo = { x: e.clientX, y: e.clientY }; };
    const pu = (e) => { if (abajo && Math.hypot(e.clientX - abajo.x, e.clientY - abajo.y) < 6) { const id = pick(e); if (id) { estado.current.sel = id; onCasaRef.current(id); } } abajo = null; };
    const pm = (e) => { if (e.pointerType !== "mouse") return; encima = pick(e); renderer.domElement.style.cursor = encima ? "pointer" : "grab"; };
    renderer.domElement.addEventListener("pointerdown", pd);
    renderer.domElement.addEventListener("pointerup", pu);
    renderer.domElement.addEventListener("pointermove", pm);

    const ajusta = () => { renderer.setSize(W(), H()); camara.aspect = W() / H(); camara.updateProjectionMatrix(); };
    const ro = new ResizeObserver(ajusta); ro.observe(el);

    const reloj = new THREE.Clock();
    estado.current = { ...estado.current, casas, camara, renderer, escena, reloj, filtro, amenPos };
    const v = new THREE.Vector3();
    let raf;
    const ciclo = () => {
      const t = reloj.getElapsedTime();
      // entrada de cámara
      if (!quieto && t < 2.6) { const a = 1 - Math.pow(1 - t / 2.6, 3); camara.position.lerpVectors(new THREE.Vector3(-lado * 0.9, lado * 1.9, lado * 1.9), destino, a); }
      controles.update();
      const { filtro: f, sel } = estado.current;
      casas.forEach(g => {
        const d = g.userData;
        // las casas "brotan" al abrir
        const s = quieto ? 1 : Math.min(1, Math.max(0, (t - 0.6 - d.aparece) / 0.6));
        const e = 1 - Math.pow(1 - s, 3);
        const lift = (sel === d.id || encima === d.id) ? 1.4 : 0;
        g.scale.set(1, Math.max(0.001, e), 1);
        g.position.y += ((lift) - g.position.y) * 0.15;
        // transición de color cuando paga
        const meta = new THREE.Color(TONO[d.estado]);
        d.mCasa.color.lerp(meta, 0.06); d.mCasa.emissive.lerp(meta, 0.06);
        d.mTecho.color.lerp(meta.clone().multiplyScalar(0.72), 0.06); d.mTecho.emissive.lerp(meta, 0.06);
        d.anillo.material.color.lerp(meta, 0.06);
        const pulso = d.estado === "rojo" ? 0.12 + 0.18 * (0.5 + 0.5 * Math.sin(t * 3 + d.id)) : 0.08;
        const flash = d.flash ? Math.max(0, 1 - (t - d.flash) / 1.6) : 0;
        d.mCasa.emissiveIntensity = pulso + flash * 0.9 + (sel === d.id ? 0.25 : 0);
        d.anillo.scale.setScalar(1 + flash * 0.8);
        d.anillo.material.opacity = (f !== "todas" && f !== d.estado) ? 0 : 0.22 + flash * 0.5;
        const op = (f !== "todas" && f !== d.estado) ? 0.12 : 1;
        d.mCasa.opacity += (op - d.mCasa.opacity) * 0.15; d.mTecho.opacity = d.mCasa.opacity;
        if (d.pin) d.pin.position.y = 9.4 + Math.sin(t * 2.4) * 0.5;
      });
      if (estado.current.agua) estado.current.agua.material.emissiveIntensity = 0.45 + Math.sin(t * 1.5) * 0.1;
      renderer.render(escena, camara);
      // etiquetas con el adeudo, encima de cada casa
      const lab = etiquetas.current;
      if (lab) {
        const w = W(), h = H();
        [...lab.children].forEach(n => {
          if (n.dataset.amen !== undefined) {
            const q = amenPos[+n.dataset.amen]; if (!q) return;
            v.copy(q).project(camara);
            n.style.opacity = v.z > 1 ? 0 : 1;
            n.style.transform = `translate(-50%,-100%) translate(${(v.x * 0.5 + 0.5) * w}px,${(-v.y * 0.5 + 0.5) * h}px)`;
            return;
          }
          const g = casas.find(x => x.userData.id === +n.dataset.id);
          if (!g) return;
          v.set(g.position.x, 12.5 + g.position.y, g.position.z).project(camara);
          const oculto = v.z > 1 || (estado.current.filtro !== "todas" && estado.current.filtro !== g.userData.estado) || g.scale.y < 0.9;
          n.style.opacity = oculto ? 0 : 1;
          n.style.transform = `translate(-50%,-100%) translate(${(v.x * 0.5 + 0.5) * w}px,${(-v.y * 0.5 + 0.5) * h}px)`;
        });
      }
      raf = requestAnimationFrame(ciclo);
    };
    ciclo();

    return () => {
      cancelAnimationFrame(raf); ro.disconnect(); controles.dispose();
      renderer.domElement.removeEventListener("pointerdown", pd); renderer.domElement.removeEventListener("pointerup", pu); renderer.domElement.removeEventListener("pointermove", pm);
      escena.traverse(o => { o.geometry?.dispose?.(); (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => m?.dispose?.()); });
      renderer.dispose(); el.removeChild(renderer.domElement);
      estado.current = {};
    };
  }, [condoId]);

  // Actualiza colores (pagos en vivo) y filtro sin rehacer la escena
  useEffect(() => {
    estado.current.filtro = filtro;
    const reloj = estado.current.reloj;
    (estado.current.casas || []).forEach(g => {
      const k = calc.casaPor[g.userData.id];
      if (k && k.estado !== g.userData.estado) { g.userData.estado = k.estado; g.userData.flash = reloj ? reloj.getElapsedTime() : 0; }
    });
  }, [calc, filtro]);

  const conDeuda = calc.casas.filter(k => k.condominio_id === condoId && k.meses >= 2);
  return (
    <div className="plano3d" ref={caja}>
      <div className="etiquetas-3d" ref={etiquetas} aria-hidden="true">
        {conDeuda.map(k => <span key={k.id} data-id={k.id} className={"etq-3d " + k.estado}>{k.clave} · {corto(k.adeudo)}</span>)}
        {[...(AMEN[condoId] || []), "Caseta"].map((n, i) => <span key={n} data-amen={i} className="etq-3d amen">{n}</span>)}
      </div>
      <p className="ayuda-3d">Arrastra para girar · pellizca o usa la rueda para acercar · toca una casa</p>
    </div>
  );
}
