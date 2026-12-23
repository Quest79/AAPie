@echo off
rem Auto-updates model data if older than 6 hours (skips cleanly if offline or Node is missing),
rem then opens the chart. With Node, a small local server runs minimised so the
rem "Update data" button works; close that window to stop it.
where node >nul 2>&1 || goto nonode
node "%~dp0update-models.js" --auto --quiet
start "AAPie server" /min node "%~dp0server.js" --open
exit /b
:nonode
start "" "%~dp0index.html"
