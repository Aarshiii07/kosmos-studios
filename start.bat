@echo off
cd /d "%~dp0"
start "" http://127.0.0.1:8742
where py >nul 2>&1
if errorlevel 1 (
 python studio.py
) else (
 py -3 studio.py
)
pause
