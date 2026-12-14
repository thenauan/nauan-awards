@echo off
chcp 65001 >nul
title Nauan Awards - install the app on this computer
cd /d "%~dp0"
rem Creates the app shortcut on the desktop and in the Start menu. The shortcut opens the panel in its own window,
rem with the local server hidden, and works offline (only voting needs the internet).
rem The shortcut's icon and name follow your awards': change them in Settings > Identity and save.
rem To remove the shortcuts: install-app.bat remove
echo.
where node >nul 2>nul || where python >nul 2>nul || where py >nul 2>nul || (echo  ERROR: install Node.js ^(nodejs.org^) or Python ^(python.org^) and run this again. & echo. & pause & exit /b 1)
if /i "%~1"=="remove" goto remove
if /i "%~1"=="remover" goto remove
powershell -NoProfile -ExecutionPolicy Bypass -File "scripts\atalho.ps1"
if errorlevel 1 (echo  Could not create the shortcut. & pause & exit /b 1)
echo.
echo  Done. Open it from the shortcut on the desktop or in the Start menu.
echo  The app opens at http://localhost:5501/admin.html, in its own window.
echo  The first time, open it with internet: the panel keeps a copy of the data to use offline.
echo.
where node >nul 2>nul || echo  Note: without Node.js, the shortcut's icon doesn't follow your awards' icon ^(everything else works^).
echo.
pause
exit /b
:remove
powershell -NoProfile -ExecutionPolicy Bypass -File "scripts\atalho.ps1" -Remover
echo.
pause
