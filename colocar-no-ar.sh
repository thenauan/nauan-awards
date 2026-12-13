#!/bin/sh
# Linux: cria e configura o banco no Supabase e, se quiser, publica o site no GitHub Pages.
# No terminal, nesta pasta: sh colocar-no-ar.sh   (pode rodar de novo: não apaga nada)
cd "$(dirname "$0")"
if ! command -v node >/dev/null 2>&1; then
  echo; echo "  Falta o Node.js: instale pelo gerenciador de pacotes (ex.: sudo apt install nodejs) ou em https://nodejs.org e rode de novo."; echo; exit 1
fi
node scripts/colocar-no-ar.mjs
