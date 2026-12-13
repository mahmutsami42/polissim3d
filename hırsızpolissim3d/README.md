# Mahalle Polisi: Kayıp İzler

Türkçe, tek oyunculu, 3B (Three.js / WebGL) polis soruşturma oyunu. Tamamen statik çalışır; sunucu, hesap veya dış varlık gerekmez.

## Çalıştırma
- Geliştirme: `npm install` → `npm run dev`
- Yayın: `npm run build` → `dist/index.html` tek dosyadır; herhangi bir statik sunucuya (veya doğrudan dosyadan) konabilir.
- Gerekli dış kütüphane: yalnızca `three` (MIT), derlemeye gömülür. Ses/görsel dosyası yoktur; her şey kodla üretilir.
- İlerleme ve ayarlar yalnızca tarayıcının localStorage'ında tutulur (oyuncu/partner adları cihazdan çıkmaz).

## Kontroller (Ayarlar → Tuşlar'dan değiştirilebilir)
WASD yürü/sür • Shift koş • Boşluk zıpla/el freni • E etkileşim, araca bin/in • F siren • G çakar • C araç kamerası • V 1./3. kişi • M harita • Tab vaka dosyası + delil panosu • H partnerden ipucu • Esc duraklat.

## Sınırlamalar (dürüst liste)
- Görsel stil "gerçekçi" değil, stilize low-poly + prosedürel dokulardır; yansımalar/parlama yalnızca HIGH/MAX'te.
- CCTV kayıtları, olay yerinin 3B yeniden oynatımı değil; sahneye özel 2B şematik kamera yeniden canlandırmasıdır (zoom/ayrıntı paneli, zaman çizelgesi ve not ekleme çalışır).
- Karakter animasyonları basit iskelet tabanlıdır (yürüme, koşma, oturma, konuşma, işaret etme, inceleme); araca bin-in için kapı animasyonu vardır ama karakter geçiş animasyonu yoktur.
- Sesler prosedürel sentezdir (motor, siren, adım, telsiz, ortam, müzik); gerçek konuşma yoktur (isteğe bağlı tarayıcı TTS).
- Şüpheli evinin içi gezilemez; gözaltı sahnesi kapıda geçer. Hava durumu yok (akşam/gündüz seçeneği var).
- Trafik şerit takibi yapar, siren açıkken yol verir; kavşaklarda trafik ışığı mantığı yoktur.
- Bu ortamda yalnızca yazılım (SwiftShader) WebGL ile test edildi; gerçek donanımda FPS farklı olacaktır. MAX zayıf bilgisayarlarda yavaş olabilir (uyarı verilir).
