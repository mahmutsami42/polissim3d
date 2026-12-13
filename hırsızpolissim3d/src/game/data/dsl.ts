import type { EvDef, EvKind, Look, NpcDef, Step, Topic, CamDef, CamActor, CamEvent } from '../types';

export const ev = (id: string, name: string, kind: EvKind, icon: string, desc: string, source: string, o: Partial<EvDef> = {}): EvDef =>
  ({ id, case: parseInt(id.slice(1)), name, kind, icon, desc, source, ...o });

export const tp = (id: string, label: string, reply: string, o: Partial<Topic> = {}): Topic => ({ id, label, reply, ...o });

export const npc = (
  id: string, name: string, role: string, place: string, x: number, z: number, from: number,
  look: Look, greeting: string, topics: Topic[], present?: Record<string, string>, rot?: number,
): NpcDef => ({ id, name, role, place, x, z, from, look, greeting, topics, present, rot });

export const std = (place: string, where: string, who = 'Çalışanlardan'): Step[] => [
  { id: 'brief', type: 'brief', text: 'Amirden dosyayı al' },
  { id: 'goto', type: 'goto', place, text: `Olay yerine git: ${where}` },
  { id: 'cctv', type: 'cctv', text: 'Kamera kayıtlarını incele' },
  { id: 'interview', type: 'interview', text: `${who} ifade al` },
  { id: 'collect', type: 'collect', text: 'Delilleri topla' },
  { id: 'board', type: 'board', text: 'Delilleri karşılaştır (Tab → Delil Panosu)' },
  { id: 'report', type: 'report', text: 'Bulguları amire bildir' },
];

export const cam = (
  id: string, name: string, bg: CamDef['bg'], start: string, dur: number,
  furn: CamDef['furn'], actors: CamActor[], events: CamEvent[], night = false,
): CamDef => ({ id, name, bg, start, dur, furn, actors, events, night });

export const SKIN = [0xf1c9a5, 0xe0ac86, 0xc68642, 0x8d5524, 0x5c3a21];
export const HAIRC = [0x1b1b1b, 0x3b2a1e, 0x6b4a2b, 0x9a9a9a, 0xb5651d, 0xd8c08a];
