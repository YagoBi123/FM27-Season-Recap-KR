; Yagobi + FM27 시즌 결산 설치 프로그램 (Inno Setup 6)
; GitHub Actions(.github/workflows/setup.yml)가 릴리스마다 자동으로 만듭니다.
; 직접 만들 때: Yagobi를 out\yagobi에 빌드하고 Korean.isl을 이 폴더에 둔 뒤
;   ISCC.exe /DAppVersion=4.7.0 Yagobi-Setup.iss

#ifndef AppVersion
  #define AppVersion "0.0.0"
#endif

[Setup]
AppId={{8F1C2A6E-5B7D-4E3A-9C21-7A0D4B6E9F13}
AppName=Yagobi · FM27 시즌 결산
AppVersion={#AppVersion}
AppVerName=Yagobi · FM27 시즌 결산 {#AppVersion}
AppPublisher=MOTTA
AppPublisherURL=https://github.com/YagoBi123/FM27-Season-Recap-KR
AppSupportURL=https://github.com/YagoBi123/FM27-Season-Recap-KR/issues
AppUpdatesURL=https://github.com/YagoBi123/FM27-Season-Recap-KR/releases
DefaultDirName={localappdata}\Programs\Yagobi
DisableDirPage=yes
DefaultGroupName=Yagobi
DisableProgramGroupPage=yes
PrivilegesRequired=lowest
ArchitecturesAllowed=x64compatible
ArchitecturesInstallIn64BitMode=x64compatible
MinVersion=10.0
WizardStyle=modern
WizardImageFile=wizard.bmp
WizardSmallImageFile=wizard-small.bmp
SetupIconFile=Yagobi.ico
UninstallDisplayIcon={app}\Yagobi.exe
UninstallDisplayName=Yagobi · FM27 시즌 결산
OutputDir=Output
OutputBaseFilename=FM27-SeasonRecap-Setup-v{#AppVersion}
Compression=lzma2/max
SolidCompression=yes
CloseApplications=yes
RestartApplications=no

[Languages]
Name: "korean"; MessagesFile: "Korean.isl"

[Messages]
WelcomeLabel2=FM27 실시간 대시보드 Yagobi와 시즌 결산 모드를 설치합니다.%n%n• Yagobi: 순위 예측·스쿼드·기록·이적을 게임과 함께 실시간으로%n• 시즌 결산: 게임 안(Ctrl+F6)과 브라우저 리포트%n%n설치 중에 FM27이 켜져 있으면 종료할 때까지 기다립니다.
SelectComponentsLabel2=사용할 판을 고르세요. 나중에 이 설치 프로그램을 다시 실행해 바꿀 수 있습니다.

[Types]
Name: "custom"; Description: "판 선택"; Flags: iscustom

[Components]
Name: "basic"; Description: "기본판 — AI 기능 없음 (추천)"; Types: custom; Flags: exclusive
Name: "ai"; Description: "AI판 — 내 AI로 팬 반응·인터뷰·칼럼 쓰기 (기본판 기능 포함)"; Types: custom; Flags: exclusive

[InstallDelete]
Type: files; Name: "{autodesktop}\MOTTA Live.lnk"

[Files]
Source: "out\yagobi\*"; DestDir: "{app}"; Flags: ignoreversion recursesubdirs createallsubdirs
Source: "..\basic\*"; DestDir: "{app}\package\basic"; Excludes: "bin,obj,*.orig"; Components: basic; Flags: ignoreversion recursesubdirs createallsubdirs
Source: "..\ai\*"; DestDir: "{app}\package\ai"; Excludes: "bin,obj,*.orig"; Components: ai; Flags: ignoreversion recursesubdirs createallsubdirs

[Icons]
Name: "{autodesktop}\Yagobi"; Filename: "{app}\Yagobi.exe"; Comment: "FM27 실시간 대시보드"
Name: "{autoprograms}\Yagobi\Yagobi"; Filename: "{app}\Yagobi.exe"; Comment: "FM27 실시간 대시보드"
Name: "{autoprograms}\Yagobi\시작하기 (기본판)"; Filename: "{app}\package\basic\시작하기.txt"; Components: basic
Name: "{autoprograms}\Yagobi\시작하기 (AI판)"; Filename: "{app}\package\ai\시작하기.txt"; Components: ai
Name: "{autoprograms}\Yagobi\AI 연결 도우미"; Filename: "{app}\package\ai\AI_연결_도우미.cmd"; Components: ai
Name: "{autoprograms}\Yagobi\Yagobi 제거"; Filename: "{uninstallexe}"

[Run]
; The mod is built for this PC's game files, in a window that shows each step (and waits for FM27 to close).
Filename: "{cmd}"; Parameters: "/c """"{app}\package\basic\Install_FM27.cmd"" -FromSetup"""; WorkingDir: "{app}\package\basic"; StatusMsg: "FM27에 시즌 결산 모드를 설치하는 중입니다. 열린 설치 창의 안내를 따라 주세요."; Components: basic; Flags: waituntilterminated
Filename: "{cmd}"; Parameters: "/c """"{app}\package\ai\Install_FM27_AI.cmd"" -FromSetup"""; WorkingDir: "{app}\package\ai"; StatusMsg: "FM27에 시즌 결산 모드(AI판)를 설치하는 중입니다. 열린 설치 창의 안내를 따라 주세요."; Components: ai; Flags: waituntilterminated
Filename: "{app}\package\ai\AI_연결_도우미.cmd"; Description: "AI 연결 도우미 열기 (AI판)"; Components: ai; Flags: postinstall shellexec nowait skipifsilent unchecked
Filename: "{app}\Yagobi.exe"; Description: "Yagobi 실행"; Flags: postinstall nowait skipifsilent

[UninstallRun]
; Takes the mod out of the game folder the installer remembered (BepInEx itself stays for other mods).
Filename: "powershell.exe"; Parameters: "-NoProfile -ExecutionPolicy Bypass -Command ""$f = Join-Path $env:LOCALAPPDATA 'SeasonRecapKR\gamedir.txt'; if (Test-Path -LiteralPath $f) {{ $g = (Get-Content -LiteralPath $f -Raw).Trim(); foreach ($n in @('SeasonRecapKR','SeasonRecapAI')) {{ $p = Join-Path $g ('BepInEx\plugins\' + $n); if (Test-Path -LiteralPath $p) {{ Remove-Item -LiteralPath $p -Recurse -Force -ErrorAction SilentlyContinue }} }} }}"""; Flags: runhidden waituntilterminated; RunOnceId: "RemoveSeasonRecapMod"

[UninstallDelete]
Type: filesandordirs; Name: "{localappdata}\Yagobi"
Type: filesandordirs; Name: "{app}\package"
