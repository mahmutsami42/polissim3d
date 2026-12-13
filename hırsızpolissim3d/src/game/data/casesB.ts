import type { CaseDef } from '../types';
import { cam, ev, npc, std, tp } from './dsl';

export const CASES_B: CaseDef[] = [
  // ───────────────────────── VAKA 6
  {
    id: 6, title: 'Kırık Vitrin', place: 'cicek',
    summary: 'Lale Çiçekçilik\'in vitrin camı kırılmış. İşletme sahibi, çevrede top oynayan bir gençten (Emre) şüpheleniyor. İlk iddia doğru olmayabilir; kanıtlara bak.',
    briefing: ['Lale Çiçekçilik\'in vitrin camı kırıldı. Sahibi Ferhat Bey, mahalledeki genç Emre Çelik\'i suçluyor; Emre\'yi ifade için karakola çağırdık, sorgu odasında bekliyor.', 'İlk iddia genelde en kolay olandır, ama en doğru olanı olmayabilir. Cama, kaldırıma ve kameraya bak.', 'Emre ile konuşmak için karakoldaki sorgu odasına da uğra. Kimseyi peşin hükümle suçlama.'],
    steps: std('cicek', 'Lale Çiçekçilik', 'Tanıklardan'),
    ev: [
      ev('c6_cam', 'Kırık Vitrin Camı', 'physical', '🪟', 'Sol vitrin camı üst köşeden çatlamış, parçalar içeri düşmüş. Çatlak merkezi yüksekte; top ya da taş darbesinden çok, yukarıdan gelen ağır bir cisme benziyor.', 'Çiçekçi — Sol vitrin', { req: true, place: 'cicek', x: -3.4, z: -0.7 }),
      ev('c6_aski', 'Paslı Tente Askısı', 'physical', '🔩', 'Kaldırımda yerde duran paslı bir tente askısı; vida delikleri oval aşınmış, vidalar sökülmüş. Uzun süredir gevşekmiş.', 'Çiçekçi — Kaldırım', { req: true, place: 'cicek', x: -2.0, z: 2.6 }),
      ev('c6_sikayet', 'Tente Şikâyet Notu', 'document', '📝', 'Ferhat Bey\'in iki hafta önce bina yönetimine yazdığı not: "Tente askısı gevşek, bir gün düşecek."', 'Çiçekçi — Kasa', { place: 'cicek', x: 3.2, z: -3.4 }),
      ev('c6_cctv_dusme', 'Kamera: Tente Askısı Kopuyor', 'cctv', '🎞️', '21:02:20 — Sert rüzgârla tente askısı kopuyor, direk vitrine çarpıyor; cam çatlıyor. Çevrede kimse yok.', 'Çiçekçi — KAM 1', { req: true }),
      ev('c6_cctv_emre', 'Kamera: Emre\'nin Gelişi', 'cctv', '🎞️', '21:05:10 — Elinde topla bir genç (Emre) kırık camı fark edip duruyor; düşen direği kaldırımdan kenara çekiyor. Cama dokunmuyor.', 'Çiçekçi — KAM 1', { req: true }),
      ev('c6_ifade_ferhat', 'İfade: Ferhat Bey', 'statement', '🗣️', 'Ferhat: Emre\'yi camın önünde topla gördüm, o kırdı diye düşündüm. Kırılma anını görmedim.', 'Ferhat Özkan', { req: true }),
      ev('c6_ifade_nilgun', 'İfade: Nilgün Hanım', 'statement', '🗣️', 'Nilgün: Rüzgâr sertti, büyük bir gürültü duydum; çocuk bundan birkaç dakika sonra geldi.', 'Nilgün Ateş', { req: true }),
      ev('c6_ifade_emre', 'İfade: Emre Çelik', 'statement', '🗣️', 'Emre: Camı ben kırmadım; geçerken gördüm, direği kaldırımdan çektim. Top parkta oynadığım toptur.', 'Emre Çelik', { req: true }),
    ],
    npcs: [
      npc('ferhat', 'Ferhat Özkan', 'Çiçekçi — sahip', 'cicek', 1.6, -5.2, 6, { skin: 1, hair: 'kısa', hc: 3, beard: true, top: 0x166534, bot: 0x333333, old: true }, 'Camım! Dört bin liralık zarar! Emre yaptı bunu!', [
        tp('iddia', 'Neden Emre\'den şüpheleniyorsun?', 'Camın önünde topla gördüm. O saatte başka kimse yoktu. Kırılma anını görmedim ama başka kim olabilir ki?', { req: true, ev: 'c6_ifade_ferhat' }),
        tp('tente', 'Tentede bir sorun var mıydı?', 'Biraz sallanıyordu galiba... Bina yönetimine yazmıştım. Ama bununla cam arasında bağlantı kuramam.'),
      ], { c6_cctv_dusme: 'Demek camı tente direği kırdı... Emre\'ye hakaret ettim, özür borçluyum.' }),
      npc('nilgun', 'Nilgün Ateş', 'Mahalle sakini', 'cicek', 2.8, 3.2, 6, { female: true, hair: 'topuz', hc: 3, skin: 0, top: 0x9d174d, bot: 0x333333, old: true }, 'O akşam rüzgâr çok sertti, değil mi?', [
        tp('gordum', 'O akşam ne gördün, ne duydun?', 'Rüzgâr çok sertti. Büyük bir gürültü duydum; baktım tente sarkmıştı. Çocuk, yani Emre, bundan birkaç dakika sonra geldi.', { req: true, ev: 'c6_ifade_nilgun' }),
      ]),
      npc('emre', 'Emre Çelik', 'Genç — ifade veriyor', 'w', -58.75, -44.5, 6, { kid: true, skin: 2, hair: 'kısa', hc: 0, top: 0xdc2626, bot: 0x1f2937 }, 'Ben yapmadım, yemin ederim. Annem de burada...', [
        tp('ben', 'Camı sen mi kırdın?', 'Hayır! Parkta top oynuyordum, eve dönerken camı kırık gördüm. Direk kaldırımın ortasındaydı, takılırlar diye kenara çektim. Sonra Ferhat Amca bana bağırmaya başladı.', { req: true, ev: 'c6_ifade_emre' }),
      ], { c6_cctv_emre: 'Kayıtta olduğum gibi... Ben zaten sadece direği çekiyordum!' }),
    ],
    cams: [
      cam('c6a', 'KAM 1 — Dükkân Önü', 'street', '21:01:30', 300, [[0.2, 0.1, 0.6, 0.3, '#475569', 'VİTRİN'], [0.1, 0.78, 0.8, 0.2, '#1f2937', 'KALDIRIM'], [0.15, 0.4, 0.1, 0.1, '#9a3412', 'TENTE']],
        [{ l: 'Emre', c: '#dc2626', s: 1, p: [[0, 1.2, 0.9], [210, 1.2, 0.9], [220, 0.85, 0.85], [240, 0.25, 0.8], [265, 0.25, 0.8], [300, 0.9, 0.95]], h: [[210, 300, 'ball']] }],
        [{ t: 40, text: 'Sert rüzgâr çıkıyor, tente sallanıyor.' }, { t: 50, text: 'Tente askısı kopuyor, direk vitrine çarpıyor; cam çatlıyor. Kaldırımda kimse yok.', key: 'c6_cctv_dusme', detail: 'bracket' }, { t: 220, text: 'Elinde topla Emre geliyor; camı fark edip duruyor ve düşen direği kenara çekiyor.', key: 'c6_cctv_emre' }], true),
    ],
    links: [
      { id: 'l6_a', a: 'c6_cctv_dusme', b: 'c6_aski', req: true, text: 'Kamerada kopan askı, kaldırımdaki paslı askıyla aynı: cam, tente direğinin düşmesiyle kırıldı.' },
      { id: 'l6_b', a: 'c6_cctv_dusme', b: 'c6_cam', req: true, text: 'Camın yukarıdan gelen ağır bir cisimle kırılması, direğin vitrine çarpmasıyla uyuşuyor; top darbesi değil.' },
      { id: 'l6_c', a: 'c6_cctv_emre', b: 'c6_ifade_ferhat', req: true, text: 'Emre, cam kırıldıktan ~3 dakika sonra geliyor. Ferhat Bey\'in suçlaması zamanlamayla çelişiyor.' },
      { id: 'l6_d', a: 'c6_sikayet', b: 'c6_aski', text: 'Gevşek tente şikâyeti, paslı askının uzun süredir sorunlu olduğunu doğruluyor.' },
      { id: 'l6_e', a: 'c6_ifade_nilgun', b: 'c6_cctv_dusme', text: 'Nilgün Hanım\'ın duyduğu gürültü ve zamanlama kayıtla uyuşuyor.' },
    ],
    conclusion: {
      q: 'Vaka 6 için hangi sonuç kanıtlarla desteklenir?',
      opts: [
        { t: 'Cam, rüzgârla kopan paslı tente askısının düşen direğiyle kırıldı. Emre olaydan sonra geldi, suçsuz.', ok: true, why: 'Doğru. Kamera, askı ve cam kırığı aynı sonucu gösteriyor.' },
        { t: 'Emre topla camı kırdı.', why: 'Emre camın kırılmasından 3 dakika sonra geldi ve camın kırılma şekli top darbesine uymuyor.' },
        { t: 'Camı biri kasten kırdı.', why: 'Kamera kasıtlı bir hareket göstermiyor.' },
        { t: 'Camı tekrarlayan hırsız kırdı.', why: 'Hırsızın yöntemiyle ilgisi yok.' },
      ],
    },
    report: 'Vitrin camı, rüzgârla kopan paslı tente askısının direğinin çarpmasıyla kırıldı. Emre olaydan sonra geldi ve direği kenara çekti; ilk suçlama kanıtlarla çürütüldü.',
    hints: ['Cam hangi yönden ve neyle kırılmış olabilir? Kırıkların biçimine bak.', 'Kaldırımda yerde bir şey var mı?', 'Kameradaki zamanları Emre\'nin geldiği saatle karşılaştır.'],
    questions: [['Camı ne kırdı?', 'l6_b'], ['Emre suçlu mu?', 'l6_c']],
  },
  // ───────────────────────── VAKA 7
  {
    id: 7, title: 'Apartman Paketi', place: 'apt',
    summary: 'Gül Apartmanı\'nın giriş holündeki paket rafından bir kargo kaybolmuş. Sakinler farklı şeyler anlatıyor; kamera ve fiziksel izler gerçeği gösterebilir.',
    briefing: ['Gül Apartmanı\'ndan ihbar: Pelin Hanım\'ın kulaklık paketi giriş rafından kaybolmuş. Teslimat 14:05\'te yapılmış.', 'Sakinlerin anlatımları farklı: biri komşunun aldığını söylüyor, biri kuryeden şüpheleniyor. Hepsini kamerayla ve izlerle doğrula.', 'Bu vakada eski izleri hatırla: dalgalı taban, kırmızı dikişli askı, kısmi parmak izi... Ama önce kanıtı topla, sonra bağla.'],
    steps: std('apt', 'Gül Apartmanı', 'Sakinlerden'),
    ev: [
      ev('c7_raf', 'Boş Paket Rafı', 'document', '📦', 'Raf boş. Teslimat fişi: "Yıldırım Kargo — Daire 4 — 14:05 teslim edildi, rafa bırakıldı."', 'Apartman — Paket rafı', { req: true, place: 'apt', x: 6.2, z: -4.3 }),
      ev('c7_iz', 'Holde Taban İzi', 'physical', '👣', 'Yeni silinmiş zeminde, paspas dışında dalga (zikzak) desenli taban izi. Vaka 1 ve 2\'deki izlerle benzer görünüyor.', 'Apartman — Giriş holü', { req: true, place: 'apt', x: 0.6, z: -2.2 }),
      ev('c7_parmak', 'Raf Plastiğinde Kısmi Parmak İzi', 'print', '🧤', 'Raf plastiğinde kısmi bir parmak izi (sağ işaret parmağına benziyor). Kısmi iz; destekleyici delildir, tek başına kimliği belirlemez.', 'Apartman — Paket rafı', { req: true, tool: 'print', place: 'apt', x: 7.2, z: -3.2 }),
      ev('c7_koli', 'Atılmış Koli Parçası', 'physical', '📦', 'Dışarıda çöp kutusunun yanında yırtılmış kargo kolisi; etiketin köşesinde "…ınar Sk." yazan bir kısım okunuyor.', 'Apartman önü — Çöp kutusu', { place: 'apt', x: 5.0, z: 3.4 }),
      ev('c7_cctv_gercek', 'Kamera: Gerçek Kurye', 'cctv', '🎞️', '14:05:10 — Logolu yelekli ve kimlik kartlı kurye Cenk, paketi rafa bırakıp fotoğraf çekiyor.', 'Apartman — KAM 1'),
      ev('c7_cctv_kurye', 'Kamera: Yeleği Logosuz Kişi', 'cctv', '🎞️', '15:12:20 — Yeleği olan ama logosu/kimlik kartı olmayan biri, çıkan bir sakinin açtığı kapıdan girip paketi alıyor.', 'Apartman — KAM 1', { req: true }),
      ev('c7_cctv_canta', 'Kamera: Askıdaki Kırmızı Dikiş', 'cctv', '🎞️', '15:12:25 — Kişinin sırtındaki gri çantanın sol askısında kırmızı dikiş izi görülüyor.', 'Apartman — KAM 1', { req: true }),
      ev('c7_ifade_kapici', 'İfade: Gülsüm Teyze', 'statement', '🗣️', 'Kapıcı Gülsüm: Yeleği vardı ama kargo logosu yoktu. Bir sakinle birlikte içeri girdi, "Daire 4’ün paketi" dedi.', 'Kapıcı Gülsüm Aras', { req: true }),
      ev('c7_ifade_pelin', 'İfade: Pelin Hanım', 'statement', '🗣️', 'Pelin: Teslimat bildirimi 14:05\'te geldi, eve 15:30\'da dönünce paket rafta yoktu.', 'Pelin Sönmez', { req: true }),
      ev('c7_ifade_kemal', 'İfade: Kemal Bey', 'statement', '🗣️', 'Kemal: Kendi paketimi 14:40\'ta aldım; o sırada raf üzerinde başka bir paket duruyordu.', 'Kemal Yurdakul'),
    ],
    npcs: [
      npc('gulsum', 'Gülsüm Aras', 'Kapıcı', 'apt', -3.0, -4.2, 7, { female: true, hair: 'topuz', hc: 3, skin: 0, top: 0x78350f, bot: 0x333333, old: true }, 'Evladım, ben her şeyi görürüm ama bu kez bir an gözümü ayırdım.', [
        tp('gordum', 'Hol\'de kimi gördün?', 'Yeleği olan biriydi ama kargo logosu yoktu. Bir sakinle birlikte içeri girdi, "Daire 4\'ün paketi" dedi. Ben de inandım...', { req: true, ev: 'c7_ifade_kapici' }),
        tp('tarif', 'Nasıl biriydi?', 'Sırtında gri bir çanta vardı, askısında kırmızı dikiş fark ettim. Ama sadece görünüşüne bakarak kimseyi suçlamazdım evladım.'),
      ]),
      npc('pelin', 'Pelin Sönmez', 'Sakin — Daire 4', 'apt', -3.5, -7.6, 7, { female: true, hair: 'uzun', hc: 1, skin: 1, top: 0xdb2777, bot: 0x1f2937 }, 'Kulaklığımı iki aydır bekliyordum...', [
        tp('olay', 'Paketle ilgili ne yaşandı?', 'Teslimat bildirimi 14.05\'te geldi, eve 15.30\'da dönünce paket rafta yoktu. Hemen apartmana sordum.', { req: true, ev: 'c7_ifade_pelin' }),
        tp('kemal', 'Komşuların aldığını düşünüyor musun?', 'Kemal Bey\'den şüphelendim önce, o hep paketleri alıp götürür. Ama sonra o kendi paketini aldığını söyledi.'),
      ]),
      npc('kemal', 'Kemal Yurdakul', 'Sakin — Daire 2', 'apt', 3.5, -8.0, 7, { skin: 1, hair: 'kısa', hc: 3, glasses: true, top: 0x1e40af, bot: 0x333333, old: true }, 'Benim suçum ne? Sadece kendi paketimi aldım!', [
        tp('ben', 'Raftan ne aldın?', 'Kendi paketimi 14.40\'ta aldım. O sırada rafta başka bir paket duruyordu. Kimseye dokunmadım.', { ev: 'c7_ifade_kemal' }),
      ], { c7_cctv_kurye: 'Ben ona hiç benzemiyorum! Kayıt benim paketi 14.40\'ta alıp merdivenden çıktığımı gösteriyor, değil mi?' }),
      npc('cenk', 'Cenk Aslan', 'Kurye — Yıldırım Kargo', 'apt', 2.5, 3.5, 7, { skin: 2, hair: 'kısa', hc: 0, top: 0x1d4ed8, bot: 0x111827, vest: true }, 'Paketi 14.05\'te rafa bıraktım, fotoğrafı da var.', [
        tp('teslim', 'Paketi nasıl teslim ettin?', 'Rafa bıraktım, fotoğraf çekip sisteme yükledim. Zimmetli yeleğimiz ve kimlik kartımız hep takılıdır. Bir daha da gelmedim.'),
      ]),
    ],
    cams: [
      cam('c7a', 'KAM 1 — Giriş Holü', 'room', '14:04:50', 4000, [[0.7, 0.35, 0.22, 0.2, '#64748b', 'PAKET RAFI'], [0.05, 0.2, 0.15, 0.5, '#a3a3a3', 'POSTA KUTULARI'], [0.4, 0.9, 0.2, 0.08, '#334155', 'GİRİŞ']],
        [
          { l: 'Kurye', c: '#1d4ed8', p: [[0, 0.5, 1.2], [8, 0.65, 0.6], [25, 0.62, 0.5], [40, 0.5, 1.2]] },
          { l: 'Kişi', c: '#1d4ed8', bag: true, strap: true, p: [[0, 0.5, 1.3], [4000, 0.5, 1.3]] },
        ],
        [{ t: 18, text: 'Logolu yelekli ve kimlik kartlı gerçek kurye paketi rafa bırakıp fotoğraf çekiyor.', key: 'c7_cctv_gercek' }]),
      cam('c7b', 'KAM 1 — Giriş Holü (15:10)', 'room', '15:10:30', 150, [[0.7, 0.35, 0.22, 0.2, '#64748b', 'PAKET RAFI'], [0.05, 0.2, 0.15, 0.5, '#a3a3a3', 'POSTA KUTULARI'], [0.4, 0.9, 0.2, 0.08, '#334155', 'GİRİŞ']],
        [
          { l: 'Sakin', c: '#7c3aed', p: [[0, 0.2, 0.6], [35, 0.3, 1.0], [40, 0.4, 1.3]] },
          { l: 'Yeleği logosuz kişi', c: '#2563eb', bag: true, strap: true, p: [[0, 0.5, 1.35], [38, 0.5, 1.1], [60, 0.55, 0.85], [100, 0.7, 0.55], [115, 0.7, 0.5], [130, 0.5, 0.9], [150, 0.5, 1.3]], h: [[116, 150, 'package']] },
        ],
        [{ t: 38, text: 'Çıkan bir sakin kapıyı açıyor; yeleği olan ama logosu/kimlik kartı olmayan biri içeri giriyor.', key: 'c7_cctv_kurye', detail: 'vest' }, { t: 76, text: 'Kişi hole bakınıp sakin biçimde rafa yaklaşıyor.' }, { t: 102, text: 'Kişi paketi alıp çantasına yerleştirirken sırt çantasının sol askısında kırmızı dikiş görülüyor.', key: 'c7_cctv_canta', detail: 'strap' }, { t: 130, text: 'Kişi hızlıca çıkıyor.' }]),
    ],
    links: [
      { id: 'l7_a', a: 'c7_cctv_kurye', b: 'c7_raf', req: true, text: 'Raf boş ve kamerada 15:12\'de logosuz yelekli biri paketi alıyor: paketi yetkisiz biri aldı.' },
      { id: 'l7_b', a: 'c7_ifade_kapici', b: 'c7_cctv_kurye', req: true, text: 'Kapıcının "yeleği vardı ama logosu yoktu" ifadesi kayıtla örtüşüyor. Gerçek kurye (14:05) ile bu kişi farklı.' },
      { id: 'l7_c', a: 'c7_cctv_canta', b: 'c7_cctv_kurye', req: true, text: 'Aynı kişide hem sahte kurye görünümü hem kırmızı dikişli askılı çanta var: tek kişiden söz ediyoruz.' },
      { id: 'l7_d', a: 'c7_parmak', b: 'c7_raf', req: true, text: 'Kısmi parmak izi paket rafında; paketin alındığı yerde. Kısmi olduğundan yalnızca destekleyici.' },
      { id: 'l7_e', a: 'c7_ifade_kemal', b: 'c7_cctv_kurye', text: 'Kemal Bey\'in 14:40\'ta yalnızca kendi paketini aldığı ifadesi kayıtla uyumlu; Kemal şüpheli değil.' },
      { id: 'l7_f', a: 'c7_cctv_canta', b: 'c2_cctv_canta', tag: 'strap', text: 'Kırmızı dikişli sol askı, Kırtasiye olayındaki çantayla aynı: üçüncü kez ortaya çıkan ayırt edici özellik.' },
      { id: 'l7_g', a: 'c7_cctv_canta', b: 'c1_cctv_canta', tag: 'strap', text: 'Aynı çanta askısı ÇITIR kaydında da var: üç olayda aynı ayrıntı.' },
      { id: 'l7_h', a: 'c7_iz', b: 'c1_iz', tag: 'tread', text: 'Dalga desenli taban izi ÇITIR\'daki izle aynı desende; iki ayrı mekânda görülen ortak iz.' },
      { id: 'l7_i', a: 'c7_iz', b: 'c2_iz', tag: 'tread', text: 'Aynı desen Kırtasiye girişindeki izle de örtüşüyor.' },
      { id: 'l7_j', a: 'c7_parmak', b: 'c2_parmak', tag: 'print', text: 'İki kısmi iz benzer desen gösteriyor; aynı kişiye ait olabilir ama kısmi izler kesin kanıt değildir.' },
      { id: 'l7_k', a: 'c7_cctv_gercek', b: 'c7_cctv_kurye', text: 'Gerçek kurye logolu yelek ve kimlik kartı taşıyor; 15:12\'deki kişide bunlar yok.' },
    ],
    conclusion: {
      q: 'Vaka 7 için hangi sonuç kanıtlarla desteklenir?',
      opts: [
        { t: 'Paketi kurye kılığındaki yetkisiz biri aldı. Çanta askısı ve taban izi önceki olaylarla örtüşüyor; kimlik henüz belirsiz.', ok: true, why: 'Doğru. Kamera, kapıcı ifadesi ve izler birbirini destekliyor; kimlik kanıtı henüz yok.' },
        { t: 'Kemal Bey paketi aldı.', why: 'Kemal Bey 14.40\'ta kendi paketini aldı; kayıt ve ifadesi bunu doğruluyor.' },
        { t: 'Gerçek kurye Cenk paketi teslim etmedi.', why: 'Kamera 14:05\'te Cenk\'in paketi rafa bıraktığını gösteriyor.' },
        { t: 'Kapıcı Gülsüm paketi sakladı.', why: 'Gülsüm\'ün ifadesi kayıtla örtüşüyor, aleyhinde kanıt yok.' },
      ],
    },
    report: 'Paket, kurye yeleği giymiş ama logosu ve kimlik kartı olmayan biri tarafından alındı. Kırmızı dikişli çanta askısı, dalga desenli taban izi ve kısmi parmak izi daha önceki olaylarla örtüşüyor.',
    hints: ['Paketin 14:05\'te rafa bırakıldığı kesin; sonrasında rafa kimler yaklaştı?', 'Kapıcının "logosu yoktu" ifadesini kamerayla karşılaştır.', 'Önceki vakalardaki çanta askısı ve taban izi bu vakada da var mı?'],
    questions: [['Paketi kim aldı?', 'l7_a'], ['Önceki vakalarla bağlantı var mı?', 'l7_f']],
  },
  // ───────────────────────── VAKA 8
  {
    id: 8, title: 'Otopark Çarpışması', place: 'otopark', cctvPlace: 'otokul',
    summary: 'Park halindeki beyaz bir araca çarpılmış ve çarpan araç ayrılmış. Tanıkların anlatımları (renk, saat) uyuşmuyor; kameraya, boya izine ve plakaya bak.',
    briefing: ['Otoparkta park halindeki beyaz bir sedana çarpılmış ve çarpan araç ayrılmış. Sahibi Sevgi Hanım rapor istiyor.', 'Tanıklar farklı şeyler söylüyor; biri kırmızı, biri gümüş araç diyor. Kamera ve fiziksel izlerle doğrula.', 'Şüpheli aracı bulursan, aracı güvenle sür ve Gül Apartmanı önünde kontrol et. Trafik kurallarına dikkat!'],
    steps: [
      { id: 'brief', type: 'brief', text: 'Amirden dosyayı al' },
      { id: 'goto', type: 'goto', place: 'otopark', text: 'Olay yerine git: Otopark' },
      { id: 'cctv', type: 'cctv', text: 'Kamera kayıtlarını incele (otopark kulübesi)' },
      { id: 'interview', type: 'interview', text: 'Tanıklardan ifade al' },
      { id: 'collect', type: 'collect', text: 'Delilleri topla' },
      { id: 'goto2', type: 'goto', place: 'aptfront', text: 'Aracı doğrulamak için Gül Apartmanı önüne git (güvenli sür)' },
      { id: 'board', type: 'board', text: 'Delilleri karşılaştır (Tab → Delil Panosu)' },
      { id: 'report', type: 'report', text: 'Bulguları amire bildir' },
    ],
    ev: [
      ev('c8_boya', 'Gri Boya Transferi', 'physical', '🎨', 'Beyaz sedanın arka tamponunda gri metalik boya izi; yüksekliği küçük bir hatchback tamponuna uyuyor.', 'Otopark — Beyaz sedan', { req: true, place: 'w', x: 63.2, z: 52.0 }),
      ev('c8_parca', 'Far Kapağı Parçası', 'physical', '🧩', 'Yerde kırık gri plastik far kapağı parçası; çarpan aracın sol ön tarafına ait olabilir.', 'Otopark — Zemin', { place: 'w', x: 62.2, z: 53.6 }),
      ev('c8_arac', 'Gri Hatchback — Hasar Kontrolü', 'physical', '🚗', 'Gül Apartmanı önündeki gri hatchbackte sol ön tamponda yeni boya sıyrığı ve eksik far kapağı var. Plakanın son hanesi: …421.', 'Gül Apartmanı önü', { req: true, place: 'w', x: 34.4, z: 30.2 }),
      ev('c8_cctv_carpma', 'Kamera: Çarpma Anı', 'cctv', '🎞️', '18:41:20 — Gri hatchback geri manevrada beyaz sedana hafifçe çarpıp kısa duruyor, sonra çıkış yapıyor.', 'Otopark Kulübesi — KAM 1', { req: true }),
      ev('c8_cctv_plaka', 'Kamera: Plaka ve Renk', 'cctv', '🎞️', '18:41:40 — Çıkış yaparken araç gri/gümüş görünüyor; plakanın son hanesi "…421" seçiliyor. (Aydınlatma kırmızıya benziyor.)', 'Otopark Kulübesi — KAM 1', { req: true }),
      ev('c8_ifade_sevgi', 'İfade: Sevgi Hanım', 'statement', '🗣️', 'Sevgi: Araç beyaz sedan, sabah çizik yoktu; 18:40 sularında otoparka döndüğümde tamponda gri boya vardı.', 'Sevgi Yüksel', { req: true }),
      ev('c8_ifade_riza', 'İfade: Rıza (Otopark Görevlisi)', 'statement', '🗣️', 'Rıza: Kırmızı bir araba gördüm, saat 18:30 civarı. (Kayıtta renk gri, saat 18:41.)', 'Rıza Çakır'),
      ev('c8_ifade_mahir', 'İfade: Mahir (Taksici)', 'statement', '🗣️', 'Mahir: Gri bir hatchback, plakası 421 ile bitiyordu; çarpıp kısa durdu ve gitti. Saat 18.40 civarı.', 'Taksici Mahir Taş', { req: true }),
      ev('c8_ifade_orhan', 'İfade: Orhan Bey', 'statement', '🗣️', 'Orhan: Park ederken bir şeye çarptığımı hissettim ama hafif sandım. Sorumluluğu alırım, sigortamı arayacağım.', 'Orhan Doğan', { req: true }),
    ],
    npcs: [
      npc('sevgi', 'Sevgi Yüksel', 'Araç sahibi', 'w', 64.2, 49.0, 8, { female: true, hair: 'uzun', hc: 4, skin: 0, top: 0x0891b2, bot: 0x1f2937 }, 'Arabama bir bakın, çarpıp kaçmışlar!', [
        tp('olay', 'Ne zaman fark ettin?', 'Saat 18.40 sularında otoparka döndüm, arka tamponda gri boya vardı. Sabah çizik yoktu.', { req: true, ev: 'c8_ifade_sevgi' }),
        tp('arac', 'Çarpan aracı gördün mü?', 'Hayır, ben geldiğimde yoktu. Ama Rıza Bey bir şey görmüş.'),
      ]),
      npc('riza', 'Rıza Çakır', 'Otopark görevlisi', 'w', 58.5, 42.0, 8, { skin: 2, hair: 'kısa', hc: 0, top: 0xea580c, bot: 0x333333, vest: true }, 'Ben çarpışmayı doğrudan görmedim ama arabanın rengini hatırlıyorum.', [
        tp('gordum', 'Ne gördün?', 'Kırmızı bir araba gördüm, saat 18.30 civarıydı. Yanılıyor olabilirim, akşam ışığı insanı yanıltıyor.', { ev: 'c8_ifade_riza' }),
      ], { c8_cctv_plaka: 'Demek gri... lamba ışığı kırmızıya çeviriyormuş. Saat de benim tahminimden geç. Yanılmışım.' }),
      npc('mahir', 'Mahir Taş', 'Taksici', 'w', 70.5, 42.0, 8, { skin: 1, hair: 'kısa', hc: 3, beard: true, top: 0xfacc15, bot: 0x222222, old: true }, 'Direksiyon başında hep gözüm açıktır!', [
        tp('gordum', 'Çarpışmayı gördün mü?', 'Gri bir hatchback geri geri çıkarken beyaz sedana vurdu, kısa durdu, sonra gitti. Plakası 421 ile bitiyordu. Saat 18.40 civarıydı.', { req: true, ev: 'c8_ifade_mahir' }),
      ]),
      npc('orhan', 'Orhan Doğan', 'Araç sahibi — gri hatchback', 'w', 38.0, 32.5, 8, { skin: 1, hair: 'kısa', hc: 3, glasses: true, top: 0x475569, bot: 0x222222, old: true }, 'Ben bir şey yapmadım diyemem... Ama emin de değilim.', [
        tp('ben', 'Bu araç senin mi? O saatte otoparkta mıydın?', 'Evet, 18.40 civarı otoparktaydım. Geri çıkarken bir şeye değdiğimi hissettim ama hafif sandım, devam ettim. Sorumluluğu alırım, sigortamı arayacağım.', { req: true, ev: 'c8_ifade_orhan' }),
      ]),
    ],
    cams: [
      cam('c8a', 'KAM 1 — Otopark', 'lot', '18:40:30', 100, [[0.5, 0.45, 0.3, 0.2, '#e5e7eb', 'BEYAZ SEDAN'], [0.1, 0.1, 0.2, 0.15, '#334155', 'ÇIKIŞ']],
        [
          { l: 'Gri hatchback', c: '#6b7280', s: 1.6, p: [[0, 0.3, 0.75], [30, 0.35, 0.72], [50, 0.45, 0.65], [58, 0.45, 0.66], [64, 0.45, 0.66], [85, 0.2, 0.9], [100, 0.1, 1.2]] },
        ],
        [{ t: 50, text: 'Gri hatchback geri manevrada beyaz sedana çarpıyor, kısa duruyor.', key: 'c8_cctv_carpma', detail: 'impact' }, { t: 70, text: 'Araç çıkış yaparken plakanın son hanesi "…421" olarak seçiliyor; aydınlatma yüzünden araç kırmızıya yakın görünüyor ama gri.', key: 'c8_cctv_plaka', detail: 'plate' }], true),
    ],
    links: [
      { id: 'l8_a', a: 'c8_cctv_carpma', b: 'c8_boya', req: true, text: 'Kamerada gri aracın çarpması ile tamponda bulunan gri boya aynı: çarpan araç gri bir hatchback.' },
      { id: 'l8_b', a: 'c8_cctv_plaka', b: 'c8_arac', req: true, text: 'Plakanın "…421" hanesi ve gri renk, Gül Apartmanı önündeki aracın hasarıyla örtüşüyor: araç doğrulandı.' },
      { id: 'l8_c', a: 'c8_ifade_mahir', b: 'c8_cctv_plaka', req: true, text: 'Taksici Mahir\'in gri renk, plaka ve saat ifadesi kayıtla örtüşüyor.' },
      { id: 'l8_d', a: 'c8_ifade_riza', b: 'c8_cctv_carpma', text: 'Rıza\'nın renk (kırmızı) ve saat (18:30) ifadesi kayıtla çelişiyor; yanlış hatırlama, kötü niyet değil. Zaman çizelgesi: çarpma 18:41.' },
      { id: 'l8_e', a: 'c8_parca', b: 'c8_arac', text: 'Yerdeki far kapağı parçası, araçtaki eksik far kapağıyla uyumlu.' },
      { id: 'l8_f', a: 'c8_ifade_orhan', b: 'c8_arac', text: 'Orhan Bey, aracın hasarını ve çarpmayı doğruluyor; kasıtlı kaçış değil, dikkatsizlik.' },
    ],
    conclusion: {
      q: 'Vaka 8 için hangi sonuç kanıtlarla desteklenir?',
      opts: [
        { t: 'Çarpan araç Orhan Bey\'in gri hatchback\'i. Çarpmayı hafif sanıp ayrılmış; sorumluluğu üstleniyor. Rıza\'nın kırmızı/18:30 ifadesi ışık ve saat yanılgısı.', ok: true, why: 'Doğru. Renk, plaka, boya ve hasar birbirini doğruluyor.' },
        { t: 'Çarpan araç kırmızıydı; Rıza doğru söylüyor.', why: 'Kayıt gri araç gösteriyor; kırmızılık sokak lambasının yansımasından kaynaklanıyor.' },
        { t: 'Sevgi Hanım aracını kendisi çizdi.', why: 'Böyle bir kanıt yok; kayıt dışarıdan bir çarpmayı gösteriyor.' },
        { t: 'Çarpmayı otopark görevlisi Rıza yaptı.', why: 'Rıza ile ilgili bir kanıt yok.' },
      ],
    },
    report: 'Çarpan araç, Orhan Doğan\'ın gri hatchback\'i olarak doğrulandı: boya transferi, plaka son hanesi ve hasar örtüşüyor. Rıza\'nın renk ve saat ifadesi yanılgı çıktı.',
    hints: ['Tanıklar farklı renk söylüyor. Kamera renk konusunda ne diyor?', 'Plakanın son hanesi aracı bulmanı sağlar.', 'Aracı sürerek Gül Apartmanı önüne git ve hasarı kontrol et.'],
    questions: [['Çarpan araç hangisi?', 'l8_b'], ['Kırmızı ifadesi neden çelişiyor?', 'l8_d']],
  },
  // ───────────────────────── VAKA 9
  {
    id: 9, title: 'Kasa Farkı', place: 'kuru',
    summary: 'Hasan Usta Kuruyemiş\'te gün sonu kasa 350 ₺ eksik çıkmış. Sahibi kasiyer Cemre\'den şüpheleniyor. Hırsızlık mı, kayıt hatası mı, dürüst bir yanlış anlaşılma mı?',
    briefing: ['Hasan Usta Kuruyemiş\'te gün sonu kasada 350 lira fark çıkmış. Sahibi kasaya Cemre\'nin baktığını söyleyip ondan şüpheleniyor.', 'Kasaya erişimi olan herkes suçlu değildir. Z raporuna, çekmeceye ve kameraya bak.', 'Bu olay hırsızla ilgisiz olabilir; kimseyi peşinen suçlama.'],
    steps: std('kuru', 'Hasan Usta Kuruyemiş'),
    ev: [
      ev('c9_z', 'Kasa Kapanış Raporu (Z)', 'document', '🧾', 'Sistem toplamı 4.870 ₺, kasadaki nakit 4.520 ₺: 350 ₺ eksik. Çekmece kayıtlarında iade/iptal işlemi yok.', 'Kuruyemiş — Kasa', { req: true, place: 'kuru', x: 0.0, z: -9.6 }),
      ev('c9_not', 'Çekmecedeki Not', 'document', '📝', 'Kasa çekmecesinde sarı bir not: "Doğalgaz faturası için 350 lira aldım, akşam yazarız. — G."', 'Kuruyemiş — Kasa çekmecesi', { req: true, place: 'kuru', x: 2.6, z: -9.6 }),
      ev('c9_fatura', 'Doğalgaz Fatura Makbuzu', 'document', '🧾', 'Makbuz: 350,00 ₺ — 14:50 — ödendi. Abone: Hasan Usta.', 'Kuruyemiş — Gönül Hanım\'ın çantası', { place: 'kuru', x: -4.6, z: -3.2 }),
      ev('c9_cctv_para', 'Kamera: Çekmeceden Para', 'cctv', '🎞️', '14:32:10 — Gönül Hanım çekmeceden banknot alıp çantasına koyuyor; kasiyer Cemre o sırada terazide müşteriyle ilgileniyor.', 'Kuruyemiş — KAM 1', { req: true }),
      ev('c9_cctv_cemre', 'Kamera: Cemre\'nin Kasa Kullanımı', 'cctv', '🎞️', '14:10–14:40 — Cemre çekmeceyi yalnızca fişli satışlar için açıyor; kayıt dışı bir işlem görünmüyor.', 'Kuruyemiş — KAM 1', { req: true }),
      ev('c9_ifade_hasan', 'İfade: Hasan Usta', 'statement', '🗣️', 'Hasan: Kasada 350 lira eksik. Kasaya Cemre bakıyor, o yüzden ondan şüpheleniyorum; ama kanıtım yok.', 'Hasan Kaplan', { req: true }),
      ev('c9_ifade_cemre', 'İfade: Cemre Duman', 'statement', '🗣️', 'Cemre: Çekmeceyi yalnızca satışlarda açtım. Bir ara hanımefendi geldi ama ben müşteriyle ilgileniyordum.', 'Cemre Duman', { req: true }),
      ev('c9_ifade_gonul', 'İfade: Gönül Hanım', 'statement', '🗣️', 'Gönül: Faturayı ödemek için 350 lirayı ben aldım, not bıraktım ama Hasan\'a söylemeyi unuttum. Cemre\'nin suçu yok.', 'Gönül Kaplan', { req: true }),
    ],
    npcs: [
      npc('hasan', 'Hasan Kaplan', 'İşletme sahibi', 'kuru', -2.0, -10.8, 9, { skin: 1, hair: 'kısa', hc: 3, beard: true, top: 0xb45309, bot: 0x333333, old: true }, 'Kasa 350 lira eksik! Cemre\'den başkası dokunmaz oraya.', [
        tp('iddia', 'Neden Cemre\'den şüpheleniyorsun?', 'Kasaya o bakıyor, başka kim olabilir? Ama doğrusu hiçbir şey görmedim, sadece sayım tutmadı.', { req: true, ev: 'c9_ifade_hasan' }),
        tp('esi', 'Kasaya başka kim erişebilir?', 'Ben, Cemre, bir de eşim Gönül... Ama eşim zaten bana söylerdi.'),
      ], { c9_not: 'Bu el yazısı... Gönül\'ün! Demek faturayı o ödedi... Cemre\'ye haksızlık ettim.' }),
      npc('cemre', 'Cemre Duman', 'Kasiyer', 'kuru', 1.6, -10.8, 9, { female: true, hair: 'uzun', hc: 1, skin: 1, top: 0x7c2d12, bot: 0x222222 }, 'Hiçbir şey yapmadım, çok korkuyorum...', [
        tp('ben', 'Kasada ne oldu?', 'Çekmeceyi yalnızca satışlarda açtım. Bir ara hanımefendi geldi ama ben terazide bir müşteriyle ilgileniyordum. Sonra gün sonunda fark çıktı.', { req: true, ev: 'c9_ifade_cemre' }),
      ]),
      npc('gonul', 'Gönül Kaplan', 'Hasan Usta\'nın eşi', 'kuru', -4.4, -4.4, 9, { female: true, hair: 'topuz', hc: 3, skin: 1, top: 0x6d28d9, bot: 0x333333, old: true }, 'Ben sadece uğradım...', [
        tp('para', 'Çekmeceden para aldın mı?', 'Aa... evet, faturayı ödemek için 350 lira aldım; not bıraktım ama Hasan\'a söylemeyi unuttum. Cemre\'nin hiçbir suçu yok.', { req: true, ev: 'c9_ifade_gonul', needs: 'c9_not' }),
      ]),
    ],
    cams: [
      cam('c9a', 'KAM 1 — Kasa', 'room', '14:10:00', 2500, [[0.3, 0.35, 0.4, 0.15, '#92400e', 'KASA'], [0.05, 0.6, 0.15, 0.3, '#78350f', 'FIÇI'], [0.4, 0.92, 0.2, 0.06, '#334155', 'GİRİŞ']],
        [
          { l: 'Cemre', c: '#7c2d12', p: [[0, 0.4, 0.3], [600, 0.4, 0.3], [1200, 0.75, 0.5], [2500, 0.75, 0.5]] },
          { l: 'Gönül', c: '#6d28d9', bag: true, p: [[0, 0.15, 1.2], [1325, 0.15, 1.2], [1335, 0.5, 0.55], [1345, 0.55, 0.32], [1350, 0.6, 0.3], [1380, 0.2, 0.9], [1400, 0.1, 1.2]] },
        ],
        [{ t: 30, text: 'Cemre müşteriye fişli satış yapıyor; çekmeceyi satış için açıyor.', key: 'c9_cctv_cemre' }, { t: 1330, text: 'Cemre terazide müşteriyle ilgilenirken Gönül Hanım kasaya yaklaşıyor.' }, { t: 1342, text: 'Gönül Hanım çekmeceden banknot alıp çantasına koyuyor; bir not bırakıyor.', key: 'c9_cctv_para', detail: 'cash' }]),
    ],
    links: [
      { id: 'l9_a', a: 'c9_z', b: 'c9_cctv_para', req: true, text: 'Z raporundaki 350 ₺\'lik eksik, kamerada çekmeceden alınan paranın miktarıyla örtüşüyor.' },
      { id: 'l9_b', a: 'c9_not', b: 'c9_cctv_para', req: true, text: 'Çekmecedeki not ve kayıt aynı kişiyi gösteriyor: para kayıt dışı ve haberli alındı; hırsızlık değil.' },
      { id: 'l9_c', a: 'c9_cctv_cemre', b: 'c9_ifade_cemre', req: true, text: 'Cemre\'nin kasa kullanımı yalnızca fişli satışlar. İfadesi kayıtla örtüşüyor, aklandı.' },
      { id: 'l9_d', a: 'c9_fatura', b: 'c9_not', text: 'Fatura makbuzu (350 ₺, 14:50) notta yazılan amaçla örtüşüyor.' },
      { id: 'l9_e', a: 'c9_ifade_hasan', b: 'c9_z', text: 'Hasan Usta\'nın şüphesi, yalnızca kasaya erişimden doğuyor; Z raporu tek başına kişi göstermiyor.' },
    ],
    conclusion: {
      q: 'Vaka 9 için hangi sonuç kanıtlarla desteklenir?',
      opts: [
        { t: 'Eksik 350 ₺, Gönül Hanım\'ın doğalgaz faturası için aldığı paradır; kayıt dışı kalmış. Hırsızlık yok, Cemre suçsuz.', ok: true, why: 'Doğru. Not, kamera, makbuz ve ifade tutarlı.' },
        { t: 'Cemre parayı çaldı.', why: 'Kayıtlar Cemre\'nin kayıt dışı işlem yapmadığını gösteriyor. Kasaya erişim suç kanıtı değil.' },
        { t: 'Dışarıdan biri kasadan para çaldı.', why: 'Böyle bir kanıt yok; para ev sahibi tarafından alındı.' },
        { t: 'Hasan Usta kasıtlı olarak yalan söyledi.', why: 'Hasan Usta eşinin aldığını bilmiyordu; yalan söylediğine dair kanıt yok.' },
      ],
    },
    report: 'Kasadaki 350 ₺ fark, Gönül Hanım\'ın doğalgaz faturasını ödemek için aldığı paradan kaynaklandı; kayıt dışı kalmıştı. Cemre\'nin suçsuzluğu kamera ve ifadelerle doğrulandı.',
    hints: ['Kasaya erişimi olan herkes suçlu değildir. Çekmecede ne var?', 'Çekmecedeki notu bul ve kamerayla karşılaştır.', 'Gönül Hanım\'la konuşmak için önce bir delil bulman gerekebilir.'],
    questions: [['Para nereye gitti?', 'l9_b'], ['Cemre suçlu mu?', 'l9_c']],
  },
  // ───────────────────────── VAKA 10
  {
    id: 10, title: 'Son İz', place: 'station',
    summary: 'Önceki olaylardaki ortak izleri (taban deseni, kırmızı dikişli askı, kısmi parmak izi) birleştir, kimlik ve adresi en az iki bağımsız kanıtla doğrula, amirinden yetki ve takviye iste ve şüpheliyi nonviolent biçimde gözaltına al.',
    briefing: ['Son aşamaya geldik. ÇITIR, Kırtasiye ve Apartman olaylarında hep aynı izler çıktı: dalga desenli taban, kırmızı dikişli askı ve kısmi parmak izi.', 'Delil panosunda bu izleri bağla, delil odasında parmak izi karşılaştırmasını yap ve mahalledeki bir esnafla da konuş. En az iki bağımsız eşleşme ve adres doğrulaması olmadan yetki veremem.', 'Hazır olduğunda bana gel; adrese giderken partnerin ve takviye ekip yanında olacak. Güç kullanımı sonuncu çare; amacımız güvenli bir gözaltı.'],
    steps: [
      { id: 'brief', type: 'brief', text: 'Amirden dosyayı al' },
      { id: 'board', type: 'board', text: 'Tekrarlayan izleri panoda bağla (en az 2 bağımsız iz + kimlik)' },
      { id: 'terminal', type: 'terminal', text: 'Delil odasında parmak izi karşılaştırması yap' },
      { id: 'interview', type: 'interview', text: 'Terzi Nuri Usta ile konuş (park yanı, apartman önü)' },
      { id: 'authorize', type: 'authorize', text: 'Amirden yetki ve takviye talep et' },
      { id: 'arrest', type: 'arrest', text: 'Partnerinle şüpheli adrese git (Çınar Sk. No:12) ve gözaltı yap' },
    ],
    ev: [
      ev('c10_kayit', 'Parmak İzi Karşılaştırma Sonucu', 'print', '🖥️', 'Kısmi iz, kayıtlı Barış Tunç\'un sağ işaret parmağıyla 7/12 noktada örtüşüyor. KISMİ EŞLEŞME: destekleyici, tek başına kesin kanıt değil. Son bilinen adres: Çınar Sk. No:12.', 'Delil Odası — Terminal', { req: true }),
      ev('c10_fis', 'Terzi İş Fişi', 'document', '🧵', 'Fiş: "B. Tunç — çanta askısı onarımı (kırmızı naylon iplik) — 12 gün önce teslim."', 'Terzi tezgâhı', { place: 'w', x: 35.2, z: 27.3 }),
      ev('c10_terzi', 'İfade: Nuri Usta', 'statement', '🗣️', 'Terzi Nuri: Gri bir çantanın sol askısını kırmızı naylon iple onardım. Müşteri Barış Tunç, Çınar Sk. No:12\'de oturuyor.', 'Terzi Nuri Bayram', { req: true }),
      ev('c10_komsu', 'İfade: Hatice Hanım', 'statement', '🗣️', 'Hatice: 12 numarada Barış adında genç oturuyor; akşamları çantasıyla çıkar. Ama bu onu suçlu yapmaz, ben sadece adresi söylüyorum.', 'Komşu Hatice Çiftçi'),
    ],
    npcs: [
      npc('nuri', 'Nuri Bayram', 'Terzi', 'w', 34.0, 28.8, 10, { skin: 1, hair: 'yok', hc: 3, glasses: true, top: 0x92400e, bot: 0x333333, old: true }, 'Askı mı diyorsun? Elimden çok çanta geçer evladım.', [
        tp('canta', 'Kırmızı iplikle onarılmış gri bir çanta askısı hatırlıyor musun?', 'Hatırlıyorum: sol askıyı kırmızı naylon iple dikmiştim. Müşteri Barış Tunç. Çınar Sokak 12\'de oturur, mahalleliyiz.', { req: true, ev: 'c10_terzi' }),
        tp('kisi', 'Bu kişi hakkında başka ne biliyorsun?', 'Sessiz bir çocuktur. Bu bir suçlama değil; sadece çantayı kime diktiğimi söylüyorum. Gerisini siz araştırın.'),
      ]),
      npc('hatice', 'Hatice Çiftçi', 'Komşu — Çınar Sk.', 'w', -36.0, 57.0, 10, { female: true, hair: 'topuz', hc: 3, skin: 0, top: 0x0d9488, bot: 0x444444, old: true }, 'Çınar Sokağı\'nda herkes birbirini tanır.', [
        tp('barıs', '12 numarada kim oturuyor?', 'Barış Tunç adında bir genç. Akşamları çantasıyla çıkıyor. Ama bu onu suçlu yapmaz, ben sadece adresi söylüyorum.', { ev: 'c10_komsu' }),
      ]),
    ],
    cams: [],
    links: [
      { id: 'l10_id', a: 'c10_terzi', b: 'c10_kayit', tag: 'identity', text: 'Terzinin verdiği ad ve adres (Barış Tunç, Çınar Sk. No:12), kayıttaki son bilinen adresle örtüşüyor: bağımsız iki kaynak aynı kişiyi gösteriyor.' },
      { id: 'l10_p1', a: 'c10_kayit', b: 'c2_parmak', tag: 'print', text: 'Kırtasiyedeki kısmi iz, Barış Tunç kaydıyla 7 noktada örtüşüyor. Kısmi eşleşme: destekleyici.' },
      { id: 'l10_p2', a: 'c10_kayit', b: 'c7_parmak', tag: 'print', text: 'Apartmandaki kısmi iz de aynı kayıtla uyumlu; iki ayrı olayda aynı parmak, ancak kısmi olduğundan tek başına kesin kanıt değil.' },
      { id: 'l10_s1', a: 'c10_terzi', b: 'c7_cctv_canta', tag: 'strap', text: 'Terzinin onardığı kırmızı naylon iplikli sol askı, apartman kamerasındaki çantayla aynı ayrıntı.' },
      { id: 'l10_s2', a: 'c10_terzi', b: 'c2_cctv_canta', tag: 'strap', text: 'Terzinin tarifi, Kırtasiye kamerasındaki askıyla örtüşüyor.' },
      { id: 'l10_s3', a: 'c10_fis', b: 'c1_iplik', tag: 'strap', text: 'Terzi fişindeki kırmızı naylon iplik, ÇITIR\'da bulunan iplik parçasıyla uyumlu.' },
      { id: 'l10_t1', a: 'c10_fis', b: 'c10_terzi', text: 'Fiş, terzinin ifadesini belgeliyor.' },
    ],
    conclusion: {
      q: 'Yetki talebi kimin adresine yapılacak?',
      opts: [
        { t: 'Barış Tunç — Çınar Sokak No:12 (taban izi, çanta askısı, kısmi parmak izi ve terzi ifadesi örtüşüyor).', ok: true, why: 'Doğru. Birden fazla bağımsız kanıt aynı kişi ve adresi destekliyor.' },
        { t: 'Emre Çelik — kırık vitrin olayındaki genç.', why: 'Emre Vaka 6\'da aklandı ve hırsızla bağlantısı yok.' },
        { t: 'Orhan Doğan — gri hatchback sahibi.', why: 'Orhan Vaka 8\'de bir çarpmayla ilgiliydi; hırsızlık izleriyle bağlantısı yok.' },
        { t: 'Emir Güneş — bisiklet olayındaki ağabey.', why: 'Emir Vaka 4\'te yedek anahtarla kendi kardeşinin bisikletini aldı; hırsızla ilgisi yok.' },
      ],
    },
    report: 'Birden fazla bağımsız kanıt (taban deseni, kırmızı dikişli askı, kısmi parmak izi ve terzinin ifadesi) Barış Tunç\'u ve adresini gösterdi. Yetki alınarak, nonviolent bir gözaltı gerçekleştirildi.',
    hints: ['Panoda önce Vaka 2 ve 7\'deki aynı izleri bağla: taban, askı, parmak izi.', 'Delil odasındaki terminali kullan; kısmi eşleşme tek başına yeterli değildir, ayrıca bir esnafla konuş.', 'Terzi Nuri Usta apartman yakınında; adresi doğrula, sonra amire git.'],
    questions: [['Hangi izler tekrar ediyor?', 'l7_h'], ['Kimlik ve adres doğrulandı mı?', 'l10_id']],
  },
];
