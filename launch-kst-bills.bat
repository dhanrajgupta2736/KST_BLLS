@echo off
title KST Bills - Kalasurbhi Textile
cd /d "%~dp0"
echo Starting TSC TE244 Local Print Bridge and KST Bills App...
start "KST Print Bridge" /min cmd /c "node server\printBridge.mjs"
start "KST Web App" /min cmd /c "npm run preview -- --port 5173 --host"
timeout /t 2 /nobreak >nul
if exist "C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe" (
  start "" "C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe" --app="http://localhost:5173" --user-data-dir="%~dp0.kst-app-profile"
) else (
  start "" "http://localhost:5173"
)
