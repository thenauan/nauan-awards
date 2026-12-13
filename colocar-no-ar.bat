@echo off
chcp 65001 >nul
title Colocar a premiacao no ar
cd /d "%~dp0"
rem Cria e configura o banco no Supabase e, se quiser, publica o site no GitHub Pages. Pode rodar de novo: nao apaga nada.
where node >nul 2>nul || (echo. & echo  Falta o Node.js: baixe em https://nodejs.org ^(versao LTS^), instale e rode de novo. & echo. & pause & exit /b 1)
node scripts\colocar-no-ar.mjs
echo.
pause
