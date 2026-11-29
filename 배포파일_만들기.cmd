@echo off
setlocal
set "SEASON_RELEASE_SCRIPT=%~dp0tools\make-release.ps1"
if not exist "%SEASON_RELEASE_SCRIPT%" (
    echo tools\make-release.ps1 not found.
    pause
    exit /b 1
)
"%SystemRoot%\System32\WindowsPowerShell\v1.0\powershell.exe" -NoProfile -STA -ExecutionPolicy Bypass -File "%SEASON_RELEASE_SCRIPT%" %*
set "SEASON_RELEASE_STATUS=%ERRORLEVEL%"
echo(
pause
exit /b %SEASON_RELEASE_STATUS%
