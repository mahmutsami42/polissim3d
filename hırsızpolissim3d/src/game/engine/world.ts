import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { M, EM, R, rr, canvasTex, textTex, signMat, bx, mesh, cylGeo, sphGeo, glassMat } from './util';
import { makeCar, type CarRig } from './vehicles';

export interface AABB { x1: number; x2: number; z1: number; z2: number; top: number }
export interface Place { id: string; name: string; toWorld(x: number, z: number): THREE.Vector3; rot: number; center: THREE.Vector3; w: number; d: number }
export interface Station { place: string; pos: THREE.Vector3 }
export interface World {
  colliders: AABB[];
  places: Record<string, Place>;
  zones: Record<string, { x: number; z: number; r: number }>;
  stations: Station[];
  detail: { obj: THREE.Object3D; level: number }[];
  caseObjs: { obj: THREE.Object3D; min: number }[];
  lightSpots: THREE.Vector3[];
  glow: THREE.Object3D[];
  roots: THREE.Group;
  staticCars: { rig: CarRig; x: number; z: number; h: number }[];
  pedRings: { x1: number; x2: number; z1: number; z2: number }[];
  mapShops: { id: string; name: string; x: number; z: number; w: number; d: number }[];
}

export const ROADS = [-90, 0, 90];
export const ROAD_W = 12;
export const STATION = { chief: { x: -76, z: -48.4 }, terminal: { x: -50.3, z: -49.2 }, board: { x: -67.2, z: -50.6 }, car: { x: -38, z: -25 }, door: { x: -63, z: -14 } };
export const HOUSE = { x: -40, z: 62 };
export const BOUND = 100;

export function buildWorld(scene: THREE.Scene): World {
  const roots = new THREE.Group();
  scene.add(roots);
  const colliders: AABB[] = [];
  const places: Record<string, Place> = {};
  const zones: World['zones'] = {};
  const stations: Station[] = [];
  const detail: World['detail'] = [];
  const caseObjs: World['caseObjs'] = [];
  const lightSpots: THREE.Vector3[] = [];
  const glowObjs: THREE.Object3D[] = [];
  const staticCars: World['staticCars'] = [];
  const mapShops: World['mapShops'] = [];
  const treeSpots: [number, number, number][] = [];

  // ───────── malzemeler / dokular
  const asphalt = canvasTex(256, 256, (c, w, h) => {
    c.fillStyle = '#2d2f34'; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 2600; i++) { const g = 40 + Math.random() * 40; c.fillStyle = `rgb(${g},${g},${g + 4})`; c.fillRect(Math.random() * w, Math.random() * h, 1.6, 1.6); }
    c.fillStyle = '#e8e8e8'; c.fillRect(0, 6, w, 3); c.fillRect(0, h - 9, w, 3);
    c.fillStyle = '#e2b53a'; c.fillRect(0, h / 2 - 2, w / 2, 4);
  }, [1, 1]);
  const asphaltPlain = canvasTex(128, 128, (c, w, h) => {
    c.fillStyle = '#2d2f34'; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 900; i++) { const g = 40 + Math.random() * 40; c.fillStyle = `rgb(${g},${g},${g + 4})`; c.fillRect(Math.random() * w, Math.random() * h, 1.6, 1.6); }
  });
  const paveTex = canvasTex(128, 128, (c, w, h) => {
    c.fillStyle = '#8b8d90'; c.fillRect(0, 0, w, h);
    c.strokeStyle = '#6f7174'; c.lineWidth = 2;
    for (let i = 0; i <= 4; i++) { c.beginPath(); c.moveTo(i * w / 4, 0); c.lineTo(i * w / 4, h); c.stroke(); c.beginPath(); c.moveTo(0, i * h / 4); c.lineTo(w, i * h / 4); c.stroke(); }
    for (let i = 0; i < 300; i++) { c.fillStyle = `rgba(0,0,0,${Math.random() * 0.1})`; c.fillRect(Math.random() * w, Math.random() * h, 3, 3); }
  });
  const grassTex = canvasTex(128, 128, (c, w, h) => {
    c.fillStyle = '#3f6b2f'; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 1200; i++) { c.fillStyle = `rgba(${40 + Math.random() * 40},${90 + Math.random() * 60},40,0.5)`; c.fillRect(Math.random() * w, Math.random() * h, 2, 3); }
  });
  const zebra = canvasTex(64, 64, (c, w, h) => {
    c.fillStyle = '#2d2f34'; c.fillRect(0, 0, w, h); c.fillStyle = '#efefef';
    for (let i = 0; i < 6; i++) c.fillRect(i * 11 + 1, 0, 6, h);
  });
  const tileTex = (a: string, b: string) => canvasTex(64, 64, (c, w, h) => {
    c.fillStyle = a; c.fillRect(0, 0, w, h); c.fillStyle = b; c.fillRect(0, 0, w / 2, h / 2); c.fillRect(w / 2, h / 2, w / 2, h / 2);
  });
  const parkLines = canvasTex(128, 128, (c, w, h) => {
    c.fillStyle = '#34373c'; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 500; i++) { c.fillStyle = `rgba(255,255,255,${Math.random() * 0.05})`; c.fillRect(Math.random() * w, Math.random() * h, 2, 2); }
    c.fillStyle = '#e5e7eb'; c.fillRect(0, 0, 3, h); c.fillRect(w - 3, 0, 3, h);
  });

  const GL = glassMat(0xa8c8e0, 0.2);
  const glassWarm = glassMat(0xffe7a8, 0.22);

  // ───────── yapı yardımcıları
  const addCol = (cx: number, cz: number, w: number, d: number, top: number) => colliders.push({ x1: cx - w / 2, x2: cx + w / 2, z1: cz - d / 2, z2: cz + d / 2, top });
  function W(P: THREE.Object3D, w: number, h: number, d: number, x: number, y: number, z: number, mat: THREE.Material, col = true, cast = true) {
    const m = bx(w, h, d, mat, x, y, z, cast);
    P.add(m);
    if (col) { const v = new THREE.Vector3(x, y, z); P.localToWorld(v); addCol(v.x, v.z, w, d, y + h / 2); }
    return m;
  }
  function Gl(P: THREE.Object3D, w: number, h: number, d: number, x: number, y: number, z: number, mat = GL) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z); m.renderOrder = 2;
    P.add(m);
    const v = new THREE.Vector3(x, y, z); P.localToWorld(v); addCol(v.x, v.z, w, d, y + h / 2);
    return m;
  }
  function hwall(P: THREE.Object3D, z: number, x1: number, x2: number, gaps: [number, number][], h: number, mat: THREE.Material, th = 0.3, col = true) {
    let cur = x1;
    for (const g of [...gaps].sort((a, b) => a[0] - b[0])) {
      if (g[0] > cur) W(P, g[0] - cur, h, th, (cur + g[0]) / 2, h / 2, z, mat, col);
      P.add(bx(g[1] - g[0], h - 2.7, th, mat, (g[0] + g[1]) / 2, 2.7 + (h - 2.7) / 2, z));
      cur = g[1];
    }
    if (x2 > cur) W(P, x2 - cur, h, th, (cur + x2) / 2, h / 2, z, mat, col);
  }
  function vwall(P: THREE.Object3D, x: number, z1: number, z2: number, gaps: [number, number][], h: number, mat: THREE.Material, th = 0.3, col = true) {
    let cur = z1;
    for (const g of [...gaps].sort((a, b) => a[0] - b[0])) {
      if (g[0] > cur) W(P, th, h, g[0] - cur, x, h / 2, (cur + g[0]) / 2, mat, col);
      P.add(bx(th, h - 2.7, g[1] - g[0], mat, x, 2.7 + (h - 2.7) / 2, (g[0] + g[1]) / 2));
      cur = g[1];
    }
    if (z2 > cur) W(P, th, h, z2 - cur, x, h / 2, (cur + z2) / 2, mat, col);
  }
  function fwall(P: THREE.Object3D, x1: number, x2: number, z: number, gaps: [number, number][], h: number, mat: THREE.Material, gmat = GL, g0 = 0.9, g1 = 3.0, th = 0.3) {
    let cur = x1;
    const seg = (a: number, b: number) => {
      if (b - a < 0.05) return;
      const cx = (a + b) / 2, w = b - a;
      W(P, w, g0, th, cx, g0 / 2, z, mat);
      Gl(P, w, g1 - g0, 0.08, cx, (g0 + g1) / 2, z, gmat);
      P.add(bx(w, h - g1, th, mat, cx, g1 + (h - g1) / 2, z));
    };
    for (const g of [...gaps].sort((a, b) => a[0] - b[0])) {
      seg(cur, g[0]);
      P.add(bx(g[1] - g[0], h - g1, th, mat, (g[0] + g[1]) / 2, g1 + (h - g1) / 2, z));
      cur = g[1];
    }
    seg(cur, x2);
  }
  function det(level: number, obj: THREE.Object3D) { obj.userData.keep = true; detail.push({ obj, level }); return obj; }

  const woodM = M(0x8a5a33, 0.7), darkWood = M(0x4a2f1c, 0.6), metalM = M(0x9aa0a8, 0.35, 0.8), whiteM = M(0xf2f2f2, 0.6), blackM = M(0x16181c, 0.5);
  const PAL = [0xe11d48, 0x2563eb, 0xf59e0b, 0x16a34a, 0x9333ea, 0xf97316, 0x06b6d4, 0xfacc15];

  function chair(P: THREE.Object3D, x: number, z: number, rot = 0, col = 0x333333) {
    const g = new THREE.Group();
    g.position.set(x, 0, z); g.rotation.y = rot;
    g.add(bx(0.42, 0.05, 0.42, M(col, 0.7), 0, 0.46, 0));
    g.add(bx(0.42, 0.45, 0.05, M(col, 0.7), 0, 0.72, -0.2));
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) g.add(bx(0.04, 0.44, 0.04, metalM, sx * 0.18, 0.22, sz * 0.18, false));
    P.add(g);
  }
  function table(P: THREE.Object3D, x: number, z: number, o: { w?: number; d?: number; round?: boolean; top?: number; chairs?: boolean; num?: string; col?: number } = {}) {
    const w = o.w ?? 1.1, d = o.d ?? 0.8;
    const top = M(o.top ?? 0x8a5a33, 0.6);
    if (o.round) { const t = mesh(cylGeo(0.5, 0.5, 0.05, 16), top, x, 0.76, z); P.add(t); P.add(mesh(cylGeo(0.04, 0.04, 0.74, 8), metalM, x, 0.37, z)); }
    else { P.add(bx(w, 0.05, d, top, x, 0.76, z)); for (const sx of [-1, 1]) for (const sz of [-1, 1]) P.add(bx(0.05, 0.74, 0.05, metalM, x + sx * (w / 2 - 0.06), 0.37, z + sz * (d / 2 - 0.06), false)); }
    const v = new THREE.Vector3(x, 0, z); P.localToWorld(v); addCol(v.x, v.z, w, d, 0.8);
    if (o.chairs !== false) { chair(P, x - w / 2 - 0.3, z, Math.PI / 2, o.col); chair(P, x + w / 2 + 0.3, z, -Math.PI / 2, o.col); }
    if (o.num) {
      const p = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.2), new THREE.MeshBasicMaterial({ map: textTex([{ t: o.num, size: 110, color: '#111' }], 128, 128, '#fde68a', '#92400e') }));
      p.rotation.x = -Math.PI / 2; p.position.set(x, 0.79, z + 0.2); P.add(p);
    }
    const plate = mesh(cylGeo(0.14, 0.12, 0.02, 10), whiteM, x + 0.1, 0.8, z - 0.1, false);
    det(2, plate); P.add(plate);
  }
  function counter(P: THREE.Object3D, x: number, z: number, w: number, d: number, col: number, topCol = 0x2b2b2b) {
    W(P, w, 1.0, d, x, 0.5, z, M(col, 0.55));
    P.add(bx(w + 0.1, 0.06, d + 0.12, M(topCol, 0.35, 0.2), x, 1.03, z));
  }
  function register(P: THREE.Object3D, x: number, z: number, rot = 0) {
    const g = new THREE.Group(); g.position.set(x, 1.06, z); g.rotation.y = rot;
    g.add(bx(0.32, 0.12, 0.3, blackM, 0, 0.06, 0));
    const scr = bx(0.26, 0.18, 0.03, EM(0x6ee7b7, 0.7), 0, 0.24, -0.1); scr.rotation.x = -0.3; g.add(scr);
    P.add(g);
  }
  function shelf(P: THREE.Object3D, x: number, z: number, len: number, alongZ: boolean, h = 1.9, d = 0.5, prods = true) {
    const w = alongZ ? d : len, dd = alongZ ? len : d;
    W(P, w, h, dd, x, h / 2, z, M(0xd4d4d8, 0.5, 0.3));
    if (!prods) return;
    for (let lvl = 0; lvl < 4; lvl++) {
      const n = Math.floor(len / 0.34);
      for (let i = 0; i < n; i++) {
        const off = -len / 2 + 0.2 + i * 0.34;
        const col = PAL[Math.floor(R() * PAL.length)];
        const bh = 0.2 + R() * 0.12;
        const bxm = alongZ ? bx(d + 0.04, bh, 0.26, M(col, 0.7), x, 0.3 + lvl * 0.45 + bh / 2 - 0.1, z + off, false) : bx(0.26, bh, d + 0.04, M(col, 0.7), x + off, 0.3 + lvl * 0.45 + bh / 2 - 0.1, z, false);
        P.add(bxm);
      }
    }
  }
  function potted(P: THREE.Object3D, x: number, z: number, s = 1) {
    const g = new THREE.Group(); g.position.set(x, 0, z);
    g.add(mesh(cylGeo(0.2 * s, 0.16 * s, 0.35 * s, 8), M(0x9a3412, 0.8), 0, 0.17 * s, 0));
    g.add(mesh(sphGeo(0.35 * s, 8), M(0x2f7d32, 0.9), 0, 0.65 * s, 0));
    g.add(mesh(sphGeo(0.25 * s, 8), M(0x3a9a3e, 0.9), 0.12 * s, 0.95 * s, 0.05));
    P.add(det(1, g));
  }
  function signTex(kind: string, text: string, sub?: string) {
    const styles: Record<string, [string, string, string]> = {
      citir: ['#9f1414', '#ffd21f', '#ffffff'], kirt: ['#1d4ed8', '#ffffff', '#fde047'], market: ['#15803d', '#ffffff', '#fde047'],
      kafe: ['#0f3f46', '#f5e6c8', '#7dd3c0'], cicek: ['#be185d', '#ffffff', '#bbf7d0'], kuru: ['#7c2d12', '#fde68a', '#ffffff'],
      eczane: ['#ffffff', '#15803d', '#15803d'], kuafor: ['#1f1f2b', '#f0abfc', '#ffffff'], apt: ['#374151', '#e5e7eb', '#e5e7eb'], hut: ['#1e3a5f', '#ffffff', '#facc15'],
    };
    const [bg, fg, fg2] = styles[kind] || styles.apt;
    return textTex(sub ? [{ t: text, size: kind === 'citir' ? 150 : 100, color: fg, y: sub ? 100 : 128 }, { t: sub, size: 52, color: fg2, y: 205 }] : [{ t: text, size: 96, color: fg }], 1024, 256, bg, fg2);
  }

  // ───────── dükkan inşası
  interface ShopDef { id: string; name: string; type: string; cx: number; zf: number; w: number; d?: number; h?: number; face: 1 | -1; wall: number; floor: [string, string]; sign: [string, string?]; awning?: number; tower?: number }
  const shopGroups: Record<string, THREE.Group> = {};
  function shop(s: ShopDef) {
    const d = s.d ?? 14, h = s.h ?? 4.6, w = s.w;
    const P = new THREE.Group();
    P.position.set(s.cx, 0, s.zf); P.rotation.y = s.face === 1 ? 0 : Math.PI;
    roots.add(P); P.updateMatrixWorld(true);
    shopGroups[s.id] = P;
    const wallM = M(s.wall, 0.85), trimM = M(0x2a2d33, 0.6);
    const tt = tileTex(s.floor[0], s.floor[1]); tt.repeat.set(w / 1.2, d / 1.2); tt.wrapS = tt.wrapT = THREE.RepeatWrapping;
    P.add(mesh(new THREE.BoxGeometry(w, 0.06, d), new THREE.MeshStandardMaterial({ map: tt, roughness: 0.4 }), 0, 0.03, -d / 2, false, true));
    W(P, w, h, 0.3, 0, h / 2, -d + 0.15, wallM);
    W(P, 0.3, h, d, -(w / 2 - 0.15), h / 2, -d / 2, wallM);
    W(P, 0.3, h, d, w / 2 - 0.15, h / 2, -d / 2, wallM);
    P.add(bx(w, 0.25, d, M(0xe5e5e5, 0.9), 0, h - 0.1, -d / 2, false));
    P.add(bx(w + 0.4, 0.2, d + 0.4, M(0x44474d, 0.9), 0, h + 0.1, -d / 2 + 0.1));
    fwall(P, -w / 2, w / 2, -0.15, [[-1.1, 1.1]], h, wallM, s.type === 'citir' || s.type === 'kafe' ? glassWarm : GL);
    // kapı çerçevesi + AÇIK tabelası
    P.add(bx(0.1, 3.05, 0.34, trimM, -1.15, 1.52, -0.15), bx(0.1, 3.05, 0.34, trimM, 1.15, 1.52, -0.15), bx(2.4, 0.1, 0.34, trimM, 0, 3.02, -0.15));
    const open = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.2), new THREE.MeshBasicMaterial({ map: textTex([{ t: 'AÇIK', size: 90, color: '#fff' }], 256, 128, '#15803d', '#fff') }));
    open.position.set(0.7, 2.0, 0.03); P.add(open);
    // tabela
    const sw = Math.min(w - 0.6, 9.5);
    const sy = s.type === 'hut' ? h + 0.75 : 3.82;
    P.add(bx(sw + 0.2, 1.35, 0.14, M(0x111111, 0.5), 0, sy, 0.07));
    const sg = new THREE.Mesh(new THREE.PlaneGeometry(sw, 1.15), signMat(signTex(s.type, s.sign[0], s.sign[1])));
    sg.position.set(0, sy, 0.15); P.add(sg);
    sg.userData.keep = true;
    glowObjs.push((() => { const g = new THREE.Mesh(new THREE.PlaneGeometry(sw + 1.4, 1.9), new THREE.MeshBasicMaterial({ map: glowTex(), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: s.type === 'citir' ? 0.55 : 0.28, color: s.type === 'citir' ? 0xff5a3c : 0xffffff })); g.position.set(0, sy, 0.3); P.add(g); g.userData.keep = true; return g; })());
    if (s.awning !== undefined) {
      const a = bx(w - 0.6, 0.08, 1.4, M(s.awning, 0.8), 0, 3.25, 0.7); a.rotation.x = 0.18; det(1, a); P.add(a);
    }
    if (s.type === 'apt' || s.tower) {
      const th = s.tower ?? 14;
      const wt = canvasTex(256, 256, (c, ww, hh) => {
        c.fillStyle = '#b8a894'; c.fillRect(0, 0, ww, hh);
        for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { c.fillStyle = Math.random() < 0.35 ? '#ffd88a' : '#33475f'; c.fillRect(i * 64 + 14, j * 64 + 14, 36, 36); c.fillStyle = '#6b5f50'; c.fillRect(i * 64 + 14, j * 64 + 50, 36, 4); }
      }, [w / 4, th / 4]);
      const tw = new THREE.MeshStandardMaterial({ map: wt, roughness: 0.85 });
      const tower = mesh(new THREE.BoxGeometry(w, th, d + 10), tw, 0, h + th / 2 + 0.2, -(d + 10) / 2 + 0.2);
      tower.userData.keep = true; P.add(tower);
      W(P, w, h, 10, 0, h / 2, -d - 4.85, wallM);
      const v = new THREE.Vector3(0, 0, 0); P.localToWorld(v);
    }
    // iç ışıklar
    const lm = EM(s.type === 'citir' || s.type === 'kafe' ? 0xffe2a0 : 0xfff4d8, 1.6);
    for (let i = 0; i < Math.max(2, Math.floor(d / 4)); i++) P.add(bx(w > 8 ? 2.4 : 1.2, 0.04, 0.5, lm, 0, h - 0.24, -2.2 - i * 3.8, false));
    const cp = new THREE.Vector3(0, 3, -d / 2); P.localToWorld(cp); lightSpots.push(cp);
    // CCTV istasyonu
    const sx = w / 2 - 1.3, sz = -d + 1.1;
    W(P, 1.2, 0.75, 0.6, sx, 0.375, sz - 0.1, M(0x3a3d44, 0.6));
    P.add(bx(0.62, 0.4, 0.05, blackM, sx, 1.05, sz - 0.25));
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.54, 0.32), new THREE.MeshBasicMaterial({ map: canvasTex(128, 64, (c, ww, hh) => { c.fillStyle = '#06251f'; c.fillRect(0, 0, ww, hh); c.fillStyle = '#34d399'; for (let i = 0; i < 4; i++) c.fillRect(8 + (i % 2) * 60, 6 + Math.floor(i / 2) * 28, 54, 24); c.fillStyle = '#fff'; c.font = '10px monospace'; c.fillText('REC ● KAM', 6, hh - 2); }) }));
    scr.position.set(sx, 1.05, sz - 0.22); P.add(scr);
    const sp = new THREE.Vector3(sx, 1.0, sz + 0.1); P.localToWorld(sp);
    stations.push({ place: s.id, pos: sp });
    const place: Place = { id: s.id, name: s.name, toWorld: (x, z) => P.localToWorld(new THREE.Vector3(x, 0, z)), rot: s.face === 1 ? 0 : Math.PI, center: P.localToWorld(new THREE.Vector3(0, 0, -d / 2)), w, d };
    places[s.id] = place;
    const front = P.localToWorld(new THREE.Vector3(0, 0, 4.5));
    zones[s.id] = { x: front.x, z: front.z, r: s.type === 'hut' ? 12 : 14 };
    mapShops.push({ id: s.id, name: s.name, x: place.center.x, z: place.center.z, w, d });
    furnish(P, s, w, d);
    return P;
  }

  function furnish(P: THREE.Object3D, s: ShopDef, w: number, d: number) {
    switch (s.type) {
      case 'citir': {
        for (const [x, z, n] of [[-3.2, -4, '1'], [3.2, -4, '2'], [-3.2, -7.5, '3'], [3.2, -7.5, '4']] as [number, number, string][]) table(P, x, z, { num: n, top: 0xd9b27a, col: 0xb91c1c, w: 0.9 });
        counter(P, -1.2, -11.2, 7.4, 1.0, 0xb91c1c, 0x1f1f1f);
        register(P, 1.4, -11.2);
        const menu = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 1.3), new THREE.MeshBasicMaterial({ map: textTex([{ t: 'MENÜ', size: 54, color: '#ffd21f', y: 36 }, { t: 'Çıtır Menü ........ 185 ₺', size: 34, color: '#fff', y: 92 }, { t: 'Tavuk Dürüm ....... 120 ₺', size: 34, color: '#fff', y: 138 }, { t: 'Ayran • Kola • Limonata', size: 30, color: '#fde68a', y: 190 }], 512, 232, '#1b1b1b', '#ffd21f') }));
        menu.position.set(-1.2, 2.7, -13.8); P.add(menu);
        W(P, 1.4, 1.0, 0.8, -5.0, 0.5, -12.4, metalM); W(P, 1.0, 1.9, 0.8, 5.0, 0.95, -11.8, M(0xe5e7eb, 0.3, 0.4));
        P.add(bx(1.1, 2.2, 0.1, M(0x44302a), -5.0, 1.1, -13.8));
        for (let i = 0; i < 3; i++) { const l = mesh(sphGeo(0.18, 8), EM(0xffc861, 1.5), -3 + i * 3, 3.3, -6, false, false); P.add(det(1, l)); }
        break;
      }
      case 'kirt': {
        shelf(P, -6.6, -7.5, 8, true, 2.1); shelf(P, 6.6, -7.8, 7, true, 2.1);
        for (let i = 0; i < 3; i++) shelf(P, -2.4 + i * 2.6, -12.7, 2.2, false, 1.9, 0.4);
        W(P, 2.6, 0.85, 1.1, -2.5, 0.43, -6.0, M(0xdbeafe, 0.4));
        P.add(bx(2.6, 0.04, 1.1, GL as THREE.Material, -2.5, 0.88, -6.0, false));
        for (let i = 0; i < 5; i++) P.add(bx(0.08, 0.04, 0.9, M(PAL[i], 0.5), -3.4 + i * 0.28, 0.9, -6.0, false));
        const lab = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.42), new THREE.MeshBasicMaterial({ map: textTex([{ t: 'DENEME ÜRÜNÜ', size: 54, color: '#111', y: 40 }, { t: 'LÜTFEN DOKUNMAYINIZ', size: 38, color: '#b91c1c', y: 92 }], 512, 128, '#fef08a', '#b45309') }));
        lab.position.set(-2.5, 1.12, -5.5); lab.rotation.x = -0.5; P.add(lab);
        counter(P, 4.0, -2.8, 3.2, 0.9, 0x1e40af); register(P, 4.0, -2.8, Math.PI);
        potted(P, -5.5, -1.5);
        break;
      }
      case 'market': {
        for (const x of [-6.5, -3.2]) shelf(P, x, -7.5, 7.5, true, 1.9, 0.55);
        shelf(P, 3.4, -8.5, 6, true, 1.9, 0.55);
        W(P, 8.2, 1.9, 0.9, -4.8, 0.95, -13.3, M(0xcbd5e1, 0.3, 0.5));
        P.add(bx(8.0, 0.9, 0.04, EM(0xa5d8ff, 0.7), -4.8, 1.2, -12.82, false));
        counter(P, 5.8, -3.0, 2.8, 0.9, 0x166534); counter(P, 5.8, -5.0, 2.8, 0.9, 0x166534);
        register(P, 5.8, -3.0, Math.PI); register(P, 5.8, -5.0, Math.PI);
        for (let i = 0; i < 4; i++) { P.add(bx(0.4, 0.3, 0.3, M(0xdc2626, 0.6), -8 + (i % 2) * 0.1, 0.15 + i * 0.3, -2.0, false)); }
        for (let i = 0; i < 5; i++) P.add(mesh(sphGeo(0.12, 6), M(i % 2 ? 0xdc2626 : 0xf59e0b, 0.7), -8 + (i % 3) * 0.2, 0.9, -1.5 - Math.floor(i / 3) * 0.2, false));
        W(P, 1.4, 0.7, 0.8, -7.8, 0.35, -2.2, woodM);
        break;
      }
      case 'kafe': {
        for (const [x, z, n] of [[-3.2, -5.5, '3'], [3.2, -5.5, '2'], [3.2, -8.8, '4'], [-3.2, -9.5, '5']] as [number, number, string][]) table(P, x, z, { round: true, top: 0xe5d3b3, col: 0x0f766e, num: n });
        counter(P, 0, -12.2, 7, 0.9, 0x5b3a21, 0x1f1f1f);
        W(P, 0.5, 0.5, 0.45, -2, 1.3, -12.2, metalM); W(P, 0.7, 0.4, 0.4, 1.5, 1.25, -12.2, M(0x222222, 0.4, 0.5));
        W(P, 0.9, 0.85, 3.2, -6.4, 0.43, -9.5, M(0x0d6b6b, 0.8));
        shelf(P, 3.5, -13.4, 4, false, 2.2, 0.35, true);
        potted(P, -6, -2, 1.3); potted(P, 6, -2.5, 1.3);
        for (let i = 0; i < 3; i++) P.add(det(1, mesh(sphGeo(0.2, 8), EM(0xffd9a0, 1.6), -3 + i * 3, 3.4, -5, false, false)));
        break;
      }
      case 'cicek': {
        for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) {
          const x = -4.2 + i * 1.5, z = -4 - j * 1.8;
          P.add(mesh(cylGeo(0.25, 0.2, 0.45, 8), M(0x6b7280, 0.5, 0.5), x, 0.23, z));
          for (let k = 0; k < 5; k++) P.add(mesh(sphGeo(0.12, 6), M(PAL[(i + j + k) % PAL.length], 0.8), x + (R() - 0.5) * 0.3, 0.6 + R() * 0.25, z + (R() - 0.5) * 0.3, false));
          const v = new THREE.Vector3(x, 0, z); P.localToWorld(v); addCol(v.x, v.z, 0.5, 0.5, 0.6);
        }
        counter(P, 3.2, -3.4, 2.4, 0.9, 0x9d174d); register(P, 3.2, -3.4, Math.PI);
        W(P, 1.4, 2.0, 0.8, -4.5, 1.0, -12.5, M(0xd1d5db, 0.3, 0.4));
        P.add(bx(1.2, 1.8, 0.04, EM(0xbfe9ff, 0.6), -4.5, 1.0, -12.07, false));
        potted(P, 5, -8, 1.4);
        break;
      }
      case 'kuru': {
        for (let i = 0; i < 4; i++) { const x = -4.4 + i * 1.5; P.add(mesh(cylGeo(0.4, 0.34, 0.7, 10), woodM, x, 0.35, -2.8)); P.add(mesh(sphGeo(0.3, 8), M([0xb45309, 0x7c2d12, 0xd97706, 0x65a30d][i], 0.9), x, 0.72, -2.8, false)); const v = new THREE.Vector3(x, 0, -2.8); P.localToWorld(v); addCol(v.x, v.z, 0.8, 0.8, 0.8); }
        counter(P, 0, -9.6, 5.6, 1.0, 0x7c2d12); register(P, 1.5, -9.6, Math.PI);
        W(P, 0.4, 0.15, 0.4, -1.6, 1.12, -9.6, M(0xd4d4d8, 0.3, 0.8), false);
        shelf(P, -5.4, -7.5, 6, true, 2.0, 0.4); shelf(P, 0, -13.5, 6, false, 2.1, 0.4);
        for (let i = 0; i < 3; i++) P.add(bx(0.6, 0.5, 0.35, M(0xc2a878, 0.95), 4.5, 0.25 + i * 0.5, -5, false));
        break;
      }
      case 'eczane': {
        shelf(P, -5.4, -7.5, 8, true, 2.1); shelf(P, 5.4, -7.5, 8, true, 2.1);
        counter(P, 0, -10.5, 6, 1.0, 0x15803d); register(P, 1, -10.5, Math.PI);
        break;
      }
      case 'kuafor': {
        for (const x of [-3.5, 0, 3.5]) { W(P, 0.9, 1.9, 0.08, x, 1.4, -13.6, M(0x9ca3af, 0.1, 0.9), false); chair(P, x, -12.3, Math.PI, 0x111827); }
        counter(P, 4.2, -3.0, 2.4, 0.8, 0x6b21a8);
        break;
      }
      case 'apt': {
        for (let i = 0; i < 3; i++) for (let j = 0; j < 6; j++) P.add(bx(0.05, 0.28, 0.3, M(0x9ca3af, 0.4, 0.7), -7.5 + 0.0, 1.0 + i * 0.32, -3 - j * 0.35, false));
        P.add(bx(0.1, 1.2, 2.4, M(0x6b7280, 0.5, 0.5), -7.6, 1.4, -4.2, false));
        W(P, 0.9, 0.8, 2.4, 6.7, 0.4, -4.2, M(0x9ca3af, 0.5, 0.2));
        P.add(bx(0.9, 0.05, 2.4, M(0xe5e7eb, 0.4), 6.7, 0.85, -4.2, false));
        P.add(bx(0.9, 0.05, 2.4, M(0xe5e7eb, 0.4), 6.7, 1.35, -4.2, false));
        for (let i = 0; i < 6; i++) W(P, 5, 0.18, 0.5, 0, 0.09 + i * 0.18, -9.5 - i * 0.0, M(0xd6d3d1, 0.8), i === 5);
        W(P, 2.4, 2.6, 0.2, 5.5, 1.3, -11.6, M(0x94a3b8, 0.3, 0.8));
        potted(P, -6.3, -9.5, 1.4);
        const cam = bx(0.2, 0.12, 0.3, blackM, 6.5, 3.2, -1.0); P.add(cam);
        break;
      }
      case 'hut': {
        W(P, 1.0, 0.75, 0.55, -1.0, 0.38, -3.2, woodM);
        chair(P, -1.0, -2.5, 0, 0x333333);
        P.add(mesh(cylGeo(0.07, 0.07, 0.16, 8), M(0xb91c1c), -1.3, 0.83, -3.2));
        break;
      }
    }
  }

  const glowT = (() => {
    const t = canvasTex(64, 64, (c, w, h) => { const g = c.createRadialGradient(w / 2, h / 2, 2, w / 2, h / 2, w / 2); g.addColorStop(0, 'rgba(255,230,170,0.9)'); g.addColorStop(1, 'rgba(255,230,170,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h); });
    return t;
  })();
  function glowTex() { return glowT; }

  // ───────── zemin, yollar, bloklar
  const ground = mesh(new THREE.PlaneGeometry(520, 520), M(0x2c3a2a, 1), 0, -0.02, 0, false, true);
  ground.rotation.x = -Math.PI / 2; roots.add(ground);
  const rd = (len: number, horizontal: boolean, c: number) => {
    const t = asphalt.clone(); t.needsUpdate = true; t.repeat.set(len / 16, 1); t.wrapS = THREE.RepeatWrapping;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(len, ROAD_W), new THREE.MeshStandardMaterial({ map: t, roughness: 0.9 }));
    m.rotation.x = -Math.PI / 2; m.rotation.z = horizontal ? 0 : Math.PI / 2;
    m.position.set(horizontal ? 0 : c, 0.01, horizontal ? c : 0); m.receiveShadow = true; roots.add(m);
  };
  ROADS.forEach((c) => { rd(192, true, c); rd(192, false, c); });
  ROADS.forEach((x) => ROADS.forEach((z) => {
    const p = mesh(new THREE.PlaneGeometry(ROAD_W, ROAD_W), new THREE.MeshStandardMaterial({ map: asphaltPlain, roughness: 0.9 }), x, 0.014, z, false, true);
    p.rotation.x = -Math.PI / 2; roots.add(p);
    for (const [dx, dz, rot] of [[0, 8.2, 0], [0, -8.2, 0], [8.2, 0, Math.PI / 2], [-8.2, 0, Math.PI / 2]] as [number, number, number][]) {
      const zb = new THREE.Mesh(new THREE.PlaneGeometry(ROAD_W - 1, 2.6), new THREE.MeshStandardMaterial({ map: zebra, roughness: 0.9 }));
      zb.rotation.x = -Math.PI / 2; zb.rotation.z = rot; zb.position.set(x + dx, 0.016, z + dz); zb.receiveShadow = true; roots.add(zb);
    }
  }));
  const pave = paveTex.clone(); pave.needsUpdate = true; pave.wrapS = pave.wrapT = THREE.RepeatWrapping; pave.repeat.set(26, 26);
  const paveM = new THREE.MeshStandardMaterial({ map: pave, roughness: 0.85 });
  const blocks: [number, number][] = [[-45, -45], [45, -45], [-45, 45], [45, 45]];
  const pedRings: World['pedRings'] = [];
  blocks.forEach(([cx, cz]) => {
    const p = mesh(new THREE.PlaneGeometry(78, 78), paveM, cx, 0.03, cz, false, true); p.rotation.x = -Math.PI / 2; roots.add(p);
    pedRings.push({ x1: cx - 37, x2: cx + 37, z1: cz - 37, z2: cz + 37 });
    for (const [dx, dz, ww, dd] of [[0, -39.2, 78, 0.5], [0, 39.2, 78, 0.5], [-39.2, 0, 0.5, 78], [39.2, 0, 0.5, 78]] as number[][]) roots.add(bx(ww, 0.12, dd, M(0xb8babd, 0.8), cx + dx, 0.06, cz + dz, false));
  });
  // dış sınır duvarları (görünmez) + uzak binalar
  for (const [x, z, w, d] of [[0, -104, 220, 4], [0, 104, 220, 4], [-104, 0, 4, 220], [104, 0, 4, 220]]) addCol(x, z, w, d, 50);
  for (let i = 0; i < 34; i++) {
    const a = (i / 34) * Math.PI * 2, rad = 128 + R() * 30, hh = 20 + R() * 40;
    const wt = canvasTex(128, 256, (c, ww, hh2) => { c.fillStyle = '#4b5563'; c.fillRect(0, 0, ww, hh2); for (let y = 0; y < 16; y++) for (let x = 0; x < 6; x++) { c.fillStyle = Math.random() < 0.3 ? '#fcd34d' : '#1f2937'; c.fillRect(x * 21 + 4, y * 16 + 3, 13, 9); } });
    const m = new THREE.Mesh(new THREE.BoxGeometry(16 + R() * 10, hh, 16 + R() * 10), new THREE.MeshStandardMaterial({ map: wt, roughness: 0.9 }));
    m.position.set(Math.cos(a) * rad, hh / 2, Math.sin(a) * rad); m.userData.keep = true; roots.add(m);
  }

  // ───────── POLİS MERKEZİ
  const SP = new THREE.Group(); roots.add(SP); SP.updateMatrixWorld(true);
  {
    const wallM = M(0xdfe3e8, 0.85), inM = M(0xe9e6df, 0.9), navy = M(0x14284b, 0.6), H = 3.8;
    const x1 = -80, x2 = -30, zb = -52, zf = -14;
    const tt = tileTex('#cfd3d8', '#c3c8ce'); tt.repeat.set(17, 13); tt.wrapS = tt.wrapT = THREE.RepeatWrapping;
    SP.add(mesh(new THREE.BoxGeometry(34, 0.06, 38), new THREE.MeshStandardMaterial({ map: tt, roughness: 0.4 }), -63, 0.03, -33, false, true));
    SP.add(mesh(new THREE.BoxGeometry(16, 0.06, 38), M(0x6b6f76, 0.9), -38, 0.03, -33, false, true));
    hwall(SP, zb + 0.15, x1, x2, [], H, wallM);
    vwall(SP, x1 + 0.15, zb, zf, [], H, wallM);
    vwall(SP, x2 - 0.15, zb, zf, [], H, wallM);
    fwall(SP, x1, -46, zf - 0.15, [[-64.5, -61.5]], H + 0.6, wallM, GL, 0.9, 3.2);
    fwall(SP, -46, x2, zf - 0.15, [[-44, -32]], H + 0.6, wallM, GL, 3.0, 3.2);
    SP.add(bx(16, 0.1, 0.3, navy, -38, 3.35, zf - 0.15));
    SP.add(bx(34, 3.8, 38, M(0xeeeeee, 0.9), -63, H + 0.2, -33, false));
    SP.children[SP.children.length - 1].position.y = H + 0.15;
    (SP.children[SP.children.length - 1] as THREE.Mesh).scale.y = 0.1;
    SP.add(bx(16, 0.4, 38, M(0xd8d8d8, 0.9), -38, H + 0.15, -33, false));
    // iç duvarlar
    hwall(SP, -30, x1, -46, [[-66, -60]], H, inM, 0.3);
    hwall(SP, -36, x1, -46, [[-76.85, -74.65], [-68.35, -66.15], [-59.85, -57.65], [-51.35, -49.15]], H, inM, 0.3);
    for (const x of [-71.5, -63, -54.5]) vwall(SP, x, zb, -36, [], H, inM, 0.3);
    vwall(SP, -46, zb, zf, [[-24, -21]], H, inM, 0.3);
    // koridor çizgisi
    SP.add(mesh(new THREE.PlaneGeometry(34, 0.2), M(0x2563eb, 0.5), -63, 0.07, -33, false, true));
    SP.children[SP.children.length - 1].rotation.x = -Math.PI / 2;
    // oda tabelaları
    const rooms: [number, string][] = [[-75.75, 'AMİR ODASI'], [-67.25, 'BRİFİNG ODASI'], [-58.75, 'SORGU ODASI'], [-50.25, 'DELİL ODASI']];
    rooms.forEach(([x, t]) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 0.4), new THREE.MeshBasicMaterial({ map: textTex([{ t, size: 62, color: '#fff' }], 512, 100, '#14284b', '#c8a24a') })); p.position.set(x, 2.5, -35.82); p.rotation.y = Math.PI; SP.add(p); });
    const rec = new THREE.Mesh(new THREE.PlaneGeometry(4, 0.6), new THREE.MeshBasicMaterial({ map: textTex([{ t: 'RESEPSİYON • BAŞVURU', size: 62, color: '#fff' }], 512, 100, '#14284b', '#c8a24a') }));
    rec.position.set(-63, 3.1, -29.8); SP.add(rec);
    // dış tabela + bayrak
    SP.add(bx(14, 1.5, 0.2, M(0x14284b, 0.5), -63, 4.55, zf + 0.05));
    const st = new THREE.Mesh(new THREE.PlaneGeometry(13.4, 1.3), signMat(textTex([{ t: 'MAHALLE POLİS MERKEZİ', size: 92, color: '#ffffff', y: 78 }, { t: '★  7/24 HİZMETİNİZDE  ★', size: 44, color: '#fbbf24', y: 175 }], 1024, 220, '#14284b', '#c8a24a')));
    st.position.set(-63, 4.55, zf + 0.17); SP.add(st); st.userData.keep = true;
    SP.add(bx(14, 0.2, 0.5, EM(0x2563eb, 1.2), -63, 3.65, zf + 0.1, false));
    const pole = mesh(cylGeo(0.05, 0.05, 8, 6), metalM, -82.5, 4, -10); roots.add(pole);
    const flag = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.6), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, map: canvasTex(240, 160, (c, w, h) => { c.fillStyle = '#e30a17'; c.fillRect(0, 0, w, h); c.fillStyle = '#fff'; c.beginPath(); c.arc(w * 0.38, h / 2, h * 0.3, 0, 7); c.fill(); c.fillStyle = '#e30a17'; c.beginPath(); c.arc(w * 0.44, h / 2, h * 0.24, 0, 7); c.fill(); c.fillStyle = '#fff'; c.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? h * 0.06 : h * 0.14, a = (i * Math.PI) / 5 - Math.PI / 2; c.lineTo(w * 0.57 + Math.cos(a) * r, h / 2 + Math.sin(a) * r); } c.fill(); }) }));
    flag.position.set(-81.3, 6.9, -10); flag.rotation.y = Math.PI / 2; roots.add(flag);
    addCol(-82.5, -10, 0.4, 0.4, 8);
    // yerleşim: karşılama
    counter(SP, -70, -19, 8, 1.1, 0x14284b, 0x1f2937);
    register(SP, -68, -19, Math.PI);
    for (const x of [-77, -52]) for (let i = 0; i < 3; i++) W(SP, 0.5, 0.45, 0.5, x - 0.0, 0.23, -26 + i * 0.7, M(0x1e3a8a, 0.7));
    W(SP, 3, 0.45, 0.6, -54, 0.23, -17, M(0x1e3a8a, 0.7));
    potted(SP, -78.5, -16.5, 1.5); potted(SP, -48, -28.5, 1.5);
    const nb = new THREE.Mesh(new THREE.PlaneGeometry(3, 1.4), new THREE.MeshBasicMaterial({ map: textTex([{ t: 'DUYURULAR', size: 52, color: '#14284b', y: 34 }, { t: 'Trafikte güvenli sürüş', size: 30, color: '#333', y: 80 }, { t: 'Kayıp ilanları • Acil: 112', size: 30, color: '#b91c1c', y: 118 }], 512, 160, '#f5f5f4', '#8b5a2b') }));
    nb.position.set(-52, 2.0, -29.7); SP.add(nb);
    // amir odası
    counter(SP, -76, -45.8, 3.2, 1.0, 0x4a2f1c, 0x2b1a10);
    W(SP, 0.7, 0.1, 0.7, -76, 0.5, -47.6, M(0x111827, 0.6), false);
    W(SP, 0.5, 1.1, 0.1, -76, 1.05, -48.0, M(0x111827, 0.6), false);
    W(SP, 0.5, 2.2, 3.5, -79.5, 1.1, -42, M(0x6b3e1e, 0.7));
    P_chair(SP, -75.6, -43.2, Math.PI);
    // brifing odası
    W(SP, 4.0, 0.08, 1.4, -67.2, 0.76, -44, M(0xdadada, 0.5)); for (let i = 0; i < 4; i++) { chair(SP, -68.5 + i * 0.9, -42.6, Math.PI, 0x1e3a8a); chair(SP, -68.5 + i * 0.9, -45.4, 0, 0x1e3a8a); }
    const vp = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 1.8), new THREE.MeshBasicMaterial({ map: canvasTex(512, 256, (c, w, h) => { c.fillStyle = '#d6b88a'; c.fillRect(0, 0, w, h); c.strokeStyle = '#7f1d1d'; c.lineWidth = 3; const pts: [number, number][] = [[80, 70], [200, 150], [330, 60], [430, 170], [260, 210]]; c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.stroke(); pts.forEach((p, i) => { c.fillStyle = ['#fef08a', '#bfdbfe', '#fecaca', '#bbf7d0', '#e9d5ff'][i]; c.fillRect(p[0] - 30, p[1] - 22, 60, 44); }); c.fillStyle = '#111'; c.font = 'bold 34px Arial'; c.textAlign = 'center'; c.fillText('VAKA PANOSU', w / 2, 36); }) }));
    vp.position.set(-67.2, 1.9, -51.8); SP.add(vp);
    // sorgu odası
    W(SP, 2.0, 0.08, 1.0, -58.75, 0.76, -44.6, M(0x71717a, 0.5)); chair(SP, -58.75, -43.4, Math.PI, 0x111111); chair(SP, -58.75, -45.8, 0, 0x111111);
    SP.add(bx(3.4, 1.4, 0.05, M(0x0a0a0a, 0.1, 0.9), -58.75, 1.7, -51.8, false));
    // delil odası
    for (const z of [-46, -41]) W(SP, 0.6, 2.2, 3.5, -46.8 - 0.0, 1.1, z - 1.2, M(0x6b7280, 0.5, 0.4));
    for (let i = 0; i < 5; i++) P_box(SP, -46.85 + 0.0, 0.5 + (i % 3) * 0.7, -48 + i * 2);
    W(SP, 1.6, 0.8, 0.8, -50.3, 0.4, -50.6, M(0x374151, 0.6));
    SP.add(bx(0.9, 0.55, 0.05, blackM, -50.3, 1.25, -51.1));
    const tscr = new THREE.Mesh(new THREE.PlaneGeometry(0.82, 0.48), new THREE.MeshBasicMaterial({ map: textTex([{ t: 'PARMAK İZİ', size: 46, color: '#6ee7b7', y: 36 }, { t: 'KARŞILAŞTIRMA', size: 40, color: '#6ee7b7', y: 80 }], 256, 120, '#052e22', '#34d399') }));
    tscr.position.set(-50.3, 1.25, -51.07); SP.add(tscr);
    W(SP, 3, 0.8, 1, -51.5, 0.4, -42, M(0x9ca3af, 0.5, 0.5));
    // garaj: tezgâh + kolonlar
    W(SP, 3, 1.0, 0.8, -31.2, 0.5, -45, M(0x4b5563, 0.6)); P_box(SP, -31.2, 1.2, -45); W(SP, 0.4, 3.6, 0.4, -38, 1.8, -50.5, M(0xfacc15, 0.6), false);
    for (let i = 0; i < 4; i++) SP.add(bx(1.6, 0.04, 0.4, EM(0xe8f0ff, 1.8), -38, H - 0.24, -20 - i * 8, false));
    for (let i = 0; i < 3; i++) SP.add(bx(2.4, 0.04, 0.5, EM(0xfff4d8, 1.8), -63, H - 0.24, -17 - i * 5, false));
    for (const x of [-75.75, -67.25, -58.75, -50.25]) { SP.add(bx(1.4, 0.04, 0.4, EM(0xfff4d8, 1.8), x, H - 0.24, -44, false)); const v = new THREE.Vector3(x, 3, -44); lightSpots.push(v); }
    lightSpots.push(new THREE.Vector3(-63, 3, -22), new THREE.Vector3(-38, 3, -28), new THREE.Vector3(-63, 3, -33));
    places.station = { id: 'station', name: 'Polis Merkezi', toWorld: (x, z) => new THREE.Vector3(x, 0, z), rot: 0, center: new THREE.Vector3(-55, 0, -33), w: 50, d: 38 };
    zones.station = { x: -55, z: -30, r: 28 };
    mapShops.push({ id: 'station', name: 'Polis Merkezi', x: -55, z: -33, w: 50, d: 38 });
    // plaza arabaları
    parkCar(-70, -10, Math.PI / 2, 0x2f4858, 'sedan');
  }
  function P_chair(P: THREE.Object3D, x: number, z: number, rot: number) { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rot; g.add(bx(0.5, 0.08, 0.5, M(0x111827, 0.6), 0, 0.5, 0), bx(0.5, 0.6, 0.08, M(0x111827, 0.6), 0, 0.85, -0.22)); P.add(g); }
  function P_box(P: THREE.Object3D, x: number, y: number, z: number) { P.add(bx(0.5, 0.4, 0.6, M(0xb08968, 0.9), x, y + 0.2, z, false)); }

  function parkCar(x: number, z: number, h: number, color: number, kind: 'sedan' | 'hatch' | 'van' = 'sedan', dmg = false) {
    const rig = makeCar({ color, kind, dmg });
    rig.group.position.set(x, 0, z); rig.group.rotation.y = h;
    roots.add(rig.group);
    const along = Math.abs(Math.sin(h)) > 0.5;
    addCol(x, z, along ? rig.len : rig.wid, along ? rig.wid : rig.len, 1.5);
    rig.group.userData.keep = true;
    staticCars.push({ rig, x, z, h });
    return rig;
  }

  // ───────── dükkanlar — kuzey sıra (güneye bakar)
  const NZ = -10;
  shop({ id: 'citir', name: 'ÇITIR Fast Food', type: 'citir', cx: 14, zf: NZ, w: 12, face: 1, wall: 0xf2c94c, floor: ['#f3e3b5', '#e7cf93'], sign: ['ÇITIR', 'FAST FOOD & CAFE'], awning: 0xb91c1c });
  shop({ id: 'kirt', name: 'Kalem & Defter', type: 'kirt', cx: 28.5, zf: NZ, w: 14, face: 1, wall: 0xdbe7f7, floor: ['#eef2f7', '#dbe3ee'], sign: ['KALEM & DEFTER', 'KIRTASİYE'], awning: 0x1d4ed8 });
  shop({ id: 'market', name: 'Yıldız Market', type: 'market', cx: 46, zf: NZ, w: 18, face: 1, wall: 0xd9ecd2, floor: ['#f1f5f1', '#cfd8cf'], sign: ['YILDIZ MARKET', 'Taze • Uygun • Güvenilir'], awning: 0x15803d });
  shop({ id: 'kafe', name: 'Mavi Kahve Café', type: 'kafe', cx: 62.5, zf: NZ, w: 14, face: 1, wall: 0xc7d9d6, floor: ['#d8c3a0', '#c4ab84'], sign: ['MAVİ KAHVE', 'CAFÉ • TATLI • KAHVE'], awning: 0x0f766e });
  shop({ id: 'cicek', name: 'Lale Çiçekçilik', type: 'cicek', cx: 76.5, zf: NZ, w: 12, face: 1, wall: 0xf3d4e2, floor: ['#f5e6ee', '#e8cfdb'], sign: ['LALE ÇİÇEKÇİLİK', 'Taze Çiçek & Saksı'], awning: 0xdb2777 });
  // güney sıra (kuzeye bakar)
  const SZ = 10;
  shop({ id: 'kuru', name: 'Hasan Usta Kuruyemiş', type: 'kuru', cx: 14, zf: SZ, w: 12, face: -1, wall: 0xe8c9a0, floor: ['#e7d5b8', '#d2bb96'], sign: ['HASAN USTA', 'KURUYEMİŞ • LOKUM • BAHARAT'], awning: 0x9a3412 });
  shop({ id: 'eczane', name: 'Çınar Eczanesi', type: 'eczane', cx: 28, zf: SZ, w: 12, face: -1, wall: 0xf1f5f9, floor: ['#ffffff', '#e5e7eb'], sign: ['ECZANE', 'Çınar Eczanesi'] });
  shop({ id: 'kuafor', name: 'Şık Kuaför', type: 'kuafor', cx: 42, zf: SZ, w: 12, face: -1, wall: 0xd8c7e8, floor: ['#1f2937', '#111827'], sign: ['ŞIK KUAFÖR', 'Bayan • Erkek'] });
  shop({ id: 'apt', name: 'Gül Apartmanı', type: 'apt', cx: 22, zf: 38, w: 16, d: 12, face: -1, wall: 0xcfc3b4, floor: ['#d6d3d1', '#c7c3c0'], sign: ['GÜL APARTMANI', 'No: 7'], tower: 15 });
  shop({ id: 'parkkul', name: 'Park Bekçi Kulübesi', type: 'hut', cx: -14, zf: 28, w: 5.4, d: 4, h: 3.2, face: 1, wall: 0x8a6d4b, floor: ['#6b7280', '#5b616b'], sign: ['PARK BEKÇİSİ'] });
  shop({ id: 'otokul', name: 'Otopark Kulübesi', type: 'hut', cx: 56, zf: 34, w: 5.4, d: 4, h: 3.2, face: -1, wall: 0x7a8aa0, floor: ['#6b7280', '#5b616b'], sign: ['OTOPARK'] });

  // cam kırığı (Vaka 6) + tente direği
  {
    const P = shopGroups.cicek;
    const crack = new THREE.Mesh(new THREE.PlaneGeometry(4.5, 2.1), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, map: canvasTex(256, 128, (c, w, h) => { c.strokeStyle = 'rgba(255,255,255,0.95)'; c.lineWidth = 2; for (let i = 0; i < 14; i++) { c.beginPath(); c.moveTo(w * 0.15, 4); let x = w * 0.15, y = 4; for (let k = 0; k < 5; k++) { x += (Math.random() * 40 - 8); y += 22 + Math.random() * 10; c.lineTo(x, y); } c.stroke(); } c.fillStyle = 'rgba(0,0,0,0.5)'; c.beginPath(); c.moveTo(w * 0.1, 0); c.lineTo(w * 0.35, 0); c.lineTo(w * 0.2, 36); c.fill(); }) }));
    crack.position.set(-3.5, 1.95, -0.06); crack.userData.keep = true; P.add(crack);
    caseObjs.push({ obj: crack, min: 6 });
    const pole = mesh(cylGeo(0.04, 0.04, 2.6, 6), metalM, -2.4, 0.06, 2.2); pole.rotation.z = Math.PI / 2; pole.rotation.y = 0.5; pole.userData.keep = true; P.add(pole);
    caseObjs.push({ obj: pole, min: 6 });
    const bracket = bx(0.3, 0.06, 0.12, M(0x7c3f1d, 1), -2.0, 0.05, 2.6, false); bracket.userData.keep = true; P.add(bracket);
    caseObjs.push({ obj: bracket, min: 6 });
  }

  // ───────── arka bölge binaları (KD) ve (KB blok dolgusu)
  const towerAt = (x: number, z: number, w: number, d: number, h: number, hue: number) => {
    const wt = canvasTex(256, 256, (c, ww, hh) => { c.fillStyle = `hsl(${hue},18%,62%)`; c.fillRect(0, 0, ww, hh); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { c.fillStyle = Math.random() < 0.3 ? '#ffd88a' : '#33475f'; c.fillRect(i * 64 + 14, j * 64 + 14, 36, 36); c.fillStyle = '#5a5248'; c.fillRect(i * 64 + 12, j * 64 + 50, 40, 5); } }, [Math.max(1, w / 4), Math.max(1, h / 4)]);
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshStandardMaterial({ map: wt, roughness: 0.9 }));
    m.position.set(x, h / 2, z); m.castShadow = true; m.receiveShadow = true; m.userData.keep = true; roots.add(m); addCol(x, z, w, d, h);
  };
  towerAt(20, -60, 22, 14, 22, 30); towerAt(50, -62, 24, 14, 18, 200); towerAt(72, -50, 18, 14, 26, 20); towerAt(-18, -66, 18, 14, 20, 40);
  towerAt(-66, -73, 24, 12, 14, 210); towerAt(60, 70, 18, 16, 20, 25); towerAt(40, 49, 14, 22, 17, 190);
  // Gül apartmanı yanı: park alanı ve otopark
  {
    const lot = mesh(new THREE.PlaneGeometry(34, 46), new THREE.MeshStandardMaterial({ map: parkLines, roughness: 0.9 }), 67, 0.045, 59, false, true);
    lot.rotation.x = -Math.PI / 2; roots.add(lot);
    const lt = canvasTex(256, 256, (c, w, h) => { c.fillStyle = '#34373c'; c.fillRect(0, 0, w, h); c.fillStyle = '#e5e7eb'; for (let i = 0; i < 6; i++) c.fillRect(i * 42 + 2, 0, 3, 90); for (let i = 0; i < 6; i++) c.fillRect(i * 42 + 2, h - 90, 3, 90); });
    lt.repeat.set(1, 1);
    const lm = mesh(new THREE.PlaneGeometry(34, 46), new THREE.MeshStandardMaterial({ map: lt, roughness: 0.9 }), 67, 0.05, 59, false, true); lm.rotation.x = -Math.PI / 2; roots.add(lm);
    places.otopark = { id: 'otopark', name: 'Otopark', toWorld: (x, z) => new THREE.Vector3(x, 0, z), rot: 0, center: new THREE.Vector3(67, 0, 59), w: 34, d: 46 };
    zones.otopark = { x: 66, z: 52, r: 24 };
    mapShops.push({ id: 'otopark', name: 'Otopark', x: 67, z: 59, w: 34, d: 46 });
    parkCar(66, 52, Math.PI / 2, 0xf4f4f4, 'sedan');
    parkCar(62, 68, 0, 0x7c1d1d, 'hatch'); parkCar(72, 68, 0, 0x1f3a5f, 'sedan'); parkCar(77, 70, 0, 0x3f4a3a, 'van');
    parkCar(55, 74, 0, 0xcbd5e1, 'sedan'); parkCar(80, 48, Math.PI, 0x92400e, 'hatch');
    parkCar(36, 30.5, 0, 0x8c9096, 'hatch', true);
    places.aptfront = { id: 'aptfront', name: 'Gül Apartmanı önü', toWorld: (x, z) => new THREE.Vector3(x, 0, z), rot: 0, center: new THREE.Vector3(30, 0, 31), w: 10, d: 10 };
    zones.aptfront = { x: 31, z: 31, r: 12 };
  }
  // terzi tezgâhı
  {
    const g = new THREE.Group(); g.position.set(35, 0, 26);
    g.add(bx(2.6, 0.9, 0.9, M(0x8b5e34, 0.7), 0, 0.45, 0)); g.add(bx(2.8, 0.06, 1.1, M(0xf1e4cf, 0.8), 0, 0.93, 0));
    g.add(bx(0.6, 0.5, 0.3, M(0x111111, 0.4, 0.5), 0.6, 1.2, 0));
    const aw = bx(3, 0.05, 1.8, M(0x7f1d1d, 0.8), 0, 2.6, 0.3); aw.rotation.x = 0.12; g.add(aw);
    for (const x of [-1.4, 1.4]) g.add(bx(0.06, 2.6, 0.06, metalM, x, 1.3, 0.9));
    const tb = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 0.5), new THREE.MeshBasicMaterial({ map: textTex([{ t: 'TERZİ • NURİ USTA', size: 62, color: '#fff' }], 512, 128, '#7f1d1d', '#fde68a') }));
    tb.position.set(0, 2.2, 1.2); g.add(tb); roots.add(g); addCol(35, 26, 2.8, 1.1, 1);
    places.terzi = { id: 'terzi', name: 'Terzi tezgâhı', toWorld: (x, z) => new THREE.Vector3(x, 0, z), rot: 0, center: new THREE.Vector3(35, 0, 26), w: 3, d: 2 };
    mapShops.push({ id: 'terzi', name: 'Terzi', x: 35, z: 26, w: 3, d: 1.5 });
  }

  // ───────── PARK
  {
    const gr = grassTex.clone(); gr.needsUpdate = true; gr.wrapS = gr.wrapT = THREE.RepeatWrapping; gr.repeat.set(16, 12);
    const grass = mesh(new THREE.PlaneGeometry(74, 52), new THREE.MeshStandardMaterial({ map: gr, roughness: 1 }), -45, 0.05, 32, false, true); grass.rotation.x = -Math.PI / 2; roots.add(grass);
    const pathM = M(0xc9b48a, 0.95);
    for (const [x, z, w, d] of [[-45, 32, 3, 52], [-45, 32, 74, 3], [-45, 14, 40, 2.5]] as number[][]) { const p = mesh(new THREE.PlaneGeometry(w, d), pathM, x, 0.06, z, false, true); p.rotation.x = -Math.PI / 2; roots.add(p); }
    const pond = mesh(new THREE.CylinderGeometry(6, 6, 0.1, 24), new THREE.MeshStandardMaterial({ color: 0x2a6f97, roughness: 0.1, metalness: 0.6 }), -62, 0.08, 38, false, true); roots.add(pond);
    roots.add(mesh(new THREE.TorusGeometry(6.1, 0.2, 6, 24), M(0x8d8f94, 0.8), -62, 0.12, 38, false, true).rotateX(Math.PI / 2));
    addCol(-62, 38, 12, 12, 0.5);
    // bank
    const bench = (x: number, z: number, r: number) => { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = r; g.add(bx(1.8, 0.08, 0.5, woodM, 0, 0.46, 0), bx(1.8, 0.5, 0.06, woodM, 0, 0.78, -0.24), bx(0.08, 0.45, 0.45, blackM, -0.8, 0.22, 0, false), bx(0.08, 0.45, 0.45, blackM, 0.8, 0.22, 0, false)); roots.add(det(1, g)); addCol(x, z, Math.abs(Math.cos(r)) > 0.5 ? 1.8 : 0.6, Math.abs(Math.cos(r)) > 0.5 ? 0.6 : 1.8, 0.9); };
    bench(-16, 33, Math.PI); bench(-50, 31, 0); bench(-40, 33.2, Math.PI); bench(-30, 46, Math.PI / 2); bench(-60, 52, 0);
    // oyun alanı
    for (let i = 0; i < 2; i++) { const x = -72 + i * 3; roots.add(mesh(cylGeo(0.05, 0.05, 2.4, 6), metalM, x, 1.2, 20), mesh(cylGeo(0.05, 0.05, 2.4, 6), metalM, x, 1.2, 22.5)); roots.add(bx(0.06, 0.06, 2.5, metalM, x, 2.4, 21.25), bx(0.4, 0.05, 0.3, M(0xdc2626), x, 0.9, 21.25)); }
    const slide = bx(0.8, 0.06, 3, M(0xf59e0b, 0.5), -65, 0.9, 20); slide.rotation.x = 0.5; roots.add(slide); roots.add(bx(1, 1.8, 1, M(0x2563eb, 0.6), -65, 0.9, 18.2)); addCol(-65, 18.8, 1.2, 1.2, 1.8);
    // bisiklet rafı + bisikletler
    const rack = new THREE.Group(); rack.position.set(-22, 0, 18);
    rack.add(bx(3.2, 0.06, 0.1, metalM, 0, 0.5, 0), bx(0.06, 0.5, 0.06, metalM, -1.5, 0.25, 0), bx(0.06, 0.5, 0.06, metalM, 1.5, 0.25, 0));
    for (const x of [-1.2, -0.4, 0.4]) {
      const bk = new THREE.Group(); bk.position.set(x, 0, 0.3);
      const col = M(PAL[Math.floor(R() * PAL.length)], 0.4, 0.5);
      for (const z of [-0.5, 0.5]) { const tw = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.025, 5, 14), blackM); tw.rotation.y = Math.PI / 2; tw.position.set(0, 0.32, z); bk.add(tw); }
      const fr = bx(0.04, 0.04, 1.0, col, 0, 0.55, 0); bk.add(fr); bk.add(bx(0.04, 0.3, 0.04, col, 0, 0.65, -0.2)); bk.add(bx(0.4, 0.03, 0.04, blackM, 0, 0.9, 0.5));
      bk.rotation.y = Math.PI / 2; rack.add(bk);
    }
    roots.add(rack); addCol(-22, 18, 3.4, 0.5, 0.6);
    const rt = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.5), signMat(textTex([{ t: 'BİSİKLET PARKI', size: 62, color: '#fff' }], 512, 160, '#166534', '#fff'))); rt.position.set(-22, 1.6, 17.6); roots.add(rt);
    // simit büfesi
    const kg = new THREE.Group(); kg.position.set(-32, 0, 11.5);
    kg.add(bx(3.2, 2.4, 2, M(0xe8d9bd, 0.8), 0, 1.2, 0)); kg.add(bx(3.6, 0.15, 2.4, M(0x9a3412, 0.8), 0, 2.5, 0.1));
    kg.add(bx(3.0, 0.1, 0.6, M(0x6b4a2b, 0.7), 0, 1.05, 1.15));
    const kt = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.5), new THREE.MeshBasicMaterial({ map: textTex([{ t: 'SİMİT BÜFE', size: 70, color: '#fff' }], 512, 100, '#9a3412', '#fde68a') })); kt.position.set(0, 2.1, 1.02); kg.add(kt);
    roots.add(kg); addCol(-32, 11.5, 3.2, 2, 2.5);
    places.park = { id: 'park', name: 'Fidan Parkı', toWorld: (x, z) => new THREE.Vector3(x, 0, z), rot: 0, center: new THREE.Vector3(-45, 0, 32), w: 74, d: 52 };
    zones.park = { x: -35, z: 26, r: 34 };
    mapShops.push({ id: 'park', name: 'Fidan Parkı', x: -45, z: 32, w: 74, d: 52 });
    // ağaçlar
    for (let i = 0; i < 30; i++) { const x = -80 + R() * 70, z = 10 + R() * 46; if (Math.abs(x + 45) < 2.5 || Math.abs(z - 32) < 2.5) continue; if (Math.hypot(x + 62, z - 38) < 8 || Math.hypot(x + 68, z - 21) < 7) continue; if (z < 17 && x > -36) continue; treeSpots.push([x, z, 0.8 + R() * 0.7]); }
    // evler
    const houseCols = [0xe6d5b8, 0xd9b8a0, 0xc9d5c0]; const nums = ['10', '12', '14'];
    [-60, -40, -20].forEach((hx, i) => {
      const g = new THREE.Group(); g.position.set(hx, 0, 66);
      g.add(bx(10, 6.2, 8, M(houseCols[i], 0.9), 0, 3.1, 0));
      const r1 = bx(10.8, 0.25, 5, M(0x7c2d12, 0.8), 0, 7.0, -2.0); r1.rotation.x = 0.55; const r2 = bx(10.8, 0.25, 5, M(0x7c2d12, 0.8), 0, 7.0, 2.0); r2.rotation.x = -0.55; g.add(r1, r2);
      g.add(bx(1.3, 2.3, 0.2, M(i === 1 ? 0x1e3a8a : 0x5b3a1e, 0.6), 0, 1.15, -4.05));
      for (const [wx, wy] of [[-3.2, 1.6], [3.2, 1.6], [-3.2, 4.6], [0, 4.6], [3.2, 4.6]]) g.add(bx(1.3, 1.1, 0.12, EM(0xffd98a, 0.9), wx, wy, -4.05, false));
      const np = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.3), new THREE.MeshBasicMaterial({ map: textTex([{ t: nums[i], size: 120, color: '#111' }], 128, 80, '#f5f5f5', '#111') })); np.position.set(1.2, 2.2, -4.17); np.rotation.y = Math.PI; g.add(np);
      roots.add(g); addCol(hx, 66, 10, 8, 7);
      roots.add(bx(10, 0.7, 0.1, M(0x6b7280, 0.8), hx, 0.35, 59.6, false));
    });
    const ss = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.4), signMat(textTex([{ t: 'ÇINAR SK.', size: 90, color: '#fff' }], 512, 128, '#1e40af', '#fff'))); ss.position.set(-50, 2.5, 58); roots.add(ss); roots.add(mesh(cylGeo(0.04, 0.04, 2.6, 6), metalM, -50, 1.3, 58));
    places.ev = { id: 'ev', name: 'Çınar Sk. No:12', toWorld: (x, z) => new THREE.Vector3(x, 0, z), rot: 0, center: new THREE.Vector3(-40, 0, 62), w: 10, d: 8 };
    zones.ev = { x: -40, z: 58, r: 9 };
    mapShops.push({ id: 'ev', name: 'Çınar Sk. 12', x: -40, z: 66, w: 10, d: 8 });
  }
  places.w = { id: 'w', name: 'Dış mekân', toWorld: (x, z) => new THREE.Vector3(x, 0, z), rot: 0, center: new THREE.Vector3(0, 0, 0), w: 1, d: 1 };

  // ───────── sokak mobilyaları
  const lampSpots: [number, number][] = [];
  ROADS.forEach((c) => [-80, -40, 0, 40, 80].forEach((t) => {
    [[t, c - 7.3], [t + 20, c + 7.3]].forEach(([x, z]) => { if (Math.abs(x) < 96) lampSpots.push([x, z]); });
    [[c - 7.3, t + 20], [c + 7.3, t]].forEach(([x, z]) => { if (Math.abs(z) < 96) lampSpots.push([x, z]); });
  }));
  const lamps = lampSpots.filter(([x, z]) => !ROADS.some((r) => Math.abs(x - r) < 8 && ROADS.some((q) => Math.abs(z - q) < 8)));
  {
    const poleIM = new THREE.InstancedMesh(cylGeo(0.07, 0.09, 6.4, 6), M(0x30343a, 0.5, 0.6), lamps.length);
    const headIM = new THREE.InstancedMesh(new THREE.BoxGeometry(0.9, 0.12, 0.4), EM(0xfff0c0, 2.6), lamps.length);
    const glowIM = new THREE.InstancedMesh(new THREE.PlaneGeometry(13, 13), new THREE.MeshBasicMaterial({ map: glowT, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.38, color: 0xffd9a0 }), lamps.length);
    const mx = new THREE.Matrix4(), q = new THREE.Quaternion(), s1 = new THREE.Vector3(1, 1, 1);
    lamps.forEach(([x, z], i) => {
      mx.compose(new THREE.Vector3(x, 3.2, z), q, s1); poleIM.setMatrixAt(i, mx);
      mx.compose(new THREE.Vector3(x, 6.4, z), q, s1); headIM.setMatrixAt(i, mx);
      const qq = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0));
      mx.compose(new THREE.Vector3(x, 0.09, z), qq, s1); glowIM.setMatrixAt(i, mx);
      addCol(x, z, 0.3, 0.3, 6);
    });
    [poleIM, headIM, glowIM].forEach((o) => { o.userData.keep = true; roots.add(o); });
    poleIM.castShadow = true; glowIM.renderOrder = 3; glowObjs.push(glowIM);
  }
  // işaretler
  const signPost = (x: number, z: number, tex: THREE.Texture, rot = 0, w = 0.8, h = 0.8) => {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rot;
    g.add(mesh(cylGeo(0.04, 0.04, 2.6, 6), metalM, 0, 1.3, 0));
    const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), signMat(tex)); p.position.set(0, 2.5, 0.06); g.add(p);
    const b = new THREE.Mesh(new THREE.PlaneGeometry(w, h), signMat(tex)); b.position.set(0, 2.5, -0.06); b.rotation.y = Math.PI; g.add(b);
    p.userData.keep = true; b.userData.keep = true;
    roots.add(g); addCol(x, z, 0.2, 0.2, 2.6);
  };
  const stopTex = textTex([{ t: 'DUR', size: 120, color: '#fff' }], 256, 256, '#c1121f', '#fff');
  const p30 = textTex([{ t: '30', size: 150, color: '#111' }], 256, 256, '#fff', '#c1121f');
  const parkTex = textTex([{ t: 'P', size: 190, color: '#fff' }], 256, 256, '#1d4ed8', '#fff');
  const gulTex = textTex([{ t: 'GÜL SK.', size: 70, color: '#fff' }], 256, 128, '#1e40af', '#fff');
  const fidTex = textTex([{ t: 'FİDAN CD.', size: 62, color: '#fff' }], 256, 128, '#1e40af', '#fff');
  [[7.5, -7.5, 0], [-7.5, 7.5, Math.PI], [7.5, 7.5, Math.PI / 2], [-7.5, -7.5, -Math.PI / 2], [97, -7.5, 0], [-83, 7.5, Math.PI]].forEach(([x, z, r]) => signPost(x, z, stopTex, r));
  signPost(25, -7.5, p30, 0); signPost(-25, 7.5, p30, Math.PI); signPost(47, 33, parkTex, 0); signPost(52, 34.5, parkTex, 0);
  signPost(8, -8, gulTex, 0, 1.3, 0.6); signPost(-8, 8, fidTex, Math.PI, 1.3, 0.6);

  // çöp kovaları, koniler, çalılar (detay seviyeleri)
  for (let i = 0; i < 26; i++) {
    const r = R(); const x = (R() < 0.5 ? -1 : 1) * (10 + R() * 70), z = (R() < 0.5 ? -1 : 1) * (8.5 + R() * 2);
    const inShop = Math.abs(z) < 12 && ((z < 0 && x > 6) || (z > 0 && x > 6 && x < 50));
    if (inShop && Math.abs(z) < 12 && Math.abs(z) > 10.5) continue;
    const g = new THREE.Group(); g.position.set(x, 0, r < 0.5 ? z : (R() < 0.5 ? -1 : 1) * 8.5);
    if (r < 0.35) { g.add(mesh(cylGeo(0.28, 0.24, 0.8, 8), M(0x2f4f3f, 0.6), 0, 0.4, 0)); det(1, g); }
    else if (r < 0.7) { g.add(mesh(sphGeo(0.7, 7), M(0x2f7d32, 0.95), 0, 0.5, 0)); det(2, g); }
    else { g.add(mesh(new THREE.ConeGeometry(0.2, 0.6, 8), M(0xf97316, 0.6), 0, 0.3, 0)); det(3, g); }
    roots.add(g);
  }
  // ağaçlar (yol kenarı) + instanced
  for (let i = 0; i < 26; i++) { const side = R() < 0.5 ? -1 : 1; const line = ROADS[Math.floor(R() * 3)]; const t = -80 + R() * 160; if (R() < 0.5) treeSpots.push([t, line + side * 9.3, 0.7 + R() * 0.4]); else treeSpots.push([line + side * 9.3, t, 0.7 + R() * 0.4]); }
  const valid = treeSpots.filter(([x, z]) => !(Math.abs(z + 10) < 1 && x > 7 && x < 84) && !(Math.abs(z - 10) < 1 && x > 7 && x < 50));
  {
    const trunk = new THREE.InstancedMesh(cylGeo(0.14, 0.2, 2.6, 6), M(0x5b3a1e, 1), valid.length);
    const leaf = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1.5, 1), M(0x2f7d32, 0.95), valid.length);
    const mx = new THREE.Matrix4(), q = new THREE.Quaternion();
    valid.forEach(([x, z, s], i) => {
      mx.compose(new THREE.Vector3(x, 1.3 * s, z), q, new THREE.Vector3(s, s, s)); trunk.setMatrixAt(i, mx);
      mx.compose(new THREE.Vector3(x, 3.4 * s, z), q, new THREE.Vector3(s, s * 0.9, s)); leaf.setMatrixAt(i, mx);
      addCol(x, z, 0.5, 0.5, 4);
    });
    [trunk, leaf].forEach((o) => { o.castShadow = true; o.receiveShadow = true; o.userData.keep = true; roots.add(o); });
  }

  function glowObjsFinal() { return glowObjs; }
  void rr; void cylGeo;
  mergeStatic(roots);
  return { colliders, places, zones, stations, detail, caseObjs, lightSpots, glow: glowObjsFinal(), roots, staticCars, pedRings, mapShops };
}

function mergeStatic(root: THREE.Object3D) {
  root.updateMatrixWorld(true);
  const buckets = new Map<string, { mat: THREE.Material; cast: boolean; recv: boolean; geos: THREE.BufferGeometry[]; meshes: THREE.Mesh[] }>();
  const box = new THREE.Box3(), c = new THREE.Vector3();
  root.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh || (m as unknown as THREE.InstancedMesh).isInstancedMesh || Array.isArray(m.material)) return;
    const mat = m.material as THREE.Material;
    if (mat.transparent) return;
    for (let p: THREE.Object3D | null = m; p; p = p.parent) if (p.userData.keep) return;
    const g = m.geometry.clone();
    g.applyMatrix4(m.matrixWorld);
    box.setFromObject(m); box.getCenter(c);
    const key = `${mat.uuid}|${m.castShadow ? 1 : 0}${m.receiveShadow ? 1 : 0}|${Math.floor(c.x / 45)}|${Math.floor(c.z / 45)}|${g.index ? 1 : 0}`;
    let b = buckets.get(key);
    if (!b) { b = { mat, cast: m.castShadow, recv: m.receiveShadow, geos: [], meshes: [] }; buckets.set(key, b); }
    b.geos.push(g); b.meshes.push(m);
  });
  buckets.forEach((b) => {
    let merged: THREE.BufferGeometry | null = null;
    try {
      b.geos.forEach((g) => { for (const n of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(n)) g.deleteAttribute(n); });
      merged = mergeGeometries(b.geos, false);
    } catch { merged = null; }
    if (!merged) return;
    b.meshes.forEach((m) => m.parent?.remove(m));
    const mm = new THREE.Mesh(merged, b.mat);
    mm.castShadow = b.cast; mm.receiveShadow = b.recv;
    root.add(mm);
  });
}
