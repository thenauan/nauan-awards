#!/bin/sh
# Mac: cria o app "Nauan Awards" na área de trabalho e em Aplicativos. Ele abre o painel numa janela própria,
# com o servidor local escondido, e funciona sem internet (só a votação precisa dela).
# O ícone e o nome acompanham os da premiação: mude em Configurações > Identidade e salve.
# Dois cliques neste arquivo (se o Mac não deixar: botão direito > Abrir). Para tirar: sh instalar-app.command remover
cd "$(dirname "$0")"
echo
if ! command -v node >/dev/null 2>&1 && ! command -v python3 >/dev/null 2>&1; then
  echo "  ERRO: instale o Node.js (nodejs.org) ou o Python 3 (python.org) e rode de novo."; echo; exit 1
fi
if [ "$1" = remover ]; then sh scripts/atalho.sh --remover; exit 0; fi
sh scripts/atalho.sh || { echo "  Não deu para criar o app."; exit 1; }
echo
echo "  Pronto. Abra pelo app na área de trabalho ou em Aplicativos (ou pelo Launchpad)."
echo "  O app abre em http://localhost:5501/admin.html, numa janela própria."
echo "  Na primeira vez, abra com internet: o painel guarda uma cópia dos dados para usar offline."
command -v node >/dev/null 2>&1 || echo "  Aviso: sem o Node.js, o ícone do app não acompanha o da premiação (o resto funciona)."
echo
