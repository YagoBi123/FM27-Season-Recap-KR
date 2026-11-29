@echo off
setlocal
set "SEASON_AI_SCRIPT=%~dp0SeasonRecapAI\ai-setup.ps1"
if not exist "%SEASON_AI_SCRIPT%" set "SEASON_AI_SCRIPT=%~dp0ai-setup.ps1"
if not exist "%SEASON_AI_SCRIPT%" (
    echo Extract all files from the ZIP before opening the AI helper.
    pause
    exit /b 1
)
"%SystemRoot%\System32\WindowsPowerShell\v1.0\powershell.exe" -NoProfile -STA -ExecutionPolicy Bypass -File "%SEASON_AI_SCRIPT%"
set "SEASON_AI_STATUS=%ERRORLEVEL%"
echo(
pause
exit /b %SEASON_AI_STATUS%
