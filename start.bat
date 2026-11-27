@echo off
setlocal
title WebTex
cd /d "%~dp0"

set "PATH=%ProgramFiles%\nodejs;%APPDATA%\TinyTeX\bin\windows;%PATH%"

set "READY=1"
where node >nul 2>nul
if errorlevel 1 set "READY="
where latexmk >nul 2>nul
if errorlevel 1 set "READY="
if not exist "node_modules\express" set "READY="

if not defined READY (
  echo Pemasangan awal diperlukan. Menjalankan setup.bat...
  echo.
  call setup.bat auto
  if errorlevel 1 (
    pause
    exit /b 1
  )
  set "PATH=%ProgramFiles%\nodejs;%APPDATA%\TinyTeX\bin\windows;%PATH%"
)

start "" /b cmd /c "ping -n 3 127.0.0.1 >nul & start http://127.0.0.1:3000"
echo ============================================
echo  WebTex berjalan di http://127.0.0.1:3000
echo  Tutup jendela ini untuk mematikan WebTex.
echo ============================================
echo.
node server.mjs

echo.
echo WebTex berhenti.
pause
