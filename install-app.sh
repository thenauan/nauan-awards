#!/bin/sh
# Linux: creates the app shortcut on the desktop and in the applications list. It opens the panel in its own window,
# with the local server hidden, and works offline (only voting needs the internet).
# Its icon and name follow your awards': change them in Settings > Identity and save.
# In a terminal, in this folder: sh install-app.sh      To remove it: sh install-app.sh remove
cd "$(dirname "$0")"
echo
if ! command -v node >/dev/null 2>&1 && ! command -v python3 >/dev/null 2>&1; then
  echo "  ERROR: install Node.js (nodejs.org) or Python 3 and run this again."; echo; exit 1
fi
if [ "$1" = remove ] || [ "$1" = remover ]; then sh scripts/atalho.sh --remover; exit 0; fi
sh scripts/atalho.sh || { echo "  Could not create the shortcut."; exit 1; }
echo
echo "  Done. Open it from the shortcut on the desktop or from the applications list."
echo "  (If the desktop asks, right-click the shortcut > Allow Launching.)"
echo "  The app opens at http://localhost:5501/admin.html, in its own window."
echo "  The first time, open it with internet: the panel keeps a copy of the data to use offline."
command -v node >/dev/null 2>&1 || echo "  Note: without Node.js, the shortcut's icon doesn't follow your awards' icon (everything else works)."
echo
