// Texturas procedimentales (sin descargar imágenes): ruido fractal en un canvas.
// Cada tipo devuelve un mapa de variación de color y un mapa de relieve (bump).
import * as THREE from 'three';

function noiseGrid(g, seed) {
  let s = seed * 9301 + 49297;
  const rnd = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
  return Float32Array.from({ length: g * g }, rnd);
}
const smooth = (t) => t * t * (3 - 2 * t);

// Ruido de valor periódico (la textura se repite sin costuras)
function makeFbm(seed) {
  const grids = {};
  const value = (u, v, g) => {
    const grid = grids[g] || (grids[g] = noiseGrid(g, seed + g));
    const x = u * g, y = v * g;
    const x0 = Math.floor(x), y0 = Math.floor(y), fx = smooth(x - x0), fy = smooth(y - y0);
    const at = (i, j) => grid[(((j % g) + g) % g) * g + (((i % g) + g) % g)];
    const a = at(x0, y0), b = at(x0 + 1, y0), c = at(x0, y0 + 1), d = at(x0 + 1, y0 + 1);
    return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
  };
  return (u, v, base, oct) => {
    let sum = 0, amp = 0.5, norm = 0, g = base;
    for (let o = 0; o < oct; o++) { sum += value(u, v, g) * amp; norm += amp; amp *= 0.5; g *= 2; }
    return sum / norm;
  };
}

const TIPOS = {
  hueso(u, v, f) {
    const n = f(u, v, 8, 5), poro = f(u, v, 64, 2);
    const hueco = poro > 0.66 ? 0.35 : 0;
    return [0.86 + 0.14 * n - hueco * 0.3, 0.5 + (n - 0.5) * 0.9 - hueco];
  },
  musculo(u, v, f) {
    const w = f(u, v, 6, 3);
    const fibra = 0.5 + 0.5 * Math.sin((u * 90 + w * 5) * Math.PI * 2);
    const n = f(u, v, 16, 3);
    return [0.74 + 0.16 * fibra + 0.1 * n, 0.25 + 0.55 * fibra + 0.2 * n];
  },
  tejido(u, v, f) {
    const n = f(u, v, 6, 5), vn = f(u, v, 4, 4);
    const vena = Math.exp(-(((vn - 0.5) / 0.012) ** 2));
    return [0.86 + 0.14 * n - 0.28 * vena, 0.45 + 0.4 * (n - 0.5) + 0.35 * vena];
  },
  pulmon(u, v, f) {
    const n = f(u, v, 48, 3), m = f(u, v, 6, 3);
    const mancha = n < 0.32 ? 0.14 : 0;
    return [0.84 + 0.14 * m - mancha, n];
  },
  vaso(u, v, f) {
    const n = f(u, v, 4, 3);
    return [0.9 + 0.1 * n, 0.5 + 0.2 * (n - 0.5)];
  },
  cerebro(u, v, f) {
    const n = f(u, v, 16, 4), vn = f(u, v, 8, 3);
    const vaso = Math.exp(-(((vn - 0.5) / 0.01) ** 2));
    return [0.88 + 0.12 * n - 0.25 * vaso, n];
  },
  nervio(u, v, f) {
    const s = 0.5 + 0.5 * Math.sin(v * Math.PI * 2 * 24);
    return [0.85 + 0.15 * s, s];
  }
};

const cache = {};
export function textura(tipo, size = 256) {
  if (cache[tipo]) return cache[tipo];
  const fn = TIPOS[tipo];
  if (!fn) return null;
  const f = makeFbm(Object.keys(TIPOS).indexOf(tipo) + 1);
  const mk = () => { const c = document.createElement('canvas'); c.width = c.height = size; return c; };
  const cc = mk(), cb = mk();
  const ic = cc.getContext('2d').createImageData(size, size), ib = cb.getContext('2d').createImageData(size, size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const [lum, bump] = fn(x / size, y / size, f);
      const i = (y * size + x) * 4;
      const L = Math.max(0, Math.min(255, lum * 255)), B = Math.max(0, Math.min(255, bump * 255));
      ic.data[i] = ic.data[i + 1] = ic.data[i + 2] = L; ic.data[i + 3] = 255;
      ib.data[i] = ib.data[i + 1] = ib.data[i + 2] = B; ib.data[i + 3] = 255;
    }
  }
  cc.getContext('2d').putImageData(ic, 0, 0);
  cb.getContext('2d').putImageData(ib, 0, 0);
  const map = new THREE.CanvasTexture(cc), bumpMap = new THREE.CanvasTexture(cb);
  map.colorSpace = THREE.SRGBColorSpace;
  for (const t of [map, bumpMap]) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; }
  return (cache[tipo] = { map, bumpMap });
}

// Preajustes de material por tipo de tejido
export const MATERIALES = {
  hueso:   { tex: 'hueso',   roughness: 0.62, clearcoat: 0.15, clearcoatRoughness: 0.6, bumpScale: 1.2 },
  musculo: { tex: 'musculo', roughness: 0.42, clearcoat: 0.35, clearcoatRoughness: 0.45, sheen: 0.5, sheenRoughness: 0.5, sheenColor: '#ff8a7a', bumpScale: 1.5 },
  organo:  { tex: 'tejido',  roughness: 0.45, clearcoat: 0.55, clearcoatRoughness: 0.3, bumpScale: 0.8 },
  pulmon:  { tex: 'pulmon',  roughness: 0.6,  clearcoat: 0.3, clearcoatRoughness: 0.4, sheen: 0.4, sheenColor: '#ffd0d8', bumpScale: 1 },
  vaso:    { tex: 'vaso',    roughness: 0.35, clearcoat: 0.6, clearcoatRoughness: 0.25, bumpScale: 0.4 },
  cerebro: { tex: 'cerebro', roughness: 0.55, clearcoat: 0.4, clearcoatRoughness: 0.35, bumpScale: 1 },
  nervio:  { tex: 'nervio',  roughness: 0.5,  clearcoat: 0.3, clearcoatRoughness: 0.4, bumpScale: 0.6 },
  liso:    { roughness: 0.5 }
};
