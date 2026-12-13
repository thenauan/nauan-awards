#!/bin/sh
# Cria (ou refaz) o atalho do app no Mac e no Linux, com o ícone e o nome da premiação. É o que o atalho.ps1 faz
# no Windows. Usado pelo instalar-app.command (Mac), pelo instalar-app.sh (Linux) e pelo servidor local (quando o
# ícone da premiação muda no painel).
#   --nome "Nome da premiação"   --icone caminho/do/icone.png   --remover (apaga os atalhos)
#   --pastas "pasta1:pasta2"     (onde pôr o atalho; o padrão é a área de trabalho e a lista de aplicativos)
set -e
ROOT=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)
DIR="$ROOT/app"; LIST="$DIR/atalhos.txt"; NAMEF="$DIR/nome.txt"; FOLDERF="$DIR/pastas.txt"
NOME=""; ICONE=""; REMOVER=""; PASTAS=""
while [ $# -gt 0 ]; do
  case "$1" in
    --nome) NOME="$2"; shift 2 ;;
    --icone) ICONE="$2"; shift 2 ;;
    --pastas) PASTAS="$2"; shift 2 ;;
    --remover) REMOVER=1; shift ;;
    *) shift ;;
  esac
done
mkdir -p "$DIR"
MAC=""; [ "$(uname)" = Darwin ] && MAC=1

# apaga os atalhos feitos antes (o nome pode ter mudado)
if [ -f "$LIST" ]; then
  while IFS= read -r p; do
    case "$p" in *.app|*.desktop) [ -e "$p" ] && rm -rf -- "$p" ;; esac
  done < "$LIST"
fi
if [ -n "$REMOVER" ]; then rm -f -- "$LIST" "$FOLDERF"; echo "  Atalhos removidos."; exit 0; fi

# a área de trabalho de verdade (no Linux pode ter outro nome, como "Área de Trabalho")
desk="$HOME/Desktop"
if [ -z "$MAC" ] && command -v xdg-user-dir >/dev/null 2>&1; then d=$(xdg-user-dir DESKTOP 2>/dev/null || true); [ -n "$d" ] && desk="$d"; fi
if [ -z "$PASTAS" ] && [ -f "$FOLDERF" ]; then PASTAS=$(cat "$FOLDERF"); fi
if [ -z "$PASTAS" ]; then
  if [ -n "$MAC" ]; then PASTAS="$desk:$HOME/Applications"; else PASTAS="$desk:$HOME/.local/share/applications"; fi
fi
printf '%s' "$PASTAS" > "$FOLDERF"

if [ -z "$NOME" ] && [ -f "$NAMEF" ]; then NOME=$(cat "$NAMEF"); fi
[ -z "$NOME" ] && NOME="Nauan Awards"
NOME=$(printf '%s' "$NOME" | tr -d '<>:"/\\|?*' | sed 's/^ *//;s/ *$//')
printf '%s' "$NOME" > "$NAMEF"
if [ -z "$ICONE" ]; then ICONE=$(ls -t "$DIR"/icone-*.png 2>/dev/null | head -n 1 || true); fi
[ -z "$ICONE" ] && ICONE="$ROOT/assets/icone/icone-com-fundo.png"
chmod +x "$ROOT/scripts/abrir-app.sh" 2>/dev/null || true

: > "$LIST"
OLDIFS=$IFS; IFS=:
for d in $PASTAS; do
  IFS=$OLDIFS
  [ -z "$d" ] && continue
  mkdir -p "$d"
  if [ -n "$MAC" ]; then
    # Mac: um aplicativo de verdade (.app), com o ícone da premiação, que chama o abrir-app.sh
    app="$d/$NOME.app"
    mkdir -p "$app/Contents/MacOS" "$app/Contents/Resources"
    printf '#!/bin/sh\nexec "%s/scripts/abrir-app.sh"\n' "$ROOT" > "$app/Contents/MacOS/abrir"
    chmod +x "$app/Contents/MacOS/abrir"
    sips -s format icns "$ICONE" --out "$app/Contents/Resources/icone.icns" >/dev/null 2>&1 || cp "$ICONE" "$app/Contents/Resources/icone.png"
    cat > "$app/Contents/Info.plist" <<EOF
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
  <key>CFBundleName</key><string>$NOME</string>
  <key>CFBundleDisplayName</key><string>$NOME</string>
  <key>CFBundleIdentifier</key><string>app.nauanawards.painel</string>
  <key>CFBundleExecutable</key><string>abrir</string>
  <key>CFBundleIconFile</key><string>icone</string>
  <key>CFBundlePackageType</key><string>APPL</string>
  <key>CFBundleVersion</key><string>1</string>
  <key>LSUIElement</key><true/>
</dict></plist>
EOF
    touch "$app"
  else
    # Linux: um lançador (.desktop), que aparece na área de trabalho e na lista de aplicativos
    app="$d/$NOME.desktop"
    cat > "$app" <<EOF
[Desktop Entry]
Type=Application
Name=$NOME
Comment=Painel da premiação (funciona sem internet)
Exec="$ROOT/scripts/abrir-app.sh"
Icon=$ICONE
Terminal=false
Categories=Office;AudioVideo;
EOF
    chmod +x "$app"
    command -v gio >/dev/null 2>&1 && gio set "$app" metadata::trusted true 2>/dev/null || true
  fi
  printf '%s\n' "$app" >> "$LIST"
  IFS=:
done
IFS=$OLDIFS
command -v update-desktop-database >/dev/null 2>&1 && update-desktop-database "$HOME/.local/share/applications" 2>/dev/null || true
echo "  Atalho '$NOME' criado na área de trabalho e na lista de aplicativos."
