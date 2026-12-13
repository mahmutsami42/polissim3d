import { useEffect, useRef, useState } from 'react';
import { G, askTopic, chooseConclusion, cstate, finishCase, npcOf, openModal, penalize, reportReady, setBriefed, topicUnlocked, activeStep, stepDone, finalReady } from '../game/store';
import { CASES, EV } from '../game/cases';
import { settingsStore } from '../game/settings';
import { useStore } from '../game/mini';
import { Btn } from './kit';
import { ref } from './engineRef';
import { bus } from '../game/engine/engine';
import type { NpcDef } from '../game/types';

const close = () => openModal(null);
const portrait = (n: NpcDef) => (n.look.uniform ? '👮' : n.look.kid ? '🧒' : n.look.old ? (n.look.female ? '👵' : '👴') : n.look.female ? '👩' : '👨');

function say(text: string) {
  const e = ref.engine;
  if (!e) return;
  e.audio.blip();
  const s = settingsStore.get();
  if (s.tts) e.audio.speak(text, s.dialogue);
}

function Box({ name, role, icon, children, foot }: { name: string; role?: string; icon: string; children: React.ReactNode; foot?: React.ReactNode }) {
  return (
    <div className="absolute inset-x-0 bottom-0 p-3 flex justify-center" style={{ zIndex: 50 }}>
      <div className="w-full max-w-4xl bg-slate-950/92 border-2 border-slate-500 rounded-xl shadow-2xl text-slate-100 backdrop-blur">
        <div className="flex items-center gap-3 px-4 py-2 border-b border-slate-700 bg-gradient-to-r from-blue-950 to-slate-900 rounded-t-xl">
          <span className="text-3xl">{icon}</span>
          <div><div className="font-bold text-amber-300">{name}</div>{role && <div className="text-xs text-slate-400">{role}</div>}</div>
        </div>
        <div className="p-4 space-y-3 max-h-[52vh] overflow-y-auto">{children}</div>
        {foot && <div className="px-4 py-2 border-t border-slate-700 flex gap-2 justify-end flex-wrap">{foot}</div>}
      </div>
    </div>
  );
}

export function Dialogue({ npcId }: { npcId: string }) {
  const n = npcOf(npcId)!;
  const g = useStore(G, (s) => s.g)!;
  const [log, setLog] = useState<{ who: string; text: string; me?: boolean }[]>([{ who: n.name, text: n.greeting }]);
  const [pick, setPick] = useState(false);
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => { say(n.greeting); }, [n]);
  useEffect(() => { end.current?.scrollIntoView({ block: 'end' }); }, [log, pick]);
  const isSide = npcId.startsWith('side_');
  const sideDone = isSide && g.sideDone.includes(npcId.slice(5));
  const push = (...l: { who: string; text: string; me?: boolean }[]) => setLog((x) => [...x, ...l]);
  const ask = (tid: string) => {
    const t = n.topics.find((x) => x.id === tid)!;
    push({ who: g.cfg.name, text: t.label, me: true }, { who: n.name, text: t.reply });
    say(t.reply);
    askTopic(n.id, tid);
    if (t.ev) {
      const r = ['Bunu not aldım. Kamera ve diğer ifadelerle karşılaştıralım.', 'Önemli bir ayrıntı. Panoda doğrulayabiliriz.', 'Tamam, kayda geçtim. Ama bu tek başına kimseyi suçlamaz.'];
      setTimeout(() => push({ who: g.cfg.partner, text: r[Math.floor(Math.random() * r.length)] }), 300);
    }
  };
  const present = (id: string) => {
    const e = EV[id];
    const r = n.present?.[id] || (e.kind === 'statement' ? 'Evet, o ifadeyi ben/biri vermiş olabilir; söylediklerim ortada.' : 'Bu konuda ekleyebileceğim bir şey yok; ama baktığınız için sağ olun.');
    push({ who: g.cfg.name, text: `(Kanıtı gösterir) ${e.name}`, me: true }, { who: n.name, text: r });
    say(r); setPick(false);
  };
  const asked = (tid: string) => g.asked.includes(n.id + ':' + tid);
  const evs = Object.keys(g.col).filter((id) => EV[id].kind !== 'statement' || EV[id].case === g.caseNo);
  return (
    <Box name={n.name} role={n.role} icon={portrait(n)}
      foot={<><Btn kind="ghost" onClick={close}>Görüşmeyi bitir</Btn></>}>
      <div className="space-y-2 text-[15px]">
        {log.map((l, i) => <p key={i} className={l.me ? 'text-sky-200 pl-6' : l.who === g.cfg.partner ? 'text-emerald-200 italic' : ''}><b className={l.me ? 'text-sky-300' : 'text-amber-200'}>{l.who}:</b> {l.text}</p>)}
        <div ref={end} />
      </div>
      {!sideDone && !pick && (
        <div className="grid gap-1.5">
          {n.topics.map((t) => {
            const ok = topicUnlocked(t);
            return <button key={t.id} disabled={!ok} onClick={() => ask(t.id)}
              className={`text-left px-3 py-2 rounded border text-sm ${!ok ? 'opacity-50 border-slate-700' : asked(t.id) ? 'border-slate-600 text-slate-400 hover:bg-slate-800' : 'border-amber-500/60 hover:bg-slate-700'}`}>
              {asked(t.id) ? '✓ ' : '▸ '}{ok ? t.label : '🔒 (Önce ilgili bir delil bulmalısın)'}
            </button>;
          })}
          {!isSide && evs.length > 0 && <button onClick={() => setPick(true)} className="text-left px-3 py-2 rounded border border-sky-500/60 hover:bg-slate-700 text-sm">🧾 Elindeki bir kanıtı göster…</button>}
        </div>
      )}
      {sideDone && <p className="text-emerald-300 text-sm">Çağrı tamamlandı. Görüşmeyi bitirebilirsin.</p>}
      {pick && (
        <div>
          <div className="text-sm text-sky-200 mb-1">Hangi kanıtı göstereceksin?</div>
          <div className="grid sm:grid-cols-2 gap-1.5 max-h-44 overflow-y-auto">{evs.map((id) => <button key={id} onClick={() => present(id)} className="text-left px-2 py-1.5 rounded border border-slate-600 hover:bg-slate-700 text-sm">{EV[id].icon} {EV[id].name}</button>)}</div>
          <button onClick={() => setPick(false)} className="text-xs text-slate-400 mt-1 underline">Vazgeç</button>
        </div>
      )}
    </Box>
  );
}

export function Chief() {
  const g = useStore(G, (s) => s.g)!;
  const c = CASES[g.caseNo - 1];
  const cs = g.cs[g.caseNo];
  const [i, setI] = useState(0);
  const [conc, setConc] = useState<{ ok: boolean; why: string } | null>(null);
  const name = 'Komiser Aydın Karaca';
  useEffect(() => { if (c && cs && !cs.briefed) say(c.briefing[0]); }, [c, cs]);
  if (!c) return <Box name={name} role="Amir" icon="👮" foot={<Btn kind="gold" onClick={close}>Teşekkürler amirim</Btn>}><p>Tüm vakaları çözdün, mahalle sana minnettar. Bu kadar iyi bir ekip bulmak zor!</p></Box>;
  // 1) Brifing
  if (!cs.briefed) {
    const last = i >= c.briefing.length - 1;
    return (
      <Box name={name} role={`Amir — Vaka ${c.id}: ${c.title}`} icon="👮"
        foot={last ? <Btn kind="gold" onClick={() => { setBriefed(); close(); }}>📁 Dosyayı al</Btn> : <Btn kind="gold" onClick={() => { setI(i + 1); say(c.briefing[i + 1]); }}>Devam »</Btn>}>
        <p className="text-[15px]">{c.briefing[i]}</p>
        {last && <p className="text-emerald-200 italic text-sm">{g.cfg.partner}: Hazırım, {g.cfg.name}. Arabayı garajdan alalım; ben yolcu koltuğundayım.</p>}
      </Box>
    );
  }
  const prior = reportReady(c);
  const final = c.id === 10;
  // 4) Sonuç / yetki
  if (prior && !cs.concOk) {
    return (
      <Box name={name} role="Amir" icon="👮" foot={<Btn kind="ghost" onClick={close}>Daha sonra</Btn>}>
        <p className="text-[15px]">{final ? 'Dosyayı inceledim. Yetki ve takviye için gerekçeni dinliyorum.' : 'Dinliyorum. Dosyadaki kanıtlara göre vardığın sonuç nedir?'}</p>
        <p className="font-bold text-amber-200">{c.conclusion.q}</p>
        {final && !finalReady(g).ok && <p className="text-red-300 text-sm">Henüz yeterli kanıt yok: en az iki bağımsız iz eşleşmesi ve kimlik/adres doğrulaması gerekli.</p>}
        <div className="grid gap-1.5">
          {c.conclusion.opts.map((o, k) => (
            <button key={k} onClick={() => { const r = chooseConclusion(k); setConc({ ok: !!r.ok, why: r.why }); }}
              className="text-left px-3 py-2 rounded border border-amber-500/60 hover:bg-slate-700 text-sm">▸ {o.t}</button>
          ))}
        </div>
        {conc && !conc.ok && <p className="text-amber-200 text-sm bg-amber-950/60 border border-amber-700 rounded p-2">↺ {conc.why} Kanıtlara tekrar bak ve yeniden değerlendir.</p>}
      </Box>
    );
  }
  if (prior && cs.concOk && !cs.done) {
    if (final) {
      return (
        <Box name={name} role="Amir" icon="👮" foot={<Btn kind="gold" onClick={close}>Anlaşıldı, harekete geçiyoruz</Btn>}>
          <p>{conc?.why || 'Gerekçen kanıtlarla örtüşüyor.'}</p>
          <p className="text-emerald-300">✓ Yetki belgesi onaylandı. Takviye ekip Çınar Sokağı'na yönlendirildi. {g.cfg.partner} ile birlikte adrese git: nonviolent, usulüne uygun bir gözaltı bekliyorum.</p>
        </Box>
      );
    }
    return (
      <Box name={name} role="Amir" icon="👮" foot={<Btn kind="gold" onClick={() => finishCase()}>📄 Raporu onayla ve vakayı kapat</Btn>}>
        <p className="text-emerald-300">✓ {conc?.why || 'Sonucun kanıtlarla örtüşüyor.'}</p>
        <p>Güzel iş. Raporu kapatalım; ardından vaka değerlendirmeni göreceksin.</p>
      </Box>
    );
  }
  if (final && cs.authorized) {
    return <Box name={name} role="Amir" icon="👮" foot={<Btn kind="gold" onClick={close}>Tamam</Btn>}><p>Yetkin hazır. Çınar Sokağı No:12'ye git; takviye ekip adreste. Güvenliği ve usulü esas al.</p></Box>;
  }
  // durum
  const missing = c.steps.filter((s) => s.type !== 'report' && s.type !== 'authorize' && s.type !== 'arrest' && s.type !== 'brief' && !stepDone(c, s));
  const act = activeStep(c);
  return (
    <Box name={name} role="Amir" icon="👮" foot={<Btn kind="gold" onClick={close}>Tamam</Btn>}>
      <p>Dosya senin elinde. Henüz tamamlanmamış işler var:</p>
      <ul className="list-disc pl-6 text-sm">{missing.map((s) => <li key={s.id}>{s.text}</li>)}</ul>
      {act && <p className="text-amber-200 text-sm">Şu anki odağın: {act.text}</p>}
      <p className="text-xs text-slate-400">Yeterli kanıtın olmadan sonuç bildiremezsin. İstersen Tab ile vaka dosyanı gözden geçir.</p>
    </Box>
  );
}

export function Arrest() {
  const g = useStore(G, (s) => s.g)!;
  const p = g.cfg.partner;
  const [n, setN] = useState(0);
  const [msg, setMsg] = useState('');
  type Node = { who: string; text: string; ch: { t: string; next?: number; bad?: string }[]; enter?: () => void };
  const nodes: Node[] = [
    { who: p, text: `Adresteyiz: Çınar Sokağı No:12. Takviye ekip sokağın iki ucunda bekliyor. Yetkimiz var, ama usule uymalıyız. Nasıl ilerleyelim?`, ch: [
      { t: 'Kapıyı çalıp kendimizi tanıtalım.', next: 1 },
      { t: 'Kapıyı zorla açalım.', bad: 'Yetkimiz var ama önce kendimizi tanıtıp seslenmeliyiz; zorlama gereksiz risk doğurur.' },
    ] },
    { who: 'Kapının ardından', text: '"Kim o?... Bu saatte kim?"', ch: [
      { t: '"Polis. Barış Tunç, seninle görüşmemiz gerek. Lütfen kapıyı aç; kimseye zarar vermeyeceğiz."', next: 2 },
      { t: '"Aç şu kapıyı yoksa yıkarız!"', bad: 'Bağırarak tehdit etmek gerilimi artırır. Sakin ve net konuşmalıyız.' },
    ] },
    { who: 'Barış Tunç', text: '(Kapı yavaşça açılır; Barış ellerini kaldırır.) "…Tamam. Biliyordum bir gün gelirsiniz. Teslim oluyorum, kimseye bir şey yapmayın."', enter: () => bus.suspect?.('handsup'), ch: [
      { t: '"Ellerini görünür tut, yavaşça dışarı çık. Haklarını okuyacağım: susma hakkın, avukat hakkın var." (nazik ve usulüne uygun)', next: 3 },
      { t: '"Hadi bakalım, kelepçeyi tak." (haklarını bildirmeden)', bad: 'Gözaltında susma ve avukat hakkı mutlaka bildirilmelidir.' },
    ] },
    { who: p, text: `Haklarını okudum, kelepçeyi sıkıştırmadan taktım. Kapıdaki gri çantayı ve ayakkabıları delil torbasına alıyorum — sol askıdaki kırmızı dikiş de, taban deseni de tutuyor. Şimdi işlemleri tamamlayalım.`, ch: [{ t: 'Gözaltını tamamla ve raporu hazırla.' }] },
  ];
  const cur = nodes[n];
  useEffect(() => { cur.enter?.(); say(cur.text); }, [n]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <Box name={cur.who} role="Gözaltı — şiddetsiz ve usulüne uygun" icon={cur.who === p ? '👮' : '🧑'}>
      <p className="text-[15px]">{cur.text}</p>
      {msg && <p className="text-amber-200 text-sm bg-amber-950/60 border border-amber-700 rounded p-2">↺ {msg}</p>}
      <div className="grid gap-1.5">
        {cur.ch.map((c, i) => (
          <button key={i} className="text-left px-3 py-2 rounded border border-amber-500/60 hover:bg-slate-700 text-sm"
            onClick={() => {
              if (c.bad) { setMsg(c.bad); penalize('Usule aykırı yaklaşım: değerlendirme puanı düştü'); return; }
              setMsg('');
              if (c.next === undefined) { cstate(); finishCase(); } else setN(c.next);
            }}>▸ {c.t}</button>
        ))}
      </div>
    </Box>
  );
}
