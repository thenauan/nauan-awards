#!/bin/sh
# Mac: creates the "Nauan Awards" app on the desktop and in Applications. It opens the panel in its own window,
# with the local server hidden, and works offline (only voting needs the internet).
# Its icon and name follow your awards': change them in Settings > Identity and save.
# Double-click this file (if the Mac won't open it: right-click > Open). To remove it: sh install-app.command remove
cd "$(dirname "$0")"
echo
if ! command -v node >/dev/null 2>&1 && ! command -v python3 >/dev/null 2>&1; then
  echo "  ERROR: install Node.js (nodejs.org) or Python 3 (python.org) and run this again."; echo; exit 1
fi
if [ "$1" = remove ] || [ "$1" = remover ]; then sh scripts/atalho.sh --remover; exit 0; fi
sh scripts/atalho.sh || { echo "  Could not create the app."; exit 1; }
echo
echo "  Done. Open it from the app on the desktop or in Applications (or from Launchpad)."
echo "  The app opens at http://localhost:5501/admin.html, in its own window."
echo "  The first time, open it with internet: the panel keeps a copy of the data to use offline."
command -v node >/dev/null 2>&1 || echo "  Note: without Node.js, the app's icon doesn't follow your awards' icon (everything else works)."
echo
