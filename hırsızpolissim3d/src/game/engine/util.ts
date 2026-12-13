import * as THREE from 'three';

export function mulberry(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const R = mulberry(20240611);
export const rr = (a: number, b: number) => a + (b - a) * R();
export const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const angDiff = (a: number, b: number) => {
  let d = (b - a) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return d;
};

const mats = new Map<string, THREE.MeshStandardMaterial>();
export function M(color: number, rough = 0.85, metal = 0): THREE.MeshStandardMaterial {
  const k = `${color}|${rough}|${metal}`;
  let m = mats.get(k);
  if (!m) { m = new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal }); mats.set(k, m); }
  return m;
}
const emats = new Map<string, THREE.MeshStandardMaterial>();
export function EM(color: number, intensity = 1.2): THREE.MeshStandardMaterial {
  const k = `${color}|${intensity}`;
  let m = emats.get(k);
  if (!m) { m = new THREE.MeshStandardMaterial({ color: 0x111111, emissive: color, emissiveIntensity: intensity, roughness: 0.5 }); emats.set(k, m); }
  return m;
}
export function glassMat(color = 0x9ac0d8, opacity = 0.28) {
  return new THREE.MeshStandardMaterial({ color, roughness: 0.05, metalness: 0.6, transparent: true, opacity, depthWrite: false });
}

export function canvasTex(w: number, h: number, draw: (c: CanvasRenderingContext2D, w: number, h: number) => void, repeat?: [number, number]) {
  const cv = document.createElement('canvas');
  cv.width = w; cv.height = h;
  const c = cv.getContext('2d')!;
  draw(c, w, h);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat[0], repeat[1]); }
  return t;
}

const geoCache = new Map<string, THREE.BufferGeometry>();
export function boxGeo(w: number, h: number, d: number) {
  const k = `b${w}|${h}|${d}`;
  let g = geoCache.get(k);
  if (!g) { g = new THREE.BoxGeometry(w, h, d); geoCache.set(k, g); }
  return g;
}
export function cylGeo(rt: number, rb: number, h: number, seg = 12) {
  const k = `c${rt}|${rb}|${h}|${seg}`;
  let g = geoCache.get(k);
  if (!g) { g = new THREE.CylinderGeometry(rt, rb, h, seg); geoCache.set(k, g); }
  return g;
}
export function sphGeo(r: number, seg = 12) {
  const k = `s${r}|${seg}`;
  let g = geoCache.get(k);
  if (!g) { g = new THREE.SphereGeometry(r, seg, Math.max(6, seg - 2)); geoCache.set(k, g); }
  return g;
}

export function mesh(geo: THREE.BufferGeometry, mat: THREE.Material, x = 0, y = 0, z = 0, cast = true, recv = true) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.castShadow = cast; m.receiveShadow = recv;
  return m;
}
export function bx(w: number, h: number, d: number, mat: THREE.Material, x = 0, y = 0, z = 0, cast = true) {
  return mesh(boxGeo(w, h, d), mat, x, y, z, cast);
}

export function textTex(lines: { t: string; size: number; color: string; weight?: string; y?: number; font?: string }[], w: number, h: number, bg?: string, border?: string) {
  return canvasTex(w, h, (c, W, H) => {
    if (bg) { c.fillStyle = bg; c.fillRect(0, 0, W, H); } else c.clearRect(0, 0, W, H);
    if (border) { c.strokeStyle = border; c.lineWidth = 6; c.strokeRect(3, 3, W - 6, H - 6); }
    c.textAlign = 'center'; c.textBaseline = 'middle';
    lines.forEach((l, i) => {
      c.font = `${l.weight || '800'} ${l.size}px ${l.font || 'Arial, Helvetica, sans-serif'}`;
      c.fillStyle = l.color;
      c.fillText(l.t, W / 2, l.y ?? (H * (i + 1)) / (lines.length + 1));
    });
  });
}
export function signMat(tex: THREE.Texture) {
  return new THREE.MeshBasicMaterial({ map: tex, toneMapped: false });
}
