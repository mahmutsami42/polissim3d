import { useEffect, useState } from 'react';
import { ACTION_LABELS, DEFAULT_KEYS, applyPreset, keyName, settingsStore, suggestPreset, updateSettings, type PresetName } from '../game/settings';
import type { Action } from '../game/types';
import { useStore } from '../game/mini';
import { Btn, Select, Slider, Toggle } from './kit';

const PRESET_INFO: Record<string, string> = {
  LOW: 'Gölgeler kapalı, kısa görüş mesafesi, az trafik. Okul/ofis bilgisayarları için.',
  MEDIUM: 'Temel gölgeler, dengeli ayrıntı ve normal sokak hareketliliği.',
  HIGH: 'Yüksek kaliteli gölgeler, yansımalar, uzun görüş mesafesi, yoğun çevre.',
  MAX: 'En yüksek gölge çözünürlüğü, parlama efekti, yansımalar, en yoğun trafik/yaya.',
};

export function PresetRow({ compact }: { compact?: boolean }) {
  const preset = useStore(settingsStore, (s) => s.preset);
  const [warn, setWarn] = useState(false);
  const [sug, setSug] = useState<{ preset: Exclude<PresetName, 'ÖZEL'>; reason: string } | null>(null);
  return (
    <div>
      <div className="flex gap-2 flex-wrap">
        {(['LOW', 'MEDIUM', 'HIGH', 'MAX'] as const).map((p) => (
          <button key={p} onClick={() => { if (p === 'MAX' && preset !== 'MAX') setWarn(true); else { setWarn(false); applyPreset(p); } }}
            className={`px-4 py-2 rounded-md border text-sm font-bold ${preset === p ? 'bg-amber-500 text-slate-900 border-amber-300' : 'bg-slate-800 text-slate-200 border-slate-600 hover:bg-slate-700'}`}>
            {p}
          </button>
        ))}
        {preset === 'ÖZEL' && <span className="px-3 py-2 text-sm text-amber-200">Özel ayar</span>}
        <Btn kind="ghost" onClick={() => setSug(suggestPreset())}>Otomatik öneri</Btn>
      </div>
      {!compact && PRESET_INFO[preset] && <p className="text-xs text-slate-400 mt-2">{PRESET_INFO[preset]}</p>}
      {warn && (
        <div className="mt-2 p-3 rounded border border-red-500 bg-red-950/60 text-sm">
          ⚠ MAX ayarı ağır çalışır; ortalama ve okul bilgisayarlarında takılmalara neden olabilir. Önce FPS sayacını açıp denemeni öneririz. Düşük performansta LOW veya MEDIUM'a geçebilirsin.
          <div className="flex gap-2 mt-2"><Btn kind="danger" onClick={() => { applyPreset('MAX'); updateSettings({ fps: true }); setWarn(false); }}>Yine de MAX uygula</Btn><Btn kind="ghost" onClick={() => setWarn(false)}>Vazgeç</Btn></div>
        </div>
      )}
      {sug && (
        <div className="mt-2 p-3 rounded border border-sky-500 bg-sky-950/50 text-sm">
          Önerilen ön ayar: <b className="text-amber-300">{sug.preset}</b>. {sug.reason}
          <div className="mt-2"><Btn kind="gold" onClick={() => { applyPreset(sug.preset); setSug(null); }}>{sug.preset} ayarını uygula</Btn></div>
        </div>
      )}
    </div>
  );
}

export function SettingsPanel() {
  const s = useStore(settingsStore, (x) => x);
  const [tab, setTab] = useState<'grafik' | 'ses' | 'erisim' | 'tus'>('grafik');
  const [listen, setListen] = useState<Action | null>(null);
  const [msg, setMsg] = useState('');
  useEffect(() => {
    if (!listen) return;
    const h = (e: KeyboardEvent) => {
      e.preventDefault(); e.stopPropagation();
      if (e.code === 'Escape') { setListen(null); return; }
      const clash = (Object.entries(s.keys) as [Action, string][]).find(([a, c]) => c === e.code && a !== listen);
      if (clash) { setMsg(`"${keyName(e.code)}" tuşu zaten "${ACTION_LABELS[clash[0]]}" eylemine atanmış. Önce onu değiştir.`); return; }
      updateSettings({ keys: { ...s.keys, [listen]: e.code } });
      setMsg(''); setListen(null);
    };
    window.addEventListener('keydown', h, true);
    return () => window.removeEventListener('keydown', h, true);
  }, [listen, s.keys]);
  const tabs: [typeof tab, string][] = [['grafik', 'Grafik'], ['ses', 'Ses'], ['erisim', 'Erişilebilirlik'], ['tus', 'Tuşlar']];
  return (
    <div>
      <div className="flex gap-1 mb-4 border-b border-slate-700">
        {tabs.map(([k, l]) => <button key={k} onClick={() => setTab(k)} className={`px-4 py-2 text-sm rounded-t ${tab === k ? 'bg-slate-700 text-amber-300' : 'text-slate-300 hover:bg-slate-800'}`}>{l}</button>)}
      </div>
      {tab === 'grafik' && (
        <div>
          <PresetRow />
          <div className="mt-4 grid gap-0.5">
            <Slider label="Çözünürlük ölçeği" value={s.renderScale} min={0.5} max={1.5} step={0.05} onChange={(v) => updateSettings({ renderScale: v })} fmt={(v) => `${Math.round(v * 100)}%`} />
            <Slider label="Görüş mesafesi" value={s.viewDist} min={80} max={450} step={10} onChange={(v) => updateSettings({ viewDist: v })} fmt={(v) => `${v} m`} />
            <Select label="Gölge kalitesi" value={s.shadows} options={[[0, 'Kapalı'], [1, 'Düşük (1024)'], [2, 'Orta (2048)'], [3, 'Yüksek (4096)']]} onChange={(v) => updateSettings({ shadows: Number(v) })} />
            <Select label="Efektler" value={s.effects} options={[[0, 'Kapalı'], [1, 'Temel (ışık parlamaları)'], [2, 'Tam (bloom dahil)']]} onChange={(v) => updateSettings({ effects: Number(v) })} />
            <Select label="Çevre ayrıntısı" value={s.detail} options={[[0, 'Minimum'], [1, 'Normal'], [2, 'Yüksek'], [3, 'Maksimum']]} onChange={(v) => updateSettings({ detail: Number(v) })} />
            <Select label="Trafik yoğunluğu" value={s.traffic} options={[[0, 'Yok'], [1, 'Az'], [2, 'Normal'], [3, 'Yoğun'], [4, 'Çok yoğun']]} onChange={(v) => updateSettings({ traffic: Number(v) })} />
            <Select label="Yaya yoğunluğu" value={s.peds} options={[[0, 'Yok'], [1, 'Az'], [2, 'Normal'], [3, 'Yoğun'], [4, 'Çok yoğun']]} onChange={(v) => updateSettings({ peds: Number(v) })} />
            <Select label="Gün zamanı" value={s.daytime} options={[['aksam', 'Akşam'], ['gunduz', 'Gündüz']]} onChange={(v) => updateSettings({ daytime: v })} />
            <Toggle label="Yansımalar" value={s.reflections} onChange={(v) => updateSettings({ reflections: v })} hint="(cam ve boya parlaklığı)" />
            <Toggle label="Kenar yumuşatma (AA)" value={s.aa} onChange={(v) => updateSettings({ aa: v })} hint="(değişince görüntü yeniden kurulur)" />
            <Toggle label="FPS sayacını göster" value={s.fps} onChange={(v) => updateSettings({ fps: v })} />
          </div>
        </div>
      )}
      {tab === 'ses' && (
        <div>
          <Slider label="Müzik" value={s.music} min={0} max={1} onChange={(v) => updateSettings({ music: v })} />
          <Slider label="Ortam sesleri" value={s.env} min={0} max={1} onChange={(v) => updateSettings({ env: v })} />
          <Slider label="Diyalog" value={s.dialogue} min={0} max={1} onChange={(v) => updateSettings({ dialogue: v })} />
          <Slider label="Motor" value={s.engine} min={0} max={1} onChange={(v) => updateSettings({ engine: v })} />
          <Slider label="Telsiz" value={s.radio} min={0} max={1} onChange={(v) => updateSettings({ radio: v })} />
          <Slider label="Efektler (siren, adım)" value={s.fx} min={0} max={1} onChange={(v) => updateSettings({ fx: v })} />
          <Toggle label="Diyalogları tarayıcının Türkçe sesiyle oku" value={s.tts} onChange={(v) => updateSettings({ tts: v })} hint="(tarayıcıda Türkçe ses yüklüyse çalışır)" />
          <p className="text-xs text-slate-400 mt-3">Tüm sesler tarayıcıda üretilir; dış dosya yüklenmez.</p>
        </div>
      )}
      {tab === 'erisim' && (
        <div>
          <Toggle label="Altyazılar" value={s.subtitles} onChange={(v) => updateSettings({ subtitles: v })} />
          <Slider label="Yazı boyutu" value={s.textSize} min={0.8} max={1.5} step={0.05} onChange={(v) => updateSettings({ textSize: v })} fmt={(v) => `${Math.round(v * 100)}%`} />
          <Slider label="Fare hassasiyeti" value={s.sens} min={0.3} max={2.5} step={0.05} onChange={(v) => updateSettings({ sens: v })} fmt={(v) => v.toFixed(2)} />
          <Slider label="Görüş açısı (FOV)" value={s.fov} min={55} max={100} step={1} onChange={(v) => updateSettings({ fov: v })} fmt={(v) => `${v}°`} />
          <Toggle label="Kamera sarsıntısını azalt" value={s.reduceShake} onChange={(v) => updateSettings({ reduceShake: v })} />
          <Toggle label="Yanıp sönen efektleri azalt (çakar, parlama)" value={s.reduceFlash} onChange={(v) => updateSettings({ reduceFlash: v })} />
          <Toggle label="Fareyi dikey ters çevir" value={s.invertY} onChange={(v) => updateSettings({ invertY: v })} />
        </div>
      )}
      {tab === 'tus' && (
        <div>
          <div className="grid sm:grid-cols-2 gap-x-6">
            {(Object.keys(ACTION_LABELS) as Action[]).map((a) => (
              <div key={a} className="flex items-center justify-between py-1 text-sm border-b border-slate-800">
                <span className="text-slate-300">{ACTION_LABELS[a]}</span>
                <button onClick={() => { setListen(a); setMsg(''); }} className={`min-w-24 px-3 py-1 rounded border ${listen === a ? 'bg-amber-500 text-slate-900 border-amber-300 animate-pulse' : 'bg-slate-800 border-slate-600 text-amber-200 hover:bg-slate-700'}`}>
                  {listen === a ? 'Bir tuşa bas…' : keyName(s.keys[a])}
                </button>
              </div>
            ))}
          </div>
          {msg && <p className="mt-2 text-sm text-red-300">{msg}</p>}
          <p className="text-xs text-slate-400 mt-2">Esc: duraklat (değiştirilemez). Bir tuş başka bir eyleme atanmışsa çakışma uyarısı verilir.</p>
          <div className="mt-3"><Btn kind="ghost" onClick={() => updateSettings({ keys: { ...DEFAULT_KEYS } })}>Varsayılana döndür</Btn></div>
        </div>
      )}
    </div>
  );
}
