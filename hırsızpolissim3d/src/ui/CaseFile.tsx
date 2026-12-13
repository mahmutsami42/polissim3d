import { useState } from 'react';
import { G, activeStep, boardNodeIds, finalReady, openModal, optProgress, stepDone, tryLink, useHint, notify, cstate } from '../game/store';
import { ALL_LINKS, CASES, EV, NPCS } from '../game/cases';
import { useStore } from '../game/mini';
import { Btn, Modal } from './kit';
import { subtitle } from '../game/store';

const KIND: Record<string, [string, string]> = {
  physical: ['Fiziksel', 'border-amber-500'], cctv: ['Kamera', 'border-sky-500'], statement: ['İfade', 'border-emerald-500'],
  document: ['Belge', 'border-violet-500'], print: ['Parmak izi', 'border-rose-500'], note: ['Not', 'border-slate-500'],
};

export function CaseFile({ tab: t0 }: { tab?: string }) {
  const g = useStore(G, (s) => s.g)!;
  const [tab, setTab] = useState(t0 || 'ozet');
  const c = CASES[g.caseNo - 1];
  const tabs: [string, string][] = [['ozet', '📋 Özet & Görevler'], ['deliller', '🔎 Deliller'], ['ifadeler', '🗣 İfadeler & Kişiler'], ['notlar', '📝 Notlar & Zaman'], ['pano', '🧷 Delil Panosu']];
  return (
    <Modal wide tall title={`VAKA DOSYASI${c ? ` — Vaka ${c.id}: ${c.title}` : ''}`} onClose={() => openModal(null)}>
      <div className="flex gap-1 mb-3 flex-wrap border-b border-slate-700">
        {tabs.map(([k, l]) => <button key={k} onClick={() => setTab(k)} className={`px-3 py-2 text-sm rounded-t ${tab === k ? 'bg-slate-700 text-amber-300' : 'text-slate-300 hover:bg-slate-800'}`}>{l}</button>)}
      </div>
      {tab === 'ozet' && <Summary />}
      {tab === 'deliller' && <Evidence />}
      {tab === 'ifadeler' && <Statements />}
      {tab === 'notlar' && <Notes />}
      {tab === 'pano' && <Board />}
    </Modal>
  );
}

function Summary() {
  const g = useStore(G, (s) => s.g)!;
  const c = CASES[g.caseNo - 1];
  if (!c) return <p>Tüm vakalar tamamlandı. Eski kayıtları Deliller sekmesinden inceleyebilirsin.</p>;
  const act = activeStep(c);
  const opt = optProgress(c);
  return (
    <div className="grid md:grid-cols-2 gap-5 text-sm">
      <div className="space-y-3">
        <div className="bg-slate-800 rounded p-3 border border-slate-700"><div className="text-amber-300 font-bold mb-1">Vaka özeti</div><p className="leading-relaxed">{c.summary}</p></div>
        <div className="bg-slate-800 rounded p-3 border border-amber-600"><div className="text-amber-300 font-bold mb-1">Aktif görev</div><p>{act ? act.text : 'Tüm görevler tamamlandı.'}</p></div>
        <div>
          <div className="text-amber-300 font-bold mb-1">Yanıtlanmamış sorular</div>
          <ul className="space-y-1">{c.questions.map(([q, id]) => { const ok = g.links.includes(id) || !!g.col[id]; return <li key={q} className={ok ? 'text-emerald-300' : 'text-slate-200'}>{ok ? '✓' : '?'} {q}</li>; })}</ul>
        </div>
      </div>
      <div className="space-y-3">
        <div>
          <div className="text-amber-300 font-bold mb-1">Görevler</div>
          {c.steps.map((s) => { const d = stepDone(c, s); return <div key={s.id} className={d ? 'text-emerald-300' : act?.id === s.id ? 'text-amber-200 font-bold' : 'text-slate-300'}>{d ? '✓' : act?.id === s.id ? '→' : '□'} {s.text}</div>; })}
          {opt.total > 0 && <div className="text-sky-200 mt-1">İsteğe bağlı: ek ipuçları ({opt.found}/{opt.total})</div>}
        </div>
        <div className="flex gap-2 flex-wrap">
          <Btn onClick={() => openModal({ t: 'map' })}>🗺 Haritayı aç</Btn>
          <Btn onClick={() => { const h = useHint(); subtitle(h, 9000); notify('💬 ' + h, 'task'); }}>💬 Partnerden ipucu iste ({3 - Math.min(3, cstate().hints)} hak)</Btn>
        </div>
        <p className="text-xs text-slate-400">Partner ipuçları kısıtlıdır, sonucu senin yerine çözmez ve değerlendirmeyi biraz düşürür.</p>
      </div>
    </div>
  );
}

function Evidence() {
  const g = useStore(G, (s) => s.g)!;
  const ids = Object.keys(g.col).sort((a, b) => (EV[a].case - EV[b].case));
  if (!ids.length) return <p className="text-slate-300">Henüz delil toplamadın. Olay yerinde sarı işaretlere, kamera kayıt cihazlarına ve tanıklara bak.</p>;
  let last = 0;
  return (
    <div className="space-y-2">
      {ids.map((id) => {
        const e = EV[id], r = g.col[id];
        const head = e.case !== last ? (last = e.case, <div key={'h' + e.case} className="text-amber-300 font-bold mt-3">Vaka {e.case} — {CASES[e.case - 1].title}</div>) : null;
        return (
          <div key={id}>
            {head}
            <div className={`flex gap-3 bg-slate-800/70 rounded p-2 border-l-4 ${KIND[e.kind][1]}`}>
              <div className="text-3xl">{e.icon}</div>
              <div className="text-sm">
                <div className="font-bold">{e.name} <span className="text-xs font-normal text-slate-400 ml-1">[{KIND[e.kind][0]}]</span></div>
                <div className="text-slate-200">{e.desc}</div>
                <div className="text-xs text-slate-400">📍 {r.where} • 🕒 {r.t}</div>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

function Statements() {
  const g = useStore(G, (s) => s.g)!;
  const met = NPCS.filter((n) => g.asked.some((a) => a.startsWith(n.id + ':')));
  return (
    <div className="space-y-3">
      {met.length === 0 && <p className="text-slate-300">Henüz kimseyle görüşmedin. Tanık ve çalışanlarla konuş; önemli ifadeler buraya kaydedilir.</p>}
      {met.map((n) => (
        <div key={n.id} className="bg-slate-800/70 rounded p-3 border border-slate-700">
          <div className="font-bold text-amber-200">{n.name} <span className="text-xs text-slate-400 font-normal">— {n.role} (Vaka {n.from})</span></div>
          <ul className="mt-1 space-y-1 text-sm">
            {n.topics.filter((t) => g.asked.includes(n.id + ':' + t.id)).map((t) => <li key={t.id}><span className="text-sky-300">S: {t.label}</span><br /><span className="text-slate-200">C: {t.reply}</span></li>)}
          </ul>
        </div>
      ))}
      {g.col['c10_kayit'] && <div className="bg-rose-950/50 border border-rose-700 rounded p-3 text-sm"><b className="text-rose-200">Şüpheli kaydı:</b> Barış Tunç (27) — Çınar Sk. No:12. Kısmi parmak izi eşleşmesi (7/12): destekleyici, tek başına kesin değil.</div>}
    </div>
  );
}

function Notes() {
  const g = useStore(G, (s) => s.g)!;
  const c = CASES[g.caseNo - 1] || CASES[9];
  const tl = Object.keys(g.col).map((id) => EV[id]).filter((e) => e.case === c.id).map((e) => ({ e, m: e.desc.match(/(\d{2}:\d{2}(?::\d{2})?)/) })).filter((x) => x.m).sort((a, b) => a.m![1].localeCompare(b.m![1]));
  return (
    <div className="grid md:grid-cols-2 gap-5 text-sm">
      <div>
        <div className="text-amber-300 font-bold mb-1">Kamera gözlemleri ve notlar</div>
        {g.obs.length === 0 ? <p className="text-slate-400">Kamera kaydında bir anı "Kayda ekle" ile not alabilirsin.</p> : g.obs.map((o) => <div key={o.id} className="bg-slate-800/70 rounded p-2 mb-1 border border-slate-700"><div className="text-xs text-slate-400">{o.t} • Vaka {o.caseNo}</div>{o.text}</div>)}
      </div>
      <div>
        <div className="text-amber-300 font-bold mb-1">Zaman çizelgesi (Vaka {c.id})</div>
        {tl.length === 0 ? <p className="text-slate-400">Zaman damgalı kanıt bulundukça burada sıralanır.</p> : tl.map(({ e, m }) => <div key={e.id} className="flex gap-2 mb-1"><span className="text-amber-200 tabular-nums w-16">{m![1]}</span><span>{e.icon} {e.name}</span></div>)}
      </div>
    </div>
  );
}

function Board() {
  const g = useStore(G, (s) => s.g)!;
  const c = CASES[g.caseNo - 1] || CASES[9];
  const ids = boardNodeIds(c.id);
  const [sel, setSel] = useState<string[]>([]);
  const [res, setRes] = useState<{ ok: boolean; text: string } | null>(null);
  const CW = 210, CH = 78, GX = 26, GY = 30, cols = 4;
  const pos = (i: number) => ({ x: (i % cols) * (CW + GX), y: Math.floor(i / cols) * (CH + GY) });
  const found = ALL_LINKS.filter((l) => g.links.includes(l.id) && ids.includes(l.a) && ids.includes(l.b));
  const toggle = (id: string) => { setRes(null); setSel((s) => (s.includes(id) ? s.filter((x) => x !== id) : s.length >= 2 ? [s[1], id] : [...s, id])); };
  const link = () => { if (sel.length === 2) { const r = tryLink(sel[0], sel[1]); setRes(r); if (r.ok) setSel([]); } };
  const reqAll = c.links.filter((l) => l.req), reqDone = reqAll.filter((l) => g.links.includes(l.id));
  const fr = finalReady(g);
  const rows = Math.ceil(ids.length / cols);
  return (
    <div>
      <div className="flex flex-wrap gap-3 items-center mb-2 text-sm">
        {c.id === 10
          ? <span>Bağımsız iz eşleşmesi: <b className={fr.indep >= 2 ? 'text-emerald-300' : 'text-amber-300'}>{fr.indep}/3 (en az 2)</b> • Kimlik/adres doğrulaması: <b className={fr.identity ? 'text-emerald-300' : 'text-amber-300'}>{fr.identity ? '✓' : 'eksik'}</b></span>
          : <span>Gerekli bağlantılar: <b className={reqDone.length === reqAll.length ? 'text-emerald-300' : 'text-amber-300'}>{reqDone.length}/{reqAll.length}</b></span>}
        <Btn kind="gold" disabled={sel.length !== 2} onClick={link}>🔗 Seçili ikisini bağla</Btn>
        <Btn kind="ghost" onClick={() => { setSel([]); setRes(null); }}>Seçimi temizle</Btn>
      </div>
      {res && <div className={`mb-2 p-2 rounded border text-sm ${res.ok ? 'bg-emerald-950/60 border-emerald-600' : 'bg-amber-950/60 border-amber-600'}`}>{res.ok ? '✓ ' : '↺ '}{res.text}</div>}
      {ids.length < 2 && <p className="text-slate-300 text-sm">Panoya yerleşecek yeterli kanıt yok. Önce delil topla, kamera kaydı incele ve ifade al.</p>}
      <div className="overflow-auto max-h-[44vh] border border-slate-700 rounded bg-[repeating-linear-gradient(45deg,#3b2a1a,#3b2a1a_12px,#42301d_12px,#42301d_24px)] p-3">
        <div className="relative" style={{ width: cols * (CW + GX), height: rows * (CH + GY) }}>
          <svg className="absolute inset-0 pointer-events-none" width={cols * (CW + GX)} height={rows * (CH + GY)}>
            {found.map((l) => { const a = pos(ids.indexOf(l.a)), b = pos(ids.indexOf(l.b)); return <line key={l.id} x1={a.x + CW / 2} y1={a.y + CH / 2} x2={b.x + CW / 2} y2={b.y + CH / 2} stroke="#ef4444" strokeWidth={3} strokeDasharray="1 0" />; })}
          </svg>
          {ids.map((id, i) => {
            const e = EV[id], p = pos(i), on = sel.includes(id);
            return (
              <button key={id} onClick={() => toggle(id)} style={{ left: p.x, top: p.y, width: CW, height: CH }}
                className={`absolute text-left rounded p-2 text-xs bg-amber-50 text-slate-900 border-l-8 shadow-lg ${KIND[e.kind][1]} ${on ? 'ring-4 ring-sky-400 -translate-y-0.5' : ''}`}>
                <div className="font-bold leading-tight">{e.icon} {e.name}</div>
                <div className="text-[10px] text-slate-600 mt-1">Vaka {e.case} • {KIND[e.kind][0]}</div>
                <div className="text-[10px] text-slate-500 truncate">{e.source}</div>
              </button>
            );
          })}
        </div>
      </div>
      <div className="mt-3">
        <div className="text-amber-300 font-bold text-sm mb-1">Vaka muhakemesi (kurulan bağlantılar)</div>
        {found.length === 0 ? <p className="text-slate-400 text-sm">Henüz doğru bir bağlantı kurmadın. İki kanıtı seç: zaman, kaynak ve ayrıntılar birbirini açıklıyor mu?</p>
          : <ul className="space-y-1 text-sm">{found.map((l) => <li key={l.id} className="bg-slate-800/70 rounded p-2 border-l-4 border-emerald-500">🔗 <b>{EV[l.a].name}</b> ↔ <b>{EV[l.b].name}</b><br /><span className="text-slate-300">{l.text}</span></li>)}</ul>}
      </div>
    </div>
  );
}
