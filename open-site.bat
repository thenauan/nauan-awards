@echo off
chcp 65001 >nul
title Nauan Awards - site oficial
cd /d "%~dp0"
rem Abre o site oficial (ligado ao Supabase de web\js\config.js).
rem Se o site ja estiver no GitHub Pages, escreva o endereco abaixo (ex.: https://thenauan.github.io/nauan-awards/)
rem e este arquivo abre direto por la, sem precisar de servidor no computador.
set SITE=
if not "%SITE%"=="" (start "" "%SITE%" & exit /b)
set PORT=5501
set URL=http://localhost:%PORT%/index.html
echo.
echo  Nauan Awards - site oficial em %URL%
echo  Painel do admin: http://localhost:%PORT%/admin.html  (ou Ctrl + Alt + A no site)
echo  Feche esta janela para parar.
echo.
where node >nul 2>nul && (start "" "%URL%" & node "scripts\serve.mjs" %PORT% & goto fim)
where python >nul 2>nul && (start "" "%URL%" & python -m http.server %PORT% --bind 127.0.0.1 --directory web & goto fim)
where py >nul 2>nul && (start "" "%URL%" & py -m http.server %PORT% --bind 127.0.0.1 --directory web & goto fim)
echo  ERRO: instale o Node.js (nodejs.org) ou o Python (python.org) e rode de novo.
:fim
pause
