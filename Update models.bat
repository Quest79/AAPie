@echo off
rem Forces an immediate refresh of model scores and newly released models from Artificial Analysis & Vals AI.
node "%~dp0update-models.js" %*
echo.
pause
