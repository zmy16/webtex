#!/bin/sh
cd "$(dirname "$0")" || exit 1
. ./webtex-env.sh

if ! node_ok || ! command -v latexmk >/dev/null 2>&1 || [ ! -d node_modules/express ]; then
  echo "Pemasangan awal diperlukan. Menjalankan setup.sh..."
  echo ""
  sh ./setup.sh auto || exit 1
  . ./webtex-env.sh
fi

URL="http://127.0.0.1:${PORT:-3000}"
(
  sleep 2
  if command -v open >/dev/null 2>&1; then
    open "$URL"
  elif command -v xdg-open >/dev/null 2>&1; then
    xdg-open "$URL"
  fi
) >/dev/null 2>&1 &

echo "============================================"
echo " WebTex berjalan di $URL"
echo " Tekan Ctrl+C untuk mematikan WebTex."
echo "============================================"
echo ""
exec node server.mjs
