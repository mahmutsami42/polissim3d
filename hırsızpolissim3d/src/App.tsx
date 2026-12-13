import { useEffect, useRef, useState } from 'react';
import { Engine } from './game/engine/engine';
import { U, hasSave } from './game/store';
import { settingsStore } from './game/settings';
import { useStore } from './game/mini';
import { ref } from './ui/engineRef';
import { HUD } from './ui/HUD';
import { MainMenu } from './ui/MainMenu';
import { Setup } from './ui/Setup';
import { CaseFile } from './ui/CaseFile';
import { Cctv } from './ui/Cctv';
import { Arrest, Chief, Dialogue } from './ui/Dialogue';
import { Credits, Controls, Ending, HowTo, Inspect, MapModal, Pause, PrintTool, Report, SettingsModal, Terminal, Tutorial } from './ui/Modals';

export default function App() {
  const host = useRef<HTMLDivElement>(null);
  const screen = useStore(U, (s) => s.screen);
  const modal = useStore(U, (s) => s.modal);
  const textSize = useStore(settingsStore, (s) => s.textSize);
  const [err, setErr] = useState('');

  useEffect(() => { document.documentElement.style.fontSize = `${16 * textSize}px`; }, [textSize]);
  useEffect(() => {
    let eng: Engine | null = null;
    const id = window.setTimeout(() => {
      try {
        eng = new Engine(host.current!);
        ref.engine = eng;
        (window as unknown as Record<string, unknown>).__mp = { eng, U };
        U.set({ loading: false, hasSave: hasSave() });
      } catch (e) {
        console.error(e);
        setErr('Oyun başlatılamadı: tarayıcın WebGL desteklemiyor veya grafik sürücüsü devre dışı. Lütfen güncel Chrome, Edge veya Firefox kullan ve donanım hızlandırmayı aç.');
      }
    }, 60);
    return () => { clearTimeout(id); eng?.dispose(); ref.engine = null; };
  }, []);

  const m = modal;
  let body = null;
  if (m) {
    const from = m.from as string | undefined;
    switch (m.t) {
      case 'pause': body = <Pause />; break;
      case 'settings': body = <SettingsModal from={from} />; break;
      case 'controls': body = <Controls from={from} />; break;
      case 'howto': body = <HowTo from={from} />; break;
      case 'credits': body = <Credits from={from} />; break;
      case 'tutorial': body = <Tutorial />; break;
      case 'map': body = <MapModal from={from} />; break;
      case 'casefile': body = <CaseFile tab={m.tab as string | undefined} />; break;
      case 'cctv': body = <Cctv place={m.place as string} />; break;
      case 'dialogue': body = <Dialogue npcId={m.npc as string} />; break;
      case 'chief': body = <Chief />; break;
      case 'arrest': body = <Arrest />; break;
      case 'inspect': body = <Inspect id={m.ev as string} />; break;
      case 'print': body = <PrintTool id={m.ev as string} />; break;
      case 'terminal': body = <Terminal />; break;
      case 'report': body = <Report n={m.n as number} />; break;
      case 'ending': body = <Ending />; break;
    }
  }
  return (
    <div className="fixed inset-0 bg-black overflow-hidden font-sans" style={{ fontFamily: 'system-ui, Segoe UI, Roboto, Arial, sans-serif' }}>
      <div ref={host} className="absolute inset-0" />
      {err && <div className="absolute inset-0 flex items-center justify-center bg-slate-950 text-red-200 p-8 text-center z-[100]"><div className="max-w-lg">{err}</div></div>}
      {screen === 'game' && <HUD />}
      {screen === 'menu' && <MainMenu />}
      {screen === 'setup' && <Setup />}
      {body}
    </div>
  );
}
