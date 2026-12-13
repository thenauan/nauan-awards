#!/bin/sh
# Mac: cria e configura o banco no Supabase e, se quiser, publica o site no GitHub Pages.
# Dois cliques neste arquivo (se o Mac não deixar: botão direito > Abrir). Pode rodar de novo: não apaga nada.
cd "$(dirname "$0")"
if ! command -v node >/dev/null 2>&1; then
  echo; echo "  Falta o Node.js: baixe em https://nodejs.org (versão LTS), instale e rode de novo."; echo; exit 1
fi
node scripts/colocar-no-ar.mjs
