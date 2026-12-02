// Modelo anatómico procedimental construido con primitivas de Three.js.
// Unidades: metros (altura ≈ 1,75 m, pies en y = 0, el cuerpo mira hacia +z).
// El lado izquierdo del cuerpo es +x. Cada malla seleccionable lleva userData.id.
//
// Para usar modelos reales (p. ej. Z-Anatomy / BodyParts3D en .glb), basta con
// cargar el GLB y asignar userData.id = '<clave de datos.js>' a cada malla.

import * as THREE from 'three';

const UP = new THREE.Vector3(0, 1, 0);
const V = (x, y, z) => new THREE.Vector3(x, y, z);

export function buildModel() {
  const root = new THREE.Group();
  root.name = 'cuerpo';

  const systems = {};
  for (const s of ['piel', 'oseo', 'muscular', 'circulatorio', 'respiratorio', 'digestivo', 'urinario', 'nervioso']) {
    systems[s] = new THREE.Group();
    systems[s].name = s;
    root.add(systems[s]);
  }

  const registry = {}; // id -> { meshes: [], material }

  function material(id, color, extra = {}) {
    if (registry[id]) return registry[id].material;
    const m = new THREE.MeshStandardMaterial({ color, roughness: 0.55, metalness: 0.05, ...extra });
    m.userData.orig = { opacity: m.opacity, transparent: m.transparent, depthWrite: m.depthWrite };
    registry[id] = { meshes: [], material: m };
    return m;
  }

  function add(system, id, geometry, color, extra, parent) {
    const mesh = new THREE.Mesh(geometry, material(id, color, extra));
    mesh.userData.id = id;
    mesh.castShadow = false;
    registry[id].meshes.push(mesh);
    (parent || systems[system]).add(mesh);
    return mesh;
  }

  // ---- Geometrías auxiliares ----
  const ellipsoid = (sx, sy, sz, seg = 28) => {
    const g = new THREE.SphereGeometry(1, seg, Math.round(seg * 0.7));
    g.scale(sx, sy, sz);
    return g;
  };
  const between = (geom, a, b) => {
    // orienta una geometría construida sobre el eje Y entre los puntos a y b
    const dir = new THREE.Vector3().subVectors(b, a);
    const q = new THREE.Quaternion().setFromUnitVectors(UP, dir.clone().normalize());
    geom.applyQuaternion(q);
    const mid = new THREE.Vector3().addVectors(a, b).multiplyScalar(0.5);
    geom.translate(mid.x, mid.y, mid.z);
    return geom;
  };
  const bone = (a, b, r1, r2 = r1) => between(new THREE.CylinderGeometry(r2, r1, a.distanceTo(b), 12), a, b);
  const capsule = (a, b, r) => between(new THREE.CapsuleGeometry(r, Math.max(0.001, a.distanceTo(b) - 2 * r), 8, 16), a, b);
  const ball = (p, r) => new THREE.SphereGeometry(r, 16, 12).translate(p.x, p.y, p.z);
  const at = (g, p, rot) => {
    if (rot) g.applyQuaternion(new THREE.Quaternion().setFromEuler(new THREE.Euler(rot[0] || 0, rot[1] || 0, rot[2] || 0)));
    return g.translate(p.x, p.y, p.z);
  };
  const curve = (pts) => new THREE.CatmullRomCurve3(pts, false, 'centripetal');
  const tube = (pts, r, seg) => {
    const c = Array.isArray(pts) ? curve(pts) : pts;
    return new THREE.TubeGeometry(c, seg || Math.max(16, pts.length * 12), r, 10, false);
  };
  const sides = (fn) => { fn(1); fn(-1); };

  // ---- Puntos de referencia ----
  const P = (s) => ({
    hombro: V(s * 0.19, 1.42, 0), codo: V(s * 0.25, 1.13, -0.01), muneca: V(s * 0.3, 0.86, 0.02),
    mano: V(s * 0.315, 0.79, 0.025), cadera: V(s * 0.09, 0.92, 0), rodilla: V(s * 0.095, 0.5, 0.01),
    tobillo: V(s * 0.095, 0.07, -0.01)
  });

  // ================= PIEL (silueta) =================
  const skinMat = { transparent: true, opacity: 0.12, depthWrite: false, roughness: 0.9 };
  const skinColor = '#f1c9a5';
  const skin = (g) => { const m = add('piel', 'piel', g, skinColor, skinMat); m.userData.noPick = true; m.renderOrder = 10; return m; };
  skin(at(ellipsoid(0.1, 0.125, 0.115), V(0, 1.63, 0.01)));
  skin(bone(V(0, 1.43, 0), V(0, 1.55, 0), 0.05));
  skin((() => { const g = capsule(V(0, 1.02, 0), V(0, 1.33, 0), 0.155); g.scale(1.18, 1, 0.7); return g; })());
  skin(at(ellipsoid(0.17, 0.1, 0.11), V(0, 0.93, 0)));
  sides((s) => {
    const p = P(s);
    skin(capsule(p.hombro, p.codo, 0.048));
    skin(capsule(p.codo, p.muneca, 0.038));
    skin(at(ellipsoid(0.03, 0.055, 0.018), p.mano));
    skin(capsule(V(s * 0.095, 0.9, 0), p.rodilla, 0.072));
    skin(capsule(p.rodilla, p.tobillo, 0.05));
    skin(at(ellipsoid(0.045, 0.03, 0.11), V(s * 0.1, 0.035, 0.05)));
  });

  // ================= ÓSEO =================
  const H = '#ece4cf';
  // Cráneo semitransparente para dejar ver el encéfalo
  add('oseo', 'craneo', at(ellipsoid(0.086, 0.1, 0.102, 40), V(0, 1.65, 0)), H,
      { transparent: true, opacity: 0.5, depthWrite: false });
  add('oseo', 'craneo', at(ellipsoid(0.058, 0.042, 0.05), V(0, 1.575, 0.045)), H,
      { transparent: true, opacity: 0.5, depthWrite: false });
  add('oseo', 'mandibula', tube([V(-0.055, 1.57, 0.0), V(-0.05, 1.535, 0.045), V(0, 1.52, 0.082), V(0.05, 1.535, 0.045), V(0.055, 1.57, 0.0)], 0.011), H);

  // Columna: vértebras con curvaturas fisiológicas
  const spineZ = (y) => -0.065 + 0.012 * Math.sin(((1.56 - y) / 0.56) * Math.PI * 2);
  for (let i = 0; i < 26; i++) {
    const y = 1.56 - i * 0.022, z = spineZ(y), r = 0.012 + i * 0.0003;
    add('oseo', 'columna', at(new THREE.CylinderGeometry(r, r, 0.015, 12), V(0, y, z)), H);
    add('oseo', 'columna', at(new THREE.BoxGeometry(0.008, 0.012, 0.022), V(0, y - 0.004, z - 0.03), [0.4, 0, 0]), H);
    add('oseo', 'columna', at(new THREE.BoxGeometry(0.05, 0.006, 0.008), V(0, y, z - 0.012)), H);
  }
  add('oseo', 'columna', at(new THREE.ConeGeometry(0.035, 0.1, 12), V(0, 0.95, -0.07), [Math.PI + 0.3, 0, 0]), H); // sacro y cóccix

  // Costillas (12 pares)
  for (let i = 0; i < 12; i++) {
    const y0 = 1.385 - i * 0.022;
    const rx = i < 9 ? 0.075 + 0.075 * Math.sin(Math.min(1, (i + 1) / 7) * Math.PI / 2) : 0.15 - (i - 8) * 0.012;
    const rz = 0.07 + 0.02 * Math.min(1, (i + 1) / 6);
    const cz = -0.07 + rz;
    const gap = i < 7 ? 0.25 : i < 10 ? 0.55 : 1.6;
    const pts = [];
    for (let k = 0; k <= 24; k++) {
      const t = Math.PI / 2 + gap + (k / 24) * (2 * Math.PI - 2 * gap);
      pts.push(V(rx * Math.cos(t), y0 - 0.05 * (1 + Math.sin(t)) / 2, cz + rz * Math.sin(t)));
    }
    add('oseo', 'costillas', tube(pts, 0.0055, 80), H);
  }
  add('oseo', 'esternon', at(new THREE.BoxGeometry(0.03, 0.17, 0.012), V(0, 1.275, 0.1), [-0.12, 0, 0]), H);

  sides((s) => {
    const p = P(s);
    add('oseo', 'clavicula', tube([V(s * 0.02, 1.43, 0.08), V(s * 0.1, 1.447, 0.07), V(s * 0.18, 1.44, 0.01)], 0.007), H);
    add('oseo', 'escapula', at((() => { const g = new THREE.ConeGeometry(0.06, 0.13, 3); g.scale(1, 1, 0.15); return g; })(),
        V(s * 0.1, 1.32, -0.095), [Math.PI, s * 0.3, 0]), H);
    // Pelvis: ilion + pubis + isquion
    add('oseo', 'pelvis', at(ellipsoid(0.07, 0.06, 0.018), V(s * 0.085, 1.0, -0.02), [0, s * 0.7, s * -0.25]), H);
    add('oseo', 'pelvis', tube([V(s * 0.085, 0.94, -0.01), V(s * 0.07, 0.905, 0.04), V(s * 0.012, 0.895, 0.065)], 0.011), H);
    add('oseo', 'pelvis', tube([V(s * 0.085, 0.94, -0.01), V(s * 0.07, 0.88, -0.02), V(s * 0.04, 0.88, 0.03)], 0.011), H);
    add('oseo', 'pelvis', ball(V(s * 0.08, 0.93, 0.0), 0.024), H);
    // Brazo
    add('oseo', 'humero', bone(p.hombro, p.codo, 0.011, 0.012), H);
    add('oseo', 'humero', ball(p.hombro, 0.022), H);
    add('oseo', 'humero', ball(p.codo, 0.017), H);
    const cA = p.codo.clone().add(V(s * -0.008, -0.01, -0.012)), cB = p.muneca.clone().add(V(s * -0.012, 0, -0.006));
    const rA = p.codo.clone().add(V(s * 0.01, -0.012, 0.01)), rB = p.muneca.clone().add(V(s * 0.012, 0, 0.01));
    add('oseo', 'cubito', bone(cA, cB, 0.0075, 0.005), H);
    add('oseo', 'radio', bone(rA, rB, 0.005, 0.0085), H);
    add('oseo', 'mano', at(new THREE.BoxGeometry(0.045, 0.05, 0.012), p.mano, [0, 0, s * 0.18]), H);
    for (let f = 0; f < 4; f++) {
      const x = p.mano.x + s * (-0.017 + f * 0.012) + s * 0.006, y0 = p.mano.y - 0.025;
      add('oseo', 'mano', bone(V(x, y0, p.mano.z), V(x + s * 0.007, y0 - 0.045 + Math.abs(f - 1.5) * 0.006, p.mano.z + 0.005), 0.0035), H);
    }
    add('oseo', 'mano', bone(V(p.mano.x - s * 0.02, p.mano.y + 0.01, p.mano.z + 0.01), V(p.mano.x - s * 0.035, p.mano.y - 0.03, p.mano.z + 0.025), 0.004), H);
    // Pierna
    const fHead = V(s * 0.078, 0.93, 0), fNeck = V(s * 0.115, 0.905, 0);
    add('oseo', 'femur', ball(fHead, 0.022), H);
    add('oseo', 'femur', bone(fHead, fNeck, 0.012), H);
    add('oseo', 'femur', bone(fNeck, p.rodilla, 0.014, 0.012), H);
    add('oseo', 'femur', ball(p.rodilla.clone().add(V(0, 0.012, 0)), 0.026), H);
    add('oseo', 'rotula', at(ellipsoid(0.019, 0.024, 0.01), p.rodilla.clone().add(V(0, 0.012, 0.034))), H);
    const tTop = V(s * 0.092, 0.475, 0.005);
    add('oseo', 'tibia', ball(tTop, 0.024), H);
    add('oseo', 'tibia', bone(tTop, V(s * 0.09, 0.08, 0), 0.013, 0.011), H);
    add('oseo', 'tibia', ball(V(s * 0.082, 0.07, 0), 0.014), H);
    add('oseo', 'perone', bone(V(s * 0.125, 0.465, -0.012), V(s * 0.12, 0.07, -0.012), 0.006, 0.006), H);
    add('oseo', 'perone', ball(V(s * 0.122, 0.065, -0.01), 0.011), H);
    add('oseo', 'pie', at(ellipsoid(0.035, 0.02, 0.085), V(s * 0.1, 0.03, 0.055)), H);
    add('oseo', 'pie', ball(V(s * 0.097, 0.03, -0.025), 0.022), H);
  });

  // ================= MUSCULAR =================
  const M = '#b8423a';
  const mus = { roughness: 0.75 };
  add('muscular', 'trapecio', at(ellipsoid(0.15, 0.12, 0.025), V(0, 1.38, -0.095), [0.25, 0, 0]), M, mus);
  sides((s) => {
    add('muscular', 'deltoides', at(ellipsoid(0.05, 0.065, 0.056), V(s * 0.205, 1.4, 0)), M, mus);
    add('muscular', 'pectoral', at(ellipsoid(0.075, 0.055, 0.025), V(s * 0.07, 1.33, 0.1), [0, 0, s * 0.2]), M, mus);
    add('muscular', 'biceps', capsule(V(s * 0.205, 1.36, 0.03), V(s * 0.245, 1.17, 0.025), 0.025), M, mus);
    add('muscular', 'triceps', capsule(V(s * 0.2, 1.37, -0.03), V(s * 0.245, 1.16, -0.03), 0.027), M, mus);
    add('muscular', 'recto_abdominal', at(ellipsoid(0.034, 0.15, 0.018), V(s * 0.036, 1.08, 0.1)), M, mus);
    add('muscular', 'dorsal', at(ellipsoid(0.07, 0.12, 0.025), V(s * 0.09, 1.2, -0.09), [0, 0, s * -0.3]), M, mus);
    add('muscular', 'gluteo', at(ellipsoid(0.075, 0.08, 0.05), V(s * 0.075, 0.9, -0.08)), M, mus);
    add('muscular', 'cuadriceps', capsule(V(s * 0.102, 0.86, 0.035), V(s * 0.095, 0.56, 0.04), 0.05), M, mus);
    add('muscular', 'isquiotibiales', capsule(V(s * 0.09, 0.84, -0.04), V(s * 0.095, 0.55, -0.04), 0.045), M, mus);
    add('muscular', 'gastrocnemio', capsule(V(s * 0.095, 0.44, -0.035), V(s * 0.095, 0.25, -0.035), 0.035), M, mus);
  });

  // ================= CIRCULATORIO =================
  const ART = '#d62839', VEN = '#3a6ea5';
  const heartGroup = new THREE.Group();
  heartGroup.position.set(0.02, 1.25, 0.045);
  systems.circulatorio.add(heartGroup);
  add('circulatorio', 'corazon', at(ellipsoid(0.045, 0.058, 0.04, 36), V(0, -0.005, 0), [0, 0, 0.6]), '#b5121b', { roughness: 0.4 }, heartGroup);
  add('circulatorio', 'corazon', ball(V(-0.022, 0.03, -0.008), 0.027), '#b5121b', null, heartGroup);
  add('circulatorio', 'corazon', ball(V(0.018, 0.038, -0.015), 0.024), '#b5121b', null, heartGroup);

  const flowPaths = []; // { curve, arterial }
  const vessel = (id, pts, r, arterial) => {
    const c = curve(pts);
    add('circulatorio', id, tube(c, r, pts.length * 14), arterial ? ART : VEN, { roughness: 0.4 });
    flowPaths.push({ curve: c, arterial });
  };
  vessel('aorta', [V(0.012, 1.285, 0.04), V(0.006, 1.34, 0.03), V(-0.004, 1.37, 0.0), V(-0.008, 1.36, -0.04),
                   V(-0.004, 1.32, -0.052), V(0, 1.2, -0.052), V(0.004, 1.05, -0.048), V(0, 0.98, -0.04)], 0.011, true);
  vessel('vena_cava', [V(-0.03, 1.45, 0.0), V(-0.026, 1.36, 0.02), V(-0.016, 1.29, 0.035)], 0.0095, false);
  vessel('vena_cava', [V(-0.015, 0.98, -0.03), V(-0.022, 1.0, -0.04), V(-0.022, 1.15, -0.04), V(-0.016, 1.22, 0.02)], 0.0105, false);
  sides((s) => {
    vessel('carotida', [V(s * 0.008, 1.37, 0.0), V(s * 0.024, 1.45, 0.022), V(s * 0.03, 1.53, 0.022), V(s * 0.03, 1.6, 0.0)], 0.005, true);
    vessel('yugular', [V(s * 0.038, 1.6, -0.005), V(s * 0.042, 1.5, 0.015), V(s * 0.036, 1.44, 0.008), V(s * 0.02, 1.41, 0.0)], 0.0055, false);
    vessel('arteria_braquial', [V(s * 0.008, 1.37, -0.01), V(s * 0.1, 1.41, 0.0), V(s * 0.19, 1.38, 0.012), V(s * 0.232, 1.2, 0.02),
                                V(s * 0.27, 1.0, 0.03), V(s * 0.3, 0.86, 0.032), V(s * 0.315, 0.8, 0.036)], 0.005, true);
    vessel('vena_braquial', [V(s * 0.32, 0.8, 0.012), V(s * 0.31, 0.86, 0.01), V(s * 0.285, 1.0, 0.0), V(s * 0.245, 1.2, 0.0),
                             V(s * 0.2, 1.39, -0.012), V(s * 0.12, 1.42, -0.01), V(s * 0.03, 1.41, 0.0)], 0.0045, false);
    vessel('arteria_femoral', [V(0, 0.98, -0.04), V(s * 0.05, 0.93, -0.01), V(s * 0.085, 0.88, 0.03), V(s * 0.095, 0.7, 0.03),
                               V(s * 0.1, 0.5, -0.02), V(s * 0.095, 0.3, -0.02), V(s * 0.1, 0.09, 0.0), V(s * 0.1, 0.04, 0.08)], 0.006, true);
    vessel('vena_femoral', [V(s * 0.095, 0.04, 0.07), V(s * 0.09, 0.09, -0.012), V(s * 0.085, 0.3, -0.032), V(s * 0.09, 0.5, -0.03),
                            V(s * 0.085, 0.7, 0.02), V(s * 0.075, 0.88, 0.02), V(s * 0.06, 0.93, -0.02), V(-0.015, 0.98, -0.03)], 0.0065, false);
  });

  // Partículas de flujo sanguíneo
  const flow = buildFlow(flowPaths);
  systems.circulatorio.add(flow.object);

  // ================= RESPIRATORIO =================
  const RESP = '#f2a6b5';
  add('respiratorio', 'laringe', at(new THREE.CylinderGeometry(0.019, 0.016, 0.045, 16), V(0, 1.485, 0.035)), '#e7b7a8');
  add('respiratorio', 'traquea', tube([V(0, 1.465, 0.035), V(0, 1.4, 0.03), V(0, 1.335, 0.02)], 0.011), '#ead7cf');
  sides((s) => {
    add('respiratorio', 'bronquios', tube([V(0, 1.335, 0.02), V(s * 0.03, 1.31, 0.015), V(s * 0.058, 1.28, 0.01)], 0.0075), '#ead7cf');
    add('respiratorio', 'bronquios', tube([V(s * 0.058, 1.28, 0.01), V(s * 0.07, 1.24, 0.02), V(s * 0.075, 1.19, 0.02)], 0.005), '#ead7cf');
    add('respiratorio', 'bronquios', tube([V(s * 0.058, 1.28, 0.01), V(s * 0.08, 1.31, -0.01), V(s * 0.085, 1.34, -0.01)], 0.005), '#ead7cf');
    add('respiratorio', 'bronquios', tube([V(s * 0.058, 1.28, 0.01), V(s * 0.09, 1.26, -0.03), V(s * 0.1, 1.22, -0.03)], 0.004), '#ead7cf');
  });
  const lungs = [];
  const lungMat = { transparent: true, opacity: 0.82, roughness: 0.85, depthWrite: false };
  lungs.push(add('respiratorio', 'pulmon_derecho', ellipsoid(0.068, 0.12, 0.075, 40), RESP, lungMat));
  lungs[0].position.set(-0.078, 1.27, 0.0);
  lungs.push(add('respiratorio', 'pulmon_izquierdo', ellipsoid(0.06, 0.115, 0.07, 40), RESP, lungMat));
  lungs[1].position.set(0.084, 1.27, -0.005);
  const diaphragm = add('respiratorio', 'diafragma',
    (() => { const g = new THREE.SphereGeometry(1, 40, 16, 0, Math.PI * 2, 0, Math.PI / 2); g.scale(0.15, 0.06, 0.1); return g; })(),
    '#d9776f', { side: THREE.DoubleSide, roughness: 0.7 });
  diaphragm.position.set(0, 1.12, 0);

  // ================= DIGESTIVO =================
  add('digestivo', 'esofago', tube([V(0, 1.5, 0.008), V(0, 1.4, -0.012), V(0.004, 1.25, -0.027), V(0.02, 1.15, -0.006), V(0.042, 1.115, 0.022)], 0.0075), '#d98c7a');
  add('digestivo', 'estomago', at(ellipsoid(0.062, 0.045, 0.04, 32), V(0.062, 1.09, 0.04), [0, 0, -0.5]), '#e48b7a');
  add('digestivo', 'estomago', tube([V(0.03, 1.065, 0.045), V(0.012, 1.058, 0.048), V(-0.005, 1.055, 0.045)], 0.012), '#e48b7a');
  add('digestivo', 'higado', at(ellipsoid(0.105, 0.05, 0.075, 32), V(-0.04, 1.115, 0.035), [0, 0, 0.2]), '#7b2d26', { roughness: 0.4 });
  add('digestivo', 'higado', at(ellipsoid(0.06, 0.07, 0.07, 32), V(-0.085, 1.1, 0.03)), '#7b2d26', { roughness: 0.4 });
  add('digestivo', 'vesicula', at(ellipsoid(0.014, 0.024, 0.014), V(-0.05, 1.062, 0.085), [0.4, 0, 0]), '#4f772d', { roughness: 0.3 });
  add('digestivo', 'pancreas', capsule(V(-0.03, 1.045, 0.005), V(0.075, 1.065, -0.012), 0.013), '#e9c46a');
  const smallPts = [];
  for (let r = 0; r < 6; r++) {
    for (let j = 0; j <= 8; j++) {
      const jj = r % 2 ? 8 - j : j;
      smallPts.push(V(-0.065 + 0.13 * (jj / 8), 1.02 - r * 0.024 + 0.006 * Math.sin(j * 1.7), 0.05 + 0.018 * Math.sin(j * 1.3 + r)));
    }
  }
  const smallCurve = curve(smallPts);
  add('digestivo', 'intestino_delgado', tube(smallCurve, 0.0105, 420), '#e8a798');
  const largePts = [V(-0.085, 0.915, 0.04), V(-0.097, 1.0, 0.052), V(-0.09, 1.052, 0.062), V(-0.03, 1.06, 0.078), V(0.03, 1.058, 0.078),
                    V(0.095, 1.06, 0.05), V(0.102, 0.97, 0.05), V(0.082, 0.905, 0.05), V(0.03, 0.9, 0.04), V(0, 0.88, 0.0), V(0, 0.84, -0.02)];
  add('digestivo', 'intestino_grueso', tube(largePts, 0.017, 200), '#c98a6b');

  // Recorrido del bolo alimenticio (para la simulación de digestión)
  const digestStages = [
    { id: 'esofago',           nombre: 'Boca, faringe y esófago', tiempo: '≈ 10 segundos', pts: [V(0, 1.56, 0.07), V(0, 1.53, 0.01), V(0, 1.5, 0.008), V(0, 1.4, -0.012), V(0.004, 1.25, -0.027), V(0.02, 1.15, -0.006)] },
    { id: 'estomago',          nombre: 'Estómago',               tiempo: '2 a 4 horas', pts: [V(0.045, 1.115, 0.025), V(0.08, 1.1, 0.04), V(0.07, 1.075, 0.05), V(0.03, 1.065, 0.045)] },
    { id: 'intestino_delgado', nombre: 'Intestino delgado',      tiempo: '3 a 5 horas', pts: smallPts.filter((_, i) => i % 3 === 0) },
    { id: 'intestino_grueso',  nombre: 'Intestino grueso',       tiempo: '10 a 40 horas', pts: largePts }
  ];
  const allPts = [], stageEnds = [];
  let acc = 0;
  digestStages.forEach((st) => {
    for (let i = 0; i < st.pts.length; i++) {
      if (allPts.length) acc += allPts[allPts.length - 1].distanceTo(st.pts[i]);
      allPts.push(st.pts[i]);
    }
    stageEnds.push(acc);
  });
  const digest = { curve: curve(allPts), stages: digestStages, stageEnds: stageEnds.map((d) => d / acc) };
  const bolus = new THREE.Mesh(new THREE.SphereGeometry(0.011, 16, 12), new THREE.MeshStandardMaterial({ color: '#9c6644', emissive: '#4a2a10' }));
  bolus.userData.noPick = true;
  bolus.visible = false;
  bolus.renderOrder = 20;
  systems.digestivo.add(bolus);
  digest.bolus = bolus;

  // ================= URINARIO =================
  sides((s) => {
    add('urinario', 'rinones', at(ellipsoid(0.026, 0.045, 0.02), V(s * 0.062, s < 0 ? 1.04 : 1.055, -0.055), [0, 0, s * -0.2]), '#8c3b2e', { roughness: 0.4 });
    add('urinario', 'ureteres', tube([V(s * 0.05, 1.03, -0.045), V(s * 0.045, 0.95, -0.03), V(s * 0.03, 0.9, 0.02), V(s * 0.015, 0.885, 0.045)], 0.0035), '#d4a373');
  });
  add('urinario', 'vejiga', at(ellipsoid(0.035, 0.03, 0.03), V(0, 0.88, 0.055)), '#d4a373', { roughness: 0.4 });

  // ================= NERVIOSO =================
  const brainGeo = new THREE.SphereGeometry(1, 96, 72);
  {
    const pos = brainGeo.attributes.position, v = new THREE.Vector3();
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i);
      let r = 1 + 0.035 * Math.sin(v.x * 17 + Math.sin(v.y * 9)) * Math.sin(v.y * 15) * Math.cos(v.z * 13);
      if (v.y > -0.2) r *= 1 - 0.12 * Math.exp(-((v.x / 0.07) ** 2)); // cisura interhemisférica
      pos.setXYZ(i, v.x * r * 0.075, v.y * r * 0.064, v.z * r * 0.09);
    }
    brainGeo.computeVertexNormals();
  }
  add('nervioso', 'cerebro', at(brainGeo, V(0, 1.668, -0.004)), '#e8a0b4', { roughness: 0.65 });
  const cbGeo = new THREE.SphereGeometry(1, 48, 32);
  {
    const pos = cbGeo.attributes.position, v = new THREE.Vector3();
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i);
      const r = 1 + 0.04 * Math.sin(v.y * 40);
      pos.setXYZ(i, v.x * r * 0.05, v.y * r * 0.03, v.z * r * 0.035);
    }
    cbGeo.computeVertexNormals();
  }
  add('nervioso', 'cerebelo', at(cbGeo, V(0, 1.6, -0.058)), '#d98ca3', { roughness: 0.65 });
  const cordPts = [V(0, 1.62, -0.03), V(0, 1.58, -0.06)];
  for (let y = 1.55; y >= 0.99; y -= 0.04) cordPts.push(V(0, y, spineZ(y) - 0.021));
  add('nervioso', 'medula_espinal', tube(cordPts, 0.0055), '#f4d35e', { emissive: '#3a2f00' });
  sides((s) => {
    add('nervioso', 'nervio_braquial', tube([V(s * 0.012, 1.47, -0.065), V(s * 0.1, 1.43, -0.012), V(s * 0.19, 1.38, 0.0), V(s * 0.236, 1.2, 0.01),
                                            V(s * 0.276, 1.0, 0.02), V(s * 0.306, 0.86, 0.025), V(s * 0.316, 0.78, 0.03)], 0.0028), '#f4d35e', { emissive: '#3a2f00' });
    add('nervioso', 'nervio_ciatico', tube([V(0, 1.0, -0.075), V(s * 0.05, 0.93, -0.075), V(s * 0.09, 0.86, -0.055), V(s * 0.095, 0.6, -0.045),
                                           V(s * 0.095, 0.5, -0.038), V(s * 0.1, 0.3, -0.034), V(s * 0.1, 0.08, -0.022), V(s * 0.1, 0.03, 0.06)], 0.0038), '#f4d35e', { emissive: '#3a2f00' });
  });

  return { root, systems, registry, anim: { heartGroup, lungs, diaphragm, flow, digest } };
}

// Partículas que recorren arterias (rojo) y venas (azul)
function buildFlow(paths) {
  const object = new THREE.Group();
  object.name = 'flujo';
  const groups = [true, false].map((arterial) => {
    const list = [];
    paths.filter((p) => p.arterial === arterial).forEach((p) => {
      const len = p.curve.getLength();
      const n = Math.max(3, Math.round(len * 60));
      for (let i = 0; i < n; i++) list.push({ curve: p.curve, t: i / n + Math.random() * 0.02, len });
    });
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(list.length * 3), 3));
    const pts = new THREE.Points(geo, new THREE.PointsMaterial({
      color: arterial ? '#ff4d5e' : '#6fa8ff', size: 0.008, sizeAttenuation: true, depthTest: true
    }));
    pts.userData.noPick = true;
    pts.frustumCulled = false;
    object.add(pts);
    return { list, geo, pts };
  });
  const tmp = new THREE.Vector3();
  return {
    object,
    update(dt, speed /* m/s */) {
      for (const g of groups) {
        const arr = g.geo.attributes.position.array;
        g.list.forEach((p, i) => {
          p.t = (p.t + (dt * speed) / p.len) % 1;
          p.curve.getPointAt(p.t, tmp);
          arr[i * 3] = tmp.x; arr[i * 3 + 1] = tmp.y; arr[i * 3 + 2] = tmp.z;
        });
        g.geo.attributes.position.needsUpdate = true;
      }
    }
  };
}
