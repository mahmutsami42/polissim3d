import { useEffect, useRef, useState } from 'react';
import { G, addObs, collect, openModal, notify } from '../game/store';
import { CASES } from '../game/cases';
import { useStore } from '../game/mini';
import type { CamActor, CamDef } from '../game/types';
import { Btn, Modal } from './kit';

const W = 640, H = 360;
const toSec = (s: string) => { const [a, b, c] = s.split(':').map(Number); return a * 3600 + b * 60 + c; };
const fmt = (sec: number) => { const s = Math.floor(sec) % 86400; return `${String(Math.floor(s / 3600)).padStart(2, '0')}:${String(Math.floor((s % 3600) / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`; };

function pathAt(a: CamActor, t: number): [number, number] {
  const p = a.p;
  if (t <= p[0][0]) return [p[0][1], p[0][2]];
  for (let i = 1; i < p.length; i++) {
    if (t <= p[i][0]) { const u = (t - p[i - 1][0]) / Math.max(0.001, p[i][0] - p[i - 1][0]); return [p[i - 1][1] + (p[i][1] - p[i - 1][1]) * u, p[i - 1][2] + (p[i][2] - p[i - 1][2]) * u]; }
  }
  const l = p[p.length - 1];
  return [l[1], l[2]];
}

function drawFigure(c: CanvasRenderingContext2D, a: CamActor, x: number, y: number, t: number, zoom: boolean, moving: boolean) {
  const sc = (0.5 + 0.9 * Math.max(0, Math.min(1.2, y / H))) * (a.s ?? 1) * 1.05;
  const bob = moving ? Math.sin(t * 9) * 2 * sc : 0;
  c.save(); c.translate(x, y + bob);
  c.fillStyle = 'rgba(0,0,0,0.35)'; c.beginPath(); c.ellipse(0, 2 * sc, 14 * sc, 4 * sc, 0, 0, 7); c.fill();
  if (a.bag) { c.fillStyle = '#6b7280'; c.fillRect(-9 * sc, -40 * sc, 18 * sc, 24 * sc); }
  c.fillStyle = a.c; c.beginPath(); c.roundRect(-10 * sc, -42 * sc, 20 * sc, 30 * sc, 5 * sc); c.fill();
  c.fillStyle = '#1f2937'; c.fillRect(-8 * sc, -12 * sc, 6 * sc, 12 * sc + (moving ? Math.sin(t * 9) * 3 : 0)); c.fillRect(2 * sc, -12 * sc, 6 * sc, 12 * sc - (moving ? Math.sin(t * 9) * 3 : 0));
  c.fillStyle = '#d6b39a'; c.beginPath(); c.arc(0, -50 * sc, 7.5 * sc, 0, 7); c.fill();
  if (a.hat) { c.fillStyle = '#111827'; c.fillRect(-8 * sc, -58 * sc, 16 * sc, 5 * sc); c.fillRect(-8 * sc, -54 * sc, 20 * sc, 2 * sc); }
  if (a.strap) { c.strokeStyle = zoom ? '#ef4444' : '#a3a3a3'; c.lineWidth = Math.max(1, 2 * sc); c.beginPath(); c.moveTo(-8 * sc, -40 * sc); c.lineTo(5 * sc, -18 * sc); c.stroke(); }
  for (const [t0, t1, kind] of a.h || []) if (t >= t0 && t <= t1) {
    const hx = 10 * sc, hy = -22 * sc;
    if (kind === 'pen') { ['#ef4444', '#3b82f6', '#22c55e', '#f59e0b'].forEach((col, i) => { c.fillStyle = col; c.fillRect(hx + i * 3 * sc, hy, 2.5 * sc, 11 * sc); }); }
    else if (kind === 'wallet') { c.fillStyle = '#7c4a21'; c.fillRect(hx, hy, 10 * sc, 7 * sc); }
    else if (kind === 'phone') { c.fillStyle = '#38bdf8'; c.fillRect(hx, hy, 5 * sc, 9 * sc); }
    else if (kind === 'package') { c.fillStyle = '#b08968'; c.fillRect(hx, hy - 4 * sc, 14 * sc, 10 * sc); }
    else if (kind === 'ball') { c.fillStyle = '#f5f5f5'; c.beginPath(); c.arc(hx + 4 * sc, hy + 3 * sc, 5 * sc, 0, 7); c.fill(); }
    else if (kind === 'bike') { c.strokeStyle = '#2563eb'; c.lineWidth = 2 * sc; c.beginPath(); c.arc(hx - 4 * sc, hy + 18 * sc, 8 * sc, 0, 7); c.arc(hx + 18 * sc, hy + 18 * sc, 8 * sc, 0, 7); c.moveTo(hx - 4 * sc, hy + 18 * sc); c.lineTo(hx + 6 * sc, hy + 4 * sc); c.lineTo(hx + 18 * sc, hy + 18 * sc); c.stroke(); }
  }
  if (zoom) { c.fillStyle = '#fde047'; c.font = `${Math.max(9, 11 * sc)}px sans-serif`; c.textAlign = 'center'; c.fillText(a.l, 0, -64 * sc); }
  c.restore();
}

function drawScene(c: CanvasRenderingContext2D, cam: CamDef, t: number, zoom: boolean, focus: [number, number], tm: number) {
  c.save();
  if (zoom) { c.translate(W / 2, H / 2); c.scale(2.6, 2.6); c.translate(-focus[0] * W, -focus[1] * H); }
  const grad = c.createLinearGradient(0, 0, 0, H);
  if (cam.bg === 'room') { grad.addColorStop(0, '#59616b'); grad.addColorStop(0.2, '#3d444d'); grad.addColorStop(1, '#2a2e34'); }
  else if (cam.bg === 'street') { grad.addColorStop(0, '#3b4252'); grad.addColorStop(0.5, '#2f343c'); grad.addColorStop(1, '#25282d'); }
  else if (cam.bg === 'park') { grad.addColorStop(0, '#3f5f47'); grad.addColorStop(1, '#2a4630'); }
  else { grad.addColorStop(0, '#41444a'); grad.addColorStop(1, '#2b2d31'); }
  c.fillStyle = grad; c.fillRect(-W, -H, W * 3, H * 3);
  if (cam.bg === 'room') { c.fillStyle = '#2e343b'; c.fillRect(0, 0, W, H * 0.2); c.strokeStyle = 'rgba(255,255,255,0.06)'; for (let i = 0; i < 12; i++) { c.beginPath(); c.moveTo(W / 2 + (i - 6) * 20, H * 0.2); c.lineTo(W / 2 + (i - 6) * 110, H); c.stroke(); } }
  if (cam.bg === 'lot') { c.strokeStyle = 'rgba(255,255,255,0.35)'; c.lineWidth = 3; for (let i = 0; i < 8; i++) { c.beginPath(); c.moveTo(i * 90 + 20, H * 0.3); c.lineTo(i * 90 + 20, H * 0.55); c.stroke(); } }
  for (const [x, y, w, h, col, label] of cam.furn) {
    c.fillStyle = col; c.globalAlpha = 0.8; c.fillRect(x * W, y * H, w * W, h * H); c.globalAlpha = 1;
    c.strokeStyle = 'rgba(0,0,0,0.5)'; c.strokeRect(x * W, y * H, w * W, h * H);
    if (label) { c.fillStyle = 'rgba(255,255,255,0.8)'; c.font = '10px sans-serif'; c.textAlign = 'center'; c.fillText(label, (x + w / 2) * W, (y + h / 2) * H + 3); }
  }
  const acts = cam.actors.map((a) => { const [x, y] = pathAt(a, t); return { a, x: x * W, y: y * H, mv: Math.abs(pathAt(a, t + 0.4)[0] - x) + Math.abs(pathAt(a, t + 0.4)[1] - y) > 0.002 }; }).sort((p, q) => p.y - q.y);
  for (const o of acts) {
    if (cam.bg === 'lot' && o.a.l.startsWith('Gri')) { // araç çiz
      c.save(); c.translate(o.x, o.y); c.fillStyle = '#7b8089'; c.beginPath(); c.roundRect(-34, -22, 68, 26, 7); c.fill(); c.fillStyle = '#2a3340'; c.fillRect(-18, -30, 36, 10); c.fillStyle = '#111'; c.fillRect(-26, 2, 12, 5); c.fillRect(14, 2, 12, 5); c.restore();
    } else drawFigure(c, o.a, o.x, o.y, tm, zoom, o.mv);
  }
  c.restore();
  // yakınlaştırma çerçevesi + efektler
  if (cam.night) { c.fillStyle = 'rgba(0,25,40,0.28)'; c.fillRect(0, 0, W, H); }
  c.fillStyle = 'rgba(0,0,0,0.12)'; for (let y = 0; y < H; y += 3) c.fillRect(0, y, W, 1);
  for (let i = 0; i < 40; i++) { c.fillStyle = `rgba(255,255,255,${Math.random() * 0.08})`; c.fillRect(Math.random() * W, Math.random() * H, 2, 1); }
  const v = c.createRadialGradient(W / 2, H / 2, H * 0.4, W / 2, H / 2, H * 0.9); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,0.55)');
  c.fillStyle = v; c.fillRect(0, 0, W, H);
}

function drawDetail(c: CanvasRenderingContext2D, kind: string) {
  const w = 280, h = 180;
  c.fillStyle = '#0b1210'; c.fillRect(0, 0, w, h);
  c.textAlign = 'center';
  const cap = (t: string) => { c.fillStyle = '#facc15'; c.font = 'bold 13px sans-serif'; c.fillText(t, w / 2, h - 10); };
  if (kind === 'strap') {
    c.fillStyle = '#6b7280'; c.fillRect(30, 20, 220, 120);
    c.fillStyle = '#374151'; c.fillRect(40, 60, 200, 28);
    c.strokeStyle = '#ef4444'; c.lineWidth = 3; c.beginPath(); for (let x = 46; x < 236; x += 12) { c.lineTo(x, 66); c.lineTo(x + 6, 82); } c.stroke();
    cap('Sol askı: kırmızı iplikle onarım dikişi');
  } else if (kind === 'shoe') {
    c.fillStyle = '#1f2937'; c.beginPath(); c.roundRect(70, 15, 140, 130, 40); c.fill();
    c.strokeStyle = '#9ca3af'; c.lineWidth = 3; for (let y = 28; y < 135; y += 14) { c.beginPath(); for (let x = 82; x < 200; x += 16) { c.lineTo(x, y); c.lineTo(x + 8, y + 8); } c.stroke(); }
    cap('Taban deseni: dalga (zikzak)');
  } else if (kind === 'plate') {
    c.fillStyle = '#f3f4f6'; c.beginPath(); c.roundRect(40, 50, 200, 60, 8); c.fill(); c.fillStyle = '#1d4ed8'; c.fillRect(40, 50, 26, 60);
    c.fillStyle = '#111'; c.font = 'bold 34px monospace'; c.fillText('•• ••• 421', 160, 93); cap('Plaka (kısmi): …421 — araç gri');
  } else if (kind === 'receipt') {
    c.fillStyle = '#fafaf9'; c.fillRect(80, 12, 120, 140); c.fillStyle = '#111'; c.font = '11px monospace'; ['ÇITIR — MASA 4', '1 Çıtır Menü', '1 Ayran', 'TOPLAM 185,00 ₺', 'DURUM: ÖDENMEDİ'].forEach((l, i) => c.fillText(l, 140, 40 + i * 22)); cap('Masada kalan adisyon');
  } else if (kind === 'tester') {
    c.fillStyle = '#6b7280'; c.fillRect(150, 30, 100, 110); ['#ef4444', '#3b82f6', '#22c55e', '#f59e0b'].forEach((col, i) => { c.fillStyle = col; c.fillRect(70 + i * 18, 70, 12, 60); }); c.strokeStyle = '#facc15'; c.lineWidth = 2; c.beginPath(); c.moveTo(150, 100); c.lineTo(190, 80); c.stroke(); cap('Deneme seti çantaya yerleştiriliyor');
  } else {
    const ic: Record<string, string> = { wallet: '👛', glove: '🧤', phone: '📱', swap: '🔄📱', key: '🔑', bracket: '🔩', vest: '🦺', impact: '💥🚗', cash: '💵', package: '📦' };
    const cp: Record<string, string> = { wallet: 'Cüzdan sepete konuluyor', glove: 'Düşen eldiven teslim ediliyor', phone: 'Telefon masada', swap: 'Telefonlar yer değiştiriyor', key: 'Anahtarla kilit açılıyor', bracket: 'Tente askısı kopuyor', vest: 'Yelek: logo / kimlik kartı yok', impact: 'Geri manevrada çarpma', cash: 'Çekmeceden banknot alınıyor' };
    c.font = '70px sans-serif'; c.fillText(ic[kind] || '🔍', w / 2, 95); cap(cp[kind] || 'Ayrıntı');
  }
}

export function Cctv({ place }: { place: string }) {
  const g = useStore(G, (s) => s.g)!;
  const cams = CASES.filter((c) => c.id <= g.caseNo && (c.cctvPlace || c.place) === place).flatMap((c) => c.cams.map((cm) => ({ cam: cm, caseId: c.id })));
  const [ci, setCi] = useState(0);
  const cur = cams[Math.min(ci, cams.length - 1)];
  const cam = cur?.cam;
  const cv = useRef<HTMLCanvasElement>(null);
  const dv = useRef<HTMLCanvasElement>(null);
  const tRef = useRef(0), play = useRef(false), spd = useRef(1), zoomRef = useRef(false), focus = useRef<[number, number]>([0.5, 0.5]), seen = useRef<Record<string, number>>({});
  const [, force] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [zoom, setZoom] = useState(false);
  const [msg, setMsg] = useState('');
  useEffect(() => { tRef.current = 0; play.current = false; setPlaying(false); setMsg(''); focus.current = [0.5, 0.5]; }, [ci]);
  useEffect(() => {
    if (!cam) return;
    let raf = 0, last = performance.now(), acc = 0;
    const loop = (n: number) => {
      raf = requestAnimationFrame(loop);
      const dt = Math.min(0.1, (n - last) / 1000); last = n;
      if (play.current) { tRef.current += dt * spd.current; if (tRef.current >= cam.dur) { tRef.current = cam.dur; play.current = false; setPlaying(false); } }
      seen.current[cam.id] = Math.max(seen.current[cam.id] || 0, tRef.current);
      const c = cv.current?.getContext('2d');
      if (c) {
        if (zoomRef.current === false) focus.current = [0.5, 0.5];
        drawScene(c, cam, tRef.current, zoomRef.current, focus.current, tRef.current);
        c.fillStyle = '#fff'; c.font = 'bold 14px monospace'; c.textAlign = 'left';
        c.fillText(`${cam.name}   ${fmt(toSec(cam.start) + tRef.current)}`, 12, 22);
        if (Math.floor(n / 600) % 2 === 0) { c.fillStyle = '#ef4444'; c.beginPath(); c.arc(W - 70, 18, 6, 0, 7); c.fill(); }
        c.fillStyle = '#fff'; c.fillText('KAYIT', W - 58, 23);
        if (zoomRef.current) { c.fillStyle = '#facc15'; c.fillText('YAKINLAŞTIRMA (nokta seçmek için tıkla)', 12, H - 12); }
      }
      const ev = cam.events.find((e) => Math.abs(e.t - tRef.current) <= 8 && e.detail);
      const d = dv.current?.getContext('2d');
      if (d) { if (ev?.detail) drawDetail(d, ev.detail); else { d.fillStyle = '#0b1210'; d.fillRect(0, 0, 280, 180); d.fillStyle = '#4b5563'; d.font = '12px sans-serif'; d.textAlign = 'center'; d.fillText('Ayrıntı görünümü: önemli bir ana yaklaşınca', 140, 86); d.fillText('burada büyütülmüş kare görünür.', 140, 104); } }
      acc += dt; if (acc > 0.15) { acc = 0; force((x) => x + 1); }
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [cam]);
  if (!cam) return <Modal title="KAMERA KAYIT CİHAZI" onClose={() => openModal(null)}><p>Bu cihazda şu an incelenecek kayıt yok.</p></Modal>;
  const t = tRef.current;
  const passed = cam.events.filter((e) => e.t <= (seen.current[cam.id] || 0));
  const seek = (v: number) => { tRef.current = Math.max(0, Math.min(cam.dur, v)); };
  const addObservation = () => {
    const near = cam.events.find((e) => Math.abs(e.t - t) <= 8);
    const stamp = `${cam.name} ${fmt(toSec(cam.start) + t)}`;
    if (near) {
      if (near.key) { const first = collect(near.key); setMsg(first ? `✓ Kayda eklendi: ${near.text}` : 'Bu anı zaten kayda eklemiştin.'); }
      else { addObs(`${stamp}: ${near.text}`); setMsg('✓ Gözlem vaka dosyasına not olarak eklendi.'); }
    } else { addObs(`${stamp}: Bu anda belirgin bir olay yok.`); setMsg('Not eklendi, ancak bu karede önemli bir şey fark etmedin. Başka bir ana bak.'); notify('Kayıtta dikkat çeken bir şey bulamadın', 'info'); }
  };
  return (
    <Modal wide tall title={`KAMERA KAYIT CİHAZI — ${cam.name}`} onClose={() => openModal(null)}>
      <div className="flex gap-1 mb-2 flex-wrap">
        {cams.map((x, i) => <button key={x.cam.id} onClick={() => setCi(i)} className={`px-3 py-1.5 text-sm rounded border ${i === ci ? 'bg-amber-500 text-slate-900 border-amber-300' : 'bg-slate-800 border-slate-600 hover:bg-slate-700'}`}>{x.cam.name}</button>)}
      </div>
      <div className="grid lg:grid-cols-[640px_1fr] gap-4">
        <div>
          <canvas ref={cv} width={W} height={H} className="w-full rounded border-2 border-slate-600 bg-black cursor-crosshair"
            onClick={(e) => { if (!zoomRef.current) return; const r = e.currentTarget.getBoundingClientRect(); focus.current = [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height]; }} />
          <div className="flex items-center gap-2 mt-2 flex-wrap">
            <Btn onClick={() => seek(t - 60)}>⏪ −1 dk</Btn>
            <Btn onClick={() => seek(t - 10)}>◀ −10 sn</Btn>
            <Btn kind="gold" onClick={() => { play.current = !play.current; if (tRef.current >= cam.dur) tRef.current = 0; setPlaying(play.current); }}>{playing ? '⏸ Duraklat' : '▶ Oynat'}</Btn>
            <Btn onClick={() => seek(t + 10)}>+10 sn ▶</Btn>
            <Btn onClick={() => seek(t + 1 / 5)}>Kare ›</Btn>
            {[1, 4, 16, 64].map((s) => <button key={s} onClick={() => { spd.current = s; setSpeed(s); }} className={`px-2 py-1 text-xs rounded border ${speed === s ? 'bg-sky-500 text-slate-900 border-sky-300' : 'bg-slate-800 border-slate-600'}`}>{s}×</button>)}
            <Btn kind={zoom ? 'gold' : 'normal'} onClick={() => { zoomRef.current = !zoomRef.current; setZoom(zoomRef.current); }}>🔍 Yakınlaştır</Btn>
          </div>
          <input type="range" min={0} max={cam.dur} step={0.1} value={t} onChange={(e) => seek(parseFloat(e.target.value))} className="w-full mt-2 accent-amber-400" aria-label="Zaman çizelgesi" />
          <div className="relative h-3 -mt-1">
            {passed.map((e) => <span key={e.t} title={fmt(toSec(cam.start) + e.t)} className="absolute top-0 w-1.5 h-3 bg-amber-400 rounded" style={{ left: `${(e.t / cam.dur) * 100}%` }} />)}
          </div>
          <div className="flex justify-between text-xs text-slate-400"><span>{fmt(toSec(cam.start))}</span><span className="text-amber-200">{fmt(toSec(cam.start) + t)}</span><span>{fmt(toSec(cam.start) + cam.dur)}</span></div>
        </div>
        <div className="space-y-3">
          <canvas ref={dv} width={280} height={180} className="rounded border border-slate-600" />
          <Btn kind="gold" onClick={addObservation}>📌 Bu anı kayda ekle</Btn>
          {msg && <div className="text-sm bg-slate-800 border border-slate-600 rounded p-2">{msg}</div>}
          <div>
            <div className="text-amber-300 font-bold text-sm mb-1">Fark edilen anlar</div>
            {passed.length === 0 ? <p className="text-xs text-slate-400">Kaydı oynat; dikkatini çeken anları burada görürsün. Kamera hiçbir şeyi senin yerine çözmez.</p> :
              <ul className="space-y-1 max-h-40 overflow-y-auto">{passed.map((e) => <li key={e.t}><button onClick={() => seek(e.t)} className="text-left text-xs text-slate-200 hover:text-amber-200"><span className="text-amber-300 tabular-nums">{fmt(toSec(cam.start) + e.t)}</span> — {e.text}</button></li>)}</ul>}
          </div>
        </div>
      </div>
    </Modal>
  );
}
