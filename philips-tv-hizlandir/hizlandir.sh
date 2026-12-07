#!/usr/bin/env bash
# Mac / Linux icin. Kullanim: ./hizlandir.sh 192.168.1.35
set -u
cd "$(dirname "$0")"
ADB=adb; [ -x ./adb ] && ADB=./adb
command -v "$ADB" >/dev/null || { echo "adb bulunamadi (BENIOKU.md 2. adim)"; exit 1; }
IP="${1:-}"; [ -z "$IP" ] && read -rp "TV'nin IP adresi: " IP
DEV="$IP:5555"

"$ADB" connect "$DEV"
read -rp "TV'deki izin sorusuna IZIN VER deyip Enter'a basin..."
[ "$("$ADB" -s "$DEV" get-state 2>/dev/null)" = device ] || { echo "Baglanilamadi."; exit 1; }
sh() { "$ADB" -s "$DEV" shell "$@"; }

echo "=== 1/4 Gereksiz uygulamalar kapatiliyor ==="
INSTALLED=$(sh pm list packages | tr -d '\r')
grep -v '^\s*#' paketler.txt | awk 'NF{print $1}' | while read -r P; do
  if grep -qx "package:$P" <<<"$INSTALLED"; then
    sh pm disable-user --user 0 "$P" >/dev/null 2>&1 && echo "  [kapatildi]   $P" || echo "  [HATA]        $P"
  else
    echo "  [yok, atlandi] $P"
  fi
done

echo "=== 2/4 Animasyonlar hizlandiriliyor ==="
for k in window_animation_scale transition_animation_scale animator_duration_scale; do
  sh settings put global "$k" 0.5
done
echo "=== 3/4 Onbellekler temizleniyor ==="; sh pm trim-caches 999G
echo "=== 4/4 Arka plan uygulamalari kapatiliyor ==="; sh am kill-all
"$ADB" disconnect "$DEV" >/dev/null
echo "Bitti. TV'nin fisini 1 dakika cekip tekrar takin. Geri almak icin: ./geri-al.sh $IP"
