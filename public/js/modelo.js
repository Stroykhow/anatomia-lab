// Modelo anatómico procedimental construido con Three.js.
// Unidades: metros (altura ≈ 1,75 m, pies en y = 0, el cuerpo mira hacia +z).
// El lado izquierdo del cuerpo es +x. Cada malla seleccionable lleva userData.id.
//
// Para usar modelos reales (p. ej. Z-Anatomy / BodyParts3D en .glb), basta con
// cargar el GLB y asignar userData.id = '<clave de datos.js>' a cada malla.

import * as THREE from 'three';
import { textura, MATERIALES } from './texturas.js';

const UP = new THREE.Vector3(0, 1, 0);
const V = (x, y, z) => new THREE.Vector3(x, y, z);

export function buildModel() {
  const root = new THREE.Group();
  root.name = 'cuerpo';

  const systems = {};
  for (const s of ['piel', 'oseo', 'muscular', 'circulatorio', 'respiratorio', 'digestivo', 'urinario', 'nervioso', 'endocrino']) {
    systems[s] = new THREE.Group();
    systems[s].name = s;
    root.add(systems[s]);
  }

  // id -> { meshes, material (principal), extras (materiales secundarios: dientes, órbitas…) }
  const registry = {};

  function makeMaterial(color, extra = {}) {
    const { tipo = 'organo', ...rest } = extra || {};
    const { tex, ...params } = MATERIALES[tipo] || MATERIALES.organo;
    const t = tex ? textura(tex) : null;
    const m = new THREE.MeshPhysicalMaterial({ color, metalness: 0, ...params, ...(t ? { map: t.map, bumpMap: t.bumpMap } : {}), ...rest });
    m.userData.orig = { opacity: m.opacity, transparent: m.transparent, depthWrite: m.depthWrite };
    return m;
  }

  function add(system, id, geometry, color, extra, parent) {
    let mat;
    if (extra?.propio) {
      // material secundario de la misma estructura (p. ej. dientes del cráneo)
      const { propio, ...e } = extra;
      mat = makeMaterial(color, e);
      registry[id] ||= { meshes: [], material: makeMaterial(color, e), extras: [] };
      registry[id].extras.push(mat);
    } else {
      registry[id] ||= { meshes: [], material: makeMaterial(color, extra), extras: [] };
      mat = registry[id].material;
    }
    const mesh = new THREE.Mesh(geometry, mat);
    mesh.userData.id = id;
    mesh.castShadow = system !== 'piel';
    registry[id].meshes.push(mesh);
    (parent || systems[system]).add(mesh);
    return mesh;
  }

  // ---- Geometrías auxiliares ----
  const ellipsoid = (sx, sy, sz, seg = 32) => {
    const g = new THREE.SphereGeometry(1, seg, Math.round(seg * 0.75));
    g.scale(sx, sy, sz);
    return g;
  };
  // Deforma una esfera unitaria con una función (x,y,z) -> [X,Y,Z]
  const deform = (fn, seg = 56) => {
    const g = new THREE.SphereGeometry(1, seg, Math.round(seg * 0.75));
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const [X, Y, Z] = fn(p.getX(i), p.getY(i), p.getZ(i));
      p.setXYZ(i, X, Y, Z);
    }
    g.computeVertexNormals();
    return g;
  };
  const between = (geom, a, b) => {
    const dir = new THREE.Vector3().subVectors(b, a);
    geom.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, dir.clone().normalize()));
    const mid = new THREE.Vector3().addVectors(a, b).multiplyScalar(0.5);
    return geom.translate(mid.x, mid.y, mid.z);
  };
  const bone = (a, b, r1, r2 = r1) => between(new THREE.CylinderGeometry(r2, r1, a.distanceTo(b), 14), a, b);
  // Músculo fusiforme (vientre grueso, extremos tendinosos)
  const fusiform = (a, b, R, flat = 1) => {
    const len = a.distanceTo(b), pts = [];
    for (let i = 0; i <= 24; i++) {
      const t = i / 24;
      const r = i === 0 || i === 24 ? 0 : R * (0.16 + 0.84 * Math.pow(Math.sin(Math.PI * t), 0.7));
      pts.push(new THREE.Vector2(r, t * len - len / 2));
    }
    const g = new THREE.LatheGeometry(pts, 28);
    if (flat !== 1) g.scale(1, 1, flat);
    return between(g, a, b);
  };
  const ball = (p, r) => new THREE.SphereGeometry(r, 20, 14).translate(p.x, p.y, p.z);
  const at = (g, p, rot) => {
    if (rot) g.applyQuaternion(new THREE.Quaternion().setFromEuler(new THREE.Euler(rot[0] || 0, rot[1] || 0, rot[2] || 0)));
    return g.translate(p.x, p.y, p.z);
  };
  const curve = (pts) => new THREE.CatmullRomCurve3(pts, false, 'centripetal');
  const tube = (pts, r, seg) => {
    const c = Array.isArray(pts) ? curve(pts) : pts;
    return new THREE.TubeGeometry(c, seg || Math.max(16, pts.length * 12), r, 12, false);
  };
  // Tubo de radio variable r(t), t ∈ [0,1]
  const tubeVar = (pts, seg, rFn, radial = 18) => {
    const c = Array.isArray(pts) ? curve(pts) : pts;
    const g = new THREE.TubeGeometry(c, seg, 1, radial, false);
    const p = g.attributes.position, P = new THREE.Vector3(), v = new THREE.Vector3();
    for (let i = 0; i <= seg; i++) {
      c.getPointAt(i / seg, P);
      const r = rFn(i / seg);
      for (let j = 0; j <= radial; j++) {
        const k = i * (radial + 1) + j;
        v.fromBufferAttribute(p, k).sub(P).multiplyScalar(r).add(P);
        p.setXYZ(k, v.x, v.y, v.z);
      }
    }
    g.computeVertexNormals();
    return g;
  };
  const sides = (fn) => { fn(1); fn(-1); };

  // ---- Puntos de referencia ----
  const P = (s) => ({
    hombro: V(s * 0.19, 1.42, 0), codo: V(s * 0.25, 1.13, -0.01), muneca: V(s * 0.3, 0.86, 0.02),
    mano: V(s * 0.315, 0.79, 0.025), cadera: V(s * 0.09, 0.92, 0), rodilla: V(s * 0.095, 0.5, 0.01),
    tobillo: V(s * 0.095, 0.07, -0.01)
  });

  // ================= PIEL (silueta) =================
  const skinMat = { tipo: 'liso', transparent: true, opacity: 0.12, depthWrite: false, roughness: 0.6, clearcoat: 0.2 };
  const skinColor = '#e8b896';
  const skin = (g) => { const m = add('piel', 'piel', g, skinColor, skinMat); m.userData.noPick = true; m.renderOrder = 10; return m; };
  skin(at(ellipsoid(0.1, 0.125, 0.115), V(0, 1.63, 0.01)));
  skin(bone(V(0, 1.43, 0), V(0, 1.55, 0), 0.05));
  skin(at(ellipsoid(0.183, 0.3, 0.108), V(0, 1.175, 0)));
  skin(at(ellipsoid(0.17, 0.1, 0.11), V(0, 0.93, 0)));
  sides((s) => {
    const p = P(s);
    skin(fusiform(p.hombro, p.codo, 0.05));
    skin(fusiform(p.codo, p.muneca, 0.042));
    skin(at(ellipsoid(0.03, 0.055, 0.018), p.mano));
    skin(fusiform(V(s * 0.095, 0.95, 0), p.rodilla, 0.085));
    skin(fusiform(p.rodilla, p.tobillo, 0.06));
    skin(at(ellipsoid(0.045, 0.03, 0.11), V(s * 0.1, 0.035, 0.05)));
  });

  // ================= ÓSEO =================
  const H = '#e6dcc3';
  const HU = { tipo: 'hueso' };
  // Cráneo (su opacidad se ajusta en app.js según se vea o no el encéfalo)
  add('oseo', 'craneo', deform((x, y, z) => {
    const r = 1 + 0.015 * Math.sin(x * 9) * Math.cos(z * 7) + (z < 0 ? 0.04 * -z * (y > -0.2 ? 1 : 0) : 0);
    return [x * r * 0.084, y * r * 0.1, z * r * 0.102];
  }).translate(0, 1.65, 0), H, HU);
  add('oseo', 'craneo', at(ellipsoid(0.058, 0.044, 0.05), V(0, 1.574, 0.045)), H, HU);
  sides((s) => {
    add('oseo', 'craneo', tube([V(s * 0.052, 1.598, 0.075), V(s * 0.075, 1.6, 0.03), V(s * 0.08, 1.602, -0.012)], 0.006), H, HU);
    add('oseo', 'craneo', at(ellipsoid(0.02, 0.017, 0.012), V(s * 0.03, 1.625, 0.091)), '#2b1b14', { tipo: 'liso', propio: true, roughness: 0.9 });
  });
  add('oseo', 'craneo', at(ellipsoid(0.011, 0.017, 0.01), V(0, 1.585, 0.093)), '#2b1b14', { tipo: 'liso', propio: true, roughness: 0.9 });
  add('oseo', 'mandibula', tubeVar([V(-0.055, 1.575, -0.002), V(-0.052, 1.535, 0.035), V(-0.03, 1.512, 0.07), V(0, 1.507, 0.087), V(0.03, 1.512, 0.07), V(0.052, 1.535, 0.035), V(0.055, 1.575, -0.002)], 80,
    (t) => 0.008 + 0.004 * Math.sin(Math.PI * t)), H, HU);

  const diente = { tipo: 'liso', propio: true, roughness: 0.25, clearcoat: 0.8, color: '#f4efe2' };
  for (let k = -5; k <= 5; k++) {
    const a = k * 0.18;
    add('oseo', 'craneo', at(new THREE.BoxGeometry(0.0075, 0.011, 0.006), V(0.041 * Math.sin(a), 1.529, 0.047 + 0.041 * Math.cos(a)), [0, a, 0]), '#f4efe2', diente);
    add('oseo', 'mandibula', at(new THREE.BoxGeometry(0.007, 0.01, 0.006), V(0.039 * Math.sin(a), 1.517, 0.046 + 0.039 * Math.cos(a)), [0, a, 0]), '#f4efe2', diente);
  }
  // Columna: vértebras con curvaturas fisiológicas y discos intervertebrales
  const spineZ = (y) => -0.065 + 0.012 * Math.sin(((1.56 - y) / 0.56) * Math.PI * 2);
  for (let i = 0; i < 26; i++) {
    const y = 1.56 - i * 0.022, z = spineZ(y), r = 0.011 + i * 0.0003;
    add('oseo', 'columna', at(new THREE.CylinderGeometry(r, r * 1.05, 0.014, 16), V(0, y, z)), H, HU);
    add('oseo', 'columna', at(new THREE.BoxGeometry(0.007, 0.012, 0.024), V(0, y - 0.004, z - 0.03), [0.45, 0, 0]), H, HU);
    add('oseo', 'columna', at(new THREE.BoxGeometry(0.05 - (i > 18 ? 0.01 : 0), 0.006, 0.007), V(0, y, z - 0.014)), H, HU);
    if (i < 25) add('oseo', 'columna', at(new THREE.CylinderGeometry(r * 0.95, r * 0.95, 0.006, 16), V(0, y - 0.011, spineZ(y - 0.011))), '#c9d6e3',
      { tipo: 'liso', propio: true, roughness: 0.35, clearcoat: 0.6 });
  }
  add('oseo', 'columna', at(new THREE.ConeGeometry(0.035, 0.1, 16), V(0, 0.95, -0.07), [Math.PI + 0.3, 0, 0]), H, HU); // sacro y cóccix

  // Costillas (12 pares) con cartílagos costales
  const cartilago = { tipo: 'liso', propio: true, roughness: 0.3, clearcoat: 0.6 };
  for (let i = 0; i < 12; i++) {
    const y0 = 1.385 - i * 0.022;
    const rx = i < 9 ? 0.075 + 0.075 * Math.sin(Math.min(1, (i + 1) / 7) * Math.PI / 2) : 0.15 - (i - 8) * 0.012;
    const rz = 0.07 + 0.02 * Math.min(1, (i + 1) / 6);
    const cz = -0.07 + rz;
    const gap = i < 7 ? 0.32 + i * 0.04 : i < 10 ? 0.75 : 1.6;
    const pts = [];
    for (let k = 0; k <= 28; k++) {
      const t = Math.PI / 2 + gap + (k / 28) * (2 * Math.PI - 2 * gap);
      pts.push(V(rx * Math.cos(t), y0 - 0.05 * (1 + Math.sin(t)) / 2, cz + rz * Math.sin(t)));
    }
    add('oseo', 'costillas', tube(curve(pts), 0.0055, 90), H, HU);
    if (i >= 1 && i <= 10) {
      const np = pts.map((p) => V(p.x * 0.97, p.y - 0.009, (p.z - cz) * 0.97 + cz));
      add('nervioso', 'nervios_intercostales', tube(curve(np), 0.0012, 70), '#f0d070', { tipo: 'nervio', emissive: '#2a2000' });
    }
    if (i < 7) {
      sides((s) => {
        const end = s > 0 ? pts[28] : pts[0];
        const yst = 1.345 - i * 0.022;
        add('oseo', 'costillas', tube([end, V(s * (Math.abs(end.x) * 0.5 + 0.01), (end.y + yst) / 2, 0.1), V(s * 0.015, yst, 0.104)], 0.005, 20), '#d5e1e8', cartilago);
      });
    }
  }
  add('oseo', 'esternon', at(new THREE.BoxGeometry(0.03, 0.17, 0.012), V(0, 1.275, 0.103), [-0.12, 0, 0]), H, HU);

  sides((s) => {
    const p = P(s);
    add('oseo', 'clavicula', tubeVar([V(s * 0.02, 1.43, 0.08), V(s * 0.1, 1.447, 0.07), V(s * 0.18, 1.44, 0.01)], 30, (t) => 0.006 + 0.002 * Math.abs(t - 0.5) * 2), H, HU);
    add('oseo', 'escapula', at((() => { const g = new THREE.ConeGeometry(0.06, 0.13, 3); g.scale(1, 1, 0.15); return g; })(),
        V(s * 0.1, 1.32, -0.095), [Math.PI, s * 0.3, 0]), H, HU);
    // Pelvis: alas ilíacas en forma de cuenco + pubis + isquion + acetábulo
    const ala = new THREE.SphereGeometry(1, 28, 14, s > 0 ? Math.PI / 2 + 0.35 : -Math.PI / 2 + 0.35, Math.PI - 0.7, 0.95, 0.75);
    ala.scale(0.125, 0.11, 0.085);
    add('oseo', 'pelvis', ala.translate(0, 0.995, -0.015), H, { ...HU, side: THREE.DoubleSide });
    add('oseo', 'pelvis', tube([V(s * 0.085, 0.94, -0.01), V(s * 0.07, 0.905, 0.04), V(s * 0.012, 0.895, 0.065)], 0.011), H, HU);
    add('oseo', 'pelvis', tube([V(s * 0.085, 0.94, -0.01), V(s * 0.07, 0.88, -0.02), V(s * 0.04, 0.88, 0.03)], 0.011), H, HU);
    add('oseo', 'pelvis', ball(V(s * 0.08, 0.93, 0.0), 0.024), H, HU);
    // Brazo
    add('oseo', 'humero', bone(p.hombro, p.codo, 0.011, 0.012), H, HU);
    add('oseo', 'humero', ball(p.hombro, 0.022), H, HU);
    add('oseo', 'humero', at(ellipsoid(0.022, 0.013, 0.014), p.codo), H, HU);
    const cA = p.codo.clone().add(V(s * -0.008, -0.01, -0.012)), cB = p.muneca.clone().add(V(s * -0.012, 0, -0.006));
    const rA = p.codo.clone().add(V(s * 0.01, -0.012, 0.01)), rB = p.muneca.clone().add(V(s * 0.012, 0, 0.01));
    add('oseo', 'cubito', bone(cA, cB, 0.0075, 0.005), H, HU);
    add('oseo', 'cubito', ball(cA, 0.01), H, HU);
    add('oseo', 'radio', bone(rA, rB, 0.005, 0.0085), H, HU);
    add('oseo', 'radio', ball(rB, 0.01), H, HU);
    add('oseo', 'mano', at(new THREE.BoxGeometry(0.045, 0.045, 0.012), p.mano.clone().add(V(0, 0.005, 0)), [0, 0, s * 0.18]), H, HU);
    for (let f = 0; f < 4; f++) {
      const x = p.mano.x + s * (-0.017 + f * 0.012) + s * 0.006, y0 = p.mano.y - 0.02;
      const len = 0.05 - Math.abs(f - 1.5) * 0.007;
      for (let k = 0; k < 3; k++) {
        const a = V(x + s * 0.002 * k, y0 - (len / 3) * k, p.mano.z + 0.002 * k), b = V(x + s * 0.002 * (k + 1), y0 - (len / 3) * (k + 1) + 0.002, p.mano.z + 0.002 * (k + 1));
        add('oseo', 'mano', bone(a, b, 0.0034 - k * 0.0005), H, HU);
        add('oseo', 'mano', ball(a, 0.004 - k * 0.0004), H, HU);
      }
    }
    add('oseo', 'mano', bone(V(p.mano.x - s * 0.02, p.mano.y + 0.012, p.mano.z + 0.01), V(p.mano.x - s * 0.036, p.mano.y - 0.03, p.mano.z + 0.026), 0.004), H, HU);
    // Pierna
    const fHead = V(s * 0.078, 0.93, 0), fNeck = V(s * 0.115, 0.905, 0);
    add('oseo', 'femur', ball(fHead, 0.022), H, HU);
    add('oseo', 'femur', bone(fHead, fNeck, 0.012), H, HU);
    add('oseo', 'femur', ball(V(s * 0.125, 0.91, -0.005), 0.018), H, HU); // trocánter mayor
    add('oseo', 'femur', tubeVar([fNeck, V(s * 0.108, 0.72, 0.012), p.rodilla.clone().add(V(0, 0.03, 0))], 40, (t) => 0.014 - 0.002 * Math.sin(Math.PI * t)), H, HU);
    sides((c) => add('oseo', 'femur', ball(p.rodilla.clone().add(V(c * 0.016, 0.012, -0.004)), 0.019), H, HU));
    add('oseo', 'rotula', at(ellipsoid(0.019, 0.024, 0.01), p.rodilla.clone().add(V(0, 0.014, 0.036))), H, HU);
    const tTop = V(s * 0.092, 0.475, 0.005);
    add('oseo', 'tibia', at(ellipsoid(0.03, 0.014, 0.025), tTop), H, HU);
    add('oseo', 'tibia', tubeVar([tTop, V(s * 0.09, 0.28, 0.008), V(s * 0.09, 0.08, 0)], 30, (t) => 0.014 - 0.004 * Math.sin(Math.PI * t * 0.9)), H, HU);
    add('oseo', 'tibia', ball(V(s * 0.082, 0.07, 0), 0.014), H, HU);
    add('oseo', 'perone', bone(V(s * 0.125, 0.465, -0.012), V(s * 0.12, 0.07, -0.012), 0.006, 0.006), H, HU);
    add('oseo', 'perone', ball(V(s * 0.122, 0.065, -0.01), 0.011), H, HU);
    add('oseo', 'pie', at(ellipsoid(0.035, 0.018, 0.06), V(s * 0.1, 0.035, 0.035)), H, HU);
    add('oseo', 'pie', ball(V(s * 0.097, 0.03, -0.025), 0.022), H, HU);
    for (let f = 0; f < 5; f++) {
      const x = s * (0.08 + f * 0.01);
      add('oseo', 'pie', bone(V(x, 0.03, 0.06), V(x + s * 0.003, 0.012, 0.13 - f * 0.008), 0.0045 - f * 0.0004), H, HU);
    }
  });

  // ================= MUSCULAR =================
  const M = '#a8322c';
  const MU = { tipo: 'musculo' };
  add('muscular', 'trapecio', at(ellipsoid(0.15, 0.12, 0.025), V(0, 1.38, -0.095), [0.25, 0, 0]), M, MU);
  sides((s) => {
    add('muscular', 'deltoides', at(deform((x, y, z) => [x * 0.05, y * 0.068 * (y < 0 ? 1 + y * 0.3 : 1), z * 0.056]), V(s * 0.205, 1.395, 0)), M, MU);
    add('muscular', 'pectoral', at(ellipsoid(0.078, 0.055, 0.024), V(s * 0.072, 1.33, 0.1), [0, s * 0.15, s * 0.2]), M, MU);
    add('muscular', 'biceps', fusiform(V(s * 0.203, 1.37, 0.028), V(s * 0.25, 1.14, 0.03), 0.027, 0.85), M, MU);
    add('muscular', 'triceps', fusiform(V(s * 0.198, 1.39, -0.028), V(s * 0.25, 1.12, -0.035), 0.029, 0.85), M, MU);
    add('muscular', 'antebrazo', fusiform(V(s * 0.255, 1.12, 0.0), V(s * 0.302, 0.87, 0.02), 0.027), M, MU);
    add('muscular', 'esternocleidomastoideo', fusiform(V(s * 0.055, 1.585, -0.015), V(s * 0.016, 1.43, 0.085), 0.012), M, MU);
    add('muscular', 'recto_abdominal', at(deform((x, y, z) => [x * 0.034, y * 0.15, z * 0.018 * (1 + 0.15 * Math.cos(y * Math.PI * 4))]), V(s * 0.036, 1.08, 0.1)), M, MU);
    add('muscular', 'oblicuos', at(ellipsoid(0.04, 0.11, 0.06), V(s * 0.115, 1.08, 0.04), [0, s * 0.5, s * 0.1]), M, MU);
    add('muscular', 'dorsal', at(ellipsoid(0.07, 0.12, 0.025), V(s * 0.09, 1.2, -0.09), [0, 0, s * -0.3]), M, MU);
    add('muscular', 'gluteo', at(ellipsoid(0.075, 0.082, 0.052), V(s * 0.075, 0.9, -0.08)), M, MU);
    add('muscular', 'cuadriceps', fusiform(V(s * 0.102, 0.9, 0.03), V(s * 0.097, 0.53, 0.04), 0.055, 0.9), M, MU);
    add('muscular', 'isquiotibiales', fusiform(V(s * 0.09, 0.87, -0.04), V(s * 0.095, 0.52, -0.04), 0.047, 0.9), M, MU);
    add('muscular', 'gastrocnemio', fusiform(V(s * 0.095, 0.47, -0.035), V(s * 0.093, 0.16, -0.03), 0.04, 0.85), M, MU);
    add('muscular', 'masetero', at(ellipsoid(0.011, 0.024, 0.017), V(s * 0.058, 1.553, 0.03), [-0.25, 0, 0]), M, MU);
    add('muscular', 'temporal', at(deform((x, y, z) => [x * 0.009, y * 0.038 * (y > 0 ? 1 : 0.8), z * 0.05 * (1 - 0.3 * y)]), V(s * 0.082, 1.66, 0.0)), M, MU);
    for (let k = 0; k < 4; k++) add('muscular', 'serrato', at(ellipsoid(0.011, 0.022, 0.028), V(s * (0.135 + k * 0.004), 1.31 - k * 0.034, 0.045 - k * 0.005), [0, s * 0.4, s * 0.45]), M, MU);
    add('muscular', 'romboides', at(ellipsoid(0.038, 0.05, 0.009), V(s * 0.05, 1.33, -0.102), [0.2, 0, s * 0.45]), M, MU);
    add('muscular', 'erector_columna', fusiform(V(s * 0.024, 1.47, -0.095), V(s * 0.03, 0.97, -0.1), 0.019, 0.7), M, MU);
    add('muscular', 'gluteo_medio', at(ellipsoid(0.06, 0.045, 0.03), V(s * 0.115, 0.995, -0.045), [0, s * 0.5, s * -0.3]), M, MU);
    add('muscular', 'aductores', fusiform(V(s * 0.035, 0.89, 0.0), V(s * 0.085, 0.55, -0.008), 0.042, 0.85), M, MU);
    add('muscular', 'sartorio', tubeVar([V(s * 0.125, 0.98, 0.04), V(s * 0.11, 0.82, 0.075), V(s * 0.075, 0.64, 0.045), V(s * 0.072, 0.5, 0.005), V(s * 0.085, 0.44, 0.015)], 60,
      (t) => 0.007 + 0.004 * Math.sin(Math.PI * t)), M, MU);
    add('muscular', 'soleo', fusiform(V(s * 0.097, 0.4, -0.022), V(s * 0.095, 0.1, -0.028), 0.036, 0.8), M, MU);
    add('muscular', 'tibial_anterior', fusiform(V(s * 0.106, 0.46, 0.028), V(s * 0.098, 0.1, 0.03), 0.019), M, MU);
  });

  // ================= CIRCULATORIO =================
  const ART = '#c8102e', VEN = '#2f5d9b';
  const VA = { tipo: 'vaso' };
  const heartGroup = new THREE.Group();
  heartGroup.position.set(0.02, 1.25, 0.045);
  systems.circulatorio.add(heartGroup);
  const heartBody = new THREE.Group();
  heartBody.rotation.set(-0.25, 0, 0.55);
  heartGroup.add(heartBody);
  const heartShape = (x, y, z) => {
    const k = y < 0 ? 1 + y * 0.52 : 1 - 0.08 * y;
    return [x * k * 0.047, y * (y < 0 ? 0.068 : 0.042), z * k * 0.041];
  };
  const HC = { tipo: 'organo', clearcoat: 0.7 };
  add('circulatorio', 'corazon', deform((x, y, z) => heartShape(x, y, z), 64), '#9e1b22', HC, heartBody);
  // Arterias coronarias sobre la superficie del corazón
  const onHeart = (a, lat) => { const [X, Y, Z] = heartShape(Math.sin(a) * Math.cos(lat), Math.sin(lat), Math.cos(a) * Math.cos(lat)); return V(X * 1.04, Y * 1.04, Z * 1.04); };
  const coronaria = { tipo: 'vaso', propio: true };
  add('circulatorio', 'corazon', tube(Array.from({ length: 14 }, (_, i) => onHeart(0.3 + i * 0.02, 0.95 - i * 0.18)), 0.0019, 60), ART, coronaria, heartBody);
  add('circulatorio', 'corazon', tube(Array.from({ length: 16 }, (_, i) => onHeart(-2.3 + i * 0.3, 0.16)), 0.0019, 60), ART, coronaria, heartBody);
  add('circulatorio', 'corazon', tube(Array.from({ length: 10 }, (_, i) => onHeart(1.0 + i * 0.06, 0.6 - i * 0.2)), 0.0014, 40), VEN, coronaria, heartBody);
  add('circulatorio', 'corazon', ball(V(-0.022, 0.03, -0.008), 0.027), '#9e1b22', HC, heartGroup);
  add('circulatorio', 'corazon', ball(V(0.018, 0.038, -0.015), 0.024), '#9e1b22', HC, heartGroup);
  add('circulatorio', 'corazon', at(ellipsoid(0.014, 0.01, 0.009), V(0.035, 0.03, 0.022), [0, 0, -0.4]), '#9e1b22', HC, heartGroup); // orejuela

  const flowPaths = []; // { curve, arterial }
  const vessel = (id, pts, r, arterial, r2) => {
    const c = curve(pts);
    add('circulatorio', id, r2 ? tubeVar(c, pts.length * 16, (t) => r + (r2 - r) * t) : tube(c, r, pts.length * 14), arterial ? ART : VEN, VA);
    flowPaths.push({ curve: c, arterial });
  };
  vessel('aorta', [V(0.012, 1.285, 0.04), V(0.006, 1.34, 0.03), V(-0.004, 1.37, 0.0), V(-0.008, 1.36, -0.04),
                   V(-0.004, 1.32, -0.052), V(0, 1.2, -0.052), V(0.004, 1.05, -0.048), V(0, 0.98, -0.04)], 0.0125, true, 0.0085);
  vessel('arteria_pulmonar', [V(0.008, 1.27, 0.08), V(0.014, 1.31, 0.07), V(0.022, 1.333, 0.045), V(0.05, 1.315, 0.015), V(0.075, 1.29, 0.0)], 0.011, false, 0.006);
  vessel('arteria_pulmonar', [V(0.022, 1.333, 0.045), V(-0.01, 1.33, 0.02), V(-0.05, 1.31, 0.005), V(-0.075, 1.29, 0.0)], 0.007, false, 0.005);
  vessel('vena_cava', [V(-0.03, 1.45, 0.0), V(-0.026, 1.36, 0.02), V(-0.016, 1.29, 0.035)], 0.0095, false);
  vessel('vena_cava', [V(-0.015, 0.98, -0.03), V(-0.022, 1.0, -0.04), V(-0.022, 1.15, -0.04), V(-0.016, 1.22, 0.02)], 0.0105, false);
  sides((s) => {
    vessel('carotida', [V(s * 0.008, 1.37, 0.0), V(s * 0.024, 1.45, 0.022), V(s * 0.03, 1.53, 0.022), V(s * 0.03, 1.6, 0.0)], 0.005, true);
    vessel('yugular', [V(s * 0.038, 1.6, -0.005), V(s * 0.042, 1.5, 0.015), V(s * 0.036, 1.44, 0.008), V(s * 0.02, 1.41, 0.0)], 0.0055, false);
    vessel('arteria_braquial', [V(s * 0.008, 1.37, -0.01), V(s * 0.1, 1.41, 0.0), V(s * 0.19, 1.38, 0.012), V(s * 0.232, 1.2, 0.02),
                                V(s * 0.27, 1.0, 0.03), V(s * 0.3, 0.86, 0.032), V(s * 0.315, 0.8, 0.036)], 0.0055, true, 0.003);
    vessel('vena_braquial', [V(s * 0.32, 0.8, 0.012), V(s * 0.31, 0.86, 0.01), V(s * 0.285, 1.0, 0.0), V(s * 0.245, 1.2, 0.0),
                             V(s * 0.2, 1.39, -0.012), V(s * 0.12, 1.42, -0.01), V(s * 0.03, 1.41, 0.0)], 0.003, false, 0.0055);
    vessel('arteria_femoral', [V(0, 0.98, -0.04), V(s * 0.05, 0.93, -0.01), V(s * 0.085, 0.88, 0.03), V(s * 0.095, 0.7, 0.03),
                               V(s * 0.1, 0.5, -0.02), V(s * 0.095, 0.3, -0.02), V(s * 0.1, 0.09, 0.0), V(s * 0.1, 0.04, 0.08)], 0.007, true, 0.003);
    vessel('vena_femoral', [V(s * 0.095, 0.04, 0.07), V(s * 0.09, 0.09, -0.012), V(s * 0.085, 0.3, -0.032), V(s * 0.09, 0.5, -0.03),
                            V(s * 0.085, 0.7, 0.02), V(s * 0.075, 0.88, 0.02), V(s * 0.06, 0.93, -0.02), V(-0.015, 0.98, -0.03)], 0.0035, false, 0.0075);
  });

  vessel('arterias_renales', [V(0.004, 1.05, -0.048), V(0.03, 1.052, -0.05), V(0.052, 1.055, -0.052)], 0.0038, true);
  vessel('arterias_renales', [V(0.004, 1.045, -0.048), V(-0.025, 1.043, -0.05), V(-0.05, 1.04, -0.052)], 0.0038, true);
  vessel('arteria_mesenterica', [V(0.003, 1.085, -0.045), V(0.004, 1.07, -0.02), V(0.0, 1.03, 0.025), V(-0.01, 0.98, 0.05)], 0.0042, true, 0.0025);
  for (let k = 0; k < 5; k++) vessel('arteria_mesenterica', [V(0.002, 1.06 - k * 0.012, -0.005 + k * 0.008), V(-0.03 + k * 0.016, 1.0 - k * 0.012, 0.05)], 0.0016, true);
  add('circulatorio', 'bazo', at(deform((x, y, z) => [x * 0.02 * (x < 0 ? 0.7 : 1), y * 0.042, z * 0.03]), V(0.1, 1.085, -0.04), [0, 0.5, -0.2]), '#6b2a45', { tipo: 'organo', clearcoat: 0.7 });
  vessel('aorta', [V(0.004, 1.09, -0.045), V(0.05, 1.095, -0.04), V(0.085, 1.09, -0.035)], 0.0028, true); // arteria esplénica
  sides((s) => {
    // Ramas: radial y cubital en el antebrazo; tibiales en la pierna; ramas faciales y cerebrales
    vessel('arteria_braquial', [V(s * 0.253, 1.13, 0.022), V(s * 0.28, 1.0, 0.035), V(s * 0.31, 0.87, 0.035), V(s * 0.32, 0.8, 0.04)], 0.003, true, 0.002);
    vessel('arteria_braquial', [V(s * 0.253, 1.13, 0.022), V(s * 0.265, 1.0, 0.012), V(s * 0.29, 0.87, 0.012), V(s * 0.305, 0.8, 0.02)], 0.003, true, 0.002);
    vessel('arteria_femoral', [V(s * 0.1, 0.48, -0.02), V(s * 0.115, 0.3, 0.02), V(s * 0.11, 0.1, 0.03), V(s * 0.105, 0.04, 0.09)], 0.0035, true, 0.002);
    vessel('arteria_femoral', [V(s * 0.1, 0.48, -0.02), V(s * 0.09, 0.3, -0.03), V(s * 0.085, 0.09, -0.02), V(s * 0.09, 0.03, 0.03)], 0.0035, true, 0.002);
    vessel('carotida', [V(s * 0.03, 1.53, 0.022), V(s * 0.05, 1.56, 0.05), V(s * 0.06, 1.6, 0.06), V(s * 0.07, 1.66, 0.05), V(s * 0.06, 1.72, 0.03)], 0.0025, true, 0.0015);
    vessel('carotida', [V(s * 0.03, 1.6, 0.0), V(s * 0.03, 1.63, 0.03), V(s * 0.05, 1.67, 0.05), V(s * 0.04, 1.72, 0.03)], 0.0025, true, 0.0015);
    vessel('vena_safena', [V(s * 0.072, 0.04, 0.065), V(s * 0.068, 0.2, 0.03), V(s * 0.062, 0.45, 0.012), V(s * 0.06, 0.65, 0.035), V(s * 0.065, 0.86, 0.045), V(s * 0.075, 0.89, 0.025)], 0.0028, false);
  });

  // Partículas de flujo sanguíneo
  const flow = buildFlow(flowPaths);
  systems.circulatorio.add(flow.object);

  // ================= RESPIRATORIO =================
  const RESP = '#e9a3ad';
  const CART = '#e7d9d2';
  add('respiratorio', 'faringe', tubeVar([V(0, 1.61, 0.045), V(0, 1.58, 0.03), V(0, 1.545, 0.018), V(0, 1.51, 0.012)], 40, (t) => 0.013 - 0.004 * t), '#d98b86', { tipo: 'organo' });
  add('respiratorio', 'laringe', at(deform((x, y, z) => [x * 0.021 * (z > 0 ? 1 - 0.25 * z : 1), y * 0.024, z * 0.019 * (z > 0 ? 1 + 0.3 * (1 - Math.abs(x)) : 1)]), V(0, 1.485, 0.035)), CART, { tipo: 'organo', clearcoat: 0.6 });
  add('respiratorio', 'traquea', tubeVar([V(0, 1.465, 0.035), V(0, 1.4, 0.03), V(0, 1.335, 0.02)], 120,
    (t) => 0.011 * (1 + 0.12 * Math.max(0, Math.sin(t * Math.PI * 2 * 14)))), CART, { tipo: 'organo', clearcoat: 0.6 });
  sides((s) => {
    const BR = { tipo: 'organo', clearcoat: 0.6 };
    add('respiratorio', 'bronquios', tubeVar([V(0, 1.335, 0.02), V(s * 0.03, 1.31, 0.015), V(s * 0.058, 1.28, 0.01)], 40, (t) => 0.0078 * (1 + 0.1 * Math.max(0, Math.sin(t * Math.PI * 2 * 6)))), CART, BR);
    add('respiratorio', 'bronquios', tube([V(s * 0.058, 1.28, 0.01), V(s * 0.07, 1.24, 0.02), V(s * 0.075, 1.19, 0.02)], 0.005), CART, BR);
    add('respiratorio', 'bronquios', tube([V(s * 0.058, 1.28, 0.01), V(s * 0.08, 1.31, -0.01), V(s * 0.085, 1.34, -0.01)], 0.005), CART, BR);
    add('respiratorio', 'bronquios', tube([V(s * 0.058, 1.28, 0.01), V(s * 0.09, 1.26, -0.03), V(s * 0.1, 1.22, -0.03)], 0.004), CART, BR);
  });
  // Pulmones: vértice estrecho, base cóncava sobre el diafragma, cara medial plana y cisuras
  const lungShape = (s, sx, sy, sz) => (x, y, z) => {
    const w = 0.58 + 0.42 * Math.sqrt((1 - y) / 2);
    let X = x * w, Y = y, Z = z * w;
    const medial = -s;
    if (X * medial > 0) X *= 0.5;
    if (s > 0 && X * medial > 0 && z > 0.1 && y < 0.25) X *= 0.55; // escotadura cardíaca (pulmón izquierdo)
    if (y < -0.2) Y += 0.42 * (1 - Math.min(1, x * x + z * z)) * Math.min(1, (-y - 0.2) / 0.8);
    let k = 1 - 0.05 * Math.exp(-(((y + 0.65 * z - 0.05) / 0.05) ** 2)); // cisura oblicua
    if (s < 0 && z > -0.1) k *= 1 - 0.045 * Math.exp(-(((y - 0.18) / 0.045) ** 2)); // cisura horizontal (derecho)
    return [X * k * sx, Y * k * sy, Z * k * sz];
  };
  const lungs = [];
  const LU = { tipo: 'pulmon' };
  lungs.push(add('respiratorio', 'pulmon_derecho', deform(lungShape(-1, 0.072, 0.125, 0.082), 64), RESP, LU));
  lungs[0].position.set(-0.08, 1.27, 0.0);
  lungs.push(add('respiratorio', 'pulmon_izquierdo', deform(lungShape(1, 0.066, 0.12, 0.078), 64), RESP, LU));
  lungs[1].position.set(0.086, 1.27, -0.005);
  const diaphragm = add('respiratorio', 'diafragma',
    (() => { const g = new THREE.SphereGeometry(1, 48, 18, 0, Math.PI * 2, 0, Math.PI / 2); g.scale(0.15, 0.06, 0.1); return g; })(),
    '#b9534a', { tipo: 'musculo', side: THREE.DoubleSide });
  diaphragm.position.set(0, 1.12, 0);

  // ================= DIGESTIVO =================
  const OR = { tipo: 'organo' };
  add('digestivo', 'esofago', tubeVar([V(0, 1.5, 0.008), V(0, 1.4, -0.012), V(0.004, 1.25, -0.027), V(0.02, 1.15, -0.006), V(0.04, 1.12, 0.02)], 80, (t) => 0.0072 + 0.0015 * Math.sin(t * 40)), '#c97f72', OR);
  // Estómago en forma de J: fondo amplio y píloro estrecho
  const stomachPts = [V(0.038, 1.12, 0.02), V(0.062, 1.135, 0.03), V(0.085, 1.115, 0.045), V(0.085, 1.075, 0.055),
                      V(0.06, 1.045, 0.06), V(0.03, 1.045, 0.058), V(0.008, 1.055, 0.05), V(-0.008, 1.062, 0.045)];
  add('digestivo', 'estomago', tubeVar(stomachPts, 120, (t) => 0.009 + 0.031 * Math.pow(Math.sin(Math.PI * Math.min(1, t * 1.12)), 0.75), 28), '#d97f6e', OR);
  // Hígado: cuña, más grueso a la derecha, cara inferior plana
  add('digestivo', 'higado', at(deform((x, y, z) => {
    const t = 0.5 + 0.5 * ((1 - x) / 2);
    return [x * 0.115, y * (y < 0 ? 0.55 : 1) * t * 0.075, z * 0.08 * (0.8 + 0.2 * t)];
  }), V(-0.04, 1.115, 0.035), [0, 0, 0.12]), '#6e2320', { tipo: 'organo', roughness: 0.35, clearcoat: 0.75 });
  add('digestivo', 'vesicula', at(deform((x, y, z) => [x * 0.013 * (1 + 0.3 * y), y * 0.026, z * 0.013 * (1 + 0.3 * y)]), V(-0.05, 1.06, 0.086), [0.5, 0, 0]), '#4f772d', { tipo: 'organo', clearcoat: 0.8 });
  add('digestivo', 'pancreas', tubeVar([V(-0.03, 1.04, 0.008), V(0.01, 1.05, 0.0), V(0.05, 1.062, -0.01), V(0.08, 1.07, -0.012)], 50,
    (t) => (0.015 - 0.007 * t) * (1 + 0.12 * Math.sin(t * 60))), '#e0b25e', { tipo: 'pulmon', clearcoat: 0.4 });
  const smallPts = [];
  for (let r = 0; r < 6; r++) {
    for (let j = 0; j <= 8; j++) {
      const jj = r % 2 ? 8 - j : j;
      smallPts.push(V(-0.065 + 0.13 * (jj / 8), 1.02 - r * 0.024 + 0.006 * Math.sin(j * 1.7), 0.05 + 0.018 * Math.sin(j * 1.3 + r)));
    }
  }
  add('digestivo', 'intestino_delgado', tubeVar([V(-0.008, 1.062, 0.045), V(-0.03, 1.05, 0.035), V(-0.036, 1.02, 0.03), V(-0.01, 1.005, 0.03), V(0.02, 1.012, 0.035)], 40, () => 0.009), '#d99484', OR);
  add('digestivo', 'intestino_delgado', tubeVar(curve(smallPts), 500, (t) => 0.0105 * (1 + 0.07 * Math.sin(t * Math.PI * 2 * 70))), '#d99484', OR);
  const largePts = [V(-0.085, 0.915, 0.04), V(-0.097, 1.0, 0.052), V(-0.09, 1.052, 0.062), V(-0.03, 1.06, 0.078), V(0.03, 1.058, 0.078),
                    V(0.095, 1.06, 0.05), V(0.102, 0.97, 0.05), V(0.082, 0.905, 0.05), V(0.03, 0.9, 0.04), V(0, 0.88, 0.0), V(0, 0.84, -0.02)];
  // Colon con haustras (abultamientos)
  add('digestivo', 'intestino_grueso', tubeVar(largePts, 320, (t) => (t > 0.85 ? 0.014 : 0.018) * (1 + 0.16 * Math.pow(Math.abs(Math.sin(t * Math.PI * 34)), 0.6))), '#c4826a', OR);

  sides((s) => {
    add('digestivo', 'glandulas_salivales', at(deform((x, y, z) => [x * 0.011, y * 0.022 * (y < 0 ? 0.8 : 1), z * 0.014]), V(s * 0.066, 1.565, 0.0)), '#e2b39a', { tipo: 'pulmon', clearcoat: 0.4 });
    add('digestivo', 'glandulas_salivales', at(ellipsoid(0.011, 0.008, 0.011), V(s * 0.035, 1.51, 0.04)), '#e2b39a', { tipo: 'pulmon', clearcoat: 0.4 });
  });
  add('digestivo', 'apendice', tubeVar([V(-0.085, 0.905, 0.04), V(-0.078, 0.885, 0.048), V(-0.066, 0.875, 0.042), V(-0.06, 0.87, 0.03)], 30, (t) => 0.0035 * (1 - 0.3 * t)), '#c4826a', OR);

  // Recorrido del bolo alimenticio (para la simulación de digestión)
  const digestStages = [
    { id: 'esofago',           nombre: 'Boca, faringe y esófago', tiempo: '≈ 10 segundos', pts: [V(0, 1.56, 0.07), V(0, 1.53, 0.01), V(0, 1.5, 0.008), V(0, 1.4, -0.012), V(0.004, 1.25, -0.027), V(0.02, 1.15, -0.006)] },
    { id: 'estomago',          nombre: 'Estómago',               tiempo: '2 a 4 horas', pts: [V(0.045, 1.12, 0.025), V(0.078, 1.1, 0.045), V(0.065, 1.06, 0.058), V(0.03, 1.05, 0.055)] },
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
    const medial = -s;
    add('urinario', 'rinones', at(deform((x, y, z) => {
      const X = x * medial > 0 ? x * (1 - 0.55 * Math.exp(-((y / 0.35) ** 2))) : x;
      return [X * 0.027, y * 0.046, z * 0.02];
    }), V(s * 0.062, s < 0 ? 1.04 : 1.055, -0.055), [0, 0, s * -0.2]), '#7d2f25', { tipo: 'organo', roughness: 0.35, clearcoat: 0.7 });
    add('urinario', 'ureteres', tube([V(s * 0.05, 1.03, -0.045), V(s * 0.045, 0.95, -0.03), V(s * 0.03, 0.9, 0.02), V(s * 0.015, 0.885, 0.045)], 0.0035), '#d4a373', OR);
  });
  add('urinario', 'uretra', tubeVar([V(0, 0.855, 0.055), V(0, 0.835, 0.06), V(0, 0.81, 0.062)], 20, () => 0.003), '#d4a373', OR);
  add('urinario', 'vejiga', at(deform((x, y, z) => [x * 0.036, y * (y > 0 ? 0.026 : 0.032), z * 0.03]), V(0, 0.88, 0.055)), '#d4a373', OR);

  // ================= NERVIOSO =================
  const brainGeo = new THREE.SphereGeometry(1, 128, 96);
  {
    const pos = brainGeo.attributes.position, v = new THREE.Vector3();
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i);
      // circunvoluciones: ondas cruzadas de varias escalas
      let r = 1 + 0.03 * Math.sin(v.x * 19 + Math.sin(v.y * 11) * 2) * Math.sin(v.y * 17 + Math.cos(v.z * 9))
                + 0.018 * Math.sin(v.z * 31 + v.y * 7) * Math.cos(v.x * 23);
      if (v.y > -0.25) r *= 1 - 0.14 * Math.exp(-((v.x / 0.06) ** 2)); // cisura interhemisférica
      if (v.y < 0.05 && v.y > -0.45 && Math.abs(v.x) > 0.5) r *= 1 - 0.06 * Math.exp(-(((v.y + 0.12 - 0.3 * v.z) / 0.07) ** 2)); // cisura lateral
      const ylow = v.y < -0.3 && v.z > -0.2 ? 0.85 : 1;
      pos.setXYZ(i, v.x * r * 0.075, v.y * r * 0.064 * ylow, v.z * r * 0.09);
    }
    brainGeo.computeVertexNormals();
  }
  add('nervioso', 'cerebro', at(brainGeo, V(0, 1.668, -0.004)), '#d9a1a3', { tipo: 'cerebro' });
  add('nervioso', 'cerebelo', at(deform((x, y, z) => {
    const r = 1 + 0.05 * Math.sin(y * 42 + z * 6);
    return [x * r * 0.05, y * r * 0.03, z * r * 0.035];
  }, 72), V(0, 1.6, -0.058)), '#c98c95', { tipo: 'cerebro' });
  const cordPts = [V(0, 1.62, -0.03), V(0, 1.58, -0.06)];
  for (let y = 1.55; y >= 0.99; y -= 0.04) cordPts.push(V(0, y, spineZ(y) - 0.021));
  const NE = { tipo: 'nervio', emissive: '#2a2000' };
  add('nervioso', 'medula_espinal', tubeVar(cordPts, 120, (t) => 0.0065 - 0.002 * t), '#f0d070', NE);
  sides((s) => {
    add('nervioso', 'nervio_braquial', tube([V(s * 0.012, 1.47, -0.065), V(s * 0.1, 1.43, -0.012), V(s * 0.19, 1.38, 0.0), V(s * 0.236, 1.2, 0.01),
                                            V(s * 0.276, 1.0, 0.02), V(s * 0.306, 0.86, 0.025), V(s * 0.316, 0.78, 0.03)], 0.0028), '#f0d070', NE);
    add('nervioso', 'nervio_ciatico', tube([V(0, 1.0, -0.075), V(s * 0.05, 0.93, -0.075), V(s * 0.09, 0.86, -0.055), V(s * 0.095, 0.6, -0.045),
                                           V(s * 0.095, 0.5, -0.038), V(s * 0.1, 0.3, -0.034), V(s * 0.1, 0.08, -0.022), V(s * 0.1, 0.03, 0.06)], 0.0038), '#f0d070', NE);
  });

  add('nervioso', 'tronco_encefalico', tubeVar([V(0, 1.645, -0.015), V(0, 1.615, -0.025), V(0, 1.585, -0.04), V(0, 1.56, -0.055)], 40,
    (t) => 0.013 - 0.006 * t + 0.003 * Math.exp(-(((t - 0.4) / 0.12) ** 2))), '#e0b0a8', { tipo: 'cerebro' });
  sides((s) => {
    add('nervioso', 'nervio_femoral', tube([V(s * 0.03, 1.0, -0.06), V(s * 0.06, 0.95, -0.01), V(s * 0.08, 0.89, 0.045), V(s * 0.095, 0.78, 0.055), V(s * 0.1, 0.62, 0.05)], 0.0028), '#f0d070', NE);
    // ramas: nervios de la mano y del pie, nervio tibial y peroneo
    add('nervioso', 'nervio_braquial', tube([V(s * 0.236, 1.2, 0.01), V(s * 0.262, 1.05, 0.0), V(s * 0.285, 0.9, -0.005), V(s * 0.3, 0.8, 0.01)], 0.0022), '#f0d070', NE);
    add('nervioso', 'nervio_ciatico', tube([V(s * 0.095, 0.5, -0.038), V(s * 0.12, 0.42, -0.01), V(s * 0.115, 0.25, 0.025), V(s * 0.105, 0.05, 0.07)], 0.0025), '#f0d070', NE);
  });
  for (let k = 0; k < 5; k++) {
    sides((s) => add('nervioso', 'medula_espinal', tube([V(0, 1.06 - k * 0.012, spineZ(1.06) - 0.02), V(s * 0.02, 1.0 - k * 0.02, -0.08), V(s * (0.03 + k * 0.004), 0.94 - k * 0.012, -0.08)], 0.0018), '#f0d070', NE));
  }

  // ================= ENDOCRINO =================
  const EN = { tipo: 'organo', clearcoat: 0.6 };
  add('endocrino', 'hipofisis', ball(V(0, 1.618, 0.018), 0.0055), '#9b7fd1', EN);
  sides((s) => add('endocrino', 'tiroides', at(deform((x, y, z) => [x * 0.008, y * 0.017 * (y > 0 ? 1 - 0.3 * y : 1), z * 0.008]), V(s * 0.014, 1.458, 0.043), [0, 0, s * -0.15]), '#a3485e', EN));
  add('endocrino', 'tiroides', at(new THREE.CylinderGeometry(0.004, 0.004, 0.02, 10), V(0, 1.452, 0.048), [0, 0, Math.PI / 2]), '#a3485e', EN);
  add('endocrino', 'timo', at(deform((x, y, z) => [x * 0.022 * (1 - 0.3 * y), y * 0.03, z * 0.009]), V(0, 1.37, 0.082)), '#d8a7a0', { tipo: 'pulmon', clearcoat: 0.4 });
  sides((s) => add('endocrino', 'suprarrenales', at(deform((x, y, z) => [x * 0.014 * (1 - 0.5 * Math.max(0, y)), y * 0.012, z * 0.008]), V(s * 0.058, s < 0 ? 1.087 : 1.102, -0.055), [0, 0, s * 0.3]), '#d4a24c', EN));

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
