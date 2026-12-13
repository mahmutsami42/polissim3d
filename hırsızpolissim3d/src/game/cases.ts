import type { CaseDef, EvDef, LinkDef, NpcDef } from './types';
import { CASES_A } from './data/casesA';
import { CASES_B } from './data/casesB';
import { npc, tp } from './data/dsl';

export const CASES: CaseDef[] = [...CASES_A, ...CASES_B];
export const EV: Record<string, EvDef> = {};
export const ALL_LINKS: LinkDef[] = [];
export const NPCS: NpcDef[] = [];
CASES.forEach((c) => {
  c.ev.forEach((e) => (EV[e.id] = e));
  ALL_LINKS.push(...c.links);
  NPCS.push(...c.npcs);
});

export const TAG_NODES = new Set<string>();
ALL_LINKS.filter((l) => l.tag).forEach((l) => { TAG_NODES.add(l.a); TAG_NODES.add(l.b); });

export interface SideCall {
  id: string;
  radio: string;
  title: string;
  x: number;
  z: number;
  npc: NpcDef;
}

const side = (id: string, title: string, radio: string, x: number, z: number, name: string, role: string, look: NpcDef['look'], greeting: string, good: [string, string], bad: [string, string]): SideCall => ({
  id, title, radio, x, z,
  npc: npc('side_' + id, name, role, 'w', x, z, 1, look, greeting, [
    tp('good', good[0], good[1], { req: true }),
    tp('bad', bad[0], bad[1], { req: true }),
  ]),
});

export const SIDE_CALLS: SideCall[] = [
  side('kedi', 'Ağaçtaki kedi', 'Telsiz: Çınar Sokağı yakınlarında ağaca çıkıp inemeyen bir kedi ihbarı var. Müsait ekip kontrol edebilir mi?', -20, 54, 'Songül Hanım', 'Komşu', { female: true, hair: 'topuz', hc: 3, skin: 0, top: 0x0891b2, bot: 0x333333, old: true },
    'Kedim ağaca çıktı, inemiyor!',
    ['Sakin olun, kediyi korkutmadan birlikte bekleyelim; gerekirse itfaiyeyi ararız.', 'Çok teşekkürler! Kedi birkaç dakika sonra kendi indi. Tanrı sizden razı olsun.'],
    ['Bu bizim işimiz değil, itfaiyeyi arayın.', 'Peki... Haklısınız herhalde. Ama biraz kırıldım.']),
  side('muzik', 'Parkta yüksek ses', 'Telsiz: Fidan Parkı\'nda yüksek sesli müzik şikâyeti var. Nazikçe uyarı yapılması rica ediliyor.', -48, 22, 'Cem', 'Genç', { skin: 1, hair: 'kısa', hc: 0, top: 0x9333ea, bot: 0x1f2937 },
    'Ne oldu memur bey/hanım, bir sorun mu var?',
    ['Müziğin yakındaki ailelere rahatsızlık verdiğini nazikçe anlatırım.', 'Haklısınız, kapatıyorum. Rahatsızlık için üzgünüm!'],
    ['Hemen kapat yoksa ceza yazarım!', 'Tamam, tamam... Hemen kapatıyorum ama çok kaba konuştunuz.']),
  side('park', 'Yanlış park', 'Telsiz: Yıldız Market önünde yaya yoluna park eden bir araç bildirimi var.', 45, -8, 'Selim Bey', 'Sürücü', { skin: 1, hair: 'kısa', hc: 3, top: 0x1e3a8a, bot: 0x333333, old: true },
    'Bir dakikalığına durmuştum...',
    ['Yaya yoluna park edilmesi yayalar için tehlikeli olabilir, lütfen aracı uygun yere çekin.', 'Haklısınız, hemen çekiyorum. Dikkat ettiğiniz için sağ olun.'],
    ['Aracını çekmezse çekici çağırırım!', 'Tamam, çekiyorum. Ama böyle konuşmanıza gerek yoktu.']),
  side('cocuk', 'Kayıp çocuk', 'Telsiz: Gül Apartmanı önünde annesini arayan küçük bir çocuk bildirildi.', 26, 30, 'Mina', 'Çocuk', { kid: true, female: true, hair: 'uzun', hc: 1, skin: 1, top: 0xf472b6, bot: 0x1e3a8a },
    'Annemi kaybettim...',
    ['Korkma, yanındayız; adını ve annenin telefonunu söyleyebilir misin? Birlikte bulalım.', 'Annem geldi! Çok teşekkür ederim polis amca/teyze!'],
    ['Burada bekle, birazdan gelir.', 'Annem gelmedi... Biraz korktum.']),
];

export const RANKS = ['Polis Memuru', 'Başpolis Memuru', 'Komiser Yardımcısı', 'Komiser'];
export const rankOf = (done: number) => RANKS[Math.min(3, Math.floor(done / 3))];
