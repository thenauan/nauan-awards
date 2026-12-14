#!/bin/sh
# Mac: creates and sets up the Supabase database and, if you want, publishes the site on GitHub Pages.
# Double-click this file (if the Mac won't open it: right-click > Open). Safe to run again: it deletes nothing.
cd "$(dirname "$0")"
if ! command -v node >/dev/null 2>&1; then
  echo; echo "  Node.js is missing: download it from https://nodejs.org (LTS version), install it and run this again."; echo; exit 1
fi
node scripts/go-live.mjs
