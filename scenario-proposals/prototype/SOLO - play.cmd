@echo off
cd /d "%~dp0"
start "train server" /min node serve.mjs
timeout /t 2 /nobreak >nul
start "" "http://localhost:4720/?solo"
