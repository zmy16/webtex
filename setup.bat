@echo off
setlocal
title WebTex - Setup
cd /d "%~dp0"

set "TEX_BIN=%APPDATA%\TinyTeX\bin\windows"
set "PATH=%ProgramFiles%\nodejs;%TEX_BIN%;%PATH%"

echo ==============================================
echo  Setup WebTex
echo ==============================================
echo.

echo [1/3] Memeriksa Node.js...
where node >nul 2>nul
if errorlevel 1 (
  echo     Node.js belum ada. Menginstall lewat winget, mohon tunggu...
  winget install --id OpenJS.NodeJS.LTS -e --silent --accept-package-agreements --accept-source-agreements
  set "PATH=%ProgramFiles%\nodejs;%PATH%"
  where node >nul 2>nul
  if errorlevel 1 (
    echo.
    echo [X] Node.js belum terinstall. Install manual dari https://nodejs.org ^(pilih versi LTS^), lalu jalankan setup.bat lagi.
    goto :fail
  )
)
echo     OK
echo.

echo [2/3] Memeriksa LaTeX ^(TinyTeX^)...
if not exist "%TEX_BIN%\tlmgr.bat" (
  echo     TinyTeX belum ada. Mendownload dan menginstall, sekitar 5-10 menit...
  powershell -NoProfile -ExecutionPolicy Bypass -Command "$ProgressPreference='SilentlyContinue'; [Net.ServicePointManager]::SecurityProtocol=[Net.SecurityProtocolType]::Tls12; Invoke-WebRequest https://yihui.org/tinytex/install-bin-windows.bat -OutFile '%TEMP%\install-tinytex.bat'"
  if errorlevel 1 (
    echo [X] Gagal mendownload TinyTeX. Periksa koneksi internet lalu jalankan setup.bat lagi.
    goto :fail
  )
  cmd /c "%TEMP%\install-tinytex.bat"
  if not exist "%TEX_BIN%\tlmgr.bat" (
    echo [X] TinyTeX belum terinstall. Jalankan setup.bat lagi.
    goto :fail
  )
  call "%TEX_BIN%\tlmgr.bat" update --self
)

set "NEED="
where latexmk >nul 2>nul
if errorlevel 1 set "NEED=1"
for %%F in (IEEEtran.cls cite.sty algorithmic.sty iftex.sty fontspec.sty elsarticle.cls llncs.cls acmart.cls mathpazo.sty titlesec.sty pcrr8t.tfm) do (
  kpsewhich %%F >nul 2>nul
  if errorlevel 1 set "NEED=1"
)
if defined NEED (
  echo     Menginstall package LaTeX yang dibutuhkan...
  call "%TEX_BIN%\tlmgr.bat" install ieeetran courier cite algorithms iftex latexmk fontspec xcolor amsmath amsfonts xetex acmart elsarticle llncs caption enumitem fancyhdr footmisc fp hyphenat lastpage lineno microtype multirow pgf setspace soul tabto-ltx titlesec totcount newfloat aliascnt xstring totpages everyshi environ trimspaces grffile hyperxmp ifmtarg oberdiek ncctools cmap comment preprint figureversions fontaxes kastrup libertine mweights newtx upquote colortbl palatino fpl mathpazo
  if errorlevel 1 (
    echo [X] Gagal menginstall package LaTeX. Periksa koneksi internet lalu jalankan setup.bat lagi.
    goto :fail
  )
)
echo     OK
echo.

echo [3/3] Memeriksa komponen WebTex...
if not exist "node_modules\express" (
  call npm install --omit=dev --no-audit --no-fund
  if errorlevel 1 (
    echo [X] Gagal menginstall komponen WebTex. Periksa koneksi internet lalu jalankan setup.bat lagi.
    goto :fail
  )
)
echo     OK
echo.
echo Selesai. Jalankan start.bat untuk membuka WebTex.
if /i not "%~1"=="auto" pause
exit /b 0

:fail
echo.
echo Setup belum selesai. Baca pesan di atas, lalu jalankan setup.bat lagi.
if /i not "%~1"=="auto" pause
exit /b 1
