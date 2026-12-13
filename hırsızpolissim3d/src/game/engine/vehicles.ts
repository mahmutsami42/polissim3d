import * as THREE from 'three';
import { M, bx, mesh, cylGeo, textTex, glassMat } from './util';
import { Human } from './characters';

export interface CarRig {
  group: THREE.Group;
  spin: THREE.Group[];
  steer: THREE.Group[];
  door: THREE.Group;
  red: THREE.MeshStandardMaterial;
  blue: THREE.MeshStandardMaterial;
  head: THREE.MeshStandardMaterial;
  brake: THREE.MeshStandardMaterial;
  redL?: THREE.PointLight;
  blueL?: THREE.PointLight;
  spot?: THREE.SpotLight;
  driver?: Human;
  passenger?: Human;
  len: number;
  wid: number;
  police: boolean;
  setLights(on: boolean, t: number, flash: boolean): void;
  setBrake(on: boolean): void;
}

let polTex: THREE.Texture | null = null;

export function makeCar(o: { color: number; police?: boolean; kind?: 'sedan' | 'hatch' | 'van'; dmg?: boolean }): CarRig {
  const g = new THREE.Group();
  const kind = o.kind || 'sedan';
  const police = !!o.police;
  const L = kind === 'hatch' ? 4.1 : kind === 'van' ? 4.9 : 4.55;
  const W = 1.85;
  const cabH = kind === 'van' ? 0.95 : 0.5;
  const bodyM = M(police ? 0xf3f5f8 : o.color, 0.35, 0.35);
  const trim = M(0x15171c, 0.6, 0.2);
  const navy = M(0x14284b, 0.4, 0.3);
  const glass = glassMat(0x16222e, 0.62);

  g.add(bx(W, 0.5, L, bodyM, 0, 0.6, 0));
  g.add(bx(W - 0.1, 0.1, L - 0.4, bodyM, 0, 0.9, 0));
  g.add(bx(W + 0.04, 0.16, L + 0.08, trim, 0, 0.38, 0, false));
  // kabin
  const cabZ = kind === 'hatch' ? -0.2 : kind === 'van' ? 0.0 : -0.3;
  const cabL = kind === 'hatch' ? 2.7 : kind === 'van' ? 3.8 : 2.1;
  const cabY = 0.95 + cabH / 2;
  g.add(bx(W - 0.22, 0.07, cabL, bodyM, 0, 0.95 + cabH + 0.03, cabZ));
  g.add(bx(W - 0.24, cabH, cabL - 0.1, glass, 0, cabY, cabZ, false));
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const p = bx(0.08, cabH + 0.04, 0.08, bodyM, sx * (W / 2 - 0.12), cabY, cabZ + sz * (cabL / 2 - 0.04));
    p.rotation.x = sz * 0.2;
    g.add(p);
  }
  // iç mekân
  g.add(bx(1.55, 0.25, 0.4, M(0x1d1d20, 0.8), 0, 0.98, cabZ + cabL / 2 - 0.1));
  for (const sx of [0.42, -0.42]) {
    g.add(bx(0.45, 0.1, 0.5, M(0x26262b, 0.9), sx, 0.62, -0.15));
    g.add(bx(0.45, 0.6, 0.1, M(0x26262b, 0.9), sx, 0.95, -0.42));
  }
  if (kind !== 'van') g.add(bx(1.4, 0.1, 0.5, M(0x26262b, 0.9), 0, 0.62, -1.05));
  const sw = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.02, 6, 14), M(0x111111));
  sw.position.set(0.42, 1.0, 0.45); sw.rotation.x = -1.1;
  g.add(sw);
  // tekerlekler
  const spin: THREE.Group[] = [], steer: THREE.Group[] = [];
  const wz = L / 2 - 0.85;
  for (const sx of [-1, 1]) for (const sz of [1, -1]) {
    const piv = new THREE.Group();
    piv.position.set(sx * (W / 2 - 0.05), 0.34, sz * wz);
    const sp = new THREE.Group();
    const wheel = mesh(cylGeo(0.34, 0.34, 0.24, 14), M(0x0e0e10, 0.9), 0, 0, 0);
    wheel.rotation.z = Math.PI / 2;
    const rim = mesh(cylGeo(0.2, 0.2, 0.26, 10), M(0xb8bcc4, 0.3, 0.9), 0, 0, 0);
    rim.rotation.z = Math.PI / 2;
    sp.add(wheel, rim);
    piv.add(sp);
    g.add(piv);
    spin.push(sp);
    if (sz > 0) steer.push(piv);
  }
  // farlar ve stoplar
  const head = new THREE.MeshStandardMaterial({ color: 0x222222, emissive: 0xfff2c4, emissiveIntensity: 0.9 });
  const brake = new THREE.MeshStandardMaterial({ color: 0x330000, emissive: 0xff1111, emissiveIntensity: 0.5 });
  for (const sx of [-1, 1]) {
    g.add(bx(0.4, 0.14, 0.06, head, sx * 0.65, 0.75, L / 2 + 0.01, false));
    g.add(bx(0.4, 0.12, 0.06, brake, sx * 0.65, 0.78, -L / 2 - 0.01, false));
  }
  g.add(bx(W - 0.1, 0.18, 0.1, trim, 0, 0.45, L / 2 + 0.05, false));
  g.add(bx(W - 0.1, 0.18, 0.1, trim, 0, 0.45, -L / 2 - 0.05, false));
  g.add(bx(0.5, 0.12, 0.02, M(0xf5f5f5, 0.5), 0, 0.5, -L / 2 - 0.11, false)); // plaka zemini
  g.add(bx(0.5, 0.12, 0.02, M(0xf5f5f5, 0.5), 0, 0.48, L / 2 + 0.11, false));

  const red = new THREE.MeshStandardMaterial({ color: 0x300000, emissive: 0xff1010, emissiveIntensity: 0.15 });
  const blue = new THREE.MeshStandardMaterial({ color: 0x000030, emissive: 0x1030ff, emissiveIntensity: 0.15 });
  const door = new THREE.Group();
  door.position.set(W / 2 + 0.01, 0.62, cabZ + 0.65);
  let redL: THREE.PointLight | undefined, blueL: THREE.PointLight | undefined, spot: THREE.SpotLight | undefined;
  if (police) {
    if (!polTex) polTex = textTex([{ t: 'POLİS', size: 120, color: '#ffffff' }], 512, 200);
    // lacivert yan şerit + kapı
    g.add(bx(W + 0.03, 0.2, L * 0.62, navy, 0, 0.55, -0.1, false));
    g.add(bx(W + 0.03, 0.08, L * 0.8, M(0x2563eb, 0.4), 0, 0.75, -0.1, false));
    door.add(bx(0.04, 0.55, 1.0, navy, 0, 0.12, -0.5, false));
    const dec = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.36), new THREE.MeshBasicMaterial({ map: polTex, transparent: true }));
    dec.position.set(0.03, 0.12, -0.5); dec.rotation.y = Math.PI / 2;
    door.add(dec);
    const dec2 = dec.clone();
    dec2.position.set(-W / 2 - 0.0, 0.0, 0); dec2.rotation.y = -Math.PI / 2;
    dec2.position.set(-(W / 2) - 0.0 + 0.0, 0.72, cabZ + 0.15);
    dec2.position.set(-W / 2 - 0.03, 0.72, -0.15);
    g.add(dec2);
    const hood = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.5), new THREE.MeshBasicMaterial({ map: polTex, transparent: true }));
    hood.rotation.x = -Math.PI / 2; hood.position.set(0, 0.96, L / 2 - 0.85);
    g.add(hood);
    const trunk = hood.clone();
    trunk.position.set(0, 0.96, -L / 2 + 0.55);
    g.add(trunk);
    // çakar
    g.add(bx(1.2, 0.06, 0.34, M(0x0a0a0a), 0, 1.5 + cabH - 0.02, cabZ));
    g.add(bx(0.5, 0.1, 0.3, red, -0.3, 1.58 + cabH - 0.02, cabZ, false));
    g.add(bx(0.5, 0.1, 0.3, blue, 0.3, 1.58 + cabH - 0.02, cabZ, false));
    g.add(bx(1.0, 0.025, 0.1, M(0xdddddd, 0.4), 0, 1.545 + cabH - 0.02, cabZ + 0.2, false));
    redL = new THREE.PointLight(0xff2a2a, 0, 14, 2);
    blueL = new THREE.PointLight(0x2a50ff, 0, 14, 2);
    redL.position.set(-0.5, 2.3, cabZ); blueL.position.set(0.5, 2.3, cabZ);
    g.add(redL, blueL);
    spot = new THREE.SpotLight(0xfff4d6, 0, 55, 0.5, 0.5, 1.5);
    spot.position.set(0, 0.85, L / 2 - 0.1);
    spot.target.position.set(0, 0, L / 2 + 18);
    g.add(spot, spot.target);
  } else {
    door.add(bx(0.04, 0.5, 1.0, bodyM, 0, 0.1, -0.5, false));
  }
  if (o.dmg) g.add(bx(0.5, 0.2, 0.05, M(0x777c84, 0.5), 0.5, 0.65, L / 2 + 0.04, false));
  g.add(door);
  g.traverse((m) => { if ((m as THREE.Mesh).isMesh) { m.castShadow = true; } });

  const rig: CarRig = {
    group: g, spin, steer, door, red, blue, head, brake, redL, blueL, spot, len: L, wid: W, police,
    setLights(on, t, flash) {
      if (!police) return;
      if (!on) { red.emissiveIntensity = 0.15; blue.emissiveIntensity = 0.15; if (redL) redL.intensity = 0; if (blueL) blueL.intensity = 0; return; }
      const ph = flash ? (Math.floor(t * 5) % 2 === 0) : true;
      const a = flash ? (ph ? 3.2 : 0.2) : 1.4;
      const b = flash ? (ph ? 0.2 : 3.2) : 1.4;
      red.emissiveIntensity = a; blue.emissiveIntensity = b;
      if (redL) redL.intensity = a * 14;
      if (blueL) blueL.intensity = b * 14;
    },
    setBrake(on) { brake.emissiveIntensity = on ? 2.2 : 0.5; },
  };
  return rig;
}

export function seatOccupants(rig: CarRig, driver: Human, passenger: Human) {
  for (const [h, x] of [[driver, 0.42], [passenger, -0.42]] as [Human, number][]) {
    h.root.position.set(x, 0.12, -0.15);
    h.root.rotation.y = 0;
    rig.group.add(h.root);
  }
  driver.pose = 'sit';
  passenger.pose = 'sitp';
  rig.driver = driver;
  rig.passenger = passenger;
}
