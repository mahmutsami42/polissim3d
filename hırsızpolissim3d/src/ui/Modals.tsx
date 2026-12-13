import { useEffect, useRef, useState } from 'react';
import { G, U, collect, finishCase, gs, markTerminal, markTutorial, openModal, penalize, activeStep, curCase } from '../game/store';
import { CASES, EV, rankOf } from '../game/cases';
import { settingsStore, keyName, ACTION_LABELS } from '../game/settings';
import { useStore } from '../game/mini';
import type { Action } from '../game/types';
import { Btn, Modal } from './kit';
import { PresetRow, SettingsPanel } from './SettingsPanel';
import { drawMap } from './mapdraw';
import { ref } from './engineRef';

const close = () => openModal(null);

export function Pause() {
  const g = useStore(G, (s) => s.g)!;
  const canSummon = g.caseNo > 3;
  return (
    <Modal title="DURAKLATILDI">
      <div className="grid gap-2">
        <Btn kind="gold" onClick={close}>▶ Devam Et</Btn>
        <Btn onClick={() => openModal({ t: 'casefile' })}>📁 Vaka Dosyası</Btn>
        <Btn onClick={() => openModal({ t: 'map', from: 'pause' })}>🗺 Harita</Btn>
        <Btn onClick={() => openModal({ t: 'settings', from: 'pause' })}>⚙ Ayarlar</Btn>
        <Btn onClick={() => openModal({ t: 'controls', from: 'pause' })}>⌨ Kontroller</Btn>
        <Btn onClick={() => openModal({ t: 'howto', from: 'pause' })}>❓ Nasıl Oynanır?</Btn>
        {canSummon && <Btn onClick={() => { ref.engine?.summonCar(); close(); }}>🚓 Devriye aracını yanıma getir (açıldı)</Btn>}
        <div className="mt-2"><div className="text-xs text-slate-400 mb-1">Hızlı grafik ön ayarı</div><PresetRow compact /></div>
        <Btn kind="danger" onClick={() => { ref.engine?.toMenu(); U.set({ screen: 'menu', modal: null }); }}>Ana menüye dön (otomatik kaydedilir)</Btn>
      </div>
    </Modal>
  );
}

export function SettingsModal({ from }: { from?: string }) {
  return <Modal wide title="AYARLAR" onClose={() => openModal(from === 'pause' ? { t: 'pause' } : null)}><SettingsPanel /></Modal>;
}

export function Controls({ from }: { from?: string }) {
  const s = useStore(settingsStore, (x) => x);
  const rows: [string, string][] = [
    ...(['forward', 'back', 'left', 'right', 'run', 'jump', 'interact', 'siren', 'lights', 'camera', 'view', 'map', 'casefile', 'hint'] as Action[]).map((a) => [keyName(s.keys[a]), ACTION_LABELS[a]] as [string, string]),
    ['Fare', 'Etrafa bak (araçta kamerayı çevir)'], ['Esc', 'Duraklat / menü'],
  ];
  return (
    <Modal title="KONTROLLER" onClose={() => openModal(from === 'pause' ? { t: 'pause' } : null)}>
      <div className="grid sm:grid-cols-2 gap-x-6 gap-y-1">
        {rows.map(([k, l]) => <div key={l} className="flex items-center gap-3 py-1 border-b border-slate-800"><kbd className="min-w-16 text-center px-2 py-0.5 rounded bg-slate-700 border border-slate-500 text-amber-200 text-sm">{k}</kbd><span className="text-sm text-slate-200">{l}</span></div>)}
      </div>
      <p className="text-xs text-slate-400 mt-3">Tuşları Ayarlar → Tuşlar bölümünden değiştirebilirsin. Araçta: W gaz, S fren/geri, A-D direksiyon, Boşluk el freni.</p>
    </Modal>
  );
}

export function HowTo({ from }: { from?: string }) {
  return (
    <Modal title="NASIL OYNANIR?" onClose={() => openModal(from === 'pause' ? { t: 'pause' } : null)}>
      <div className="space-y-3 text-sm leading-relaxed">
        <p><b className="text-amber-300">Amaç:</b> Mahallede yaşanan on olayı kanıta dayalı biçimde çöz ve tekrarlayan hırsızı, yeterli kanıt ve yetkiyle, şiddet kullanmadan yakala.</p>
        <ol className="list-decimal pl-5 space-y-1.5">
          <li><b>Dosyayı al:</b> Karakoldaki amir odasında Komiser Aydın Karaca'yla konuş. Görevler sol üstte görünür.</li>
          <li><b>Araçla git:</b> Garajdaki devriye aracına bin (E), GPS işaretini ve haritayı izle. Siren için F, çakar için G.</li>
          <li><b>Kamera kayıtlarını incele:</b> Dükkânların arkasındaki kayıt cihazını aç; oynat, geri sar, kaydır, yakınlaştır ve önemli anları vaka dosyasına ekle.</li>
          <li><b>İfade al:</b> Tanıklarla konuş, doğru soruları sor, topladığın delilleri göstererek ifadeleri karşılaştır.</li>
          <li><b>Delil topla:</b> Sarı işaretleri incele. Parmak izlerini fırçayla çıkar. Delilleri eldivenle almak puanını korur.</li>
          <li><b>Delil panosu:</b> Tab → Delil Panosu. İki kanıtı seçip "Bağla" de. Yanlış teori seni kilitlemez ama değerlendirmeni etkiler.</li>
          <li><b>Amire bildir:</b> Kanıtlarla desteklenen sonucu seç. Yanlış suçlama puan ve güven kaybettirir.</li>
        </ol>
        <p className="text-slate-300">Güvenli sürüş, doğru muhakeme, saygılı sorgu ve dikkatli delil kaydı yüksek puan getirir. Şiddet ödüllendirilmez. Oyun otomatik kaydedilir.</p>
        <p className="text-xs text-slate-400">Partnerinden "H" ile en fazla 3 sınırlı ipucu isteyebilirsin; bu değerlendirmeni biraz düşürür.</p>
      </div>
    </Modal>
  );
}

export function Credits({ from }: { from?: string }) {
  return (
    <Modal title="KREDİLER" onClose={() => openModal(from === 'pause' ? { t: 'pause' } : null)}>
      <div className="space-y-2 text-sm text-slate-200">
        <p><b className="text-amber-300">Mahalle Polisi: Kayıp İzler</b> — bağımsız bir tarayıcı oyunu.</p>
        <p>Tüm karakterler, işletmeler, isimler, plakalar ve olaylar kurgusaldır; gerçek kişi ve kurumlarla ilgisi yoktur. Gerçek polis teşkilatı logosu, plakası veya iletişim bilgisi kullanılmamıştır.</p>
        <p>3B motor: Three.js (MIT lisansı). Tüm modeller, dokular ve sesler oyun içinde kodla (prosedürel) üretilir; dış ses/görsel dosyası kullanılmaz.</p>
        <p>Arayüz: React + Tailwind CSS.</p>
      </div>
    </Modal>
  );
}

export function Tutorial() {
  const s = useStore(settingsStore, (x) => x);
  const k = (a: Action) => keyName(s.keys[a]);
  return (
    <Modal title="GÖREVE HOŞ GELDİN" footer={<Btn kind="gold" onClick={() => { markTutorial(); close(); }}>Anladım, başlayalım</Btn>}>
      <div className="text-sm space-y-3">
        <p>Karakoldasın. İlk görevin: <b className="text-amber-300">amir odasına git</b> (koridorun solundaki ilk kapı) ve dosyanı al.</p>
        <div className="grid grid-cols-2 gap-1">
          {[[`${k('forward')}${k('left')}${k('back')}${k('right')}`, 'Yürü'], [k('run'), 'Koş'], [k('jump'), 'Zıpla / el freni'], [k('interact'), 'Etkileşim, araca bin/in'], [k('siren') + ' / ' + k('lights'), 'Siren / çakar'], [k('camera'), 'Araç kamerası'], [k('view'), 'Kamera görünümü'], [k('casefile'), 'Vaka dosyası'], [k('map'), 'Harita'], [k('hint'), 'Partnerden ipucu'], ['Esc', 'Duraklat']].map(([a, b]) => (
            <div key={b} className="flex items-center gap-2"><kbd className="min-w-14 text-center px-2 py-0.5 rounded bg-slate-700 border border-slate-500 text-amber-200">{a}</kbd><span>{b}</span></div>
          ))}
        </div>
        <p className="text-slate-300">Fareyi yakalamak için oyun ekranına tıkla. Sarı işaretler delilleri, turkuaz ışık hedefi gösterir. Sol üstteki panel görevlerini takip eder.</p>
      </div>
    </Modal>
  );
}

export function MapModal({ from }: { from?: string }) {
  const hud = useStore(U, (s) => s.hud);
  const g = useStore(G, (s) => s.g)!;
  const cv = useRef<HTMLCanvasElement>(null);
  useEffect(() => { const c = cv.current?.getContext('2d'); if (c) drawMap(c, 640, hud, true); }, [hud]);
  const c = CASES[g.caseNo - 1];
  const a = activeStep(c || null);
  return (
    <Modal wide title="MAHALLE HARİTASI" onClose={() => openModal(from === 'pause' ? { t: 'pause' } : null)}>
      <div className="flex gap-4 flex-wrap items-start justify-center">
        <canvas ref={cv} width={640} height={640} className="rounded border border-slate-500 max-w-full" style={{ width: 'min(640px, 70vh)', height: 'min(640px, 70vh)' }} />
        <div className="text-sm space-y-2 max-w-xs">
          <div className="text-amber-300 font-bold">Aktif görev</div>
          <div>{a ? a.text : 'Tüm görevler tamamlandı.'}</div>
          <div className="text-xs text-slate-400">Beyaz ok: sen • Sarı daire: hedef • Turkuaz kesikli çizgi: önerilen rota. GPS görevi senin yerine tamamlamaz; yalnızca yön gösterir.</div>
          <div className="text-xs text-slate-300 pt-2">Mavi: Polis Merkezi • Yeşil: Fidan Parkı • Turuncu: dükkânlar • Gri: otopark • Mor: Çınar Sk. evleri</div>
        </div>
      </div>
    </Modal>
  );
}

export function Inspect({ id }: { id: string }) {
  const e = EV[id];
  const g = useStore(G, (s) => s.g)!;
  const physical = e.kind === 'physical' || e.kind === 'document';
  const save = (careless: boolean) => {
    collect(id);
    if (careless) penalize('Delil çıplak elle alındı: değerlendirme puanı düştü');
    close();
  };
  return (
    <Modal title={`DELİL İNCELEME — ${e.name}`} onClose={close}
      footer={physical ? (<>
        <Btn kind="ghost" onClick={close}>Şimdilik bırak</Btn>
        <Btn onClick={() => save(true)}>✋ Çıplak elle al</Btn>
        <Btn kind="gold" onClick={() => save(false)}>🧤 Eldivenle al ve etiketle</Btn>
      </>) : (<><Btn kind="ghost" onClick={close}>Kapat</Btn><Btn kind="gold" onClick={() => save(false)}>Vaka dosyasına kaydet</Btn></>)}>
      <div className="flex gap-5 items-start">
        <div className="text-7xl bg-slate-800 rounded-xl p-4 border border-slate-600">{e.icon}</div>
        <div className="space-y-2 text-sm">
          <p className="text-base leading-relaxed">{e.desc}</p>
          <p className="text-slate-400">Kaynak: {e.source}</p>
          <p className="text-sky-300 italic">{g.cfg.partner}: "{e.kind === 'physical' ? 'Not alalım. Bunu panoda diğer kanıtlarla karşılaştırmak lazım.' : 'İlginç. Zamanlamayı kamerayla karşılaştıralım.'}"</p>
          {physical && <p className="text-xs text-slate-400">İpucu: Delilleri eldivenle alıp etiketlemek zincir bütünlüğünü korur; çıplak elle almak değerlendirmeni düşürür.</p>}
        </div>
      </div>
    </Modal>
  );
}

function drawPrint(c: CanvasRenderingContext2D, w: number, h: number) {
  c.strokeStyle = 'rgba(20,20,20,0.9)'; c.lineWidth = 3;
  for (let i = 1; i < 11; i++) { c.beginPath(); c.ellipse(w * 0.45, h * 0.55, i * 9, i * 12, -0.2, Math.PI * 0.95, Math.PI * 2.1); c.stroke(); }
  c.beginPath(); c.moveTo(w * 0.3, h * 0.4); c.quadraticCurveTo(w * 0.45, h * 0.3, w * 0.6, h * 0.45); c.stroke();
}

export function PrintTool({ id }: { id: string }) {
  const e = EV[id];
  const cv = useRef<HTMLCanvasElement>(null);
  const cells = useRef(new Set<number>());
  const [prog, setProg] = useState(0);
  const g = gs();
  const boost = g.caseNo > 5 ? 1.5 : 1;
  const W = 480, H = 300;
  useEffect(() => {
    const c = cv.current!.getContext('2d')!;
    c.fillStyle = '#c9d7de'; c.fillRect(0, 0, W, H);
    c.fillStyle = 'rgba(255,255,255,0.35)'; c.fillRect(20, 20, 200, 10);
  }, []);
  const brush = (e2: React.MouseEvent) => {
    if (e2.buttons !== 1) return;
    const r = cv.current!.getBoundingClientRect();
    const x = ((e2.clientX - r.left) / r.width) * W, y = ((e2.clientY - r.top) / r.height) * H;
    const c = cv.current!.getContext('2d')!;
    const rad = 24 * boost;
    c.save(); c.beginPath(); c.arc(x, y, rad, 0, 7); c.clip();
    c.fillStyle = 'rgba(70,70,75,0.35)'; c.fillRect(x - rad, y - rad, rad * 2, rad * 2);
    for (let i = 0; i < 30; i++) { c.fillStyle = 'rgba(40,40,45,0.5)'; c.fillRect(x + (Math.random() - 0.5) * rad * 2, y + (Math.random() - 0.5) * rad * 2, 2, 2); }
    drawPrint(c, W, H);
    c.restore();
    // izin verilen alan: sağ-üst kısmi iz
    const gx = Math.floor((x / W) * 12), gy = Math.floor((y / H) * 8);
    for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) { const cx = gx + dx, cy = gy + dy; if (cx >= 2 && cx <= 9 && cy >= 1 && cy <= 6) cells.current.add(cy * 12 + cx); }
    setProg(Math.min(100, Math.round((cells.current.size / 48) * 100)));
  };
  const done = prog >= 85;
  return (
    <Modal title={`PARMAK İZİ ALMA — ${e.name}`} onClose={close}
      footer={<><Btn kind="ghost" onClick={close}>Vazgeç</Btn><Btn kind="gold" disabled={!done} onClick={() => { collect(id); close(); }}>Şeffaf bantla kaldır ve karta yapıştır</Btn></>}>
      <p className="text-sm mb-2">Fareyi basılı tutarak yüzeyi toz fırçasıyla yavaşça tara. İz belirdiğinde bantla kaldır. Bu iz <b>kısmidir</b>: destekleyici olabilir, tek başına kimliği kanıtlamaz.</p>
      <canvas ref={cv} width={W} height={H} onMouseMove={brush} onMouseDown={brush} className="w-full rounded border border-slate-500 cursor-crosshair" style={{ cursor: 'crosshair' }} />
      <div className="mt-2 h-3 bg-slate-800 rounded overflow-hidden"><div className="h-full bg-amber-400 transition-all" style={{ width: `${prog}%` }} /></div>
      <div className="text-xs text-slate-300 mt-1">{done ? 'İz yeterince belirgin: kısmi parmak izi alındı.' : `Fırçalama ilerlemesi: %${prog}`}</div>
    </Modal>
  );
}

const RECORDS = [
  { name: 'Barış Tunç', age: 27, addr: 'Çınar Sk. No:12', pts: 7 },
  { name: 'Kerem Aydoğan', age: 31, addr: 'Gül Sk. No:7', pts: 4 },
  { name: 'Serkan Vural', age: 24, addr: 'Fidan Cd. No:15', pts: 3 },
  { name: 'Onur Demirel', age: 29, addr: 'Menekşe Sk. No:3', pts: 3 },
  { name: 'Murat Işık', age: 35, addr: 'Lale Sk. No:22', pts: 2 },
];

export function Terminal() {
  const g = useStore(G, (s) => s.g)!;
  const prints = Object.keys(g.col).filter((id) => EV[id]?.kind === 'print' && id !== 'c10_kayit');
  const [sel, setSel] = useState('');
  const [busy, setBusy] = useState(false);
  const [res, setRes] = useState(false);
  const run = () => {
    setBusy(true);
    setTimeout(() => { setBusy(false); setRes(true); if (gs().caseNo === 10) { collect('c10_kayit'); markTerminal(); } }, 1400);
  };
  return (
    <Modal title="PARMAK İZİ KARŞILAŞTIRMA TERMİNALİ (KURGUSAL)" onClose={close} wide>
      {g.caseNo < 10 ? (
        <p className="text-sm">Terminal, arşiv karşılaştırması için yalnızca <b>Vaka 10 — Son İz</b> kapsamında yetkilendirilir. Şimdilik izleri vaka dosyasında saklamaya devam et. (Kısmi izler tek başına kesin kanıt sayılmaz.)</p>
      ) : (
        <div className="space-y-3">
          <p className="text-sm text-slate-300">Toplanan izlerden birini seç ve kayıtlı arşivle karşılaştır. Sonuç yalnızca <b>destekleyici</b> bir bulgudur.</p>
          {prints.length === 0 && <div className="text-amber-300 text-sm">Karşılaştırılacak iz yok: önce Kırtasiye ve Apartman'daki parmak izlerini topla (önceki vaka yerlerine dönebilirsin).</div>}
          <div className="flex gap-2 flex-wrap">{prints.map((id) => <button key={id} onClick={() => { setSel(id); setRes(false); }} className={`px-3 py-2 rounded border text-sm ${sel === id ? 'bg-amber-500 text-slate-900 border-amber-300' : 'bg-slate-800 border-slate-600'}`}>🧤 {EV[id].name}</button>)}</div>
          <Btn kind="gold" disabled={!sel || busy} onClick={run}>{busy ? 'Karşılaştırılıyor…' : 'Arşivle karşılaştır'}</Btn>
          {res && (
            <div className="border border-emerald-600 rounded bg-slate-950 p-3">
              <table className="w-full text-sm">
                <thead><tr className="text-slate-400 text-left"><th>Kayıt</th><th>Yaş</th><th>Son bilinen adres</th><th>Eşleşen nokta</th><th>Değerlendirme</th></tr></thead>
                <tbody>{RECORDS.map((r) => (
                  <tr key={r.name} className={r.pts >= 7 ? 'text-amber-200 font-bold' : 'text-slate-300'}>
                    <td>{r.name}</td><td>{r.age}</td><td>{r.addr}</td><td>{r.pts}/12</td><td>{r.pts >= 7 ? 'KISMİ EŞLEŞME — destekleyici' : 'Yetersiz'}</td>
                  </tr>))}</tbody>
              </table>
              <p className="text-xs text-slate-400 mt-2">Not: 12 noktanın 7'si kısmi bir eşleşmedir; kimlik için tek başına yeterli değildir. Sonuç "Parmak İzi Karşılaştırma Sonucu" olarak vaka dosyana eklendi. Başka bağımsız kanıtlarla (taban izi, çanta askısı, tanık) doğrula.</p>
            </div>
          )}
        </div>
      )}
    </Modal>
  );
}

export function Report({ n }: { n: number }) {
  const g = useStore(G, (s) => s.g)!;
  const r = g.reports[n];
  const c = CASES[n - 1];
  if (!r) return null;
  const nxt = CASES[n];
  return (
    <Modal wide title={`VAKA ${n} RAPORU — ${c.title.toUpperCase()}`}
      footer={<Btn kind="gold" onClick={() => (n === 10 ? openModal({ t: 'ending' }) : close())}>{n === 10 ? 'Kampanya özeti' : 'Devam'}</Btn>}>
      <div className="grid md:grid-cols-2 gap-5 text-sm">
        <div className="space-y-3">
          <div className="text-4xl text-amber-300">{'★'.repeat(r.stars)}<span className="text-slate-600">{'★'.repeat(3 - r.stars)}</span></div>
          <div className="grid grid-cols-2 gap-2">
            <Stat l="Muhakeme doğruluğu" v={`%${r.acc}`} />
            <Stat l="Güvenli sürüş" v={`%${r.drive}`} />
            <Stat l="Amir güveni" v={`${r.trustDelta >= 0 ? '+' : ''}${r.trustDelta} (toplam ${g.trust})`} />
            <Stat l="Rütbe" v={rankOf(Object.keys(g.reports).length)} />
          </div>
          <div><div className="text-amber-300 font-bold mb-1">Sonuç</div><p>{r.conc}</p></div>
          <div><div className="text-amber-300 font-bold mb-1">Vaka özeti</div><p className="text-slate-200">{c.report}</p></div>
          {n > 3 && n === 4 && <p className="text-emerald-300">🔓 Açıldı: Aracı yanıma getir (Duraklat menüsü).</p>}
        </div>
        <div className="space-y-3">
          <div><div className="text-amber-300 font-bold mb-1">Toplanan kanıtlar ({r.found.length})</div>
            <ul className="space-y-0.5 text-slate-200">{r.found.map((id) => <li key={id}>✓ {EV[id].name}</li>)}</ul></div>
          <div><div className="text-amber-300 font-bold mb-1">Kaçırılan isteğe bağlı ipuçları</div>
            {r.missed.length === 0 ? <p className="text-emerald-300">Hiçbirini kaçırmadın!</p> : <ul className="space-y-0.5 text-slate-300">{r.missed.map((id) => <li key={id}>○ {EV[id].name} <span className="text-slate-500">({EV[id].source})</span></li>)}</ul>}
            {r.missed.length > 0 && <p className="text-xs text-slate-400 mt-1">Bu yerlere dönebilirsin; bazı ipuçları final vakasında işine yarayabilir.</p>}</div>
          {nxt && n < 10 && <div className="bg-blue-950/60 border border-blue-700 rounded p-2">Sonraki: <b>Vaka {nxt.id} — {nxt.title}</b>. Amirden dosyayı almak için karakola dön.</div>}
          <div className="text-xs text-slate-400">Puanlama: yanlış bağlantı/teori, desteklenmeyen sonuç, ipucu kullanımı ve çıplak elle delil alma doğruluğu düşürür; çarpışmalar sürüş puanını düşürür.</div>
        </div>
      </div>
    </Modal>
  );
}
const Stat = ({ l, v }: { l: string; v: string }) => <div className="bg-slate-800 rounded p-2 border border-slate-700"><div className="text-xs text-slate-400">{l}</div><div className="font-bold text-amber-200">{v}</div></div>;

export function Ending() {
  const g = useStore(G, (s) => s.g)!;
  const rs = Object.entries(g.reports);
  const stars = rs.reduce((a, [, r]) => a + r.stars, 0);
  return (
    <Modal wide title="KAMPANYA TAMAMLANDI" footer={<><Btn onClick={() => openModal({ t: 'casefile' })}>Vaka dosyasını gözden geçir</Btn><Btn kind="gold" onClick={close}>Mahallede dolaşmaya devam et</Btn></>}>
      <div className="space-y-3 text-sm">
        <p className="text-lg text-amber-200">Tebrikler {g.cfg.name}! {g.cfg.partner} ile birlikte tekrarlayan hırsızı kanıta dayalı, yetkili ve şiddetsiz biçimde etkisiz hale getirdiniz.</p>
        <p>Barış Tunç hakkında yeterli kanıt toplandı ve usulüne uygun işlem başlatıldı. Hırsız, taban izi, onarılmış çanta askısı, kısmi parmak izi ve tanık ifadeleriyle birbirini doğrulayan kanıtlar sayesinde bulundu — yalnızca görünüşüne bakılarak değil.</p>
        <div className="grid grid-cols-2 md:grid-cols-5 gap-2">{rs.map(([k, r]) => <div key={k} className="bg-slate-800 rounded p-2 border border-slate-700"><div className="text-xs text-slate-400">Vaka {k}</div><div className="text-amber-300">{'★'.repeat(r.stars)}</div><div className="text-xs">%{r.acc} • sürüş %{r.drive}</div></div>)}</div>
        <p>Toplam yıldız: <b className="text-amber-300">{stars}/30</b> • Amir güveni: <b>{g.trust}</b> • Rütbe: <b>{rankOf(10)}</b></p>
      </div>
    </Modal>
  );
}

export { finishCase, curCase };
