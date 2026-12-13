import { createStore } from './mini';
import { CASES, ALL_LINKS, EV, NPCS, SIDE_CALLS, TAG_NODES } from './cases';
import type { CaseDef, Step } from './types';

export interface LookOpt { hair: string; skin: number; glasses: boolean; beard: boolean; cap: boolean; female: boolean }
export interface PlayerCfg { name: string; partner: string; look: LookOpt; pLook: LookOpt }
export interface CaseState {
  briefed: boolean; vis: string[]; terminal: boolean; concOk: boolean; authorized: boolean; done: boolean;
  wrongLinks: number; wrongConc: number; hints: number; hits: number; peds: number;
}
export interface Report { acc: number; drive: number; stars: number; trustDelta: number; found: string[]; missed: string[]; conc: string; rank: string }
export interface GameState {
  v: 1; cfg: PlayerCfg; caseNo: number; cs: Record<number, CaseState>;
  col: Record<string, { t: string; where: string }>; asked: string[]; links: string[];
  obs: { id: string; t: string; text: string; caseNo: number }[];
  trust: number; clock: number; reports: Record<number, Report>; sideDone: string[]; sideActive: string | null;
  pos?: { x: number; z: number; yaw: number; inCar: boolean; cx: number; cz: number; ch: number };
  tutorialSeen: boolean;
}

export const SAVE_KEY = 'mpki-kayit-v1';
export const G = createStore<{ g: GameState | null }>({ g: null });
export const gs = () => G.get().g as GameState;

// ───────── UI durumu
export interface Hud {
  speed: number; inCar: boolean; siren: boolean; lights: boolean; prompt: string; fps: number;
  px: number; pz: number; yaw: number; tx: number | null; tz: number | null; dist: number; bearing: number;
  route: [number, number][]; clock: string; inside: string; viewFp: boolean; camMode: number; locked: boolean;
}
export type Modal = { t: string; [k: string]: unknown };
export interface UIState {
  screen: 'menu' | 'setup' | 'game'; modal: Modal | null; notifs: { id: number; text: string; kind: string }[];
  sub: { id: number; text: string } | null; hud: Hud; loading: boolean; hasSave: boolean; perfWarn: boolean;
}
export const U = createStore<UIState>({
  screen: 'menu', modal: null, notifs: [], sub: null, loading: true, hasSave: false, perfWarn: false,
  hud: { speed: 0, inCar: false, siren: false, lights: false, prompt: '', fps: 0, px: 0, pz: 0, yaw: 0, tx: null, tz: null, dist: 0, bearing: 0, route: [], clock: '', inside: '', viewFp: true, camMode: 0, locked: false },
});

let nid = 1;
export function notify(text: string, kind = 'info') {
  const id = nid++;
  U.set((s) => ({ notifs: [...s.notifs.slice(-4), { id, text, kind }] }));
  setTimeout(() => U.set((s) => ({ notifs: s.notifs.filter((n) => n.id !== id) })), 5200);
}
let subTimer = 0;
export function subtitle(text: string, ms = 4500) {
  const id = nid++;
  U.set({ sub: { id, text } });
  clearTimeout(subTimer);
  subTimer = window.setTimeout(() => U.set((s) => (s.sub?.id === id ? { sub: null } : {})), ms);
}
export const openModal = (m: Modal | null) => U.set({ modal: m });

// ───────── yardımcılar
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
export function fmtClock(c: number, withDay = true) {
  const d = Math.floor(c / 1440) + 1, m = Math.floor(c % 1440);
  const t = `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
  return withDay ? `Gün ${d} — ${t}` : t;
}
const newCS = (): CaseState => ({ briefed: false, vis: [], terminal: false, concOk: false, authorized: false, done: false, wrongLinks: 0, wrongConc: 0, hints: 0, hits: 0, peds: 0 });

export const curCase = (): CaseDef | null => {
  const g = G.get().g;
  return g ? CASES[g.caseNo - 1] || null : null;
};
export const cstate = (n?: number): CaseState => {
  const g = gs();
  const k = n ?? g.caseNo;
  if (!g.cs[k]) g.cs[k] = newCS();
  return g.cs[k];
};

export function finalReady(g: GameState = gs()) {
  const tags = new Set<string>();
  ALL_LINKS.forEach((l) => { if (l.tag && g.links.includes(l.id)) tags.add(l.tag); });
  const indep = ['tread', 'strap', 'print'].filter((t) => tags.has(t)).length;
  return { indep, identity: tags.has('identity'), ok: indep >= 2 && tags.has('identity') };
}

export function stepDone(c: CaseDef, s: Step, g: GameState = gs()): boolean {
  const cs = g.cs[c.id] || newCS();
  switch (s.type) {
    case 'brief': return cs.briefed;
    case 'goto': return cs.vis.includes(s.place || '');
    case 'cctv': return c.ev.filter((e) => e.kind === 'cctv' && e.req).every((e) => g.col[e.id]);
    case 'interview': return c.npcs.every((n) => n.topics.filter((t) => t.req).every((t) => g.asked.includes(n.id + ':' + t.id)));
    case 'collect': return c.ev.filter((e) => e.req && (e.kind === 'physical' || e.kind === 'document' || e.kind === 'print')).every((e) => g.col[e.id]);
    case 'board': return c.id === 10 ? finalReady(g).ok : c.links.filter((l) => l.req).every((l) => g.links.includes(l.id));
    case 'terminal': return cs.terminal;
    case 'report': return cs.concOk;
    case 'authorize': return cs.authorized;
    case 'arrest': return cs.done;
  }
}
export const doneSteps = (c: CaseDef) => c.steps.filter((s) => stepDone(c, s)).map((s) => s.id);
export function activeStep(c: CaseDef | null): Step | null {
  if (!c) return null;
  return c.steps.find((s) => !stepDone(c, s)) || null;
}
export function optProgress(c: CaseDef) {
  const opt = c.ev.filter((e) => !e.req && e.kind !== 'statement');
  return { total: opt.length, found: opt.filter((e) => gs().col[e.id]).length };
}
export function reportReady(c: CaseDef) {
  return c.steps.filter((s) => s.type !== 'report' && s.type !== 'authorize' && s.type !== 'arrest').every((s) => stepDone(c, s));
}

// ───────── ilerleme bildirimi + kayıt
let lastDone: string[] = [];
let lastCase = 0;
export function checkProgress(silent = false) {
  const c = curCase();
  const g = G.get().g;
  if (!c || !g) return;
  const d = doneSteps(c);
  if (lastCase !== c.id) { lastCase = c.id; lastDone = d; return; }
  if (!silent) {
    d.filter((x) => !lastDone.includes(x)).forEach((id) => {
      const s = c.steps.find((q) => q.id === id)!;
      notify(`✓ Görev tamamlandı: ${s.text}`, 'ok');
    });
    const a = activeStep(c);
    if (d.length !== lastDone.length && a) setTimeout(() => notify(`→ Yeni görev: ${a.text}`, 'task'), 700);
  }
  lastDone = d;
}
let saveTimer = 0;
export function saveNow() {
  const g = G.get().g;
  if (!g) return;
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(g)); } catch { /* dolu */ }
}
function commit() {
  const g = G.get().g;
  if (!g) return;
  G.replace({ g: { ...g } });
  checkProgress();
  clearTimeout(saveTimer);
  saveTimer = window.setTimeout(saveNow, 200);
}
export const hasSave = () => { try { return !!localStorage.getItem(SAVE_KEY); } catch { return false; } };
export function deleteSave() { try { localStorage.removeItem(SAVE_KEY); } catch { /* yok */ } }

export function newGame(cfg: PlayerCfg) {
  const g: GameState = {
    v: 1, cfg, caseNo: 1, cs: { 1: newCS() }, col: {}, asked: [], links: [], obs: [], trust: 50, clock: 9 * 60 + 5,
    reports: {}, sideDone: [], sideActive: null, tutorialSeen: false,
  };
  lastCase = 0;
  G.replace({ g });
  checkProgress(true);
  saveNow();
}
export function loadGame(): boolean {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return false;
    const g = JSON.parse(raw) as GameState;
    if (g.v !== 1) return false;
    if (g.cfg.look.female === undefined) g.cfg.look.female = false;
    if (g.cfg.pLook.female === undefined) g.cfg.pLook.female = true;
    lastCase = 0;
    G.replace({ g });
    checkProgress(true);
    return true;
  } catch { return false; }
}

// ───────── eylemler
export function collect(id: string, silent = false) {
  const g = gs();
  const e = EV[id];
  if (!e || g.col[id]) return false;
  g.col[id] = { t: fmtClock(g.clock), where: e.source };
  if (!silent) notify(`🔎 ${e.kind === 'statement' ? 'İfade kaydedildi' : 'Delil kaydedildi'}: ${e.name}`, 'ev');
  commit();
  return true;
}
export function addObs(text: string) {
  const g = gs();
  g.obs.push({ id: 'o' + g.obs.length, t: fmtClock(g.clock), text, caseNo: g.caseNo });
  notify('📝 Not vaka dosyasına eklendi', 'ev');
  commit();
}
export function npcOf(id: string) {
  return NPCS.find((n) => n.id === id) || SIDE_CALLS.find((s) => s.npc.id === id)?.npc;
}
export function askTopic(npcId: string, topicId: string) {
  const g = gs();
  const n = npcOf(npcId);
  const t = n?.topics.find((x) => x.id === topicId);
  if (!n || !t) return;
  const key = npcId + ':' + topicId;
  if (!g.asked.includes(key)) g.asked.push(key);
  if (t.ev) collect(t.ev);
  if (npcId.startsWith('side_')) {
    const sid = npcId.slice(5);
    if (!g.sideDone.includes(sid)) {
      g.sideDone.push(sid);
      g.sideActive = null;
      g.trust = clamp(g.trust + (topicId === 'good' ? 2 : -1), 0, 100);
      notify(topicId === 'good' ? '👍 İsteğe bağlı çağrı tamamlandı: amir güveni arttı' : 'İsteğe bağlı çağrı kapandı: daha nazik olabilirdin', topicId === 'good' ? 'ok' : 'warn');
    }
  }
  commit();
}
export function topicUnlocked(t: { needs?: string }) {
  return !t.needs || !!gs().col[t.needs];
}
export function setBriefed() {
  cstate().briefed = true;
  notify('📁 Dosya alındı. Vaka dosyasına Tab ile ulaşabilirsin.', 'ok');
  commit();
}
export function visit(place: string) {
  const cs = cstate();
  if (cs.vis.includes(place)) return;
  cs.vis.push(place);
  commit();
}
export function markTerminal() {
  cstate().terminal = true;
  commit();
}
export function boardNodeIds(caseNo: number): string[] {
  const g = gs();
  const ids = new Set<string>();
  Object.keys(g.col).forEach((id) => {
    const e = EV[id];
    if (!e) return;
    if (e.case === caseNo) ids.add(id);
    else if (caseNo === 10 && TAG_NODES.has(id)) ids.add(id);
  });
  ALL_LINKS.filter((l) => l.tag).forEach((l) => {
    const ea = EV[l.a], eb = EV[l.b];
    if (ea.case === caseNo && g.col[l.b]) ids.add(l.b);
    if (eb.case === caseNo && g.col[l.a]) ids.add(l.a);
  });
  return [...ids].sort((a, b) => (EV[a].case - EV[b].case) || (EV[a].kind > EV[b].kind ? 1 : -1));
}
export function tryLink(a: string, b: string): { ok: boolean; text: string; dup?: boolean } {
  const g = gs();
  const l = ALL_LINKS.find((x) => (x.a === a && x.b === b) || (x.a === b && x.b === a));
  if (l && g.col[l.a] && g.col[l.b]) {
    if (g.links.includes(l.id)) return { ok: true, dup: true, text: 'Bu bağlantıyı zaten kurdun.' };
    g.links.push(l.id);
    notify('🔗 Doğru bağlantı: vaka muhakemesi güncellendi', 'ok');
    commit();
    return { ok: true, text: l.text };
  }
  cstate().wrongLinks++;
  commit();
  return { ok: false, text: 'Bu iki kanıt arasında doğrudan bir bağlantıyı gösteren dayanak yok. Tarih, saat, kaynak ve ayrıntıları karşılaştır; gerekirse bir delili başka bir kanıtla eşleştir. (Teori kilitlenmez, tekrar deneyebilirsin.)' };
}
export function chooseConclusion(i: number) {
  const c = curCase()!;
  const o = c.conclusion.opts[i];
  const cs = cstate();
  if (o.ok) {
    cs.concOk = true;
    if (c.id === 10) cs.authorized = true;
    commit();
  } else {
    cs.wrongConc++;
    gs().trust = clamp(gs().trust - 2, 0, 100);
    notify('⚠ Desteklenmeyen sonuç: amir güveni azaldı', 'warn');
    commit();
  }
  return o;
}
export function useHint(): string {
  const c = curCase()!;
  const cs = cstate();
  const name = gs().cfg.partner;
  if (cs.hints >= 3) return `${name}: Daha fazla ipucu veremem; şimdiye kadar bulduklarını vaka dosyasında tekrar gözden geçir.`;
  const h = c.hints[cs.hints] || c.hints[c.hints.length - 1];
  cs.hints++;
  commit();
  return `${name}: ${h}`;
}
export function addHit(kind: 'car' | 'ped') {
  const cs = cstate();
  if (kind === 'car') cs.hits++; else cs.peds++;
  notify(kind === 'car' ? '⚠ Çarpışma: güvenli sürüş puanı düştü' : '⚠ Yayaya yaklaşma: güvenli sürüş puanı düştü', 'warn');
  clearTimeout(saveTimer);
  saveTimer = window.setTimeout(saveNow, 400);
}
export function setPos(p: GameState['pos']) {
  const g = G.get().g;
  if (g) g.pos = p;
}
export function tickClock(dm: number) {
  const g = G.get().g;
  if (g) g.clock += dm;
}
export function setSideActive(id: string | null) {
  const g = gs();
  g.sideActive = id;
  commit();
}
export function markTutorial() {
  gs().tutorialSeen = true;
  commit();
}

export function finishCase() {
  const g = gs();
  const c = curCase()!;
  const cs = cstate();
  cs.done = true;
  const acc = clamp(100 - cs.wrongLinks * 6 - cs.wrongConc * 12 - cs.hints * 4, 40, 100);
  const opt = c.ev.filter((e) => !e.req && e.kind !== 'statement');
  const found = c.ev.filter((e) => g.col[e.id]).map((e) => e.id);
  const missed = opt.filter((e) => !g.col[e.id]).map((e) => e.id);
  const drive = clamp(100 - cs.hits * 6 - cs.peds * 15, 0, 100);
  const stars = acc >= 90 && missed.length === 0 ? 3 : acc >= 75 ? 2 : 1;
  const trustDelta = Math.round((acc - 70) / 8 + (drive - 80) / 20);
  g.trust = clamp(g.trust + trustDelta, 0, 100);
  const done = Object.values(g.cs).filter((x) => x.done).length;
  const conc = c.conclusion.opts.find((o) => o.ok)!.t;
  g.reports[c.id] = { acc, drive, stars, trustDelta, found, missed, conc, rank: ['Polis Memuru', 'Başpolis Memuru', 'Komiser Yardımcısı', 'Komiser'][Math.min(3, Math.floor(done / 3))] };
  g.caseNo = c.id + 1;
  if (g.caseNo <= 10 && !g.cs[g.caseNo]) g.cs[g.caseNo] = newCS();
  lastCase = 0;
  G.replace({ g: { ...g } });
  checkProgress(true);
  saveNow();
  openModal({ t: 'report', n: c.id });
}

export function penalize(msg: string, n = 1) {
  const cs = cstate();
  cs.wrongLinks += n;
  gs().trust = clamp(gs().trust - 1, 0, 100);
  notify(`⚠ ${msg}`, 'warn');
  commit();
}
export function setTrust(d: number) {
  const g = gs();
  g.trust = clamp(g.trust + d, 0, 100);
  commit();
}
