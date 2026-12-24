# Yayla Yolu

Tarayıcıda çalışan 3D sürüş oyunu. Yüklü bir minibüsle üç farklı Karadeniz dağ yolundan yaylaya çıkılır. Açık, yağmurlu ve karlı hava, gündüz ve gece seçilebilir.

**Çalıştırma:** derleme adımı yok. Bu klasörde `npx serve` (ya da herhangi bir statik sunucu) açıp adresi tarayıcıda aç. Yazı tipleri dışında her şey klasörün içinde.

| Kontrol | Klavye | Telefon | Oyun kolu |
|---|---|---|---|
| Direksiyon | ← → / A D | Soldaki topuz | Sol çubuk |
| Gaz / fren ve geri | ↑ ↓ / W S | Gaz, Fren | R2 / L2 |
| Kamera, yola dön, korna, mola | C, R, H, P | Sağ üst düğmeler | |

**Kod:** `js/dunya.js` yollar (`YOLLAR`), arazi, yerleşim ve zeminin tutunması (`yuzeyAl`) · `js/minibus.js` model, motor, vites, lastik, süspansiyon ve yük fiziği · `js/efekt.js` hava ayarları (`HAVALAR`), duman ve çamur parçacıkları, yağış, tekerlek izi, sis, gökyüzü, son işlem · `js/bitki.js` bitki çizimi · `js/koy.js` evler ve direkler · `js/ses.js` sesler · `js/oyun.js` ana döngü. `tools/bake.*` ağaç ve kaya paketini (`assets/doga.json`) üretir.

## Hazır malzemeler ve lisansları

- three.js: MIT (`lib/LICENSE-three.txt`)
- Ağaç ve çalı modelleri, yaprak ve bazı kabuk dokuları, kaya ve çim modelleri, toprak dokusu: [ez-tree](https://www.npmjs.com/package/@dgreenheck/ez-tree), © 2024 Daniel Greenheck, MIT (`assets/LICENSE-ez-tree.txt`)
- Orman tabanı, çim, yosunlu kaya ve tahta taramaları: Poly Haven, CC0 ([aframe-enviropacks](https://www.npmjs.com/package/aframe-enviropacks) paketinden)
- Minibüs, evler, eğrelti otu, yükler ve tüm sesler bu proje için kodla üretildi.
