@echo off
chcp 65001 >nul
title Nauan Awards - instalar o app no computador
cd /d "%~dp0"
rem Cria o atalho do app na area de trabalho e no menu Iniciar. O atalho abre o painel numa janela propria,
rem com o servidor local escondido, e funciona sem internet (so a votacao precisa dela).
rem O icone e o nome do atalho acompanham os da premiacao: mude em Configuracoes > Identidade e salve.
rem Para tirar os atalhos: instalar-app.bat remover
echo.
where node >nul 2>nul || where python >nul 2>nul || where py >nul 2>nul || (echo  ERRO: instale o Node.js ^(nodejs.org^) ou o Python ^(python.org^) e rode de novo. & echo. & pause & exit /b 1)
if /i "%~1"=="remover" (powershell -NoProfile -ExecutionPolicy Bypass -File "scripts\atalho.ps1" -Remover & echo. & pause & exit /b)
powershell -NoProfile -ExecutionPolicy Bypass -File "scripts\atalho.ps1"
if errorlevel 1 (echo  Nao deu para criar o atalho. & pause & exit /b 1)
echo.
echo  Pronto. Abra pelo atalho da area de trabalho ou do menu Iniciar.
echo  O app abre em http://localhost:5501/admin.html, numa janela propria.
echo  Na primeira vez, abra com internet: o painel guarda uma copia dos dados para usar offline.
echo.
where node >nul 2>nul || echo  Aviso: sem o Node.js, o icone do atalho nao acompanha o da premiacao ^(o resto funciona^).
echo.
pause
