import * as THREE from 'three';
import type { Look } from '../types';
import { HAIRC, SKIN } from '../data/dsl';
import { M, EM, bx, sphGeo, mesh, cylGeo, textTex, lerp } from './util';

export type Pose = 'idle' | 'walk' | 'run' | 'sit' | 'sitp' | 'talk' | 'point' | 'inspect' | 'handsup' | 'camera';

let backTex: THREE.Texture | null = null;
let chestTex: THREE.Texture | null = null;

export class Human {
  root = new THREE.Group();
  body = new THREE.Group();
  head = new THREE.Group();
  armL = new THREE.Group();
  armR = new THREE.Group();
  legL = new THREE.Group();
  legR = new THREE.Group();
  pose: Pose = 'idle';
  speed = 0;
  phase = Math.random() * 6;
  t = Math.random() * 10;
  cur = { aL: 0, aR: 0, lL: 0, lR: 0, by: 0, hx: 0, zL: 0, zR: 0 };

  constructor(public look: Look) {
    const L = look;
    const skin = SKIN[L.skin ?? 1] ?? SKIN[1];
    const uni = !!L.uniform;
    const topC = uni ? 0x1b2a49 : (L.top ?? 0x3b82f6);
    const botC = uni ? 0x0f1830 : (L.bot ?? 0x222222);
    const fem = !!L.female;
    const sw = fem ? 0.37 : 0.43;
    const topM = M(topC, 0.8);
    const skinM = M(skin, 0.7);
    const { body, head } = this;
    this.root.add(body);

    // bacaklar
    for (const [leg, sx] of [[this.legL, 0.1], [this.legR, -0.1]] as [THREE.Group, number][]) {
      leg.position.set(sx, 0.92, 0);
      leg.add(bx(0.15, 0.84, 0.17, M(botC, 0.9), 0, -0.42, 0));
      leg.add(bx(0.16, 0.09, 0.29, M(L.shoes ?? (uni ? 0x0a0a0a : 0x1f1f1f), 0.6), 0, -0.88, 0.05));
      body.add(leg);
    }
    // gövde
    const torso = bx(sw, 0.56, 0.24, topM, 0, 1.2, 0);
    body.add(torso);
    body.add(bx(sw + 0.01, 0.1, 0.25, M(botC, 0.9), 0, 0.93, 0)); // kemer/pantolon üstü
    if (uni) {
      body.add(bx(sw + 0.02, 0.04, 0.26, M(0x111111, 0.5), 0, 0.96, 0)); // kemer
      body.add(bx(0.05, 0.05, 0.05, M(0xc8a24a, 0.3, 0.8), 0, 0.96, 0.135)); // toka
      const fl = mesh(cylGeo(0.022, 0.022, 0.2, 8), M(0x222222, 0.4, 0.5), sw / 2 + 0.03, 0.9, 0.0);
      body.add(fl); // el feneri
      body.add(bx(0.01, 0.05, 0.05, M(0xc8a24a), 0, 0, 0)); // placeholder küçük parça
      // rozet
      const badge = mesh(cylGeo(0.035, 0.035, 0.01, 6), M(0xe0b84c, 0.25, 0.9), 0.09, 1.34, 0.125);
      badge.rotation.x = Math.PI / 2;
      body.add(badge);
      // not defteri cebi
      body.add(bx(0.09, 0.11, 0.015, M(0x7f1d1d, 0.7), -0.1, 1.28, 0.125));
      // omuz telsizi + anten
      body.add(bx(0.06, 0.1, 0.05, M(0x111111, 0.4), sw / 2 - 0.02, 1.38, 0.1));
      body.add(mesh(cylGeo(0.006, 0.006, 0.12, 5), M(0x111111), sw / 2 - 0.02, 1.5, 0.1));
      // omuz apoletleri
      body.add(bx(0.09, 0.015, 0.16, M(0xc8a24a, 0.4, 0.7), sw / 2 - 0.02, 1.5, 0));
      body.add(bx(0.09, 0.015, 0.16, M(0xc8a24a, 0.4, 0.7), -sw / 2 + 0.02, 1.5, 0));
      if (!backTex) {
        backTex = textTex([{ t: 'POLİS', size: 78, color: '#f5f5f5' }], 256, 96);
        chestTex = textTex([{ t: 'POLİS', size: 62, color: '#ffffff' }], 256, 80);
      }
      const back = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.13), new THREE.MeshBasicMaterial({ map: backTex, transparent: true }));
      back.position.set(0, 1.28, -0.126); back.rotation.y = Math.PI;
      body.add(back);
      const chest = new THREE.Mesh(new THREE.PlaneGeometry(0.15, 0.047), new THREE.MeshBasicMaterial({ map: chestTex, transparent: true }));
      chest.position.set(-0.1, 1.38, 0.126);
      body.add(chest);
    }
    if (L.vest) {
      body.add(bx(sw + 0.03, 0.5, 0.27, M(0xf97316, 0.7), 0, 1.2, 0));
      body.add(bx(sw + 0.04, 0.04, 0.28, M(0xe5e7eb, 0.4), 0, 1.15, 0));
    }
    if (L.bag) {
      body.add(bx(0.32, 0.42, 0.14, M(0x6b7280, 0.9), 0, 1.22, -0.2));
      body.add(bx(0.04, 0.5, 0.03, M(0x4b5563), 0.12, 1.28, 0.0));
      body.add(bx(0.04, 0.5, 0.03, M(0x4b5563), -0.12, 1.28, 0.0));
      if (L.strap) body.add(bx(0.045, 0.2, 0.034, M(0xdc2626, 0.5), 0.12, 1.3, 0.001));
    }
    // kollar
    for (const [arm, sx] of [[this.armL, sw / 2 + 0.05], [this.armR, -sw / 2 - 0.05]] as [THREE.Group, number][]) {
      arm.position.set(sx, 1.46, 0);
      arm.add(bx(0.1, 0.34, 0.1, topM, 0, -0.17, 0));
      arm.add(bx(0.085, 0.26, 0.085, skinM, 0, -0.44, 0));
      arm.add(mesh(sphGeo(0.05, 8), skinM, 0, -0.6, 0));
      body.add(arm);
    }
    // boyun + kafa
    body.add(mesh(cylGeo(0.05, 0.055, 0.09, 8), skinM, 0, 1.51, 0));
    head.position.set(0, 1.63, 0);
    const skull = mesh(sphGeo(0.115, 14), skinM, 0, 0, 0);
    skull.scale.set(0.95, 1.15, 1);
    head.add(skull);
    head.add(mesh(sphGeo(0.014, 6), M(0x111111), 0.04, 0.02, 0.105, false));
    head.add(mesh(sphGeo(0.014, 6), M(0x111111), -0.04, 0.02, 0.105, false));
    head.add(bx(0.02, 0.025, 0.02, skinM, 0, -0.01, 0.118, false)); // burun
    const hc = HAIRC[L.hc ?? 0] ?? HAIRC[0];
    const hm = M(L.old ? 0xb0b0b0 : hc, 0.9);
    const hair = L.hair ?? 'kısa';
    if (hair !== 'yok' && !L.cap) {
      if (hair === 'dazlak') {
        const h = mesh(sphGeo(0.118, 12), M(skin, 0.9), 0, 0.02, -0.005, false);
        h.scale.set(0.95, 1.1, 1);
        head.add(h);
      } else {
        const h = mesh(sphGeo(0.122, 12), hm, 0, 0.035, -0.01, false);
        h.scale.set(0.97, 1.02, 1.02);
        head.add(h);
        if (hair === 'uzun') head.add(bx(0.24, 0.36, 0.08, hm, 0, -0.12, -0.09, false));
        if (hair === 'topuz') head.add(mesh(sphGeo(0.06, 8), hm, 0, 0.15, -0.07, false));
        if (hair === 'kıvırcık') for (let i = 0; i < 8; i++) head.add(mesh(sphGeo(0.05, 6), hm, Math.cos(i) * 0.1, 0.1 + Math.sin(i * 2) * 0.03, Math.sin(i) * 0.1, false));
      }
    } else if (hair === 'uzun' && L.cap) head.add(bx(0.22, 0.3, 0.07, hm, 0, -0.1, -0.1, false));
    if (L.cap || uni && L.cap) {
      const cm = M(uni ? 0x1b2a49 : 0x374151, 0.8);
      const dome = mesh(sphGeo(0.125, 12), cm, 0, 0.045, 0, false);
      dome.scale.set(1, 0.75, 1.05);
      head.add(dome);
      head.add(bx(0.17, 0.012, 0.12, cm, 0, 0.03, 0.14, false));
    }
    if (L.glasses) {
      const gm = M(0x111111, 0.3);
      head.add(bx(0.07, 0.04, 0.008, gm, 0.045, 0.025, 0.115, false));
      head.add(bx(0.07, 0.04, 0.008, gm, -0.045, 0.025, 0.115, false));
      head.add(bx(0.04, 0.008, 0.008, gm, 0, 0.035, 0.115, false));
    }
    if (L.beard) head.add(bx(0.17, 0.07, 0.07, hm, 0, -0.075, 0.07, false));
    body.add(head);
    if (L.kid) this.root.scale.setScalar(0.78);
    else if (fem) this.root.scale.setScalar(0.96);
    this.root.traverse((o) => { if ((o as THREE.Mesh).isMesh) { o.castShadow = true; } });
  }

  update(dt: number) {
    this.t += dt;
    const c = this.cur;
    const k = Math.min(1, dt * 12);
    let aL = 0, aR = 0, lL = 0, lR = 0, by = 0, hx = 0, zL = 0, zR = 0;
    const br = Math.sin(this.t * 1.8) * 0.02;
    switch (this.pose) {
      case 'walk': case 'run': {
        const run = this.pose === 'run';
        this.phase += dt * (run ? 11 : 7.5) * Math.min(1.3, 0.4 + this.speed * 0.25);
        const sw = Math.sin(this.phase) * (run ? 1.0 : 0.6);
        lL = sw; lR = -sw; aL = -sw * 0.8; aR = sw * 0.8;
        if (run) { aL -= 0.5; aR -= 0.5; }
        by = Math.abs(Math.cos(this.phase)) * (run ? 0.05 : 0.025);
        break;
      }
      case 'sit': lL = lR = -1.45; aL = aR = -1.05; by = -0.42; break;
      case 'sitp': lL = lR = -1.45; aL = -0.4; aR = -0.4; by = -0.42; break;
      case 'talk':
        aR = -0.9 + Math.sin(this.t * 5) * 0.45; aL = -0.35 + Math.sin(this.t * 3.1) * 0.25; hx = Math.sin(this.t * 4) * 0.06; break;
      case 'point': aR = -1.5; aL = 0.05; hx = 0.05; break;
      case 'inspect': aL = aR = -0.95; hx = 0.4; break;
      case 'camera': aL = aR = -1.2; hx = 0.1; break;
      case 'handsup': aL = aR = -2.9; zL = 0.35; zR = -0.35; break;
      default: aL = br * 3; aR = -br * 3; by = br * 0.3;
    }
    c.aL += (aL - c.aL) * k; c.aR += (aR - c.aR) * k; c.lL += (lL - c.lL) * k; c.lR += (lR - c.lR) * k;
    c.by += (by - c.by) * k; c.hx += (hx - c.hx) * k; c.zL += (zL - c.zL) * k; c.zR += (zR - c.zR) * k;
    this.armL.rotation.set(c.aL, 0, c.zL);
    this.armR.rotation.set(c.aR, 0, c.zR);
    this.legL.rotation.x = c.lL;
    this.legR.rotation.x = c.lR;
    this.body.position.y = c.by;
    this.head.rotation.x = c.hx;
    void lerp;
  }
}

export function lookFromOpt(o: { hair: string; skin: number; glasses: boolean; beard: boolean; cap: boolean; female: boolean }, uniform: boolean, hc = 0): Look {
  return { female: o.female, hair: o.hair, hc, skin: o.skin, glasses: o.glasses, beard: o.beard && !o.female, cap: o.cap, uniform, shoes: 0x0a0a0a };
}

export function evidenceMarker(): THREE.Group {
  const g = new THREE.Group();
  const yellow = EM(0xffd21f, 0.9);
  const tent = mesh(cylGeo(0.0, 0.17, 0.32, 4), yellow, 0, 0.16, 0, false, false);
  tent.rotation.y = Math.PI / 4;
  g.add(tent);
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.28, 0.36, 24), new THREE.MeshBasicMaterial({ color: 0xffd21f, transparent: true, opacity: 0.75, side: THREE.DoubleSide, depthWrite: false }));
  ring.rotation.x = -Math.PI / 2; ring.position.y = 0.03; ring.name = 'ring';
  g.add(ring);
  const dia = mesh(new THREE.OctahedronGeometry(0.1), EM(0xfff08a, 1.4), 0, 0.85, 0, false, false);
  dia.name = 'dia';
  g.add(dia);
  return g;
}
