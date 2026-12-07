@echo off
setlocal enabledelayedexpansion
cd /d "%~dp0"
if not exist adb.exe ( echo adb.exe bulunamadi. & pause & exit /b 1 )
set /p TVIP=TV'nin IP adresini yazin: 
set DEV=%TVIP%:5555
adb connect %DEV%
pause

echo Uygulamalar geri aciliyor...
for /f "usebackq tokens=1,2" %%A in ("paketler.txt") do (
  set L=%%A
  set L=!L:#=!
  if "!L!"=="" set L=%%B
  if not "!L!"=="" call :ac !L!
)
adb -s %DEV% shell settings put global window_animation_scale 1
adb -s %DEV% shell settings put global transition_animation_scale 1
adb -s %DEV% shell settings put global animator_duration_scale 1
echo Bitti, her sey eski haline dondu. TV'yi yeniden baslatin.
adb disconnect %DEV% >nul
pause
exit /b 0

:ac
adb -s %DEV% shell pm enable %1 >nul 2>&1 && echo   [acildi] %1
goto :eof
