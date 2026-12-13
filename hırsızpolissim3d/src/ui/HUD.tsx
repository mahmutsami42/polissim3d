import { useEffect, useRef } from 'react';
import { G, U, activeStep, optProgress, stepDone } from '../game/store';
import { CASES, SIDE_CALLS } from '../game/cases';
import { settingsStore, applyPreset, keyName } from '../game/settings';
import { useStore } from '../game/mini';
import { drawMap } from './mapdraw';

export function HUD() {
  const hud = useStore(U, (s) => s.hud);
  const notifs = useStore(U, (s) => s.notifs);
  const sub = useStore(U, (s) => s.sub);
  const perf = useStore(U, (s) => s.perfWarn);
  const modal = useStore(U, (s) => s.modal);
  const g = useStore(G, (s) => s.g);
  const S = useStore(settingsStore, (s) => s);
  const cv = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = cv.current?.getContext('2d');
    if (c) drawMap(c, 176, hud, false);
  }, [hud]);
  if (!g) return null;
  const c = CASES[g.caseNo - 1];
  const act = c ? activeStep(c) : null;
  const opt = c ? optProgress(c) : { found: 0, total: 0 };
  const side = g.sideActive ? SIDE_CALLS.find((x) => x.id === g.sideActive) : null;
  return (
    <div className="absolute inset-0 pointer-events-none select-none text-white" style={{ zIndex: 10 }}>
      {/* Görev paneli */}
      <div className="absolute top-3 left-3 w-[21rem] max-w-[46vw] bg-slate-950/75 border border-slate-600/70 rounded-lg shadow-lg backdrop-blur-sm">
        <div className="px-3 py-1.5 bg-blue-950/80 rounded-t-lg border-b border-slate-600/70 text-xs font-bold tracking-wider text-amber-300">
          {c ? `VAKA ${c.id} — ${c.title.toUpperCase()}` : 'KAMPANYA TAMAMLANDI'}
        </div>
        <div className="px-3 py-2 text-[13px] leading-snug space-y-0.5">
          {c ? c.steps.map((s) => {
            const done = stepDone(c, s);
            const isAct = act?.id === s.id;
            return (
              <div key={s.id} className={done ? 'text-emerald-300' : isAct ? 'text-amber-200 font-bold' : 'text-slate-300'}>
                <span className="inline-block w-5">{done ? '✓' : isAct ? '→' : '□'}</span>{s.text}
              </div>
            );
          }) : <div className="text-emerald-300">✓ Tüm vakalar çözüldü. Mahalle güvende!</div>}
          {c && opt.total > 0 && (
            <div className="mt-1.5 pt-1.5 border-t border-slate-700 text-[12px] text-sky-200">İsteğe bağlı: ek ipuçlarını bul ({opt.found}/{opt.total})</div>
          )}
          {side && <div className="text-[12px] text-sky-200">İsteğe bağlı: 📻 Telsiz çağrısı — {side.title}</div>}
        </div>
      </div>

      {/* Mini harita + GPS */}
      <div className="absolute top-3 right-3 flex flex-col items-end gap-1">
        <div className="relative">
          <canvas ref={cv} width={176} height={176} className="rounded-lg border-2 border-slate-500 shadow-lg" style={{ width: 176, height: 176 }} />
          <div className="absolute left-1 top-1 bg-black/60 rounded px-1.5 py-0.5 text-[11px]">🕒 {hud.clock}</div>
        </div>
        {hud.tx !== null && (
          <div className="flex items-center gap-2 bg-slate-950/80 border border-slate-600 rounded-lg px-2.5 py-1">
            <div style={{ transform: `rotate(${hud.bearing}rad)` }} className="text-2xl leading-none text-cyan-300 w-6 text-center">▲</div>
            <div className="text-xs"><div className="text-slate-400">GPS • Hedef</div><div className="font-bold text-cyan-200">{Math.round(hud.dist)} m</div></div>
          </div>
        )}
        {hud.inside && <div className="bg-slate-950/70 text-xs px-2 py-0.5 rounded border border-slate-600">📍 {hud.inside}</div>}
        {S.fps && <div className="bg-black/70 text-xs px-2 py-0.5 rounded text-lime-300">{hud.fps} FPS</div>}
      </div>

      {/* nişangah */}
      {!hud.inCar && hud.viewFp && !modal && <div className={`absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full ${hud.prompt ? 'w-2.5 h-2.5 bg-amber-300' : 'w-1.5 h-1.5 bg-white/70'}`} />}
      {hud.prompt && !modal && (
        <div className="absolute left-1/2 top-[58%] -translate-x-1/2 bg-slate-950/85 border border-amber-400 text-amber-200 px-4 py-2 rounded-lg text-sm font-semibold shadow-lg">
          {hud.prompt.replace('E —', `[${keyName(S.keys.interact)}] —`)}
        </div>
      )}

      {/* Bildirimler */}
      <div className="absolute right-3 top-[17rem] w-72 space-y-1.5">
        {notifs.map((n) => (
          <div key={n.id} className={`px-3 py-1.5 rounded border text-[13px] shadow ${n.kind === 'ok' ? 'bg-emerald-900/85 border-emerald-500' : n.kind === 'warn' ? 'bg-red-900/85 border-red-500' : n.kind === 'ev' ? 'bg-amber-900/85 border-amber-500' : 'bg-slate-900/85 border-sky-600'}`}>{n.text}</div>
        ))}
      </div>

      {/* Araç göstergesi */}
      {hud.inCar && (
        <div className="absolute right-4 bottom-4 bg-slate-950/80 border border-slate-600 rounded-xl px-5 py-3 text-right">
          <div className="text-4xl font-bold tabular-nums">{Math.round(hud.speed)}<span className="text-sm text-slate-400 ml-1">km/sa</span></div>
          <div className="flex gap-3 justify-end text-xs mt-1">
            <span className={hud.siren ? 'text-red-400 font-bold' : 'text-slate-500'}>🔊 Siren [{keyName(S.keys.siren)}]</span>
            <span className={hud.lights ? 'text-blue-400 font-bold' : 'text-slate-500'}>🚨 Çakar [{keyName(S.keys.lights)}]</span>
          </div>
          <div className="text-[11px] text-slate-400 mt-1">Kamera [{keyName(S.keys.camera)}]: {hud.camMode ? 'Kokpit' : 'Takip'} • El freni [Boşluk]</div>
        </div>
      )}

      {/* Alt bilgi */}
      <div className="absolute left-3 bottom-3 text-[11px] text-slate-300 bg-black/40 rounded px-2 py-1">
        [{keyName(S.keys.casefile)}] Vaka dosyası • [{keyName(S.keys.map)}] Harita • [{keyName(S.keys.hint)}] Partnerden ipucu • [Esc] Duraklat
      </div>

      {/* Altyazı */}
      {S.subtitles && sub && (
        <div className="absolute left-1/2 bottom-16 -translate-x-1/2 max-w-3xl w-[80vw] text-center">
          <span className="inline-block bg-black/80 text-white px-4 py-2 rounded-lg leading-snug" style={{ fontSize: '1.05rem' }}>{sub.text}</span>
        </div>
      )}

      {!hud.locked && !modal && (
        <div className="absolute left-1/2 top-24 -translate-x-1/2 bg-slate-950/85 border border-amber-400 text-amber-200 px-4 py-2 rounded-lg text-sm pointer-events-none">
          Fareyi yakalamak için oyun ekranına tıkla
        </div>
      )}

      {perf && (
        <div className="absolute left-1/2 bottom-28 -translate-x-1/2 bg-red-950/90 border border-red-500 rounded-lg px-4 py-2 text-sm pointer-events-auto flex gap-3 items-center">
          ⚠ Performans düşük görünüyor.
          <button className="px-2 py-1 bg-amber-500 text-slate-900 rounded font-bold" onClick={() => { applyPreset('LOW'); U.set({ perfWarn: false }); }}>LOW'a geç</button>
          <button className="px-2 py-1 bg-slate-700 rounded" onClick={() => U.set({ perfWarn: false })}>Kapat</button>
        </div>
      )}
    </div>
  );
}
