@echo off
setlocal
set "SEASON_SETUP_SCRIPT=%~dp0SeasonRecapAI\install.ps1"
if not exist "%SEASON_SETUP_SCRIPT%" set "SEASON_SETUP_SCRIPT=%~dp0install.ps1"
if not exist "%SEASON_SETUP_SCRIPT%" goto :notfound
"%SystemRoot%\System32\WindowsPowerShell\v1.0\powershell.exe" -NoProfile -STA -ExecutionPolicy Bypass -File "%SEASON_SETUP_SCRIPT%" %*
set "SEASON_SETUP_STATUS=%ERRORLEVEL%"
echo(
pause
exit /b %SEASON_SETUP_STATUS%

:notfound
chcp 65001 >nul
echo.
echo [설치 파일을 찾지 못했어요]
echo ZIP 파일을 마우스 오른쪽 버튼으로 눌러 "모두 압축 풀기"를 한 뒤,
echo 압축을 푼 폴더 안의 이 파일을 다시 실행해 주세요.
echo ZIP 안에서 바로 실행하면 설치가 되지 않아요.
echo.
echo Extract all files from the ZIP before opening the installer.
pause
exit /b 1
