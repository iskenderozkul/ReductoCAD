@echo off
setlocal
cd /d "%~dp0"
echo ========================================================================
echo   ReductoCAD — Yerel Web Sunucusu Baslatiliyor...
echo   Adres: http://127.0.0.1:8765/docs/index.html
echo   Kapatmak icin bu pencereyi kapatin veya Ctrl+C tusuna basin.
echo ========================================================================

where python >nul 2>nul
if %errorlevel%==0 (
  start "" http://127.0.0.1:8765/docs/index.html
  python -m http.server 8765 --bind 127.0.0.1
  goto :eof
)

where py >nul 2>nul
if %errorlevel%==0 (
  start "" http://127.0.0.1:8765/docs/index.html
  py -3 -m http.server 8765 --bind 127.0.0.1
  goto :eof
)

where npx >nul 2>nul
if %errorlevel%==0 (
  start "" http://127.0.0.1:8765/docs/index.html
  npx --yes serve -l 8765 .
  goto :eof
)

echo HATA: Python veya Node.js (npx) bulunamadi. Lutfen Python 3 kurup tekrar deneyin.
pause
