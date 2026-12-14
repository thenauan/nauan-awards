@echo off
chcp 65001 >nul
cd /d "%~dp0"
title Nauan Awards - gerar banco de filmes
where node >nul 2>nul || (echo Instale o Node.js em https://nodejs.org e rode de novo. & pause & exit /b 1)
if not exist node_modules\pdfjs-dist (
  echo Instalando o leitor de PDF, so na primeira vez...
  call npm install --no-audit --no-fund
)
node scripts\build-db.mjs %*
echo.
pause
