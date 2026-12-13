import type { CaseDef } from '../types';
import { cam, ev, npc, std, tp } from './dsl';

const dayCl = { furn: [] };
void dayCl;

export const CASES_A: CaseDef[] = [
  // ───────────────────────── VAKA 1
  {
    id: 1, title: 'ÇITIR FAST FOOD', place: 'citir',
    summary: 'ÇITIR FAST FOOD & CAFE\'de Masa 4\'teki bir müşteri yemeğini yedikten sonra hesabı ödemeden ayrılmış. Kamera kayıtlarını incele, çalışanlarla ve müşterilerle konuş, delilleri topla.',
    briefing: [
      'Günaydın! Mahallede küçük ama can sıkıcı bir olay var. ÇITIR FAST FOOD & CAFE\'de bir müşteri yemeğini yiyip hesabı ödemeden çıkmış.',
      'Dosya burada. Önce olay yerine git, kameraya bak, çalışanlarla konuş. Kimseyi sırf göründüğü gibi suçlama; elimizde kanıt olmadan hiçbir şey yok.',
      'Notlarını vaka dosyasına yaz. Tab tuşuyla dosyayı ve delil panosunu açabilirsin. Arabanı garajdan al; partnerin seninle gelecek. Hazırsan başla!',
    ],
    steps: std('citir', 'ÇITIR FAST FOOD'),
    ev: [
      ev('c1_adisyon', 'Masa 4 Adisyonu', 'document', '🧾', 'Masa 4: 1 Çıtır Menü, 1 Ayran — 185,00 ₺. Durum: ÖDENMEDİ. Sipariş saati 19:38.', 'ÇITIR — Masa 4', { req: true, place: 'citir', x: 3.2, z: -7.5 }),
      ev('c1_iz', 'Kapı Önündeki Ayak İzi', 'physical', '👣', 'Islak zeminde net bir ayakkabı izi: dalga (zikzak) desenli taban, yaklaşık 42 numara. İz kapıdan dışarıya doğru gidiyor.', 'ÇITIR — Giriş kapısı', { req: true, place: 'citir', x: 0.7, z: -1.8 }),
      ev('c1_iplik', 'Kırmızı İplik Parçası', 'physical', '🧵', 'Masa 4\'ün altında ince, sert, kırmızı bir iplik parçası. Naylon cinsi; çanta/askı onarımında kullanılan türden.', 'ÇITIR — Masa 4 altı', { place: 'citir', x: 4.0, z: -8.6 }),
      ev('c1_cctv_canta', 'Kamera: Çantalı Giriş', 'cctv', '🎞️', '19:40:50 — Kapüşonlu müşteri gri sırt çantasıyla içeri giriyor. Çantanın sol askısı kırmızı iplikle onarılmış görünüyor.', 'ÇITIR — KAM 1 Giriş'),
      ev('c1_cctv_cikis', 'Kamera: Hesapsız Çıkış', 'cctv', '🎞️', '19:57:20 — Garson mutfağa girince müşteri kasketini takıp kalkıyor; adisyon masada kalıyor ve kapıya yöneliyor.', 'ÇITIR — KAM 2 Salon', { req: true }),
      ev('c1_cctv_ayak', 'Kamera: Islak Zemin İzi', 'cctv', '🎞️', '19:57:40 — Dış kapıda ıslak zeminde tabanın dalga desenli izi kamerada seçiliyor.', 'ÇITIR — KAM 3 Dış kapı'),
      ev('c1_ifade_zeynep', 'İfade: Zeynep Kaya', 'statement', '🗣️', 'Garson Zeynep: Masa 4\'teki kapüşonlu genç yemeğini yedi; ben mutfağa tepsi almaya girince masa boşaldı, adisyon masada kaldı. Yüzünü net görmedim.', 'Garson Zeynep Kaya', { req: true }),
      ev('c1_ifade_mehmet', 'İfade: Mehmet Amca', 'statement', '🗣️', 'Müşteri Mehmet: Genç adam kasketini kapıda taktı ve ödemeden çıktı. Masa 2\'deki aile ise kasada ödeme yaptı; onlarla ilgisi yok.', 'Müşteri Mehmet Aksu', { req: true }),
    ],
    npcs: [
      npc('zeynep', 'Zeynep Kaya', 'Garson — ÇITIR', 'citir', 0, -6, 1, { female: true, hair: 'topuz', hc: 1, skin: 1, top: 0xc0392b, bot: 0x222222 },
        'Hoş geldiniz memur bey/hanım... Evet, Masa 4 için bildirim yapan bizdik.', [
          tp('anlat', 'Ne gördüğünü anlatır mısın?', 'Masa 4\'teki genç kapüşonluydu. Çıtır Menü ve ayran istedi, yemeğini yedi. Ben tepsi almak için mutfağa girip çıkana kadar masa boştu. Adisyon hâlâ masada duruyordu.', { req: true, ev: 'c1_ifade_zeynep' }),
          tp('tarif', 'Müşteriyi tarif edebilir misin?', 'Yüzünü pek göremedim; kasketi ve kapüşonu vardı. Gri bir sırt çantası taşıyordu, onu hiç yanından ayırmadı. Sadece görünüşe bakarak kimseyi suçlamak istemem.'),
          tp('saat', 'Saat kaçtı?', 'Yaklaşık sekize yirmi vardı. Kasadaki saat 19.57\'yi gösteriyordu, çünkü hemen ardından yeni bir sipariş geldi.'),
        ], { c1_adisyon: 'Evet, bu o masanın adisyonu. Ödeme sisteme işlenmedi; dediğim gibi kasaya hiç uğramadı.', c1_cctv_cikis: 'Kayıttaki an tam benim mutfağa girdiğim an... Ben kaçıyor değilim, sadece tepsi almaya gittim!' }),
      npc('ayhan', 'Ayhan Demirci', 'İşletme sahibi — ÇITIR', 'citir', -1.5, -12.6, 1, { skin: 0, hair: 'kısa', hc: 3, beard: true, top: 0xf5f5f5, bot: 0x333333, old: true },
        'Memur bey/hanım, işletmede ilk kez böyle bir şey oluyor.', [
          tp('kamera', 'Kamera kayıtları nerede?', 'Kayıt cihazı kasanın arka tarafında, sağ köşedeki masada. Üç kamera var: giriş, salon ve dış kapı. Ben karışmam; kayıtları sen incele.'),
          tp('hesap', 'Ödenmeyen hesap ne kadar?', 'Masa 4: 185 lira. Para önemli değil ama dükkânın düzeni önemli.'),
          tp('benzer', 'Mahallede benzer olaylar duydun mu?', 'Pazar günü kırtasiyeci Faruk bir şey demişti, ama emin değilim. Bunu erken bir kanıt gibi görme, sadece bir söylenti.'),
        ]),
      npc('mehmet', 'Mehmet Aksu', 'Müşteri — emekli', 'citir', -2.0, -5.4, 1, { skin: 1, hair: 'yok', hc: 3, glasses: true, top: 0x6b8e6b, bot: 0x444444, old: true },
        'Ah, çocuklar, tam yemeğimi bitirmiştim.', [
          tp('gordum', 'Masa 4\'teki müşteriyi fark ettin mi?', 'Genç adam ayrılırken kasketini kapıda taktı. Aynı sıralarda Masa 2\'deki aile de kalktı ama onlar kasada ödeme yaptı, ben gördüm. Genç adam ise ödemeden çıktı.', { req: true, ev: 'c1_ifade_mehmet' }),
          tp('ayak', 'Ayakkabısı veya çantası dikkatini çekti mi?', 'Kapıda ıslak zeminde kaydı. Tabanında dalgalı bir desen vardı galiba. Çantasının askısı da kırmızı iplikle dikilmişti sanki... Yalnız yanılıyor olabilirim, gözlerim eskisi gibi değil.'),
        ]),
    ],
    cams: [
      cam('c1a', 'KAM 1 — Giriş', 'room', '19:40:30', 90, [[0.35, 0.82, 0.3, 0.14, '#334155', 'GİRİŞ KAPISI'], [0.05, 0.3, 0.2, 0.2, '#7c5a3a', 'MASA 1'], [0.75, 0.3, 0.2, 0.2, '#7c5a3a', 'MASA 2']],
        [{ l: 'Müşteri', c: '#374151', hat: false, bag: true, strap: true, p: [[0, 0.5, 1.15], [15, 0.5, 0.85], [30, 0.5, 0.6], [60, 0.78, 0.42], [90, 0.78, 0.42]] }],
        [{ t: 18, text: 'Kapüşonlu, gri sırt çantalı bir müşteri içeri giriyor. Çantanın sol askısında kırmızı dikiş belirgin.', key: 'c1_cctv_canta', detail: 'strap' }, { t: 60, text: 'Müşteri Masa 4\'e doğru ilerliyor.' }]),
      cam('c1b', 'KAM 2 — Salon', 'room', '19:55:00', 240, [[0.05, 0.3, 0.2, 0.2, '#7c5a3a', 'MASA 1'], [0.75, 0.3, 0.2, 0.2, '#7c5a3a', 'MASA 4'], [0.4, 0.05, 0.2, 0.1, '#475569', 'MUTFAK'], [0.35, 0.85, 0.3, 0.12, '#334155', 'KAPI'], [0.05, 0.62, 0.2, 0.18, '#7c5a3a', 'MASA 2']],
        [
          { l: 'Müşteri', c: '#374151', bag: true, strap: true, p: [[0, 0.78, 0.42], [120, 0.78, 0.42], [150, 0.6, 0.55], [175, 0.5, 0.95], [190, 0.5, 1.15]] },
          { l: 'Garson', c: '#b91c1c', p: [[0, 0.45, 0.6], [60, 0.55, 0.45], [100, 0.5, 0.18], [190, 0.5, 0.18], [230, 0.5, 0.5]] },
          { l: 'Aile', c: '#0e7490', s: 1.1, p: [[0, 0.12, 0.7], [30, 0.2, 0.6], [45, 0.35, 0.8], [70, 0.5, 0.95], [85, 0.5, 1.15]] },
        ],
        [{ t: 40, text: 'Masa 2\'deki aile kasaya gidip ödeme yapıyor, ardından çıkıyor.' }, { t: 105, text: 'Garson tepsi almak için mutfağa giriyor; müşteri etrafa bakınıyor.' }, { t: 150, text: 'Müşteri kasketini takıp kalkıyor, adisyon masada kalıyor ve kapıya yürüyor.', key: 'c1_cctv_cikis', detail: 'receipt' }]),
      cam('c1c', 'KAM 3 — Dış kapı', 'street', '19:57:00', 60, [[0.3, 0.1, 0.4, 0.3, '#334155', 'ÇITIR VİTRİN'], [0.1, 0.75, 0.8, 0.2, '#1f2937', 'KALDIRIM']],
        [{ l: 'Müşteri', c: '#374151', hat: true, bag: true, strap: true, p: [[0, 0.5, 0.35], [20, 0.5, 0.6], [30, 0.6, 0.85], [45, 0.9, 1.1]] }],
        [{ t: 22, text: 'Müşteri kapıdan çıkarken ıslak zeminde dalga desenli bir taban izi bırakıyor.', key: 'c1_cctv_ayak', detail: 'shoe' }], true),
    ],
    links: [
      { id: 'l1_a', a: 'c1_adisyon', b: 'c1_cctv_cikis', req: true, text: 'Adisyon ödenmemiş ve kamera, müşterinin 19:57\'de hesabı ödemeden kalktığını gösteriyor. Hesabın ödenmeden terk edildiği doğrulandı.' },
      { id: 'l1_b', a: 'c1_ifade_zeynep', b: 'c1_cctv_cikis', req: true, text: 'Garsonun "mutfağa girdiğimde masa boşaldı" ifadesi kayıttaki zamanlamayla örtüşüyor. Garson şüpheli değil, tanık.' },
      { id: 'l1_c', a: 'c1_iz', b: 'c1_cctv_ayak', text: 'Kapıdaki fiziksel iz ile kamerada görülen taban deseni aynı: dalga desenli taban. Bu, ileride karşılaştırılabilecek ayırt edici bir özellik.' },
      { id: 'l1_d', a: 'c1_iplik', b: 'c1_cctv_canta', tag: 'strap', text: 'Masa altındaki kırmızı iplik, kamerada görülen onarılmış çanta askısıyla uyumlu. Henüz kimlik değil; ama izlenecek ortak bir özellik.' },
      { id: 'l1_e', a: 'c1_ifade_mehmet', b: 'c1_cctv_cikis', text: 'Mehmet Amca\'nın ifadesi kamerayla uyumlu; ayrıca Masa 2\'deki ailenin ödeme yaptığını doğruluyor.' },
    ],
    conclusion: {
      q: 'Vaka 1 için hangi sonuç kanıtlarla desteklenir?',
      opts: [
        { t: 'Masa 4\'teki müşteri hesabı ödemeden ayrıldı; kimliği belirsiz. Ayırt edici izler (taban deseni, onarılmış askı) kayda geçirilip diğer olaylarla karşılaştırılacak.', ok: true, why: 'Doğru. Kanıtlar sadece hesabın ödenmeden terk edildiğini destekliyor; kimlik henüz bilinmiyor.' },
        { t: 'Masa 2\'deki aile hesabı ödemeden gitti.', why: 'Kamera ve Mehmet Amca\'nın ifadesi ailenin kasada ödeme yaptığını gösteriyor.' },
        { t: 'Garson hesabı kasaya yatırmadı.', why: 'Garsonun ifadesi kamerayla örtüşüyor; ona yönelik bir kanıt yok.' },
        { t: 'Kapüşonlu müşteri kesinlikle bir seri hırsızdır.', why: 'Tek bir olayla "seri hırsız" demek erken. Bağlantı için başka olaylarla eşleşen kanıtlar gerekir.' },
      ],
    },
    report: 'Masa 4\'teki müşterinin hesabı ödemeden ayrıldığı kamera, adisyon ve iki tanık ifadesiyle doğrulandı. Dalga desenli taban izi ve kırmızı iplikle onarılmış çanta askısı ileride karşılaştırılacak ayırt edici ayrıntılar olarak kayda geçti.',
    hints: ['Önce kayıt cihazından giriş, salon ve dış kapı kameralarına bak; müşterinin ne zaman girip çıktığına odaklan.', 'Garsonun ifadesini adisyon ve kamera kaydıyla yan yana koy. Zamanlama tutuyor mu?', 'Delil panosunda iki kanıt seçip "Bağla" de: adisyon ile hesapsız çıkış kaydı birbirini açıklıyor mu?'],
    questions: [['Müşteri hesabı ödedi mi?', 'l1_a'], ['Garsonun ifadesi kameraya uyuyor mu?', 'l1_b'], ['Ayırt edici bir iz var mı?', 'c1_iz']],
  },
  // ───────────────────────── VAKA 2
  {
    id: 2, title: 'Kırtasiye Deneme Ürünü', place: 'kirt',
    summary: '"Kalem & Defter" kırtasiyesinde vitrindeki deneme (tester) kalem seti kaybolmuş. Bir ziyaretçi deneme ürününü sormuş; çalışan başka bir müşteriyi karşılarken set kaybolmuş.',
    briefing: [
      'Kırtasiyeci Faruk Bey aradı: vitrindeki deneme çizim kalemi seti kaybolmuş. Bir ziyaretçi deneme ürününü sormuş ve olaydan sonra set yok.',
      'ÇITIR\'daki olayla bir bağlantı olabilir ama bunu varsayma. Ayrıntılar benzerse kanıtla göster, benzemiyorsa ayrı tut.',
      'Bu sefer bir parmak izi toplama aletimiz de işine yarayabilir. Stand camına yaklaşınca "E" ile parmak izi alabilirsin.',
    ],
    steps: std('kirt', 'Kalem & Defter Kırtasiye'),
    ev: [
      ev('c2_stand', 'Boş Deneme Standı', 'physical', '🖊️', 'Cam üstlü standın üzerinde "DENEME ÜRÜNÜ — LÜTFEN DOKUNMAYINIZ" etiketi duruyor. 24\'lü çizim kalemi test seti (450 ₺) yerinde yok.', 'Kırtasiye — Deneme standı', { req: true, place: 'kirt', x: -2.5, z: -6.0 }),
      ev('c2_parmak', 'Stand Camında Kısmi Parmak İzi', 'print', '🧤', 'Stand camının köşesinde kısmi parmak izi (sağ işaret parmağına benziyor). Yalnızca kısmi desen alınabildi; tek başına kesin kanıt değildir, destekleyici nitelikte.', 'Kırtasiye — Stand camı', { req: true, tool: 'print', place: 'kirt', x: -1.2, z: -5.2 }),
      ev('c2_iz', 'Girişte Taban İzi', 'physical', '👣', 'Yeni silinmiş zeminde dalga (zikzak) desenli taban izi. Vaka 1\'deki izle benzer görünüyor; ayrıntılı karşılaştırma gerekir.', 'Kırtasiye — Giriş', { place: 'kirt', x: 0.5, z: -1.7 }),
      ev('c2_cctv_canta', 'Kamera: Kırmızı Dikişli Askı', 'cctv', '🎞️', '15:20:48 — Ziyaretçinin gri çantasının sol askısında kırmızı dikiş izi görülüyor.', 'Kırtasiye — KAM 1', { req: true }),
      ev('c2_cctv_uyari', 'Kamera: Uyarı Anı', 'cctv', '🎞️', '15:22:10 — Çalışan ziyaretçiye "Deneme ürününe dokunma" diyerek standı gösteriyor.', 'Kırtasiye — KAM 1'),
      ev('c2_cctv_cep', 'Kamera: Setin Çantaya Girişi', 'cctv', '🎞️', '15:23:02 — Çalışan girişteki yeni müşteriye döndüğünde ziyaretçi seti çantasına yerleştiriyor.', 'Kırtasiye — KAM 1', { req: true }),
      ev('c2_cctv_ayak', 'Kamera: Dış Kapı Taban İzi', 'cctv', '🎞️', '15:23:20 — Ziyaretçi çıkarken dalga desenli taban izi yine seçiliyor.', 'Kırtasiye — KAM 2'),
      ev('c2_ifade_selin', 'İfade: Selin Arı', 'statement', '🗣️', 'Çalışan Selin: Ziyaretçiye "Deneme ürününe dokunma" dedim. Girişte yeni müşteri belirince döndüm; döndüğümde ziyaretçi ve set yoktu.', 'Çalışan Selin Arı', { req: true }),
      ev('c2_ifade_nermin', 'İfade: Nermin Hanım', 'statement', '🗣️', 'Müşteri Nermin: Ben girerken genç bir adam yanımdan hızla çıktı, çantasından kalem kutusu sesi geliyordu. Çantanın askısı kırmızı iplikle dikilmişti.', 'Müşteri Nermin Yurt', { req: true }),
      ev('c2_ifade_faruk', 'İfade: Faruk Bey', 'statement', '🗣️', 'İşletme sahibi Faruk: Setin değeri 450 ₺. Öğrenci Deniz\'den şüpheleniyorum ama bir kanıtım yok.', 'Faruk Soylu'),
    ],
    npcs: [
      npc('selin', 'Selin Arı', 'Çalışan — Kalem & Defter', 'kirt', -0.6, -4.6, 2, { female: true, hair: 'uzun', hc: 2, skin: 0, top: 0x2563eb, bot: 0x222222 }, 'Çok üzgünüm, standı hiç yalnız bırakmam...', [
        tp('olay', 'Olay nasıl gelişti?', 'Bir ziyaretçi deneme ürünü olup olmadığını sordu. Onu standa götürdüm ve "Deneme ürününe dokunma, ben açıp göstereyim" dedim. O sırada girişte yeni bir müşteri belirdi, karşılamak için döndüm. Döndüğümde ziyaretçi gitmişti, stand da boştu.', { req: true, ev: 'c2_ifade_selin' }),
        tp('tarif', 'Ziyaretçiyi tarif edebilir misin?', 'Orta boylu, sırtında gri bir çanta vardı. Konuşurken sürekli etrafa bakıyordu ama belki sadece tedirgindi; bu bir suç değil.'),
        tp('ogrenci', 'Standın yanında başka biri var mıydı?', 'Deniz adında bir öğrenci vardı ama annesiyle 15.19\'da çıktı. Ziyaretçi ondan sonra geldi.'),
      ], { c2_cctv_cep: 'Evet... tam arkamı döndüğüm an. Dikkatsiz mi davrandım? Ama kayıt, benim yalnızca müşteriyi karşıladığımı gösteriyor.' }),
      npc('nermin', 'Nermin Yurt', 'Müşteri', 'kirt', 1.0, -2.6, 2, { female: true, hair: 'kısa', hc: 3, skin: 1, top: 0xbe185d, bot: 0x333333, old: true }, 'Tam o sırada içeri girmiştim, her şeyi gördüm sayılır.', [
        tp('gordum', 'Girişte ne gördün?', 'Ben girerken genç bir adam yanımdan hızla çıktı. Çantasından kalem kutusu sesi geliyordu. Çantanın askısı kırmızı bir iplikle dikilmişti, dikkatimi çekti.', { req: true, ev: 'c2_ifade_nermin' }),
        tp('ayak', 'Ayakkabısını fark ettin mi?', 'Hayır, ayakkabıya bakmadım. Yalnızca çantaya bakmıştım.'),
      ]),
      npc('faruk', 'Faruk Soylu', 'İşletme sahibi', 'kirt', 4.0, -4.7, 2, { skin: 1, hair: 'kısa', hc: 3, beard: true, glasses: true, top: 0xeeeeee, bot: 0x333333 }, 'Sigorta için bir tutanak lazım olacak.', [
        tp('deger', 'Setin değeri ne kadar?', 'Tam 450 lira. Müşteri deneyebilsin diye vitrinde dururdu.', { ev: 'c2_ifade_faruk' }),
        tp('deniz', 'Kimden şüpheleniyorsun?', 'Okul çıkışı bir öğrenci uzun süre standa baktı. Ondan şüpheleniyorum... Ama bir kanıtım yok, sadece içgüdü.'),
        tp('citir', 'ÇITIR\'daki olayı duydun mu?', 'Evet, Ayhan Usta söyledi. Benzer biri mi? Olabilir. Ama bunu sen kanıtla göster.'),
      ]),
      npc('deniz', 'Deniz Kara', 'Öğrenci', 'kirt', -5.2, -9.5, 2, { kid: true, skin: 1, hair: 'kısa', hc: 1, top: 0x16a34a, bot: 0x1f2937 }, 'Ben bir şey yapmadım, sadece kalemlere bakıyordum!', [
        tp('ben', 'Standın yanında ne yapıyordun?', 'Sadece kalemlere bakıyordum, hiçbir şeye dokunmadım. Annem beni bekliyordu, 15.19\'da çıktım. Sonradan gelen birini hatırlıyorum, sırt çantası vardı.'),
      ], { c2_cctv_cep: 'Ben o saatte çoktan evdeydim! Kayıt benim olmadığımı gösteriyor, değil mi?' }),
    ],
    cams: [
      cam('c2a', 'KAM 1 — Reyon', 'room', '15:20:30', 200, [[0.3, 0.35, 0.35, 0.2, '#9aa5b1', 'DENEME STANDI'], [0.05, 0.1, 0.15, 0.6, '#3b82f6', 'RAF'], [0.8, 0.45, 0.17, 0.15, '#64748b', 'KASA'], [0.4, 0.9, 0.2, 0.1, '#334155', 'GİRİŞ']],
        [
          { l: 'Ziyaretçi', c: '#2f3b52', bag: true, strap: true, p: [[0, 0.5, 1.1], [18, 0.5, 0.85], [50, 0.38, 0.58], [150, 0.38, 0.58], [165, 0.5, 0.9], [185, 0.5, 1.15]], h: [[152, 200, 'pen']] },
          { l: 'Çalışan', c: '#1d4ed8', p: [[0, 0.78, 0.5], [40, 0.5, 0.52], [145, 0.5, 0.52], [152, 0.55, 0.78], [200, 0.55, 0.78]] },
          { l: 'Müşteri', c: '#be185d', p: [[0, 0.55, 1.25], [143, 0.55, 1.25], [152, 0.52, 0.98], [200, 0.62, 0.9]] },
        ],
        [{ t: 18, text: 'Gri sırt çantalı ziyaretçi giriyor. Çantanın sol askısında kırmızı dikiş belirgin.', key: 'c2_cctv_canta', detail: 'strap' }, { t: 100, text: 'Çalışan ziyaretçiye standı gösterip "Deneme ürününe dokunma" diyor.', key: 'c2_cctv_uyari' }, { t: 144, text: 'Girişte yeni bir müşteri beliriyor; çalışan ona dönüyor.' }, { t: 152, text: 'Çalışan arkasını dönmüşken ziyaretçi deneme setini çantasına yerleştiriyor.', key: 'c2_cctv_cep', detail: 'tester' }, { t: 166, text: 'Ziyaretçi, yeni gelen müşterinin yanından geçerek çıkıyor.' }]),
      cam('c2b', 'KAM 2 — Dış kapı', 'street', '15:23:00', 60, [[0.2, 0.1, 0.6, 0.3, '#475569', 'VİTRİN'], [0.05, 0.75, 0.9, 0.2, '#6b7280', 'KALDIRIM']],
        [{ l: 'Ziyaretçi', c: '#2f3b52', bag: true, strap: true, p: [[0, 0.5, 0.3], [18, 0.5, 0.55], [28, 0.6, 0.8], [50, 0.95, 1.1]], h: [[0, 60, 'pen']] }],
        [{ t: 20, text: 'Ziyaretçi çıkarken ıslak zeminde dalga desenli taban izi bırakıyor.', key: 'c2_cctv_ayak', detail: 'shoe' }]),
    ],
    links: [
      { id: 'l2_a', a: 'c2_cctv_cep', b: 'c2_stand', req: true, text: 'Standın boş olması, kamerada 15:23\'te setin çantaya konmasıyla örtüşüyor: set kendi kendine kaybolmadı.' },
      { id: 'l2_b', a: 'c2_ifade_selin', b: 'c2_cctv_cep', req: true, text: 'Selin\'in "döndüğümde gitmişti" ifadesi, kayıttaki zamanlamayla birebir uyuyor. Çalışan şüpheli değil, tanık.' },
      { id: 'l2_c', a: 'c2_parmak', b: 'c2_stand', req: true, text: 'Kısmi parmak izi stand camında bulundu; ziyaretçinin standa yaklaştığı anla uyumlu. Kısmi iz yalnızca destekleyici; kimlik için tek başına yeterli değil.' },
      { id: 'l2_d', a: 'c2_cctv_canta', b: 'c2_ifade_nermin', text: 'Hem kamera hem tanık aynı çanta ayrıntısını (kırmızı dikişli askı) doğruluyor.' },
      { id: 'l2_e', a: 'c2_cctv_canta', b: 'c1_cctv_canta', tag: 'strap', text: 'İki ayrı olayda da aynı onarım ayrıntısı: sol askıda kırmızı dikiş. Ortak bir özellik; ancak tek başına kimlik kanıtı değil.' },
      { id: 'l2_f', a: 'c2_iz', b: 'c1_iz', tag: 'tread', text: 'Her iki yerdeki iz de dalga desenli taban. Benzerlik var; karşılaştırma ileride güçlendirilecek.' },
      { id: 'l2_g', a: 'c2_ifade_faruk', b: 'c2_cctv_cep', text: 'Faruk Bey\'in öğrenci şüphesi kayıtla desteklenmiyor: kayıttaki kişi öğrenci değil.' },
    ],
    conclusion: {
      q: 'Vaka 2 için hangi sonuç kanıtlarla desteklenir?',
      opts: [
        { t: 'Ziyaretçi, çalışan başka müşteriyle ilgilenirken seti çantasına koyup çıktı. Vaka 1 ile ortak özellikler (çanta askısı, taban deseni) var ama kimlik henüz belirsiz.', ok: true, why: 'Doğru. Olay kayıtla kanıtlandı; Vaka 1 ile benzerlik "olası bağlantı", kesin kimlik değil.' },
        { t: 'Öğrenci Deniz seti aldı.', why: 'Deniz 15.19\'da çıktı; kayıttaki kişi sonradan gelen ziyaretçi.' },
        { t: 'Selin, ziyaretçiyle işbirliği yaptı.', why: 'Kayıt ve ifadeler Selin\'in normal bir müşteri karşılaması yaptığını gösteriyor.' },
        { t: 'Kesinlikle Vaka 1 ile aynı kişi; dosya kapatılabilir.', why: 'Benzer izler var ama kimlik kanıtlanmadı. Dosya kapatmak için erken.' },
      ],
    },
    report: 'Çalışan başka müşteriyi karşılarken ziyaretçinin deneme setini çantasına koyduğu kamera ve tanık ifadeleriyle doğrulandı. Kırmızı dikişli çanta askısı ve dalga desenli taban Vaka 1\'deki ayrıntılarla örtüşüyor; ancak kısmi parmak izi tek başına kimlik kanıtı değil.',
    hints: ['Kamerada çalışanın arkasını döndüğü ana bak. Kayıtta tam o anda ne oluyor?', 'Standın camında kısmi parmak izi arayabilirsin. Parmak izi alma aletini kullan (E).', 'Vaka 1\'deki çanta askısıyla bu vakadaki askıyı panoda bağlamayı dene.'],
    questions: [['Set nasıl kayboldu?', 'l2_a'], ['Çalışan suçlu mu?', 'l2_b'], ['Vaka 1 ile ortak özellik var mı?', 'l2_e']],
  },
  // ───────────────────────── VAKA 3
  {
    id: 3, title: 'Kayıp Cüzdan', place: 'market',
    summary: 'Yıldız Market\'te bir müşteri cüzdanının çalındığını iddia ediyor ve arkasındaki kapüşonlu genci suçluyor. Cüzdanın çalındığını mı, yoksa kaybolduğunu mu belirlemelisin.',
    briefing: ['Yıldız Market\'ten ihbar var: Hülya Hanım cüzdanının çalındığını söylüyor ve kasada arkasında duran kapüşonlu bir gençten şüpheleniyor.', 'Dikkat: kıyafete bakarak kimseye suçlama yöneltmeyelim. Kamerayı izle, ifadeleri dinle, cüzdanın nerede olabileceğini düşün.', 'Çalındı mı, yoksa sadece yeri mi değişti? Kanıt sana söyleyecek.'],
    steps: std('market', 'Yıldız Market'),
    ev: [
      ev('c3_cuzdan', 'Kahverengi Deri Cüzdan', 'physical', '👛', 'Süt reyonunun yanında, unutulmuş bir alışveriş sepetinde, ekmek poşetinin altında. Kimlik, 300 ₺ ve kartlar eksiksiz.', 'Market — Süt reyonu', { req: true, place: 'market', x: -5.2, z: -12.0 }),
      ev('c3_eldiven', 'Teslim Edilmiş Eldiven', 'physical', '🧤', 'Kasanın yanındaki rafta bırakılmış bir kadın eldiveni; kasiyere bir müşteri teslim etmiş.', 'Market — Kasa', { place: 'market', x: 4.6, z: -1.8 }),
      ev('c3_cctv_sepet', 'Kamera: Sepet Bırakma', 'cctv', '🎞️', '17:09:50 — Müşteri cüzdanı sepete koyuyor, telefonuna bakarken sepeti süt reyonu yanında bırakıp kasaya gidiyor.', 'Market — KAM 1 Reyon', { req: true }),
      ev('c3_cctv_yusuf', 'Kamera: Eldiveni Teslim', 'cctv', '🎞️', '17:11:20 — Kapüşonlu genç, düşen eldiveni yerden alıp kasiyere veriyor; cüzdana ya da çantaya dokunmuyor.', 'Market — KAM 2 Kasa', { req: true }),
      ev('c3_ifade_hulya', 'İfade: Hülya Hanım', 'statement', '🗣️', 'Hülya: Cüzdanım yok! Kasada ödeme yapacaktım, arkamda kapüşonlu bir genç vardı. Onun aldığını düşünüyorum.', 'Müşteri Hülya Tan', { req: true }),
      ev('c3_ifade_tolga', 'İfade: Tolga (Kasiyer)', 'statement', '🗣️', 'Kasiyer Tolga: Hülya Hanım kasada çantasına baktı, eldivenini düşürdü; genç adam eldiveni getirip bana verdi.', 'Kasiyer Tolga Er', { req: true }),
    ],
    npcs: [
      npc('hulya', 'Hülya Tan', 'Müşteri', 'market', 0.5, -2.8, 3, { female: true, hair: 'kısa', hc: 5, skin: 0, top: 0x7c3aed, bot: 0x333333, old: true }, 'Cüzdanım çalındı, hemen birini bulun!', [
        tp('olay', 'Ne oldu, baştan anlat.', 'Alışveriş yapıyordum, kasaya geldim, cüzdanım yoktu! Arkamda kapüşonlu bir genç duruyordu, o almıştır.', { req: true, ev: 'c3_ifade_hulya' }),
        tp('nerede', 'Cüzdanı en son nerede gördün?', 'Reyonlarda dolaşırken elimdeydi... sonra telefonum çaldı, galiba sepete koymuştum. Ya da emin değilim, çok telaşlıyım.'),
      ], { c3_cctv_sepet: 'Aman Allahım... sepeti orada bıraktım demek! Çok mahcup oldum.', c3_cuzdan: 'İşte cüzdanım! Çok teşekkür ederim. O gence haksızlık edecektim...' }),
      npc('tolga', 'Tolga Er', 'Kasiyer', 'market', 5.8, -4.3, 3, { skin: 1, hair: 'kısa', hc: 1, top: 0x15803d, bot: 0x222222 }, 'Kasada yoğunluk vardı, ama olanları gördüm.', [
        tp('goz', 'Kasada ne gördün?', 'Hülya Hanım çantasına baktı, eldivenini düşürdü; genç adam eldiveni getirip bana verdi. Başka bir şeye dokunmadı.', { req: true, ev: 'c3_ifade_tolga' }),
        tp('kamera', 'Kamera kayıtlarını nereden izlerim?', 'Dükkânın arkasında sağ köşede kayıt masası var, oradan bakabilirsin.'),
      ]),
      npc('yusuf', 'Yusuf Kılıç', 'Müşteri', 'market', -1.5, -6.8, 3, { skin: 2, hair: 'kısa', hc: 0, top: 0x374151, bot: 0x1f2937 }, 'Ben mi? Ben sadece eldiven verdim...', [
        tp('ben', 'Kasada ne yaptın?', 'Hanımefendinin eldiveni düştü, aldım kasiyere verdim. Sonra "cüzdanımı çaldınız" dediler, çok şaşırdım. Kapüşonlu olmam beni suçlu yapmaz.'),
      ]),
    ],
    cams: [
      cam('c3a', 'KAM 1 — Reyon', 'room', '17:08:30', 160, [[0.05, 0.1, 0.5, 0.15, '#7dd3fc', 'SÜT REYONU'], [0.1, 0.4, 0.15, 0.4, '#a3a3a3', 'RAF'], [0.75, 0.6, 0.2, 0.15, '#64748b', 'KASA']],
        [{ l: 'Müşteri', c: '#7c3aed', p: [[0, 0.5, 0.9], [20, 0.35, 0.55], [75, 0.3, 0.32], [100, 0.5, 0.45], [120, 0.78, 0.8], [160, 0.78, 0.8]], h: [[78, 100, 'wallet']] }],
        [{ t: 70, text: 'Müşteri telefona bakıyor; cüzdanı sepete koyuyor.' }, { t: 82, text: 'Müşteri sepeti süt reyonunun yanına bırakıp kasaya yürüyor.', key: 'c3_cctv_sepet', detail: 'wallet' }]),
      cam('c3b', 'KAM 2 — Kasa', 'room', '17:10:30', 120, [[0.65, 0.3, 0.3, 0.25, '#64748b', 'KASA'], [0.05, 0.85, 0.3, 0.1, '#334155', 'GİRİŞ']],
        [
          { l: 'Müşteri', c: '#7c3aed', p: [[0, 0.5, 0.9], [20, 0.62, 0.55], [120, 0.62, 0.55]] },
          { l: 'Genç', c: '#374151', hat: false, p: [[0, 0.3, 0.9], [30, 0.5, 0.65], [55, 0.62, 0.58], [80, 0.35, 0.75]] },
        ],
        [{ t: 40, text: 'Müşterinin elinden bir eldiven düşüyor.' }, { t: 50, text: 'Genç eldiveni yerden alıp kasiyere uzatıyor; başka hiçbir şeye dokunmuyor.', key: 'c3_cctv_yusuf', detail: 'glove' }]),
    ],
    links: [
      { id: 'l3_a', a: 'c3_cctv_sepet', b: 'c3_cuzdan', req: true, text: 'Kamera cüzdanın sepete konduğunu ve sepetin reyonda bırakıldığını gösteriyor; cüzdan tam o sepette bulundu. Cüzdan çalınmadı, unutuldu.' },
      { id: 'l3_b', a: 'c3_cctv_yusuf', b: 'c3_ifade_hulya', req: true, text: 'Hülya Hanım\'ın şüphelendiği genç, kayıtta yalnızca eldiveni teslim ediyor. Suçlama dayanaksız.' },
      { id: 'l3_c', a: 'c3_ifade_tolga', b: 'c3_cctv_yusuf', text: 'Kasiyerin ifadesi kayıtla örtüşüyor; iki bağımsız kaynak aynı şeyi söylüyor.' },
      { id: 'l3_d', a: 'c3_eldiven', b: 'c3_cctv_yusuf', text: 'Teslim edilen eldiven, kayıttaki davranışı fiziksel olarak da doğruluyor.' },
    ],
    conclusion: {
      q: 'Vaka 3 için hangi sonuç kanıtlarla desteklenir?',
      opts: [
        { t: 'Cüzdan çalınmadı; müşteri sepetini reyonda unutmuş, cüzdan sepette bulundu. Gence yönelik suçlama haksızdı.', ok: true, why: 'Doğru. Cüzdan sepette bulundu, kamera da genci aklıyor.' },
        { t: 'Kapüşonlu genç Yusuf cüzdanı çaldı.', why: 'Yusuf\'un cüzdana dokunduğuna dair hiçbir kanıt yok; kayıt tam tersini gösteriyor.' },
        { t: 'Kasiyer Tolga cüzdanı aldı.', why: 'Tolga ile ilgili bir delil yok; cüzdan zaten sepette bulundu.' },
        { t: 'Cüzdanı tekrarlayan hırsız aldı.', why: 'Hırsızlık hiç olmadı; bu olay hırsızla ilgisiz.' },
      ],
    },
    report: 'Cüzdan çalınmamıştı: Hülya Hanım cüzdanı sepete koyup sepeti reyonda unuttu. Kapüşonlu genç yalnızca düşen eldiveni teslim etmişti. Yanlış suçlama önlendi.',
    hints: ['Cüzdan kasaya gelmeden önce nerede olabilir? Reyon kamerasına bak.', 'Kasadaki kameradan kapüşonlu gencin ne yaptığını dikkatle izle.', 'Süt reyonunun yanındaki sepete göz at.'],
    questions: [['Cüzdan çalındı mı yoksa unutuldu mu?', 'l3_a'], ['Kapüşonlu genç suçlu mu?', 'l3_b']],
  },
  // ───────────────────────── VAKA 4
  {
    id: 4, title: 'Parktaki Bisiklet', place: 'park', cctvPlace: 'parkkul',
    summary: 'Fidan Parkı\'nın bisiklet rafından mavi bir dağ bisikleti kaybolmuş. Birkaç tanık var; olayın zaman çizelgesini kurman gerekiyor.',
    briefing: ['Fidan Parkı\'ndan bir ihbar: 16 yaşındaki Arda\'nın mavi dağ bisikleti rafın başından kaybolmuş.', 'Birkaç tanık var, park bekçi kulübesinde de kamera çalışıyor. Zaman çizelgesini kur: kim, ne zaman, nasıl?', 'Bu vakanın hırsızla ilgisi olmayabilir. Önyargısız ilerle.'],
    steps: std('park', 'Fidan Parkı', 'Tanıklardan'),
    ev: [
      ev('c4_kilit', 'Zincir Kilit', 'physical', '🔒', 'Bisiklet rafında açık bırakılmış kilit; zincir kesilmemiş, zorlama izi yok. Kilit anahtarla açılmış.', 'Fidan Parkı — Bisiklet rafı', { req: true, place: 'w', x: -22, z: 18.6 }),
      ev('c4_anahtar', 'Kırmızı Anahtarlık', 'physical', '🔑', 'Rafın yanında düşmüş kırmızı anahtarlık; üzerinde "E" harfi kazınmış. Yedek anahtar olabilir.', 'Fidan Parkı — Raf yanı', { place: 'w', x: -20.8, z: 19.8 }),
      ev('c4_cctv_arda', 'Kamera: Kilitleme', 'cctv', '🎞️', '16:02:20 — Arda bisikleti rafa kilitleyip kioska gidiyor.', 'Park Kulübesi — KAM 1', { req: true }),
      ev('c4_cctv_saat', 'Kamera: Anahtarla Açılış', 'cctv', '🎞️', '16:34:50 — Uzun boylu bir genç anahtarla kilidi açıp bisikleti alıyor; etrafına bakınmadan, acele etmeden gidiyor.', 'Park Kulübesi — KAM 1', { req: true }),
      ev('c4_mesaj', 'Arda\'nın Telefonundaki Mesaj', 'document', '💬', '16:31 — Emir: "Bisikletini aldım, bende yedek anahtar var, derse yetişmem lazım. Akşam eve bırakırım." Arda telefonu sessizdeydi, mesajı görmemiş.', 'Arda\'nın telefonu', { req: true }),
      ev('c4_ifade_arda', 'İfade: Arda Güneş', 'statement', '🗣️', 'Arda: Bisikletimi saat dört sularında kilitleyip simit almaya gittim; geri geldiğimde yoktu.', 'Arda Güneş', { req: true }),
      ev('c4_ifade_sukran', 'İfade: Şükran Hanım', 'statement', '🗣️', 'Şükran Hanım: Uzun boylu bir genç rafın başında telefonla konuştu, "Arda\'nın bisikleti, yedek anahtarım var" gibi bir şey dedi.', 'Şükran Eren', { req: true }),
    ],
    npcs: [
      npc('arda', 'Arda Güneş', 'Bisiklet sahibi', 'w', -24, 21, 4, { kid: true, skin: 1, hair: 'kısa', hc: 1, top: 0x0ea5e9, bot: 0x1f2937 }, 'Bisikletim yok! Babam beni öldürür...', [
        tp('olay', 'Ne zaman, nasıl kayboldu?', 'Saat dört sularında rafa kilitleyip kioskta simit almaya gittim. Geri geldiğimde bisiklet yoktu, kilit açıktı.', { req: true, ev: 'c4_ifade_arda' }),
        tp('abi', 'Yedek anahtarı olan biri var mı?', 'Yedek anahtar abimde... Emir\'de. Ama o dersteydi diye biliyordum.'),
        tp('telefon', 'Telefonunu kontrol eder misin?', 'Sessizdeydi... Aa, Emir\'den mesaj var! "Bisikletini aldım" demiş. Ben görmemişim.', { req: true, ev: 'c4_mesaj' }),
      ]),
      npc('nazmi', 'Nazmi Usta', 'Simitçi', 'w', -32, 14.5, 4, { skin: 2, hair: 'yok', top: 0xf5f5f5, bot: 0x333333, old: true, beard: true }, 'Simit ister misin evladım? Ha, olay için gelmişsin.', [
        tp('gordum', 'Rafın başında kimseyi gördün mü?', '16.30\'dan sonra uzun boylu bir genç rafın yanında durdu. Arda\'ya benzer bir ceketi vardı. Kimseyi suçlamam, sadece gördüğümü söylüyorum.'),
        tp('arda', 'Arda ne zaman geldi?', 'Dörde doğru geldi, simit aldı, çok konuşmadan oturdu. Rafa ben bakmadım.'),
      ]),
      npc('sukran', 'Şükran Eren', 'Park sakini', 'w', -16, 30, 4, { female: true, hair: 'topuz', hc: 3, skin: 0, top: 0xa16207, bot: 0x444444, old: true }, 'Yaşım yetmiş, ama gözlerim kartal gibidir.', [
        tp('duydum', 'Rafın yanında bir şey duydun mu?', 'Uzun boylu bir genç telefonla konuştu: "Arda\'nın bisikleti, yedek anahtarım var, dersim var" gibi bir şey dedi. Anahtarla kilidi açtı.', { req: true, ev: 'c4_ifade_sukran' }),
        tp('saat', 'Saat kaçtı?', 'Yarım saat kadar önceydi; saat beşe yakın bir zamandı sanırım. Saat konusunda pek emin değilim.'),
      ]),
    ],
    cams: [
      cam('c4a', 'KAM 1 — Bisiklet Rafı', 'park', '16:02:00', 2000, [[0.35, 0.35, 0.3, 0.1, '#64748b', 'BİSİKLET RAFI'], [0.05, 0.1, 0.2, 0.3, '#15803d', 'AĞAÇ'], [0.78, 0.1, 0.2, 0.3, '#15803d', 'AĞAÇ']],
        [
          { l: 'Arda', c: '#0ea5e9', s: 0.9, p: [[0, 0.9, 0.9], [15, 0.52, 0.62], [40, 0.52, 0.62], [60, 0.85, 0.85], [90, 1.2, 0.9]] },
          { l: 'Genç', c: '#0ea5e9', s: 1.2, p: [[0, 1.2, 1], [1950, 1.2, 1], [1962, 0.7, 0.75], [1968, 0.52, 0.62], [1985, 0.52, 0.62], [1995, 0.3, 0.8], [2000, 0.1, 0.9]], h: [[1985, 2000, 'bike']] },
        ],
        [{ t: 25, text: 'Arda bisikleti rafa kilitliyor ve kioska doğru gidiyor.', key: 'c4_cctv_arda' }, { t: 1971, text: 'Uzun boylu genç anahtarla kilidi açıp bisikleti alıyor; hiç acele etmiyor.', key: 'c4_cctv_saat', detail: 'key' }, { t: 1995, text: 'Genç bisikletle parktan ayrılıyor.' }]),
    ],
    links: [
      { id: 'l4_a', a: 'c4_kilit', b: 'c4_cctv_saat', req: true, text: 'Kilitte zorlama yok, kamerada kilit anahtarla açılıyor. Bisiklet zorla alınmadı, yedek anahtar kullanıldı.' },
      { id: 'l4_b', a: 'c4_cctv_arda', b: 'c4_cctv_saat', req: true, text: 'Zaman çizelgesi: 16:02 bisiklet kilitlendi → 16:34 anahtarla açıldı. Arda\'nın kioskta olduğu süre içinde.' },
      { id: 'l4_c', a: 'c4_mesaj', b: 'c4_cctv_saat', req: true, text: 'Mesaj 16:31\'de atıldı, bisiklet 16:34\'te alındı. Emir bisikleti kendisi aldı ve haber verdi; Arda mesajı görmedi.' },
      { id: 'l4_d', a: 'c4_anahtar', b: 'c4_mesaj', text: '"E" harfli anahtarlık, Emir\'in yedek anahtarıyla örtüşüyor.' },
      { id: 'l4_e', a: 'c4_ifade_sukran', b: 'c4_cctv_saat', text: 'Şükran Hanım\'ın duyduğu konuşma, kayıttaki davranışla (acele etmeden anahtar kullanma) örtüşüyor.' },
    ],
    conclusion: {
      q: 'Vaka 4 için hangi sonuç kanıtlarla desteklenir?',
      opts: [
        { t: 'Bisiklet çalınmadı; Arda\'nın ağabeyi Emir yedek anahtarla alıp mesaj attı. Aile içinde iletişim eksikliği var.', ok: true, why: 'Doğru. Kilit zorlanmadı, mesaj ve kamera zamanı örtüşüyor.' },
        { t: 'Bisiklet kilit kesilerek çalındı.', why: 'Kilit kesilmemişti; zincir sağlam ve anahtarla açılmıştı.' },
        { t: 'Simitçi Nazmi bisikleti aldı.', why: 'Nazmi\'ye dair hiçbir delil yok.' },
        { t: 'Bisikleti tekrarlayan hırsız aldı.', why: 'Bu olayın hırsız tarzıyla (dikkat dağıtma, çanta, taban izi) bağlantısı yok.' },
      ],
    },
    report: 'Bisikleti ağabey Emir yedek anahtarla alıp mesaj atmıştı. Mesajın saati kamerayla örtüştü; olay hırsızlık değil, aile içi bir iletişim eksikliği olarak kayda geçti.',
    hints: ['Kilit kesilmiş mi, yoksa açılmış mı? Kilidi incele.', 'Park kulübesindeki kamerayı hızlı ilerleterek 16:30 civarına git.', 'Arda\'dan telefonunu kontrol etmesini iste.'],
    questions: [['Bisiklet nasıl alındı?', 'l4_a'], ['Bisikleti kim aldı?', 'l4_c']],
  },
  // ───────────────────────── VAKA 5
  {
    id: 5, title: 'Kafedeki Telefon', place: 'kafe',
    summary: 'Mavi Kahve Café\'de bir müşteri telefonunun masadan kaybolduğunu bildiriyor. Bu bir hırsızlık mı, yoksa yanlış alma mı?',
    briefing: ['Mavi Kahve Café\'de Elif Hanım telefonunun kaybolduğunu bildirdi. Masasında kendisine ait olmayan bir telefon bırakılmış.', 'Hırsız ya da yanlışlıkla yanlış telefonu alan biri... Kamerayı ve çalışanları iyice dinle. Acele sonuç yok.', 'Kafe çalışanlarıyla ve yakındaki müşterilerle konuş. Kanıtlar doğru yönü gösterecek.'],
    steps: std('kafe', 'Mavi Kahve Café'),
    ev: [
      ev('c5_telefon', 'Masada Kalan Yabancı Telefon', 'physical', '📱', 'Masa 3\'te Elif\'in telefonu yerine aynı model, mavi şeffaf kılıflı başka bir telefon duruyor. Kilit ekranında: "Kızım Ayten: Anne, eve ulaştın mı?"', 'Kafe — Masa 3', { req: true, place: 'kafe', x: -3.2, z: -5.5 }),
      ev('c5_fis', 'Masa 2 Hesap Fişi', 'document', '🧾', 'Masa 2: 2 çay, 1 tost. Kart sahibi: F. DEMİR. Saat 18:09.', 'Kafe — Masa 2', { place: 'kafe', x: 3.0, z: -5.4 }),
      ev('c5_cctv_elif', 'Kamera: Telefon Masada', 'cctv', '🎞️', '18:17:30 — Elif telefonunu masaya bırakıp tezgâha sipariş vermeye gidiyor.', 'Kafe — KAM 1', { req: true }),
      ev('c5_cctv_degisim', 'Kamera: Telefon Değişimi', 'cctv', '🎞️', '18:21:40 — Yaşlı müşteri, Masa 3\'teki mavi kılıflı telefonu kendi telefonu sanıp alıyor; kendi telefonunu aynı yere bırakıyor.', 'Kafe — KAM 1', { req: true }),
      ev('c5_ifade_elif', 'İfade: Elif Çalışkan', 'statement', '🗣️', 'Elif: Telefonum masada kalmıştı; geri geldiğimde başka bir telefon vardı. Çaldırdığımı düşündüm.', 'Müşteri Elif Çalışkan', { req: true }),
      ev('c5_ifade_okan', 'İfade: Okan (Garson)', 'statement', '🗣️', 'Garson Okan: Masa 2\'deki Fatma Hanım her gün gelir; aynı model, aynı mavi kılıflı telefonu var. Karıştırmış olabilir.', 'Garson Okan Şahin', { req: true }),
    ],
    npcs: [
      npc('elif', 'Elif Çalışkan', 'Müşteri', 'kafe', -1.0, -4.6, 5, { female: true, hair: 'uzun', hc: 1, skin: 1, top: 0x0f766e, bot: 0x1f2937 }, 'Telefonum çalındı! İçinde bütün fotoğraflarım var.', [
        tp('olay', 'Ne oldu?', 'Telefonu masaya bıraktım, tezgâha sipariş vermeye gittim. Döndüğümde yerinde bambaşka bir telefon vardı. Çaldırdığımı düşündüm.', { req: true, ev: 'c5_ifade_elif' }),
        tp('sinir', 'Kimden şüpheleniyorsun?', 'Bilgisayarda çalışan genç adamdan... ama sadece oturuyordu, bilmiyorum. Aklım karıştı.'),
      ], { c5_cctv_degisim: 'Yani çalınmadı, karıştırılmış... O zaman ona ulaşalım, hemen!' }),
      npc('okan', 'Okan Şahin', 'Garson', 'kafe', 1.4, -9.4, 5, { skin: 1, hair: 'kısa', hc: 1, beard: true, top: 0x0e7490, bot: 0x111827 }, 'Elif Hanım çok sinirliydi, yardımcı olmak isterim.', [
        tp('fatma', 'Masa 2\'de kimler vardı?', 'Fatma Hanım. Her gün gelir, iki çay içer. Aynı model, aynı kılıflı telefonu var; Elif Hanım\'ınkiyle hep karıştırılır diye şaka yapardık.', { req: true, ev: 'c5_ifade_okan' }),
        tp('kamera', 'Kamera nerede?', 'Kayıt masası mutfağın yanında, arkada sağ köşede.'),
      ], { c5_fis: 'Evet, Fatma Hanım\'ın fişi bu. Kartta adı F. Demir yazıyor.' }),
      npc('berk', 'Berk Aydın', 'Müşteri', 'kafe', -5.2, -8.4, 5, { skin: 1, hair: 'kıvırcık', hc: 1, glasses: true, top: 0x3f3f46, bot: 0x1f2937 }, '...Ha? Ben mi? Ben sadece çalışıyordum.', [
        tp('ben', 'Masa 3 civarında bir şey gördün mü?', 'Kulaklıkla çalışıyordum. Yaşlı bir hanımın çayını bırakıp gittiğini gördüm. Başka bir şey fark etmedim, kimsenin telefonuna dokunmadım.'),
      ]),
    ],
    cams: [
      cam('c5a', 'KAM 1 — Salon', 'room', '18:17:00', 400, [[0.1, 0.35, 0.2, 0.15, '#92400e', 'MASA 3'], [0.7, 0.35, 0.2, 0.15, '#92400e', 'MASA 2'], [0.3, 0.05, 0.4, 0.12, '#475569', 'TEZGÂH'], [0.4, 0.9, 0.2, 0.08, '#334155', 'GİRİŞ']],
        [
          { l: 'Elif', c: '#0f766e', p: [[0, 0.2, 0.6], [30, 0.2, 0.52], [48, 0.45, 0.25], [220, 0.45, 0.25], [260, 0.2, 0.55], [400, 0.2, 0.55]] },
          { l: 'Yaşlı müşteri', c: '#a16207', s: 0.95, p: [[0, 0.8, 0.55], [250, 0.8, 0.55], [265, 0.45, 0.58], [270, 0.2, 0.5], [290, 0.28, 0.58], [330, 0.5, 0.95], [345, 0.5, 1.2]], h: [[285, 400, 'phone']] },
        ],
        [{ t: 30, text: 'Elif telefonunu masaya bırakıp tezgâha sipariş vermeye gidiyor.', key: 'c5_cctv_elif', detail: 'phone' }, { t: 281, text: 'Yaşlı müşteri Masa 3\'e uğrayıp mavi kılıflı telefonu alıyor, kendi telefonunu bırakıyor.', key: 'c5_cctv_degisim', detail: 'swap' }, { t: 330, text: 'Yaşlı müşteri kafeden çıkıyor.' }]),
    ],
    links: [
      { id: 'l5_a', a: 'c5_cctv_degisim', b: 'c5_telefon', req: true, text: 'Kamerada telefonlar yer değiştiriyor ve masada kalan yabancı telefon bunu doğruluyor: bu bir yanlış alma/değişim.' },
      { id: 'l5_b', a: 'c5_cctv_elif', b: 'c5_cctv_degisim', req: true, text: 'Zaman çizelgesi: 18:17 Elif telefonu bırakıyor → 18:21 telefonlar değişiyor. Elif\'in iddiasındaki boşluk bu dört dakika.' },
      { id: 'l5_c', a: 'c5_ifade_okan', b: 'c5_telefon', req: true, text: 'Okan\'ın "aynı model, aynı kılıf" bilgisi, telefonların neden karıştığını açıklıyor.' },
      { id: 'l5_d', a: 'c5_fis', b: 'c5_ifade_okan', text: 'Fiştaki kart adı (F. DEMİR) Okan\'ın anlattığı Fatma Hanım ile örtüşüyor: telefonun sahibine ulaşabiliriz.' },
    ],
    conclusion: {
      q: 'Vaka 5 için hangi sonuç kanıtlarla desteklenir?',
      opts: [
        { t: 'Hırsızlık yok; Fatma Hanım, aynı model telefonu karıştırıp yanlışlıkla Elif\'in telefonunu aldı. Telefonlar sahiplerine teslim edilecek.', ok: true, why: 'Doğru. Kamera, bırakılan yabancı telefon ve garson ifadesi bunu destekliyor.' },
        { t: 'Bilgisayarda çalışan Berk telefonu çaldı.', why: 'Berk ile ilgili hiçbir kanıt yok; yalnızca yakında oturuyordu.' },
        { t: 'Garson Okan telefonu sakladı.', why: 'Okan\'ın telefonla bir ilgisi görünmüyor; ifadesi de kanıtlarla uyumlu.' },
        { t: 'Telefonu tekrarlayan hırsız çaldı.', why: 'Bu olayda yöntem (dikkat dağıtma, çanta) görünmüyor; yanlış alma söz konusu.' },
      ],
    },
    report: 'Telefon çalınmadı: Fatma Hanım aynı model ve kılıflı telefonu karıştırarak yanlışlıkla Elif Hanım\'ın telefonunu aldı. Hesap fişi ve garson ifadesiyle sahibine ulaşıldı; haksız bir suçlama yapılmadı.',
    hints: ['Masada Elif\'in dışında bir telefon kalmış. Kimin olabilir?', 'Kamerayı 18:20 sonrasına hızlandır; masaya kimler uğruyor?', 'Garsona Masa 2\'dekileri sor.'],
    questions: [['Telefon çalındı mı?', 'l5_a'], ['Yabancı telefon kimin?', 'c5_ifade_okan']],
  },
];
