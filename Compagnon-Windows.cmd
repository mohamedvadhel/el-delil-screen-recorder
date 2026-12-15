@echo off
setlocal
cd /d "%~dp0"
title Studio Tableau - Compagnon
if exist "runtime\node.exe" (
  "runtime\node.exe" scripts\mobile.mjs
  goto end
)
where node >nul 2>nul
if errorlevel 1 (
  echo Installe Node.js 22 ou 24 LTS depuis https://nodejs.org puis relance ce fichier.
  goto end
)
if not exist "node_modules\ws\package.json" (
  call npm ci --ignore-scripts
  if errorlevel 1 goto end
)
call npm run build
if errorlevel 1 goto end
node scripts\mobile.mjs
:end
pause
