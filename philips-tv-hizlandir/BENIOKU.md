# Philips Android TV Hızlandırma

Bilgisayardan, Wi‑Fi üzerinden TV'ye bağlanıp şunları yapar:

1. Ana ekranı yavaşlatan öneri/reklam servislerini ve kullanılmayan önceden yüklü uygulamaları **kapatır** (silmez).
2. Menü animasyonlarını hızlandırır (0,5x).
3. Tüm uygulama önbelleklerini temizler.
4. Arka planda çalışan uygulamaları durdurur.

Hiçbir şey silinmez, Philips'in kendi sistem uygulamalarına dokunulmaz. `geri-al` ile her şey eski haline döner.

## Kurulum (bir kerelik)

**1. TV'de geliştirici modu ve USB hata ayıklamayı açın**
- Ayarlar → (Android Ayarları →) Hakkında → **Derleme** satırına 7 kez tıklayın.
- Geri gelin → **Geliştirici seçenekleri** → **USB hata ayıklama: Açık**.
- Ayarlar → Ağ → Ağ ayarlarını görüntüle kısmından TV'nin **IP adresini** not alın (ör. 192.168.1.35).

**2. Bilgisayara ADB indirin**
- Google'ın resmi "SDK Platform-Tools" paketini indirin: https://developer.android.com/tools/releases/platform-tools
- Zip'i açın; içindeki **tüm dosyaları** bu klasöre (`hizlandir.bat` ile yan yana) kopyalayın.

Bilgisayar ile TV aynı modeme bağlı olmalı.

## Çalıştırma

- **Windows:** `hizlandir.bat` dosyasına çift tıklayın, IP adresini yazın.
- **Mac/Linux:** `./hizlandir.sh 192.168.1.35`

İlk bağlantıda TV ekranında *"USB hata ayıklamaya izin verilsin mi?"* sorusu çıkar → **İzin ver**.
İşlem bitince TV'nin fişini 1 dakika çekip tekrar takın.

## Kişiselleştirme

`paketler.txt` dosyasında kapatılacak uygulamalar listelidir. Kullandığınız bir uygulama varsa
(ör. YouTube Music, Rakuten, Prime Video) satırın başına `#` koyun. Script onu atlar.

## Geri alma

`geri-al.bat` (Windows) veya `./geri-al.sh IP` (Mac/Linux): listedeki her şeyi geri açar ve animasyonları normale döndürür.
Alternatif olarak fabrika ayarlarına sıfırlama da her şeyi geri getirir.

## Bitince yapılması önerilenler
- Geliştirici seçenekleri → **Arka plan işlem sınırı → En fazla 2 işlem** (bu ayar elle yapılmalı).
- İşiniz bitince **USB hata ayıklamayı kapatın** (güvenlik için).
