import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { Human, lookFromOpt } from '../game/engine/characters';
import { newGame, U, type LookOpt } from '../game/store';
import { Btn } from './kit';
import { PresetRow } from './SettingsPanel';
import { ref } from './engineRef';

const HAIRS: [string, string][] = [['kısa', 'Kısa'], ['uzun', 'Uzun'], ['topuz', 'Topuz'], ['kıvırcık', 'Kıvırcık'], ['dazlak', 'Dazlak']];
const SKINS = ['#f1c9a5', '#e0ac86', '#c68642', '#8d5524', '#5c3a21'];

function LookEditor({ title, v, onChange }: { title: string; v: LookOpt; onChange: (l: LookOpt) => void }) {
  const set = (p: Partial<LookOpt>) => onChange({ ...v, ...p });
  const chip = (on: boolean) => `px-2.5 py-1 rounded border text-xs ${on ? 'bg-amber-500 text-slate-900 border-amber-300' : 'bg-slate-800 border-slate-600 hover:bg-slate-700'}`;
  return (
    <div className="bg-slate-800/60 rounded-lg p-3 border border-slate-700">
      <div className="text-amber-300 text-sm font-bold mb-2">{title}</div>
      <div className="flex gap-1.5 flex-wrap mb-2">
        <button className={chip(!v.female)} onClick={() => set({ female: false })}>Erkek görünüm</button>
        <button className={chip(v.female)} onClick={() => set({ female: true, beard: false })}>Kadın görünüm</button>
      </div>
      <div className="flex gap-1.5 flex-wrap mb-2">{HAIRS.map(([k, l]) => <button key={k} className={chip(v.hair === k)} onClick={() => set({ hair: k })}>{l}</button>)}</div>
      <div className="flex gap-2 mb-2 items-center"><span className="text-xs text-slate-400 w-16">Ten rengi</span>
        {SKINS.map((c, i) => <button key={c} onClick={() => set({ skin: i })} aria-label={`Ten ${i + 1}`} className={`w-7 h-7 rounded-full border-2 ${v.skin === i ? 'border-amber-300 scale-110' : 'border-slate-600'}`} style={{ background: c }} />)}</div>
      <div className="flex gap-1.5 flex-wrap">
        <button className={chip(v.glasses)} onClick={() => set({ glasses: !v.glasses })}>👓 Gözlük</button>
        <button className={chip(v.beard)} disabled={v.female} onClick={() => set({ beard: !v.beard })}>🧔 Sakal</button>
        <button className={chip(v.cap)} onClick={() => set({ cap: !v.cap })}>🧢 Kasket</button>
      </div>
    </div>
  );
}

function Preview({ a, b }: { a: LookOpt; b: LookOpt }) {
  const host = useRef<HTMLDivElement>(null);
  const st = useRef<{ setLooks: (a: LookOpt, b: LookOpt) => void } | null>(null);
  useEffect(() => {
    const el = host.current!;
    let r: THREE.WebGLRenderer;
    try { r = new THREE.WebGLRenderer({ antialias: true, alpha: true }); } catch { el.textContent = 'Önizleme için WebGL gerekli.'; return; }
    r.setPixelRatio(Math.min(2, window.devicePixelRatio));
    r.domElement.style.cssText = 'width:100%;height:100%;display:block';
    el.appendChild(r.domElement);
    const scene = new THREE.Scene();
    const cam = new THREE.PerspectiveCamera(32, 1, 0.1, 50);
    cam.position.set(0, 1.25, 4.6); cam.lookAt(0, 1.0, 0);
    scene.add(new THREE.HemisphereLight(0xdde8ff, 0x445066, 1.7));
    const dl = new THREE.DirectionalLight(0xffffff, 2.2); dl.position.set(2, 4, 3); scene.add(dl);
    const floor = new THREE.Mesh(new THREE.CircleGeometry(2.2, 40), new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.8 }));
    floor.rotation.x = -Math.PI / 2; scene.add(floor);
    const grp = new THREE.Group(); scene.add(grp);
    let hs: Human[] = [];
    st.current = {
      setLooks: (la, lb) => {
        hs.forEach((h) => grp.remove(h.root));
        const h1 = new Human(lookFromOpt(la, true, 1)), h2 = new Human(lookFromOpt(lb, true, 2));
        h1.root.position.x = -0.8; h2.root.position.x = 0.8; h2.pose = 'idle';
        grp.add(h1.root, h2.root); hs = [h1, h2];
      },
    };
    const rs = () => { const w = el.clientWidth || 1, h = el.clientHeight || 1; r.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); };
    const ro = new ResizeObserver(rs); ro.observe(el); rs();
    let raf = 0, last = performance.now(), tt = 0;
    const loop = (n: number) => {
      raf = requestAnimationFrame(loop);
      const dt = Math.min(0.05, (n - last) / 1000); last = n; tt += dt;
      grp.rotation.y = Math.sin(tt * 0.6) * 0.6;
      hs.forEach((h) => h.update(dt));
      r.render(scene, cam);
    };
    raf = requestAnimationFrame(loop);
    return () => { cancelAnimationFrame(raf); ro.disconnect(); r.dispose(); r.domElement.remove(); st.current = null; };
  }, []);
  useEffect(() => { st.current?.setLooks(a, b); }, [a, b]);
  return <div ref={host} className="w-full h-full min-h-64" />;
}

export function Setup() {
  const [name, setName] = useState('');
  const [partner, setPartner] = useState('');
  const [look, setLook] = useState<LookOpt>({ hair: 'kısa', skin: 1, glasses: false, beard: false, cap: false, female: false });
  const [pLook, setPLook] = useState<LookOpt>({ hair: 'uzun', skin: 2, glasses: false, beard: false, cap: false, female: true });
  const [err, setErr] = useState('');
  const start = () => {
    const n = name.trim(), p = partner.trim();
    if (!n || !p) { setErr('Lütfen hem kendi adını hem de partnerinin adını gir.'); return; }
    if (n.length > 18 || p.length > 18) { setErr('İsimler en fazla 18 karakter olabilir.'); return; }
    newGame({ name: n, partner: p, look, pLook });
    U.set({ screen: 'game', modal: null });
    ref.engine?.begin();
  };
  return (
    <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-sm overflow-y-auto text-slate-100" style={{ zIndex: 40 }}>
      <div className="max-w-6xl mx-auto p-5 grid lg:grid-cols-2 gap-5">
        <div className="space-y-3">
          <h2 className="text-2xl font-extrabold text-amber-300">Yeni Oyun — Göreve Hazırlık</h2>
          <p className="text-sm text-slate-300">Adların yalnızca bu cihazda, tarayıcının yerel depolamasında saklanır; hiçbir yere gönderilmez.</p>
          <label className="block text-sm">Polis memuru adın
            <input value={name} maxLength={18} onChange={(e) => setName(e.target.value)} placeholder="Örn: Deniz" className="mt-1 w-full bg-slate-800 border border-slate-600 rounded px-3 py-2 focus:outline-none focus:border-amber-400" />
          </label>
          <label className="block text-sm">Partner memurun adı
            <input value={partner} maxLength={18} onChange={(e) => setPartner(e.target.value)} placeholder="Örn: Ece" className="mt-1 w-full bg-slate-800 border border-slate-600 rounded px-3 py-2 focus:outline-none focus:border-amber-400" />
          </label>
          <LookEditor title="Senin görünümün" v={look} onChange={setLook} />
          <LookEditor title="Partnerin görünümü" v={pLook} onChange={setPLook} />
          <div>
            <div className="text-sm text-amber-300 font-bold mb-1">Grafik ön ayarı</div>
            <PresetRow />
          </div>
        </div>
        <div className="flex flex-col gap-3">
          <div className="flex-1 min-h-[22rem] rounded-xl border border-slate-600 bg-gradient-to-b from-slate-800 to-slate-950 overflow-hidden relative">
            <Preview a={look} b={pLook} />
            <div className="absolute bottom-2 left-3 text-xs text-slate-300">{name.trim() || 'Sen'} (solda) • {partner.trim() || 'Partner'} (sağda)</div>
          </div>
          {err && <div className="text-red-300 text-sm bg-red-950/60 border border-red-700 rounded p-2">{err}</div>}
          <div className="flex gap-3 justify-end">
            <Btn kind="ghost" onClick={() => U.set({ screen: 'menu' })}>← Geri</Btn>
            <Btn kind="gold" onClick={start}>Göreve Başla</Btn>
          </div>
        </div>
      </div>
    </div>
  );
}
