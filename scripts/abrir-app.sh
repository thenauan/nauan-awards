#!/bin/sh
# Abre o app no Mac e no Linux (o atalho criado pelo instalar-app): liga o servidor local escondido, se ainda
# não estiver ligado, e abre o painel numa janela própria, sem barra de endereço. Funciona sem internet
# (só a votação precisa dela). É o mesmo que o abrir-app.vbs faz no Windows.
ROOT=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)
PORT=5501
URL="http://localhost:$PORT/admin.html"
LOG="$ROOT/app/servidor.log"
mkdir -p "$ROOT/app"

ligado() {
  if command -v curl >/dev/null 2>&1; then curl -fs -o /dev/null --max-time 1 "http://127.0.0.1:$PORT/manifest.webmanifest"
  elif command -v node >/dev/null 2>&1; then node -e "fetch('http://127.0.0.1:$PORT/manifest.webmanifest').then(r=>process.exit(r.ok?0:1),()=>process.exit(1))"
  else python3 -c "import urllib.request,sys;urllib.request.urlopen('http://127.0.0.1:$PORT/manifest.webmanifest',timeout=1)" >/dev/null 2>&1; fi
}
aviso() {
  if [ "$(uname)" = Darwin ]; then osascript -e "display alert \"Nauan Awards\" message \"$1\"" >/dev/null 2>&1
  elif command -v zenity >/dev/null 2>&1; then zenity --warning --title="Nauan Awards" --text="$1" 2>/dev/null
  elif command -v notify-send >/dev/null 2>&1; then notify-send "Nauan Awards" "$1"
  else echo "$1"; fi
}

if ! ligado; then
  # o servidor: Node.js ou, sem ele, Python 3
  if command -v node >/dev/null 2>&1; then (cd "$ROOT" && nohup node scripts/serve.mjs "$PORT" --app >"$LOG" 2>&1 &)
  elif command -v python3 >/dev/null 2>&1; then (cd "$ROOT/web" && nohup python3 -m http.server "$PORT" --bind 127.0.0.1 >"$LOG" 2>&1 &)
  else aviso "Para abrir o app, instale o Node.js (nodejs.org) ou o Python 3 (python.org) e abra de novo."; exit 1; fi
  i=0; while [ $i -lt 20 ] && ! ligado; do sleep 0.25; i=$((i + 1)); done
fi

# janela própria: o Chrome, o Edge, o Chromium ou o Brave com --app; sem nenhum deles, o navegador padrão
if [ "$(uname)" = Darwin ]; then
  for b in "Google Chrome" "Microsoft Edge" "Chromium" "Brave Browser"; do
    if [ -d "/Applications/$b.app" ] || [ -d "$HOME/Applications/$b.app" ]; then open -na "$b" --args --app="$URL"; exit 0; fi
  done
  open "$URL"
else
  for b in google-chrome google-chrome-stable chromium chromium-browser microsoft-edge microsoft-edge-stable brave-browser; do
    if command -v "$b" >/dev/null 2>&1; then nohup "$b" --app="$URL" >/dev/null 2>&1 & exit 0; fi
  done
  xdg-open "$URL" >/dev/null 2>&1 &
fi
