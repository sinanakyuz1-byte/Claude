#!/usr/bin/env bash
set -u
cd "$(dirname "$0")"
ADB=adb; [ -x ./adb ] && ADB=./adb
IP="${1:-}"; [ -z "$IP" ] && read -rp "TV'nin IP adresi: " IP
DEV="$IP:5555"
"$ADB" connect "$DEV"; read -rp "Izin verip Enter'a basin..."
sed 's/^\s*#\s*//' paketler.txt | awk 'NF==1 && $1 ~ /^[a-z]+\.[a-z0-9_.]+$/ {print $1}' | while read -r P; do
  "$ADB" -s "$DEV" shell pm enable "$P" >/dev/null 2>&1 && echo "  [acildi] $P"
done
for k in window_animation_scale transition_animation_scale animator_duration_scale; do
  "$ADB" -s "$DEV" shell settings put global "$k" 1
done
"$ADB" disconnect "$DEV" >/dev/null
echo "Her sey eski haline dondu. TV'yi yeniden baslatin."
