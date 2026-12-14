@echo off
chcp 65001 >nul
cd /d "%~dp0"
title Nauan Awards - vozes da apresentacao
node scripts\vozes.mjs
pause
