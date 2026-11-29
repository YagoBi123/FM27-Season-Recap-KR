@echo off
setlocal
set "SEASON_SETUP_SCRIPT=%~dp0SeasonRecapAI\install.ps1"
if not exist "%SEASON_SETUP_SCRIPT%" set "SEASON_SETUP_SCRIPT=%~dp0install.ps1"
if not exist "%SEASON_SETUP_SCRIPT%" (
    echo Extract all files from the ZIP before opening the installer.
    pause
    exit /b 1
)
"%SystemRoot%\System32\WindowsPowerShell\v1.0\powershell.exe" -NoProfile -STA -ExecutionPolicy Bypass -File "%SEASON_SETUP_SCRIPT%" -Restore
set "SEASON_SETUP_STATUS=%ERRORLEVEL%"
echo(
pause
exit /b %SEASON_SETUP_STATUS%
