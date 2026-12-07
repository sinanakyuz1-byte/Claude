@echo off
setlocal enabledelayedexpansion
cd /d "%~dp0"
title Philips TV Hizlandirma

if not exist adb.exe (
  echo adb.exe bulunamadi. BENIOKU.md dosyasindaki 2. adimi yapin:
  echo platform-tools klasorundeki dosyalari bu klasore kopyalayin.
  pause & exit /b 1
)

set /p TVIP=TV'nin IP adresini yazin (ornek 192.168.1.35): 
set DEV=%TVIP%:5555

adb connect %DEV%
echo.
echo TV ekraninda "USB hata ayiklamaya izin verilsin mi?" sorusu cikarsa
echo "Bu bilgisayara her zaman izin ver" isaretleyip IZIN VER'e basin.
pause

for /f %%S in ('adb -s %DEV% get-state 2^>nul') do set STATE=%%S
if not "!STATE!"=="device" (
  echo TV'ye baglanilamadi. IP adresini ve USB hata ayiklamanin acik oldugunu kontrol edin.
  pause & exit /b 1
)

echo.
echo === 1/4 Gereksiz uygulamalar kapatiliyor ===
for /f "usebackq eol=# tokens=1" %%P in ("paketler.txt") do call :kapat %%P

echo.
echo === 2/4 Animasyonlar hizlandiriliyor ===
adb -s %DEV% shell settings put global window_animation_scale 0.5
adb -s %DEV% shell settings put global transition_animation_scale 0.5
adb -s %DEV% shell settings put global animator_duration_scale 0.5
echo   tamam

echo.
echo === 3/4 Uygulama onbellekleri temizleniyor ===
adb -s %DEV% shell pm trim-caches 999G
echo   tamam

echo.
echo === 4/4 Arka plandaki uygulamalar kapatiliyor ===
adb -s %DEV% shell am kill-all
echo   tamam

echo.
echo Bitti. Simdi TV'nin fisini 1 dakika cekip tekrar takin.
echo Geri almak isterseniz geri-al.bat calistirin.
adb disconnect %DEV% >nul
pause
exit /b 0

:kapat
adb -s %DEV% shell pm list packages %1 | findstr /x /c:"package:%1" >nul
if errorlevel 1 (echo   [yok, atlandi] %1 & goto :eof)
adb -s %DEV% shell pm disable-user --user 0 %1 >nul 2>&1
if errorlevel 1 (echo   [HATA]        %1) else (echo   [kapatildi]   %1)
goto :eof
