#!/bin/sh
cd "$(dirname "$0")" || exit 1
. ./webtex-env.sh

OS=$(uname -s)
ARCH=$(uname -m)

say() { printf '%s\n' "$*"; }

fail() {
  say ""
  say "[X] $*"
  say "Setup belum selesai. Baca pesan di atas, lalu jalankan lagi: sh setup.sh"
  exit 1
}

say "=============================================="
say " Setup WebTex"
say "=============================================="
say ""

say "[1/3] Memeriksa Node.js..."
if ! node_ok; then
  case "$OS" in
    Linux) PLATFORM=linux ;;
    Darwin) PLATFORM=darwin ;;
    *) fail "Sistem $OS belum didukung. WebTex berjalan di Windows, macOS, dan Linux." ;;
  esac
  case "$ARCH" in
    x86_64 | amd64) CPU=x64 ;;
    arm64 | aarch64) CPU=arm64 ;;
    *) fail "Arsitektur $ARCH belum didukung." ;;
  esac
  command -v curl >/dev/null 2>&1 || fail "curl belum ada. Install curl dulu (misalnya: sudo apt install curl)."
  say "    Node.js belum ada atau terlalu lama. Mendownload versi terbaru, mohon tunggu..."
  BASE="https://nodejs.org/dist/latest-v22.x"
  FILE=$(curl -fsSL "$BASE/SHASUMS256.txt" | grep -o "node-v[0-9.]*-$PLATFORM-$CPU\.tar\.gz" | head -n 1)
  [ -n "$FILE" ] || fail "Gagal membaca daftar Node.js. Periksa koneksi internet."
  rm -rf "$WEBTEX_HOME/node"
  mkdir -p "$WEBTEX_HOME/node" || fail "Tidak bisa membuat folder $WEBTEX_HOME."
  curl -fsSL "$BASE/$FILE" | tar -xz -C "$WEBTEX_HOME/node" --strip-components=1 || fail "Gagal menginstall Node.js."
  add_paths
  node_ok || fail "Node.js belum terinstall. Install manual dari https://nodejs.org (pilih LTS), lalu jalankan lagi."
fi
say "    OK"
say ""

say "[2/3] Memeriksa LaTeX (TinyTeX)..."
if ! command -v tlmgr >/dev/null 2>&1; then
  command -v curl >/dev/null 2>&1 || fail "curl belum ada. Install curl dulu."
  command -v perl >/dev/null 2>&1 || fail "perl belum ada. Install perl dulu (misalnya: sudo apt install perl)."
  say "    TinyTeX belum ada. Mendownload dan menginstall, sekitar 5-10 menit..."
  mkdir -p "$WEBTEX_HOME/dl"
  curl -fsSL "https://yihui.org/tinytex/install-bin-unix.sh" | sh -s -- "$WEBTEX_HOME/dl" --no-path || fail "Gagal menginstall TinyTeX. Periksa koneksi internet."
  rm -rf "$WEBTEX_HOME/dl"
  add_paths
  command -v tlmgr >/dev/null 2>&1 || fail "TinyTeX belum terinstall. Jalankan lagi."
  tlmgr update --self >/dev/null 2>&1
fi

NEED=""
command -v latexmk >/dev/null 2>&1 || NEED=1
for FILE_NAME in IEEEtran.cls cite.sty algorithmic.sty iftex.sty fontspec.sty elsarticle.cls llncs.cls acmart.cls mathpazo.sty titlesec.sty pcrr8t.tfm; do
  kpsewhich "$FILE_NAME" >/dev/null 2>&1 || NEED=1
done
if [ -n "$NEED" ]; then
  say "    Menginstall package LaTeX yang dibutuhkan..."
  tlmgr install ieeetran courier cite algorithms iftex latexmk fontspec xcolor amsmath amsfonts xetex acmart elsarticle llncs caption enumitem fancyhdr footmisc fp hyphenat lastpage lineno microtype multirow pgf setspace soul tabto-ltx titlesec totcount newfloat aliascnt xstring totpages everyshi environ trimspaces grffile hyperxmp ifmtarg oberdiek ncctools cmap comment preprint figureversions fontaxes kastrup libertine mweights newtx upquote colortbl palatino fpl mathpazo || fail "Gagal menginstall package LaTeX. Periksa koneksi internet."
fi
say "    OK"
say ""

say "[3/3] Memeriksa komponen WebTex..."
if [ ! -d node_modules/express ]; then
  npm install --omit=dev --no-audit --no-fund || fail "Gagal menginstall komponen WebTex. Periksa koneksi internet."
fi
say "    OK"
say ""
say "Selesai. Jalankan: sh start.sh"
exit 0
