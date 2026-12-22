@echo off
chcp 65001 >nul
cd /d "%~dp0"
where node >nul 2>nul || (echo Instale o Node.js em https://nodejs.org e abra de novo. & pause & exit /b)
if not exist node_modules call npm install --omit=dev --ignore-scripts
node enviador.mjs
pause
