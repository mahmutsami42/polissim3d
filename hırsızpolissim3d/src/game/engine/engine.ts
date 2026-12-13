import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { settingsStore, type Settings } from '../settings';
import { G, U, gs, cstate, curCase, activeStep, notify, subtitle, openModal, visit, addHit, setPos, tickClock, saveNow, fmtClock, setSideActive, useHint as askHint } from '../store';
import { CASES, EV, NPCS, SIDE_CALLS } from '../cases';
import type { NpcDef } from '../types';
import { buildWorld, ROADS, STATION, HOUSE, type World } from './world';
import { Human, lookFromOpt, evidenceMarker } from './characters';
import { makeCar, seatOccupants, type CarRig } from './vehicles';
import { GameAudio } from './audio';
import { R, clamp, lerp, angDiff, mulberry } from './util';

export const bus: { suspect?: (p: 'door' | 'handsup') => void; summon?: () => void } = {};
export const mapInfo = { shops: [] as World['mapShops'] };

export const CHIEF: NpcDef = {
  id: 'chief', name: 'Komiser Aydın Karaca', role: 'Amir', place: 'station', x: STATION.chief.x, z: STATION.chief.z, from: 1,
  look: { uniform: true, hair: 'kısa', hc: 3, skin: 1, old: true, glasses: true },
  greeting: '', topics: [],
};
const EXTRA_NPCS: NpcDef[] = [
  {
    id: 'resepsiyon', name: 'Memur Gökhan Ersoy', role: 'Resepsiyon', place: 'station', x: -70, z: -20.6, from: 1,
    look: { uniform: true, hair: 'kısa', hc: 0, skin: 1 }, greeting: 'Hoş geldin! Amirimiz sizi bekliyor.',
    topics: [
      { id: 'yer', label: 'Amir odası, delil odası ve diğer odalar nerede?', reply: 'Arkadaki koridora geç: soldan sağa Amir Odası, Brifing Odası, Sorgu Odası ve Delil Odası. Garaj sağ tarafta.' },
      { id: 'arac', label: 'Devriye aracı nerede?', reply: 'Garajda, sağ taraftaki geniş kapıdan girip arabaya binebilirsin. E tuşuyla araca bin, F ile siren, G ile çakar.' },
    ],
  },
];
const ALL_NPCS: NpcDef[] = [CHIEF, ...EXTRA_NPCS, ...NPCS, ...SIDE_CALLS.map((s) => s.npc)];

const RADIO = [
  'Telsiz: Merkez, tüm ekiplere; Fidan Caddesi\'nde trafik normal seyrediyor.',
  'Telsiz: Gül Sokak\'ta bir esnaf, vitrin ışıklarının yandığını bildirdi; tehlike yok.',
  'Telsiz: 34 numaralı ekip, görev değişikliği: parkta devriye devam.',
  'Telsiz: Merkez, hava durumu: akşam saatlerinde hafif rüzgâr bekleniyor.',
  'Telsiz: Kırtasiye bölgesinde yaya yoğunluğu var, dikkatli sürün.',
];

interface Inter { id: string; pos: THREE.Vector3; r: number; prompt: string; act: () => void }
interface NpcInst { def: NpcDef; h: Human; pos: THREE.Vector3; base: number; heading: number; gest: number }
interface Ped { h: Human; ring: number; s: number; dir: number; sp: number; lane: number; ox: number; oz: number; wait: number }
interface Tcar { rig: CarRig; x: number; z: number; h: number; dx: number; dz: number; ni: number; nj: number; speed: number; cruise: number; lat: number; bez: null | { p0: THREE.Vector2; p1: THREE.Vector2; p2: THREE.Vector2; t: number; len: number; dx: number; dz: number; ni: number; nj: number }; stuck: number; ignore: number; px: number; pz: number }

const DIRS: [number, number][] = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const right = (dx: number, dz: number): [number, number] => [-dz, dx];

export class Engine {
  el: HTMLElement;
  renderer!: THREE.WebGLRenderer;
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(70, 1, 0.1, 300);
  composer: EffectComposer | null = null;
  bloom: UnrealBloomPass | null = null;
  world: World;
  audio = new GameAudio();
  S: Settings = settingsStore.get();
  sun = new THREE.DirectionalLight(0xffffff, 1);
  hemi = new THREE.HemisphereLight(0xffffff, 0x222222, 1);
  pool: THREE.PointLight[] = [];
  envTex: THREE.Texture | null = null;
  state: 'menu' | 'play' = 'menu';
  keys = new Set<string>();
  locked = false;
  dragLook = false;
  mouseDown = false;
  raf = 0;
  last = 0;
  t = 0;
  // oyuncu
  me!: Human; partner!: Human;
  pos = new THREE.Vector3(); yaw = 0; pitch = 0; vy = 0; vel = new THREE.Vector2(); heading = 0;
  fp = true; mode: 'foot' | 'car' = 'foot'; camMode = 0; stepT = 0; actT = 0; actPose: 'inspect' | 'camera' | 'point' = 'inspect';
  ppos = new THREE.Vector3(); pheading = 0;
  car!: CarRig; cx = 0; cz = 0; ch = 0; cspeed = 0; csteer = 0; doorOpen = 0; doorHold = 0; siren = false; lights = false; camH = 0; orbit = 0; orbitP = 0; orbitT = 0; hitCd = 0; pedCd = 0; throttle = 0;
  // dünya varlıkları
  npcs: NpcInst[] = []; peds: Ped[] = []; traffic: Tcar[] = []; markers = new Map<string, { g: THREE.Group; x: number; z: number }>();
  beacon!: THREE.Group;
  backup: THREE.Group | null = null; backupMade = false; suspect: Human | null = null;
  target: THREE.Vector3 | null = null; route: [number, number][] = []; routeT = 0;
  hudT = 0; saveT = 0; radioT = 40; sideT = 70; fpsAcc = 0; fpsN = 0; lowFpsT = 0; clockAcc = 0;
  prompt = ''; curInter: Inter | null = null; sirenSubT = 0;
  inside = ''; dialogNpc: string | null = null;
  unsubs: (() => void)[] = [];
  menuT = 0;
  rnd = mulberry(99);
  ro?: ResizeObserver;

  constructor(el: HTMLElement) {
    this.el = el;
    this.createRenderer();
    this.scene.add(this.sun, this.sun.target, this.hemi);
    this.world = buildWorld(this.scene);
    mapInfo.shops = this.world.mapShops;
    for (let i = 0; i < 8; i++) { const l = new THREE.PointLight(0xffd9a0, 0, 15, 1.6); this.scene.add(l); this.pool.push(l); }
    // araç
    this.car = makeCar({ color: 0xffffff, police: true });
    this.scene.add(this.car.group);
    this.cx = STATION.car.x; this.cz = STATION.car.z; this.ch = 0;
    this.placeCar();
    // işaret ve sinyal
    this.beacon = new THREE.Group();
    const bm = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 60, 12, 1, true), new THREE.MeshBasicMaterial({ color: 0x22d3ee, transparent: true, opacity: 0.22, depthWrite: false, side: THREE.DoubleSide, fog: false }));
    bm.position.y = 30; this.beacon.add(bm);
    const br = new THREE.Mesh(new THREE.RingGeometry(0.7, 1.0, 24), new THREE.MeshBasicMaterial({ color: 0x22d3ee, transparent: true, opacity: 0.7, side: THREE.DoubleSide, depthWrite: false }));
    br.rotation.x = -Math.PI / 2; br.position.y = 0.1; this.beacon.add(br);
    this.beacon.visible = false;
    this.scene.add(this.beacon);
    this.buildNpcs();
    this.buildMarkers();
    this.me = new Human({ uniform: true });
    this.partner = new Human({ uniform: true });
    this.initAmbient();
    this.applyDaytime();
    this.applyGraphics(true);
    this.bind();
    const rs = () => this.resize();
    this.ro = new ResizeObserver(rs); this.ro.observe(el);
    this.unsubs.push(settingsStore.sub(() => this.onSettings()));
    this.unsubs.push(G.sub(() => this.syncState()));
    bus.summon = () => this.summonCar();
    bus.suspect = (p) => this.showSuspect(p);
    this.last = performance.now();
    this.loop = this.loop.bind(this);
    this.raf = requestAnimationFrame(this.loop);
  }

  // ───────────────────────── renderer
  createRenderer() {
    const r = new THREE.WebGLRenderer({ antialias: this.S.aa, powerPreference: 'high-performance' });
    r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.05;
    r.domElement.style.cssText = 'display:block;width:100%;height:100%';
    this.el.appendChild(r.domElement);
    this.renderer = r;
  }
  onSettings() {
    const n = settingsStore.get();
    const old = this.S;
    this.S = n;
    this.audio.setVolumes(n);
    if (old.aa !== n.aa) {
      this.composer = null; this.bloom = null;
      this.renderer.domElement.remove(); this.renderer.dispose(); this.createRenderer();
      this.bindCanvas();
      this.applyGraphics(true);
    } else this.applyGraphics(false, old);
    if (old.daytime !== n.daytime) this.applyDaytime();
  }
  resize() {
    const w = this.el.clientWidth || 1, h = this.el.clientHeight || 1;
    const pr = Math.min(window.devicePixelRatio || 1, 2) * this.S.renderScale;
    this.renderer.setPixelRatio(clamp(pr, 0.4, 3));
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h; this.camera.updateProjectionMatrix();
    this.composer?.setSize(w, h); this.composer?.setPixelRatio(clamp(pr, 0.4, 3));
  }
  applyGraphics(force = false, old?: Settings) {
    const s = this.S;
    const r = this.renderer;
    if (force || !old || old.shadows !== s.shadows) {
      const was = r.shadowMap.enabled;
      r.shadowMap.enabled = s.shadows > 0;
      r.shadowMap.type = s.shadows >= 2 ? THREE.PCFSoftShadowMap : THREE.PCFShadowMap;
      this.sun.castShadow = s.shadows > 0;
      const sz = [0, 1024, 2048, 4096][s.shadows] || 1024;
      if (this.sun.shadow.mapSize.x !== sz && sz > 0) { this.sun.shadow.mapSize.set(sz, sz); this.sun.shadow.map?.dispose(); this.sun.shadow.map = null; }
      const sc = this.sun.shadow.camera; sc.left = -42; sc.right = 42; sc.top = 42; sc.bottom = -42; sc.near = 1; sc.far = 140; sc.updateProjectionMatrix();
      this.sun.shadow.bias = -0.0004; this.sun.shadow.normalBias = 0.04;
      if (was !== r.shadowMap.enabled) this.scene.traverse((o) => { const m = (o as THREE.Mesh).material as THREE.Material | THREE.Material[] | undefined; if (m) (Array.isArray(m) ? m : [m]).forEach((x) => (x.needsUpdate = true)); });
    }
    this.camera.far = s.viewDist;
    this.camera.updateProjectionMatrix();
    if (this.scene.fog) { (this.scene.fog as THREE.Fog).near = s.viewDist * 0.35; (this.scene.fog as THREE.Fog).far = s.viewDist * 0.98; }
    // yansımalar
    if (force || !old || old.reflections !== s.reflections) {
      if (s.reflections) {
        try {
          if (!this.envTex) { const pm = new THREE.PMREMGenerator(r); this.envTex = pm.fromScene(new RoomEnvironment(), 0.04).texture; pm.dispose(); }
          this.scene.environment = this.envTex; this.scene.environmentIntensity = 0.45;
        } catch { this.scene.environment = null; }
      } else this.scene.environment = null;
      this.scene.traverse((o) => { const m = (o as THREE.Mesh).material as THREE.Material | undefined; if (m && !Array.isArray(m)) m.needsUpdate = true; });
    }
    this.world.glow.forEach((g) => (g.visible = s.effects >= 1));
    this.world.detail.forEach((d) => (d.obj.visible = d.level <= s.detail));
    const lp = [2, 4, 6, 8][s.detail] ?? 4;
    this.pool.forEach((l, i) => (l.visible = i < lp));
    if (this.car.redL && this.car.blueL) { this.car.redL.visible = this.car.blueL.visible = s.detail >= 1; }
    if (this.car.spot) this.car.spot.visible = s.detail >= 1;
    // parlama
    if (s.effects >= 2) {
      try {
        if (!this.composer) {
          const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: s.aa ? 4 : 0 });
          this.composer = new EffectComposer(r, rt);
          this.composer.addPass(new RenderPass(this.scene, this.camera));
          this.bloom = new UnrealBloomPass(new THREE.Vector2(512, 512), 0.4, 0.6, 0.92);
          this.composer.addPass(this.bloom);
          this.composer.addPass(new OutputPass());
        }
      } catch { this.composer = null; }
    } else this.composer = null;
    this.bloom && (this.bloom.strength = s.reduceFlash ? 0.15 : 0.4);
    this.resize();
    this.syncTraffic();
    this.audio.setVolumes(s);
  }
  applyDaytime() {
    const day = this.S.daytime === 'gunduz';
    const bg = day ? 0x9fc6ec : 0x151d33;
    this.scene.background = new THREE.Color(bg);
    this.scene.fog = new THREE.Fog(bg, this.S.viewDist * 0.35, this.S.viewDist * 0.98);
    this.hemi.color.set(day ? 0xdbeafe : 0x8da2d8); this.hemi.groundColor.set(day ? 0x7a7f86 : 0x2a2f3d); this.hemi.intensity = day ? 1.3 : 1.25;
    this.sun.color.set(day ? 0xfff2dd : 0xa9bdf0); this.sun.intensity = day ? 2.6 : 1.1;
    this.renderer.toneMappingExposure = day ? 1.0 : 1.15;
  }

  // ───────────────────────── girdi
  bind() {
    const kd = (e: KeyboardEvent) => this.onKey(e, true);
    const ku = (e: KeyboardEvent) => this.onKey(e, false);
    const mm = (e: MouseEvent) => this.onMouse(e);
    const md = () => { this.mouseDown = true; };
    const mu = () => { this.mouseDown = false; };
    const pl = () => this.onLockChange();
    const pe = () => { this.dragLook = true; this.locked = false; };
    const bu = () => { this.persist(); };
    const vis = () => { if (document.hidden) this.persist(); };
    window.addEventListener('keydown', kd); window.addEventListener('keyup', ku);
    window.addEventListener('mousemove', mm); window.addEventListener('mousedown', md); window.addEventListener('mouseup', mu);
    document.addEventListener('pointerlockchange', pl); document.addEventListener('pointerlockerror', pe);
    window.addEventListener('beforeunload', bu); document.addEventListener('visibilitychange', vis);
    window.addEventListener('blur', () => this.keys.clear());
    this.unsubs.push(() => {
      window.removeEventListener('keydown', kd); window.removeEventListener('keyup', ku); window.removeEventListener('mousemove', mm);
      window.removeEventListener('mousedown', md); window.removeEventListener('mouseup', mu);
      document.removeEventListener('pointerlockchange', pl); document.removeEventListener('pointerlockerror', pe);
      window.removeEventListener('beforeunload', bu); document.removeEventListener('visibilitychange', vis);
    });
    this.unsubs.push(U.sub(() => this.onUI()));
    this.bindCanvas();
  }
  bindCanvas() {
    this.renderer.domElement.addEventListener('click', () => this.capture());
  }
  capture() {
    if (this.state !== 'play' || U.get().modal) return;
    this.audio.init(); this.audio.setVolumes(this.S);
    if (!this.locked && !this.dragLook) { try { const p = this.renderer.domElement.requestPointerLock() as unknown as Promise<void> | undefined; p?.catch?.(() => { this.dragLook = true; }); } catch { this.dragLook = true; } }
  }
  onLockChange() {
    const was = this.locked;
    this.locked = document.pointerLockElement === this.renderer.domElement;
    U.set((s) => ({ hud: { ...s.hud, locked: this.locked } }));
    if (was && !this.locked && this.state === 'play' && !U.get().modal && U.get().screen === 'game') openModal({ t: 'pause' });
  }
  onUI() {
    const u = U.get();
    if (u.modal && this.locked) document.exitPointerLock();
    if (!u.modal && u.screen === 'game' && this.state === 'play' && !this.locked && !this.dragLook) {
      try { const p = this.renderer.domElement.requestPointerLock() as unknown as Promise<void> | undefined; p?.catch?.(() => undefined); } catch { /* yok */ }
    }
  }
  isDown(a: keyof Settings['keys']) {
    const k = this.S.keys[a];
    return this.keys.has(k) || (a === 'run' && (this.keys.has('ShiftRight') || this.keys.has('ShiftLeft')) && k.startsWith('Shift'));
  }
  onKey(e: KeyboardEvent, down: boolean) {
    const u = U.get();
    if (u.screen !== 'game' || this.state !== 'play') return;
    const typing = (e.target as HTMLElement)?.tagName === 'INPUT' || (e.target as HTMLElement)?.tagName === 'TEXTAREA';
    if (typing) return;
    if (down) {
      if (e.code === 'Escape') {
        if (u.modal?.t === 'pause') openModal(null);
        else if (!u.modal) openModal({ t: 'pause' });
        else if (!['arrest', 'report', 'ending'].includes(u.modal.t)) openModal(u.modal.from === 'pause' ? { t: 'pause' } : null);
        e.preventDefault();
        return;
      }
      const km = Object.entries(this.S.keys).find(([, c]) => c === e.code);
      if (['Tab', 'Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
      if (km && !e.repeat) {
        const a = km[0];
        if (a === 'casefile') { if (u.modal?.t === 'casefile') openModal(null); else if (!u.modal) openModal({ t: 'casefile' }); return; }
        if (a === 'map') { if (u.modal?.t === 'map') openModal(null); else if (!u.modal) openModal({ t: 'map' }); return; }
        if (u.modal) return;
        this.press(a);
      }
    }
    if (down) this.keys.add(e.code); else this.keys.delete(e.code);
  }
  press(a: string) {
    if (a === 'interact') this.interact();
    else if (a === 'siren' && this.mode === 'car') {
      this.siren = !this.siren;
      if (this.siren && !this.lights) this.lights = true;
      subtitle(this.siren ? '[Siren çalıyor]' : '[Siren kapandı]', 1800);
    } else if (a === 'lights' && this.mode === 'car') { this.lights = !this.lights; if (!this.lights) this.siren = false; notify(this.lights ? '🚨 Çakar lambalar açık' : 'Çakar lambalar kapalı'); }
    else if (a === 'camera' && this.mode === 'car') this.camMode = 1 - this.camMode;
    else if (a === 'view' && this.mode === 'foot') this.fp = !this.fp;
    else if (a === 'hint') { if (curCase() && !U.get().modal) { subtitle(askHint(), 9000); notify('💬 Partnerin bir ipucu verdi', 'task'); } }
  }
  onMouse(e: MouseEvent) {
    if (this.state !== 'play' || U.get().modal) return;
    if (!this.locked && !(this.dragLook && this.mouseDown)) return;
    const k = 0.0022 * this.S.sens;
    const dx = e.movementX * k, dy = e.movementY * k * (this.S.invertY ? -1 : 1);
    if (this.mode === 'foot') { this.yaw -= dx; this.pitch = clamp(this.pitch - dy, -1.35, 1.35); }
    else { this.orbit = clamp(this.orbit - dx, this.camMode ? -1.6 : -3.2, this.camMode ? 1.6 : 3.2); this.orbitP = clamp(this.orbitP - dy, -0.5, 0.7); this.orbitT = 2; }
  }
  persist() {
    if (!G.get().g) return;
    setPos({ x: this.pos.x, z: this.pos.z, yaw: this.yaw, inCar: this.mode === 'car', cx: this.cx, cz: this.cz, ch: this.ch });
    saveNow();
  }

  // ───────────────────────── dünya kurulumu
  placeCar() {
    this.car.group.position.set(this.cx, 0, this.cz);
    this.car.group.rotation.y = this.ch;
  }
  worldPos(p: string, x: number, z: number) { return (this.world.places[p] || this.world.places.w).toWorld(x, z); }
  buildNpcs() {
    for (const def of ALL_NPCS) {
      const pl = this.world.places[def.place] || this.world.places.w;
      const h = new Human(def.look);
      const pos = pl.toWorld(def.x, def.z);
      const base = (def.place === 'w' || def.place === 'station' ? 0 : pl.rot) + (def.rot ?? 0) + (def.id === 'emre' ? Math.PI : 0);
      h.root.position.copy(pos); h.root.rotation.y = base;
      h.root.visible = false;
      this.scene.add(h.root);
      this.npcs.push({ def, h, pos, base, heading: base, gest: 2 + Math.random() * 6 });
    }
  }
  buildMarkers() {
    const ids = Object.keys(EV).filter((id) => EV[id].place && EV[id].x !== undefined);
    for (const id of ids) {
      const e = EV[id];
      const p = this.worldPos(e.place!, e.x!, e.z!);
      let y = 0;
      for (const c of this.world.colliders) if (p.x > c.x1 && p.x < c.x2 && p.z > c.z1 && p.z < c.z2 && c.top <= 1.3 && c.top > y) y = c.top;
      const g = evidenceMarker();
      g.position.set(p.x, y, p.z); g.visible = false;
      this.scene.add(g);
      this.markers.set(id, { g, x: p.x, z: p.z });
    }
  }
  syncState() {
    const g = G.get().g;
    if (!g) return;
    const c = curCase();
    const cn = g.caseNo;
    const cs = g.cs[cn];
    for (const n of this.npcs) {
      const d = n.def;
      let vis = false;
      if (d.id.startsWith('side_')) vis = g.sideActive === d.id.slice(5);
      else if (d.id === 'chief' || d.from < cn) vis = true;
      else if (d.from === cn) vis = !!cs?.briefed;
      n.h.root.visible = vis;
    }
    for (const [id, m] of this.markers) {
      const e = EV[id];
      m.g.visible = !g.col[id] && (e.case < cn || (e.case === cn && !!cs?.briefed));
    }
    this.world.caseObjs.forEach((o) => (o.obj.visible = cn >= o.min));
    void c;
    // yedek ekip + şüpheli evi
    if (cn === 10 && cs?.authorized && !this.backupMade) this.makeBackup();
    if (!(cn === 10 && cs?.authorized) && this.backup) { this.scene.remove(this.backup); this.backup = null; this.backupMade = false; }
  }
  makeBackup() {
    this.backupMade = true;
    const g = new THREE.Group();
    const car = makeCar({ color: 0xffffff, police: true });
    car.group.position.set(-52, 0, 52); car.group.rotation.y = Math.PI / 2;
    car.setLights(true, 0, false);
    g.add(car.group);
    const o1 = new Human({ uniform: true, hair: 'kısa', hc: 1, skin: 2 }), o2 = new Human({ uniform: true, hair: 'topuz', female: true, hc: 1, skin: 1 });
    o1.root.position.set(-44, 0, 57.5); o1.root.rotation.y = Math.PI * 0.85; o2.root.position.set(-36, 0, 57.5); o2.root.rotation.y = Math.PI * 1.15;
    g.add(o1.root, o2.root);
    this.scene.add(g); this.backup = g;
    this.backupHumans = [o1, o2];
    subtitle('Telsiz: Takviye ekip Çınar Sokağı\'na ulaştı; adresin iki ucunda bekliyorlar.', 6000);
    this.audio.radio();
  }
  backupHumans: Human[] = [];
  showSuspect(p: 'door' | 'handsup') {
    if (!this.suspect) {
      this.suspect = new Human({ hair: 'kısa', hc: 0, skin: 1, top: 0x374151, bot: 0x1f2937, bag: false });
      this.suspect.root.position.set(HOUSE.x, 0, HOUSE.z + 0.8);
      this.suspect.root.rotation.y = Math.PI;
      this.scene.add(this.suspect.root);
      // çanta ve ayakkabı kapıda
      const bag = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.45, 0.16), new THREE.MeshStandardMaterial({ color: 0x6b7280 }));
      bag.position.set(HOUSE.x + 1.4, 0.25, HOUSE.z - 0.8); this.scene.add(bag);
      const str = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.22, 0.05), new THREE.MeshStandardMaterial({ color: 0xdc2626 }));
      str.position.set(HOUSE.x + 1.3, 0.42, HOUSE.z - 0.74); this.scene.add(str);
    }
    this.suspect.pose = p === 'handsup' ? 'handsup' : 'idle';
  }
  initAmbient() {
    // yayalar
    const total = 20;
    for (let i = 0; i < total; i++) {
      const pal = [0x2563eb, 0xdc2626, 0x16a34a, 0x9333ea, 0xea580c, 0x0891b2, 0x525252, 0xca8a04];
      const h = new Human({
        female: R() < 0.45, hair: ['kısa', 'uzun', 'topuz', 'kıvırcık', 'dazlak'][Math.floor(R() * 5)], hc: Math.floor(R() * 6), skin: Math.floor(R() * 5),
        top: pal[Math.floor(R() * pal.length)], bot: [0x1f2937, 0x374151, 0x1e3a8a, 0x4b5563][Math.floor(R() * 4)], old: R() < 0.15, kid: R() < 0.1,
      });
      this.scene.add(h.root);
      this.peds.push({ h, ring: i % 4, s: R() * 300, dir: R() < 0.5 ? 1 : -1, sp: 1.1 + R() * 0.7, lane: R() * 1.4, ox: 0, oz: 0, wait: 0 });
    }
    // trafik
    const cols = [0x8c1d18, 0x1f3a5f, 0x2f4f2f, 0xd6d6d6, 0x333333, 0xb08d1e, 0x5b3a1e, 0x6d6e72, 0x1d6f8a, 0xa85b2a];
    for (let i = 0; i < 15; i++) {
      const rig = makeCar({ color: cols[i % cols.length], kind: (['sedan', 'hatch', 'van', 'sedan'] as const)[i % 4] });
      this.scene.add(rig.group);
      const t: Tcar = { rig, x: 0, z: 0, h: 0, dx: 1, dz: 0, ni: 0, nj: 0, speed: 0, cruise: 7 + R() * 5, lat: 0, bez: null, stuck: 0, ignore: 0, px: 0, pz: 0 };
      this.traffic.push(t);
      this.initTcar(t);
    }
    this.syncTraffic();
  }
  syncTraffic() {
    const nT = [0, 3, 6, 10, 15][this.S.traffic] ?? 6, nP = [0, 4, 8, 13, 20][this.S.peds] ?? 8;
    this.traffic.forEach((t, i) => (t.rig.group.visible = i < nT));
    this.peds.forEach((p, i) => (p.h.root.visible = i < nP));
  }
  hasNode(i: number, j: number) { return i >= 0 && i < 3 && j >= 0 && j < 3; }
  initTcar(t: Tcar) {
    for (let tries = 0; tries < 40; tries++) {
      const d = DIRS[Math.floor(Math.random() * 4)];
      const ni = Math.floor(Math.random() * 3), nj = Math.floor(Math.random() * 3);
      const pi = ni - d[0], pj = nj - d[1];
      const maxBack = this.hasNode(pi, pj) ? 80 : 4;
      const dist = 14 + Math.random() * (maxBack - 10);
      if (dist > maxBack) continue;
      const [rx, rz] = right(d[0], d[1]);
      const x = ROADS[ni] - d[0] * dist + rx * 3, z = ROADS[nj] - d[1] * dist + rz * 3;
      // oyuncudan uzak olsun
      if (this.state === 'play' && Math.hypot(x - this.pos.x, z - this.pos.z) < 25) continue;
      t.x = x; t.z = z; t.dx = d[0]; t.dz = d[1]; t.ni = ni; t.nj = nj; t.bez = null; t.speed = t.cruise; t.lat = 0; t.stuck = 0;
      t.h = Math.atan2(d[0], d[1]);
      return;
    }
  }

  // ───────────────────────── oyun başlangıcı
  begin() {
    const g = gs();
    this.audio.init(); this.audio.setVolumes(this.S);
    [this.me, this.partner].forEach((h) => h.root.parent?.remove(h.root));
    this.me = new Human(lookFromOpt(g.cfg.look, true, 1));
    this.partner = new Human({ ...lookFromOpt(g.cfg.pLook, true, 2), hair: g.cfg.pLook.hair });
    this.me.root.visible = false;
    this.scene.add(this.me.root, this.partner.root);
    this.mode = 'foot'; this.fp = true; this.camMode = 0; this.siren = false; this.lights = false; this.cspeed = 0;
    if (g.pos) {
      this.pos.set(g.pos.x, 0, g.pos.z); this.yaw = g.pos.yaw; this.cx = g.pos.cx; this.cz = g.pos.cz; this.ch = g.pos.ch;
      if (g.pos.inCar) this.enterCar(true);
    } else { this.pos.set(-63, 0, -19.5); this.yaw = 0; this.cx = STATION.car.x; this.cz = STATION.car.z; this.ch = 0; }
    this.placeCar();
    this.ppos.set(this.pos.x + 1, 0, this.pos.z + 1.5);
    this.pitch = 0; this.vel.set(0, 0); this.camH = this.ch;
    this.state = 'play';
    this.target = null; this.route = [];
    this.syncState();
    this.checkMarkers();
    this.syncTraffic();
    if (!g.tutorialSeen) openModal({ t: 'tutorial' });
    else setTimeout(() => this.capture(), 100);
  }
  toMenu() {
    this.persist();
    this.state = 'menu';
    this.me.root.visible = false; this.partner.root.visible = false;
    if (this.locked) document.exitPointerLock();
  }
  checkMarkers() { /* işaretler syncState ile güncellenir */ }

  // ───────────────────────── etkileşim
  buildInteractables(): Inter[] {
    const out: Inter[] = [];
    const g = gs();
    const cn = g.caseNo;
    const cs = g.cs[cn];
    const p = this.pos;
    // araç
    if (this.mode === 'foot') {
      const dp = new THREE.Vector3(this.cx + Math.cos(this.ch) * 1.2, 0, this.cz - Math.sin(this.ch) * 1.2);
      out.push({ id: 'car', pos: dp, r: 3.2, prompt: 'E — Devriye aracına bin', act: () => this.enterCar() });
    } else if (Math.abs(this.cspeed) < 2.5) out.push({ id: 'carx', pos: this.car.group.position, r: 99, prompt: 'E — Araçtan in', act: () => this.exitCar() });
    if (this.mode === 'car') return out;
    for (const n of this.npcs) {
      if (!n.h.root.visible) continue;
      const d = n.def;
      out.push({ id: 'npc_' + d.id, pos: n.pos, r: d.id === 'chief' ? 5.6 : 3.4, prompt: `E — ${d.name} ile konuş`, act: () => this.talk(n) });
    }
    for (const [id, m] of this.markers) {
      if (!m.g.visible) continue;
      const e = EV[id];
      out.push({ id: 'ev_' + id, pos: new THREE.Vector3(m.x, 0.4, m.z), r: 2.3, prompt: e.tool === 'print' ? `E — Parmak izi topla: ${e.name}` : `E — İncele: ${e.name}`, act: () => this.inspect(id) });
    }
    for (const st of this.world.stations) {
      const c = CASES.find((k) => k.id <= cn && (k.cctvPlace || k.place) === st.place && k.cams.length);
      if (!c) continue;
      out.push({ id: 'cctv_' + st.place, pos: st.pos, r: 2.4, prompt: 'E — Kamera kayıt cihazını aç', act: () => { this.pose('camera'); this.audio.click(); openModal({ t: 'cctv', place: st.place }); } });
    }
    out.push({ id: 'term', pos: new THREE.Vector3(STATION.terminal.x, 1, STATION.terminal.z), r: 2.4, prompt: 'E — Parmak izi karşılaştırma terminali', act: () => { this.pose('inspect'); openModal({ t: 'terminal' }); } });
    out.push({ id: 'board', pos: new THREE.Vector3(STATION.board.x, 1, STATION.board.z), r: 3, prompt: 'E — Vaka panosunu incele', act: () => openModal({ t: 'casefile', tab: 'pano' }) });
    if (cn === 10 && cs?.authorized && !cs.done) out.push({ id: 'door', pos: new THREE.Vector3(HOUSE.x, 1, HOUSE.z - 0.5), r: 3.2, prompt: 'E — Kapıyı çal ve kendini tanıt', act: () => { this.pose('point'); openModal({ t: 'arrest' }); } });
    void p;
    return out;
  }
  pose(p: 'inspect' | 'camera' | 'point') { this.actPose = p; this.actT = 1.2; }
  talk(n: NpcInst) {
    this.dialogNpc = n.def.id; this.pose('point'); this.audio.click();
    if (n.def.id === 'chief') openModal({ t: 'chief' });
    else openModal({ t: 'dialogue', npc: n.def.id });
  }
  inspect(id: string) {
    const e = EV[id];
    this.pose('inspect');
    this.audio.pickup();
    openModal(e.tool === 'print' ? { t: 'print', ev: id } : { t: 'inspect', ev: id });
  }
  interact() {
    if (this.curInter) this.curInter.act();
  }
  enterCar(silent = false) {
    this.mode = 'car';
    seatOccupants(this.car, this.me, this.partner);
    this.me.root.visible = true; this.partner.root.visible = true;
    this.doorOpen = silent ? 0 : 1;
    this.orbit = 0; this.orbitP = 0; this.camH = this.ch;
    if (!silent) { this.audio.door(); subtitle('[Araç kapısı kapandı]', 1200); }
    this.car.group.updateMatrixWorld(true);
  }
  exitCar() {
    const lx = Math.cos(this.ch), lz = -Math.sin(this.ch);
    this.mode = 'foot';
    this.scene.add(this.me.root, this.partner.root);
    this.pos.set(this.cx + lx * 2.1, 0, this.cz + lz * 2.1); this.yaw = this.ch + Math.PI; this.heading = this.ch;
    this.ppos.set(this.cx - lx * 2.2, 0, this.cz - lz * 2.2);
    this.me.root.rotation.set(0, this.heading, 0); this.partner.root.rotation.set(0, this.ch, 0);
    this.me.pose = 'idle'; this.partner.pose = 'idle'; this.me.root.position.y = 0; this.partner.root.position.y = 0;
    this.doorOpen = 1; this.doorHold = 1.2;
    this.siren = false; this.cspeed = 0;
    this.audio.door();
  }
  summonCar() {
    const px = this.pos.x, pz = this.pos.z;
    let best = 1e9, nx = px, nz = pz, ch = 0;
    for (const r of ROADS) {
      if (Math.abs(pz - r) < best) { best = Math.abs(pz - r); nx = clamp(px, -88, 88); nz = r + 3; ch = -Math.PI / 2; }
      if (Math.abs(px - r) < best) { best = Math.abs(px - r); nx = r - 3; nz = clamp(pz, -88, 88); ch = 0; }
    }
    this.cx = nx; this.cz = nz; this.ch = ch; this.cspeed = 0; this.placeCar();
    notify('🚓 Devriye aracı yanına getirildi', 'ok');
  }

  // ───────────────────────── çarpışma
  resolve(pos: THREE.Vector3, r: number, y = 0, out?: { nx: number; nz: number; pen: number }): boolean {
    let hit = false;
    const cols = this.world.colliders;
    for (let i = 0; i < cols.length; i++) {
      const c = cols[i];
      if (y >= c.top) continue;
      if (pos.x < c.x1 - r || pos.x > c.x2 + r || pos.z < c.z1 - r || pos.z > c.z2 + r) continue;
      const nx = clamp(pos.x, c.x1, c.x2), nz = clamp(pos.z, c.z1, c.z2);
      const dx = pos.x - nx, dz = pos.z - nz, d2 = dx * dx + dz * dz;
      if (d2 >= r * r) continue;
      let ax = 0, az = 0, pen = 0;
      if (d2 > 1e-8) { const d = Math.sqrt(d2); ax = dx / d; az = dz / d; pen = r - d; }
      else {
        const l = pos.x - c.x1, rr = c.x2 - pos.x, t = pos.z - c.z1, b = c.z2 - pos.z, m = Math.min(l, rr, t, b);
        if (m === l) { ax = -1; pen = l + r; } else if (m === rr) { ax = 1; pen = rr + r; } else if (m === t) { az = -1; pen = t + r; } else { az = 1; pen = b + r; }
      }
      pos.x += ax * pen; pos.z += az * pen; hit = true;
      if (out && pen > out.pen) { out.nx = ax; out.nz = az; out.pen = pen; }
    }
    return hit;
  }
  rayClip(o: THREE.Vector3, d: THREE.Vector3, max: number): number {
    let tmin = max;
    for (const c of this.world.colliders) {
      if (c.top < 1.2) continue;
      let t0 = 0, t1 = tmin;
      const axes: [number, number, number, number][] = [[o.x, d.x, c.x1, c.x2], [o.z, d.z, c.z1, c.z2], [o.y, d.y, 0, c.top]];
      let ok = true;
      for (const [oo, dd, lo, hi] of axes) {
        if (Math.abs(dd) < 1e-6) { if (oo < lo || oo > hi) { ok = false; break; } }
        else { let a = (lo - oo) / dd, b = (hi - oo) / dd; if (a > b) [a, b] = [b, a]; t0 = Math.max(t0, a); t1 = Math.min(t1, b); if (t0 > t1) { ok = false; break; } }
      }
      if (ok && t0 < tmin) tmin = t0;
    }
    return tmin;
  }

  // ───────────────────────── ana döngü
  loop(now: number) {
    this.raf = requestAnimationFrame(this.loop);
    const dtRaw = Math.min(0.1, (now - this.last) / 1000);
    this.last = now;
    this.t += dtRaw;
    this.fpsAcc += dtRaw; this.fpsN++;
    if (this.fpsAcc >= 1) {
      const fps = Math.round(this.fpsN / this.fpsAcc);
      this.fpsAcc = 0; this.fpsN = 0;
      if (this.S.fps) U.set((s) => ({ hud: { ...s.hud, fps } }));
      if (this.state === 'play' && fps < 22 && this.S.preset !== 'LOW') { this.lowFpsT++; if (this.lowFpsT === 8) { U.set({ perfWarn: true }); } } else this.lowFpsT = 0;
    }
    try {
      if (this.state === 'menu') this.menu(dtRaw);
      else if (!U.get().modal) this.update(dtRaw);
      else { this.updateNpcs(dtRaw); this.me.update(dtRaw); this.partner.update(dtRaw); this.audio.update(dtRaw, { speed: 0, inCar: false, throttle: 0, siren: false, indoors: false, playing: false }); }
      this.updateLights();
      if (this.composer) this.composer.render(); else this.renderer.render(this.scene, this.camera);
    } catch (err) {
      console.error(err);
      if (this.composer) { this.composer = null; }
    }
  }
  menu(dt: number) {
    this.menuT += dt * 0.05;
    const r = 70, a = this.menuT;
    this.camera.position.set(Math.cos(a) * r - 30, 22 + Math.sin(a * 2) * 4, Math.sin(a) * r - 10);
    this.camera.lookAt(-10, 3, -10);
    this.camera.fov = 60; this.camera.updateProjectionMatrix();
    this.sun.position.set(this.camera.position.x + 30, 60, this.camera.position.z + 20); this.sun.target.position.set(this.camera.position.x, 0, this.camera.position.z);
    this.updateAmbient(dt, true);
    this.world.detail.forEach((d) => (d.obj.visible = d.level <= this.S.detail));
  }
  updateLights() {
    const ref = this.mode === 'car' ? this.car.group.position : this.pos;
    const sp = [...this.world.lightSpots].sort((a, b) => a.distanceToSquared(ref) - b.distanceToSquared(ref));
    this.pool.forEach((l, i) => {
      const s = sp[i];
      if (s && s.distanceTo(ref) < 40) { l.position.copy(s); l.intensity = 14; } else l.intensity = 0;
    });
    const cx = this.camera.position.x, cz = this.camera.position.z;
    this.sun.position.set(cx + 30, 55, cz + 25);
    this.sun.target.position.set(cx, 0, cz);
    this.sun.target.updateMatrixWorld();
  }

  update(dt0: number) {
    const g = gs();
    const dt = dt0;
    this.clockAcc += dt;
    if (this.clockAcc >= 1) { tickClock(this.clockAcc * 0.5); this.clockAcc = 0; }
    this.camera.fov = this.S.fov;
    if (this.actT > 0) this.actT -= dt;
    if (this.hitCd > 0) this.hitCd -= dt;
    if (this.pedCd > 0) this.pedCd -= dt;
    if (this.mode === 'foot') this.updateFoot(dt); else this.updateCar(dt);
    // araç animasyonları
    this.car.group.position.set(this.cx, 0, this.cz);
    this.car.group.rotation.y = this.ch;
    if (this.mode === 'foot') this.cspeed *= 0.9;
    if (this.doorHold > 0) this.doorHold -= dt; else this.doorOpen = Math.max(0, this.doorOpen - dt * 1.6);
    this.car.door.rotation.y = -1.15 * this.doorOpen;
    this.car.steer.forEach((s) => (s.rotation.y = this.csteer));
    this.car.spin.forEach((s) => (s.rotation.x += (this.cspeed * dt) / 0.34));
    this.car.setBrake(this.mode === 'car' && (this.isDown('back') && this.cspeed > 0.5 || this.isDown('jump')));
    const lightsOn = this.lights;
    this.car.setLights(lightsOn, this.t, true);
    if (this.car.spot) this.car.spot.intensity = this.mode === 'car' && this.S.shadows >= 0 ? (this.S.daytime === 'aksam' ? 120 : 0) : 0;
    this.car.head.emissiveIntensity = this.S.daytime === 'aksam' ? 1.4 : 0.6;
    this.me.update(dt); this.partner.update(dt);
    this.updatePartner(dt);
    this.updateNpcs(dt);
    this.updateAmbient(dt, false);
    this.updateMarkers(dt);
    // etkileşim
    const inters = this.buildInteractables();
    let best: Inter | null = null, bd = 1e9;
    const f = this.mode === 'foot' ? new THREE.Vector3(-Math.sin(this.yaw), 0, -Math.cos(this.yaw)) : new THREE.Vector3();
    for (const it of inters) {
      const dx = it.pos.x - this.pos.x, dz = it.pos.z - this.pos.z;
      const d = Math.hypot(dx, dz);
      if (d > it.r) continue;
      if (this.mode === 'foot' && it.id !== 'car' && d > 1.5 && (dx * f.x + dz * f.z) / (d || 1) < 0.15) continue;
      if (d < bd) { bd = d; best = it; }
    }
    this.curInter = best;
    this.prompt = best ? best.prompt : '';
    // bölgeler
    const refx = this.mode === 'car' ? this.cx : this.pos.x, refz = this.mode === 'car' ? this.cz : this.pos.z;
    const c = curCase();
    if (c) for (const s of c.steps) if (s.type === 'goto' && s.place) { const z = this.world.zones[s.place]; if (z && Math.hypot(refx - z.x, refz - z.z) < z.r) visit(s.place); }
    // iç mekân
    this.inside = '';
    for (const s of this.world.mapShops) if (s.id !== 'park' && s.id !== 'otopark' && s.id !== 'ev' && s.id !== 'terzi' && Math.abs(refx - s.x) < s.w / 2 && Math.abs(refz - s.z) < s.d / 2) { this.inside = s.name; break; }
    // yan çağrılar
    this.sideTick(dt, g.caseNo);
    // GPS + HUD
    this.routeT -= dt;
    if (this.routeT <= 0) { this.routeT = 0.6; this.computeTarget(); }
    this.hudT -= dt;
    if (this.hudT <= 0) { this.hudT = 0.1; this.publishHud(); }
    this.saveT += dt;
    if (this.saveT > 6) { this.saveT = 0; this.persist(); }
    // kamera, ses
    this.updateCamera(dt);
    const moving = this.mode === 'foot' ? this.vel.length() : Math.abs(this.cspeed);
    this.audio.update(dt, { speed: this.mode === 'car' ? this.cspeed : moving, inCar: this.mode === 'car', throttle: this.throttle, siren: this.siren, indoors: !!this.inside, playing: true });
    this.radioT -= dt;
    if (this.radioT <= 0) { this.radioT = 55 + Math.random() * 50; if (this.S.subtitles) subtitle(RADIO[Math.floor(Math.random() * RADIO.length)], 6000); this.audio.radio(); }
    // beacon
    this.beacon.visible = !!this.target;
    if (this.target) {
      this.beacon.position.set(this.target.x, 0, this.target.z);
      const d = Math.hypot(this.target.x - refx, this.target.z - refz);
      this.beacon.visible = d > 5;
      const s = 1 + Math.sin(this.t * 3) * 0.08; this.beacon.scale.set(s, 1, s);
    }
    this.sirenSubT -= dt;
  }

  updateFoot(dt: number) {
    const fwd = (this.isDown('forward') ? 1 : 0) - (this.isDown('back') ? 1 : 0);
    const str = (this.isDown('right') ? 1 : 0) - (this.isDown('left') ? 1 : 0);
    const run = this.isDown('run') && fwd > 0;
    const sp = run ? 5.8 : 3.2;
    const fx = -Math.sin(this.yaw), fz = -Math.cos(this.yaw), rx = Math.cos(this.yaw), rz = -Math.sin(this.yaw);
    let mx = fx * fwd + rx * str, mz = fz * fwd + rz * str;
    const ml = Math.hypot(mx, mz);
    if (ml > 0) { mx /= ml; mz /= ml; }
    const k = Math.min(1, dt * 11);
    this.vel.x += (mx * sp - this.vel.x) * k; this.vel.y += (mz * sp - this.vel.y) * k;
    this.pos.x += this.vel.x * dt; this.pos.z += this.vel.y * dt;
    // zıplama
    if (this.pos.y <= 0.001 && this.isDown('jump')) this.vy = 5.2;
    this.vy -= 14 * dt; this.pos.y += this.vy * dt;
    if (this.pos.y < 0) { this.pos.y = 0; this.vy = 0; }
    this.resolve(this.pos, 0.38, this.pos.y);
    this.pos.x = clamp(this.pos.x, -98, 98); this.pos.z = clamp(this.pos.z, -98, 98);
    const spd = Math.hypot(this.vel.x, this.vel.y);
    if (spd > 0.4) { const th = Math.atan2(this.vel.x, this.vel.y); this.heading += angDiff(this.heading, th) * Math.min(1, dt * 10); }
    else if (!this.fp) this.heading += angDiff(this.heading, this.yaw + Math.PI) * Math.min(1, dt * 3);
    if (this.fp) this.heading += angDiff(this.heading, this.yaw + Math.PI) * Math.min(1, dt * 6);
    this.me.root.visible = !this.fp;
    this.me.root.position.set(this.pos.x, this.pos.y, this.pos.z);
    this.me.root.rotation.y = this.heading;
    this.me.speed = spd;
    this.me.pose = this.actT > 0 ? this.actPose : spd > 0.4 ? (run ? 'run' : 'walk') : 'idle';
    if (spd > 0.5 && this.pos.y < 0.05) { this.stepT -= dt * spd; if (this.stepT <= 0) { this.stepT = run ? 2.3 : 1.6; this.audio.step(run); } }
    this.throttle = 0;
  }

  updateCar(dt: number) {
    const up = this.isDown('forward'), dn = this.isDown('back'), hb = this.isDown('jump');
    const st = (this.isDown('left') ? 1 : 0) - (this.isDown('right') ? 1 : 0);
    let sp = this.cspeed;
    this.throttle = up ? 1 : 0;
    if (up) sp += (sp < 0 ? 24 : 10 * (1 - Math.max(0, sp) / 31)) * dt;
    if (dn) { if (sp > 0.4) sp -= 22 * dt; else sp = Math.max(-8, sp - 6 * dt); }
    if (!up && !dn) { sp -= Math.sign(sp) * Math.min(Math.abs(sp), (1.2 + Math.abs(sp) * 0.06) * dt); }
    if (hb) sp -= Math.sign(sp) * Math.min(Math.abs(sp), 16 * dt);
    const maxSt = 0.62 / (1 + Math.abs(sp) * 0.075);
    this.csteer += (st * maxSt - this.csteer) * Math.min(1, dt * 6);
    const yawRate = (sp / 2.7) * Math.tan(this.csteer) * (hb ? 1.6 : 1) * -1;
    // not: st>0 = sol → heading artar; yawRate işareti buna göre
    this.ch += -yawRate * dt;
    const fx = Math.sin(this.ch), fz = Math.cos(this.ch);
    this.cx += fx * sp * dt; this.cz += fz * sp * dt;
    this.cspeed = sp;
    // çarpışma (3 daire)
    const impactBefore = sp;
    const tmp = new THREE.Vector3();
    const info = { nx: 0, nz: 0, pen: 0 };
    let collided = false;
    for (const off of [-1.45, 0, 1.45]) {
      tmp.set(this.cx + fx * off, 0, this.cz + fz * off);
      const ox = tmp.x, oz = tmp.z;
      if (this.resolve(tmp, 1.0, 0.3, info)) { this.cx += tmp.x - ox; this.cz += tmp.z - oz; collided = true; }
    }
    // trafik + yaya
    for (const t of this.traffic) {
      if (!t.rig.group.visible) continue;
      const dx = this.cx - t.px, dz = this.cz - t.pz, d = Math.hypot(dx, dz);
      if (d < 2.6 && d > 0.01) { const pen = 2.6 - d; this.cx += (dx / d) * pen; this.cz += (dz / d) * pen; collided = true; }
    }
    if (collided) {
      const hard = Math.abs(impactBefore) > 3.5;
      this.cspeed *= hard ? -0.2 : 0.7;
      if (hard && this.hitCd <= 0) { this.hitCd = 1.5; addHit('car'); this.audio.crash(Math.min(1.4, Math.abs(impactBefore) / 15)); subtitle('[Çarpışma sesi]', 1200); if (!this.S.reduceShake) this.shake = 0.4; }
    }
    for (const p of this.peds) {
      if (!p.h.root.visible) continue;
      const dx = p.h.root.position.x - this.cx, dz = p.h.root.position.z - this.cz, d = Math.hypot(dx, dz);
      if (d < 6 && Math.abs(this.cspeed) > 3) { p.ox += (dx / (d || 1)) * dt * 5; p.oz += (dz / (d || 1)) * dt * 5; }
      if (d < 1.5 && Math.abs(this.cspeed) > 2 && this.pedCd <= 0) { this.pedCd = 3; addHit('ped'); this.audio.warn(); }
    }
    this.cx = clamp(this.cx, -98, 98); this.cz = clamp(this.cz, -98, 98);
    this.pos.set(this.cx, 0, this.cz);
    // oturanlar
    this.me.root.visible = this.camMode === 0;
    this.me.pose = 'sit'; this.partner.pose = 'sitp';
    // araca binince yolcu kapısı
    if (this.siren && this.sirenSubT <= 0) { this.sirenSubT = 12; subtitle('[Siren çalıyor]', 1600); }
  }
  shake = 0;

  updatePartner(dt: number) {
    if (this.mode === 'car') return;
    const rx = Math.cos(this.yaw), rz = -Math.sin(this.yaw), fx = -Math.sin(this.yaw), fz = -Math.cos(this.yaw);
    const tx = this.pos.x - rx * 1.5 - fx * 1.6, tz = this.pos.z - rz * 1.5 - fz * 1.6;
    const dx = tx - this.ppos.x, dz = tz - this.ppos.z, d = Math.hypot(dx, dz);
    const dpl = Math.hypot(this.pos.x - this.ppos.x, this.pos.z - this.ppos.z);
    let mv = 0;
    if (dpl > 30) { this.ppos.set(tx, 0, tz); }
    else if (d > 0.7 && dpl > 2.0) {
      mv = Math.min(d * 2.5, dpl > 7 ? 6 : 3.4);
      this.ppos.x += (dx / d) * mv * dt; this.ppos.z += (dz / d) * mv * dt;
    }
    // oyuncuya çok yaklaşırsa kenara it (dar yolları kapatmasın)
    if (dpl < 1.1) { this.ppos.x -= (this.pos.x - this.ppos.x) * 0.0 + (this.pos.x - this.ppos.x) * -dt * 3; this.ppos.z -= (this.pos.z - this.ppos.z) * -dt * 3; }
    this.resolve(this.ppos, 0.35, 0);
    const th = mv > 0.2 ? Math.atan2(dx, dz) : Math.atan2(this.pos.x - this.ppos.x, this.pos.z - this.ppos.z);
    this.pheading += angDiff(this.pheading, th) * Math.min(1, dt * 7);
    this.partner.root.position.set(this.ppos.x, 0, this.ppos.z);
    this.partner.root.rotation.y = this.pheading;
    this.partner.speed = mv;
    this.partner.pose = this.dialogNpc ? 'talk' : mv > 0.3 ? (mv > 4 ? 'run' : 'walk') : 'idle';
    this.partner.root.visible = true;
  }

  updateNpcs(dt: number) {
    const ref = this.pos;
    const far = Math.min(60, this.S.viewDist * 0.35);
    for (const n of this.npcs) {
      if (!n.h.root.visible && !this.npcWasVisible(n)) continue;
      const d = Math.hypot(n.pos.x - ref.x, n.pos.z - ref.z);
      n.h.root.userData.near = d < far;
      if (d > far) { n.h.root.children.forEach((c) => (c.visible = false)); continue; }
      n.h.root.children.forEach((c) => (c.visible = true));
      n.h.update(dt);
      let tgt = n.base;
      if (d < 6) tgt = Math.atan2(ref.x - n.pos.x, ref.z - n.pos.z);
      n.heading += angDiff(n.heading, tgt) * Math.min(1, dt * 3);
      n.h.root.rotation.y = n.heading;
      n.gest -= dt;
      if (this.dialogNpc === n.def.id) n.h.pose = 'talk';
      else if (n.gest < 0) { n.h.pose = n.h.pose === 'talk' ? 'idle' : (d < 8 ? 'talk' : 'idle'); n.gest = 1.5 + Math.random() * 3; if (n.def.id === 'chief' || n.def.id === 'resepsiyon') n.h.pose = 'idle'; }
    }
    if (this.suspect) this.suspect.update(dt);
    this.backupHumans.forEach((h) => h.update(dt));
    if (!U.get().modal) this.dialogNpc = null;
  }
  npcWasVisible(n: NpcInst) { return n.h.root.visible; }

  updateAmbient(dt: number, menu: boolean) {
    const ref = menu ? new THREE.Vector3(-10, 0, -10) : this.mode === 'car' ? this.car.group.position : this.pos;
    // yayalar
    const nP = [0, 4, 8, 13, 20][this.S.peds] ?? 8;
    this.peds.forEach((p, i) => {
      if (i >= nP) return;
      const ring = this.world.pedRings[p.ring];
      const x1 = ring.x1 + 1.5 + p.lane, x2 = ring.x2 - 1.5 - p.lane, z1 = ring.z1 + 1.5 + p.lane, z2 = ring.z2 - 1.5 - p.lane;
      const w = x2 - x1, h = z2 - z1, L = 2 * (w + h);
      const px = p.h.root.position.x, pz = p.h.root.position.z;
      const dxr = px - ref.x, dzr = pz - ref.z;
      if (dxr * dxr + dzr * dzr > 150 * 150) { p.h.root.visible = false; return; }
      p.h.root.visible = true;
      if (p.wait > 0) p.wait -= dt;
      else { p.s += p.dir * p.sp * dt; }
      p.s = ((p.s % L) + L) % L;
      let s = p.s, x = x1, z = z1, tx = 1, tz = 0;
      if (s < w) { x = x1 + s; z = z1; tx = 1; tz = 0; } else if ((s -= w) < h) { x = x2; z = z1 + s; tx = 0; tz = 1; } else if ((s -= h) < w) { x = x2 - s; z = z2; tx = -1; tz = 0; } else { s -= w; x = x1; z = z2 - s; tx = 0; tz = -1; }
      p.ox *= 1 - Math.min(1, dt * 0.8); p.oz *= 1 - Math.min(1, dt * 0.8);
      p.h.root.position.set(x + p.ox, 0, z + p.oz);
      p.h.root.rotation.y = Math.atan2(tx * p.dir, tz * p.dir);
      p.h.speed = p.wait > 0 ? 0 : p.sp;
      p.h.pose = p.wait > 0 ? 'idle' : 'walk';
      // oyuncu önünde ise bekle
      if (!menu) {
        const ddx = this.pos.x - p.h.root.position.x, ddz = this.pos.z - p.h.root.position.z;
        if (this.mode === 'foot' && ddx * ddx + ddz * ddz < 2.2 && ddx * tx * p.dir + ddz * tz * p.dir > 0) p.wait = 0.6;
      }
      p.h.update(dt);
    });
    // trafik
    const nT = [0, 3, 6, 10, 15][this.S.traffic] ?? 6;
    this.traffic.forEach((t, i) => { if (i < nT) this.updateTcar(t, dt, ref, menu); });
  }
  updateTcar(t: Tcar, dt: number, ref: THREE.Vector3, menu: boolean) {
    const [rx, rz] = right(t.dx, t.dz);
    // hedef hız
    let target = t.cruise;
    const fx = t.bez ? t.bez.dx : t.dx, fz = t.bez ? t.bez.dz : t.dz;
    if (t.ignore > 0) t.ignore -= dt;
    const px = t.px || t.x, pz = t.pz || t.z;
    if (t.ignore <= 0) {
      const consider = (ox: number, oz: number) => {
        const dx = ox - px, dz = oz - pz, ahead = dx * fx + dz * fz, lat = Math.abs(dx * -fz + dz * fx);
        if (ahead > 0 && ahead < 7 + t.speed * 0.8 && lat < 2.4) target = Math.min(target, Math.max(0, (ahead - 4.5) * 1.2));
      };
      for (const o of this.traffic) if (o !== t && o.rig.group.visible) consider(o.px, o.pz);
      if (!menu) { consider(this.cx, this.cz); if (this.mode === 'foot') consider(this.pos.x, this.pos.z); }
    }
    // siren: yol ver
    let latT = 0;
    if (!menu && this.siren && this.mode === 'car') {
      const pf = [Math.sin(this.ch), Math.cos(this.ch)];
      const dx = px - this.cx, dz = pz - this.cz, ahead = dx * pf[0] + dz * pf[1];
      if (ahead > -5 && ahead < 55 && Math.abs(dx * -pf[1] + dz * pf[0]) < 14 && fx * pf[0] + fz * pf[1] > 0.5) { latT = 2.3; target = Math.min(target, 2); }
    }
    t.lat += (latT - t.lat) * Math.min(1, dt * 2);
    t.speed += (target - t.speed) * Math.min(1, dt * (target < t.speed ? 4 : 1.2));
    if (t.speed < 0.3 && !menu) { t.stuck += dt; if (t.stuck > 4) { t.ignore = 3; t.stuck = 0; } } else t.stuck = 0;
    const adv = t.speed * dt;
    if (t.bez) {
      const b = t.bez;
      b.t += adv / b.len;
      const u = Math.min(1, b.t), a = 1 - u;
      const x = a * a * b.p0.x + 2 * a * u * b.p1.x + u * u * b.p2.x, z = a * a * b.p0.y + 2 * a * u * b.p1.y + u * u * b.p2.y;
      const tx = 2 * a * (b.p1.x - b.p0.x) + 2 * u * (b.p2.x - b.p1.x), tz = 2 * a * (b.p1.y - b.p0.y) + 2 * u * (b.p2.y - b.p1.y);
      const l = Math.hypot(tx, tz) || 1;
      b.dx = tx / l; b.dz = tz / l;
      t.x = x; t.z = z;
      if (u >= 1) { t.dx = Math.round(b.dx); t.dz = Math.round(b.dz); t.ni = b.ni; t.nj = b.nj; t.bez = null; t.x = b.p2.x; t.z = b.p2.y; }
    } else {
      t.x += t.dx * adv; t.z += t.dz * adv;
      const cxn = ROADS[t.ni], czn = ROADS[t.nj];
      const dist = (cxn - t.x) * t.dx + (czn - t.z) * t.dz;
      if (dist < 9) this.startTurn(t);
    }
    const [lx, lz] = t.bez ? right(t.bez.dx, t.bez.dz) : [rx, rz];
    t.px = t.x + lx * t.lat; t.pz = t.z + lz * t.lat;
    const hd = Math.atan2(t.bez ? t.bez.dx : t.dx, t.bez ? t.bez.dz : t.dz);
    t.h += angDiff(t.h, hd) * Math.min(1, dt * 8);
    t.rig.group.position.set(t.px, 0, t.pz); t.rig.group.rotation.y = t.h;
    t.rig.spin.forEach((s) => (s.rotation.x += (t.speed * dt) / 0.34));
    t.rig.setBrake(t.speed < t.cruise * 0.6);
    // oyuncudan çok uzaktaysa yeniden doğur
    if (!menu && Math.hypot(t.px - ref.x, t.pz - ref.z) > 170 && Math.random() < 0.01) this.initTcar(t);
  }
  startTurn(t: Tcar) {
    const cx = ROADS[t.ni], cz = ROADS[t.nj];
    const opts: [number, number][] = [[t.dx, t.dz], [-t.dz, t.dx], [t.dz, -t.dx]].filter(([dx, dz]) => this.hasNode(t.ni + dx, t.nj + dz)) as [number, number][];
    if (!opts.length) { opts.push([-t.dx, -t.dz]); }
    const nd = opts[Math.floor(Math.random() * opts.length)];
    const [orx, orz] = right(t.dx, t.dz), [nrx, nrz] = right(nd[0], nd[1]);
    const p0 = new THREE.Vector2(t.x, t.z);
    const p2 = new THREE.Vector2(cx + nd[0] * 9 + nrx * 3, cz + nd[1] * 9 + nrz * 3);
    const straight = nd[0] === t.dx && nd[1] === t.dz;
    const p1 = straight ? p0.clone().add(p2).multiplyScalar(0.5) : new THREE.Vector2(cx + orx * 3 + nrx * 3, cz + orz * 3 + nrz * 3);
    const len = p0.distanceTo(p1) + p1.distanceTo(p2);
    t.bez = { p0, p1, p2, t: 0, len: Math.max(len, 1), dx: t.dx, dz: t.dz, ni: t.ni + nd[0], nj: t.nj + nd[1] };
  }

  updateMarkers(dt: number) {
    void dt;
    for (const [, m] of this.markers) {
      if (!m.g.visible) continue;
      const ring = m.g.getObjectByName('ring'), dia = m.g.getObjectByName('dia');
      if (ring) { const s = 1 + Math.sin(this.t * 3.5) * 0.15; ring.scale.set(s, s, s); }
      if (dia) { dia.rotation.y = this.t * 2; dia.position.y = 0.85 + Math.sin(this.t * 2.4) * 0.06; }
    }
  }

  // ───────────────────────── görev hedefi / GPS
  computeTarget() {
    const c = curCase(), g = gs();
    this.target = null;
    const s = activeStep(c);
    if (c && s) {
      const cs = cstate();
      const npcPos = (id: string) => this.npcs.find((n) => n.def.id === id)?.pos;
      switch (s.type) {
        case 'brief': case 'report': case 'authorize': this.target = new THREE.Vector3(STATION.chief.x, 0, STATION.chief.z + 3.5); break;
        case 'goto': { const z = this.world.zones[s.place || '']; if (z) this.target = new THREE.Vector3(z.x, 0, z.z); break; }
        case 'cctv': { const st = this.world.stations.find((q) => q.place === (c.cctvPlace || c.place)); if (st) this.target = st.pos.clone(); break; }
        case 'interview': {
          let best: THREE.Vector3 | null = null, bd = 1e9;
          for (const n of c.npcs) if (n.topics.some((t) => t.req && !g.asked.includes(n.id + ':' + t.id))) { const p = npcPos(n.id); if (p) { const d = p.distanceTo(this.pos); if (d < bd) { bd = d; best = p; } } }
          this.target = best; break;
        }
        case 'collect': {
          let best: THREE.Vector3 | null = null, bd = 1e9;
          for (const e of c.ev) if (e.req && !g.col[e.id] && this.markers.has(e.id)) { const m = this.markers.get(e.id)!; const d = Math.hypot(m.x - this.pos.x, m.z - this.pos.z); if (d < bd) { bd = d; best = new THREE.Vector3(m.x, 0, m.z); } }
          this.target = best; break;
        }
        case 'terminal': this.target = new THREE.Vector3(STATION.terminal.x, 0, STATION.terminal.z + 2); break;
        case 'arrest': if (cs.authorized) this.target = new THREE.Vector3(HOUSE.x, 0, HOUSE.z - 3); break;
        default: break;
      }
      if (c.id === 10 && s.type === 'interview') {
        const p = this.npcs.find((n) => n.def.id === 'nuri')?.pos; if (p) this.target = p.clone();
      }
    }
    // rota
    const from = this.mode === 'car' ? new THREE.Vector3(this.cx, 0, this.cz) : this.pos;
    this.route = [];
    if (this.target) {
      const near = (x: number, z: number): [number, number] => [clamp(Math.round((x + 90) / 90), 0, 2), clamp(Math.round((z + 90) / 90), 0, 2)];
      const a = near(from.x, from.z), b = near(this.target.x, this.target.z);
      const q: [number, number][] = [a]; const prev = new Map<string, string | null>([[a.join(), null]]);
      while (q.length) {
        const cur = q.shift()!;
        if (cur[0] === b[0] && cur[1] === b[1]) break;
        for (const [dx, dz] of DIRS) { const n: [number, number] = [cur[0] + dx, cur[1] + dz]; if (this.hasNode(n[0], n[1]) && !prev.has(n.join())) { prev.set(n.join(), cur.join()); q.push(n); } }
      }
      const path: [number, number][] = [];
      let k: string | null | undefined = b.join();
      while (k) { const [i, j] = k.split(',').map(Number); path.unshift([ROADS[i], ROADS[j]]); k = prev.get(k); }
      this.route = [[from.x, from.z], ...path.filter(([x, z]) => Math.hypot(x - from.x, z - from.z) > 14 && Math.hypot(x - this.target!.x, z - this.target!.z) > 14), [this.target.x, this.target.z]];
      // yakın hedefe düz git
      if (Math.hypot(this.target.x - from.x, this.target.z - from.z) < 45) this.route = [[from.x, from.z], [this.target.x, this.target.z]];
    }
  }
  viewForward(): [number, number] {
    return this.mode === 'foot' ? [-Math.sin(this.yaw), -Math.cos(this.yaw)] : [Math.sin(this.ch), Math.cos(this.ch)];
  }
  publishHud() {
    const [fx, fz] = this.viewForward();
    const from = this.mode === 'car' ? { x: this.cx, z: this.cz } : this.pos;
    let dist = 0, bearing = 0;
    if (this.target && this.route.length > 1) {
      const nxt = this.route[1];
      dist = Math.hypot(this.target.x - from.x, this.target.z - from.z);
      const dx = nxt[0] - from.x, dz = nxt[1] - from.z, d = Math.hypot(dx, dz) || 1;
      bearing = Math.atan2((-fz * dx + fx * dz) / d, (fx * dx + fz * dz) / d);
    }
    const prompt = this.prompt;
    U.set((s) => ({
      hud: {
        ...s.hud, speed: Math.abs(this.cspeed) * 3.6, inCar: this.mode === 'car', siren: this.siren, lights: this.lights, prompt,
        px: from.x, pz: from.z, yaw: Math.atan2(fx, -fz), tx: this.target?.x ?? null, tz: this.target?.z ?? null, dist, bearing,
        route: this.route, clock: fmtClock(gs().clock, false), inside: this.inside, viewFp: this.fp, camMode: this.camMode, locked: this.locked,
      },
    }));
  }

  // yan çağrılar
  sideTick(dt: number, caseNo: number) {
    const g = gs();
    if (g.sideActive || caseNo < 2 || U.get().modal) return;
    this.sideT -= dt;
    if (this.sideT > 0) return;
    this.sideT = 120 + Math.random() * 60;
    const next = SIDE_CALLS.find((s) => !g.sideDone.includes(s.id));
    if (!next) return;
    setSideActive(next.id);
    subtitle(next.radio, 8000);
    this.audio.radio();
    notify(`📻 İsteğe bağlı çağrı: ${next.title} (ana görevi engellemez)`, 'task');
  }

  // ───────────────────────── kamera
  updateCamera(dt: number) {
    const cam = this.camera;
    cam.rotation.order = 'YXZ';
    let shake = 0;
    if (this.mode === 'foot') {
      const eye = new THREE.Vector3(this.pos.x, this.pos.y + 1.62, this.pos.z);
      if (this.fp) {
        cam.position.copy(eye);
        cam.rotation.set(this.pitch, this.yaw, 0);
      } else {
        const d = new THREE.Vector3(-Math.sin(this.yaw) * Math.cos(this.pitch), Math.sin(this.pitch), -Math.cos(this.yaw) * Math.cos(this.pitch));
        const o = new THREE.Vector3(this.pos.x, this.pos.y + 1.55, this.pos.z);
        const back = d.clone().multiplyScalar(-1);
        const dist = Math.max(0.6, this.rayClip(o, back, 3.4) - 0.3);
        cam.position.copy(o).addScaledVector(back, dist);
        cam.position.x += Math.cos(this.yaw) * 0.35 * (dist / 3.4);
        cam.position.z += -Math.sin(this.yaw) * 0.35 * (dist / 3.4);
        cam.rotation.set(this.pitch * 0.8 - 0.05, this.yaw, 0);
      }
    } else {
      this.orbitT -= dt;
      if (this.orbitT <= 0) { this.orbit *= 1 - Math.min(1, dt * 2.5); this.orbitP *= 1 - Math.min(1, dt * 2.5); }
      this.camH += angDiff(this.camH, this.ch) * Math.min(1, dt * 4);
      if (this.camMode === 0) {
        const a = this.camH + this.orbit;
        const dist = 7.2;
        const tx = this.cx, tz = this.cz;
        cam.position.set(tx - Math.sin(a) * dist * Math.cos(this.orbitP), 2.8 + dist * Math.sin(this.orbitP) + Math.abs(this.cspeed) * 0.01, tz - Math.cos(a) * dist * Math.cos(this.orbitP));
        cam.lookAt(tx + Math.sin(this.ch) * 3, 1.3, tz + Math.cos(this.ch) * 3);
      } else {
        const lx = 0.42, lz = 0.05;
        const wx = this.cx + Math.cos(this.ch) * lx + Math.sin(this.ch) * lz, wz = this.cz - Math.sin(this.ch) * lx + Math.cos(this.ch) * lz;
        cam.position.set(wx, 1.28, wz);
        cam.rotation.set(this.orbitP * 0.6, this.ch + Math.PI + this.orbit, 0);
        cam.rotation.y = this.ch + Math.PI + this.orbit;
      }
      shake = this.S.reduceShake ? 0 : Math.min(0.02, Math.abs(this.cspeed) * 0.0006);
      cam.fov = this.S.fov + Math.min(14, Math.abs(this.cspeed) * 0.35);
    }
    if (this.shake > 0 && !this.S.reduceShake) { shake += this.shake * 0.05; this.shake -= dt; }
    if (shake > 0) { cam.position.x += (Math.random() - 0.5) * shake; cam.position.y += (Math.random() - 0.5) * shake; }
    cam.updateProjectionMatrix();
  }

  dispose() {
    cancelAnimationFrame(this.raf);
    this.unsubs.forEach((u) => u());
    this.ro?.disconnect();
    this.renderer.domElement.remove();
    this.renderer.dispose();
  }
}
void lerp;
