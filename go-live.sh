#!/bin/sh
# Linux: creates and sets up the Supabase database and, if you want, publishes the site on GitHub Pages.
# In a terminal, in this folder: sh go-live.sh   (safe to run again: it deletes nothing)
cd "$(dirname "$0")"
if ! command -v node >/dev/null 2>&1; then
  echo; echo "  Node.js is missing: install it with your package manager (e.g. sudo apt install nodejs) or from https://nodejs.org and run this again."; echo; exit 1
fi
node scripts/go-live.mjs
