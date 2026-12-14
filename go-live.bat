@echo off
chcp 65001 >nul
title Put your awards online
cd /d "%~dp0"
rem Creates and sets up the Supabase database and, if you want, publishes the site on GitHub Pages. Safe to run again: it deletes nothing.
where node >nul 2>nul || (echo. & echo  Node.js is missing: download it from https://nodejs.org ^(LTS version^), install it and run this again. & echo. & pause & exit /b 1)
node scripts\go-live.mjs
echo.
pause
