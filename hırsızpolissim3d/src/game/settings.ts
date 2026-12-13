import type { Action } from './types';
import { createStore } from './mini';

export type PresetName = 'LOW' | 'MEDIUM' | 'HIGH' | 'MAX' | 'ÖZEL';

export interface Settings {
  preset: PresetName;
  renderScale: number;
  shadows: number; // 0 kapalı, 1 düşük, 2 orta, 3 yüksek
  aa: boolean;
  viewDist: number;
  effects: number; // 0 kapalı 1 temel 2 tam (parlama)
  reflections: boolean;
  traffic: number; // 0..4
  peds: number; // 0..4
  detail: number; // 0..3 çevre detayı
  fps: boolean;
  daytime: 'aksam' | 'gunduz';
  music: number;
  env: number;
  dialogue: number;
  engine: number;
  radio: number;
  fx: number;
  subtitles: boolean;
  textSize: number;
  sens: number;
  fov: number;
  reduceShake: boolean;
  reduceFlash: boolean;
  invertY: boolean;
  tts: boolean;
  keys: Record<Action, string>;
}

export const DEFAULT_KEYS: Record<Action, string> = {
  forward: 'KeyW', back: 'KeyS', left: 'KeyA', right: 'KeyD', run: 'ShiftLeft', jump: 'Space',
  interact: 'KeyE', siren: 'KeyF', lights: 'KeyG', camera: 'KeyC', view: 'KeyV', map: 'KeyM',
  casefile: 'Tab', hint: 'KeyH',
};

export const ACTION_LABELS: Record<Action, string> = {
  forward: 'İleri / Gaz', back: 'Geri / Fren', left: 'Sol', right: 'Sağ', run: 'Koş',
  jump: 'Zıpla / El freni', interact: 'Etkileşim / Araca bin-in', siren: 'Siren', lights: 'Çakar lamba',
  camera: 'Araç kamerası', view: 'Birinci/üçüncü kişi', map: 'Harita', casefile: 'Vaka dosyası', hint: 'Partnerden ipucu',
};

export const PRESETS: Record<Exclude<PresetName, 'ÖZEL'>, Partial<Settings>> = {
  LOW: { renderScale: 0.7, shadows: 0, aa: false, viewDist: 110, effects: 0, reflections: false, traffic: 1, peds: 1, detail: 0 },
  MEDIUM: { renderScale: 1, shadows: 1, aa: true, viewDist: 190, effects: 1, reflections: false, traffic: 2, peds: 2, detail: 1 },
  HIGH: { renderScale: 1, shadows: 2, aa: true, viewDist: 280, effects: 1, reflections: true, traffic: 3, peds: 3, detail: 2 },
  MAX: { renderScale: 1.25, shadows: 3, aa: true, viewDist: 420, effects: 2, reflections: true, traffic: 4, peds: 4, detail: 3 },
};

export const DEFAULT_SETTINGS: Settings = {
  preset: 'MEDIUM', renderScale: 1, shadows: 1, aa: true, viewDist: 190, effects: 1, reflections: false,
  traffic: 2, peds: 2, detail: 1, fps: false, daytime: 'aksam',
  music: 0.5, env: 0.7, dialogue: 0.8, engine: 0.7, radio: 0.6, fx: 0.8,
  subtitles: true, textSize: 1, sens: 1, fov: 70, reduceShake: false, reduceFlash: false, invertY: false, tts: false,
  keys: { ...DEFAULT_KEYS },
};

const KEY = 'mpki-ayarlar-v1';

function load(): Settings {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const p = JSON.parse(raw);
      return { ...DEFAULT_SETTINGS, ...p, keys: { ...DEFAULT_KEYS, ...(p.keys || {}) } };
    }
  } catch { /* yok say */ }
  return { ...DEFAULT_SETTINGS };
}

export const settingsStore = createStore<Settings>(load());

export function updateSettings(p: Partial<Settings>, markCustom = true) {
  const keys = Object.keys(p);
  const gfx = ['renderScale', 'shadows', 'aa', 'viewDist', 'effects', 'reflections', 'traffic', 'peds', 'detail'];
  const custom = markCustom && keys.some((k) => gfx.includes(k)) && !('preset' in p);
  settingsStore.set({ ...p, ...(custom ? { preset: 'ÖZEL' as PresetName } : {}) });
  try { localStorage.setItem(KEY, JSON.stringify(settingsStore.get())); } catch { /* dolu */ }
}

export function applyPreset(name: Exclude<PresetName, 'ÖZEL'>) {
  updateSettings({ ...PRESETS[name], preset: name }, false);
}

export function suggestPreset(): { preset: Exclude<PresetName, 'ÖZEL'>; reason: string } {
  const cores = navigator.hardwareConcurrency || 4;
  const mem = (navigator as unknown as { deviceMemory?: number }).deviceMemory || 4;
  let gpu = '';
  try {
    const c = document.createElement('canvas');
    const gl = (c.getContext('webgl2') || c.getContext('webgl')) as WebGLRenderingContext | null;
    const ext = gl?.getExtension('WEBGL_debug_renderer_info');
    if (gl && ext) gpu = String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL));
  } catch { /* yok */ }
  const weak = /swiftshader|llvmpipe|software|basic render/i.test(gpu);
  const integrated = /intel|uhd|hd graphics|iris|mali|adreno|apple m1 \(?basic/i.test(gpu);
  const strong = /rtx|gtx 1[0-9]|rx [5-9]|radeon pro|geforce|apple m[2-9]/i.test(gpu);
  if (weak || cores <= 2 || mem <= 2) return { preset: 'LOW', reason: `Ekran kartı/işlemci sınırlı görünüyor (${gpu || 'bilinmiyor'}, ${cores} çekirdek).` };
  if (strong && cores >= 8 && mem >= 8) return { preset: 'HIGH', reason: `Güçlü bir ekran kartı algılandı (${gpu}). MAX denemek istersen önce FPS sayacını aç.` };
  if (integrated || cores <= 4) return { preset: 'MEDIUM', reason: `Okul/ofis tipi bir bilgisayar gibi görünüyor (${gpu || 'bilinmiyor'}).` };
  return { preset: 'MEDIUM', reason: 'Dengeli ayar öneriliyor.' };
}

export const KEY_NAMES: Record<string, string> = {
  Space: 'Boşluk', ShiftLeft: 'Shift', ShiftRight: 'Sağ Shift', Tab: 'Tab', ControlLeft: 'Ctrl', AltLeft: 'Alt',
  ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→', Enter: 'Enter', Backspace: 'Geri Sil',
};
export function keyName(code: string) {
  if (KEY_NAMES[code]) return KEY_NAMES[code];
  if (code.startsWith('Key')) return code.slice(3);
  if (code.startsWith('Digit')) return code.slice(5);
  return code;
}
