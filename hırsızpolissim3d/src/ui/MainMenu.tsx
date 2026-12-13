import { U, deleteSave, loadGame, openModal, hasSave } from '../game/store';
import { Btn } from './kit';
import { ref } from './engineRef';
import { useStore } from '../game/mini';

export function MainMenu() {
  const save = useStore(U, (s) => s.hasSave);
  const loading = useStore(U, (s) => s.loading);
  const cont = () => {
    if (loadGame()) { U.set({ screen: 'game', modal: null }); ref.engine?.begin(); }
    else U.set({ hasSave: false });
  };
  return (
    <div className="absolute inset-0 flex items-center bg-gradient-to-r from-slate-950/95 via-slate-950/70 to-transparent text-slate-100" style={{ zIndex: 30 }}>
      <div className="ml-[6vw] max-w-lg w-full">
        <div className="text-xs tracking-[0.35em] text-amber-300 mb-2">3B POLİS SORUŞTURMA OYUNU</div>
        <h1 className="text-5xl font-extrabold leading-tight drop-shadow-lg">MAHALLE POLİSİ<span className="block text-amber-300 text-4xl">Kayıp İzler</span></h1>
        <p className="text-slate-300 mt-3 mb-7 text-sm max-w-md">Kurgusal bir mahallede kanıtları topla, kameraları incele, tanıkları dinle ve tekrarlayan hırsızı adil, şiddetsiz ve kanıta dayalı biçimde yakala.</p>
        {loading ? <div className="text-amber-200 animate-pulse">Mahalle yükleniyor…</div> : (
          <div className="grid gap-2.5 w-72">
            <Btn kind="gold" onClick={() => U.set({ screen: 'setup' })}>Yeni Oyun</Btn>
            <Btn disabled={!save} onClick={cont}>Devam Et</Btn>
            <Btn onClick={() => openModal({ t: 'settings' })}>Ayarlar</Btn>
            <Btn onClick={() => openModal({ t: 'controls' })}>Kontroller</Btn>
            <Btn onClick={() => openModal({ t: 'howto' })}>Nasıl Oynanır?</Btn>
            <Btn onClick={() => openModal({ t: 'credits' })}>Krediler</Btn>
            {save && <button className="text-xs text-slate-400 hover:text-red-300 text-left mt-1" onClick={() => { if (window.confirm('Kayıtlı ilerleme silinsin mi?')) { deleteSave(); U.set({ hasSave: hasSave() }); } }}>Kaydı sil</button>}
          </div>
        )}
        <p className="text-[11px] text-slate-500 mt-8">Tüm karakterler ve olaylar kurgusaldır. İlerleme ve ayarlar yalnızca bu tarayıcıda saklanır.</p>
      </div>
    </div>
  );
}
