# 야고비 FM 패치 점검 (FM27 업데이트가 나온 날 실행)
# 읽기 전용: 게임 폴더와 세이브는 바꾸지 않아요. 결과는 %LOCALAPPDATA%\Yagobi\patchday\ 에 txt로 남아요.
#
# 하는 일
#  1. 지금 FM 빌드(GameAssembly.dll 크기·날짜, Steam 빌드 번호, Unity 버전)와 지난 기록(BepInEx\config\SeasonRecap-compat.json)을 비교
#  2. BepInEx가 새 게임에 맞게 interop DLL을 다시 만들었는지 (안 만들었으면: FM을 메인 메뉴까지 한 번 켜기)
#  3. 모드가 FM을 켤 때 쓴 호환 검사 결과(BepInEx\SeasonReview\compat-report.txt)와 로그의 [호환] 줄, 오류 줄
#  4. (선택 -Source) 모드 소스를 새 interop DLL로 컴파일해 보기: 게임에서 이름이 바뀐 부분이 전부 오류로 나와요
#     (사용자 PC 설치·업데이트도 이 컴파일을 하므로, 여기서 오류가 나면 사용자 업데이트도 실패해요)
#  5. simatch.fmf(Yagobi Stat)가 FM 원본으로 덮어써졌는지
#
# 쓰는 법:  powershell -NoProfile -ExecutionPolicy Bypass -File patchday-check.ps1 [-GameDir <FM27 폴더>] [-Source <ai\SeasonRecapAI 폴더>]
param(
  [string]$GameDir = '',
  [string]$Source = '',
  [switch]$NoPause
)
$ErrorActionPreference = 'Continue'
$out = New-Object System.Collections.Generic.List[string]
function Say([string]$m, [string]$c = 'Gray') { Write-Host $m -ForegroundColor $c; $out.Add($m) }

if (-not $GameDir) {
  foreach ($root in @("${env:ProgramFiles(x86)}\Steam", "$env:ProgramFiles\Steam", 'D:\SteamLibrary', 'E:\SteamLibrary')) {
    $d = Join-Path $root 'steamapps\common\Football Manager 27'
    if (Test-Path -LiteralPath (Join-Path $d 'fm.exe')) { $GameDir = $d; break }
  }
}
if (-not $GameDir -or -not (Test-Path -LiteralPath (Join-Path $GameDir 'fm.exe'))) { Say 'FM27 폴더를 못 찾았어요. -GameDir 로 알려 주세요.' 'Red'; exit 2 }
$bep = Join-Path $GameDir 'BepInEx'
Say ("야고비 FM 패치 점검  " + (Get-Date -Format 'yyyy-MM-dd HH:mm') + "  ·  " + $GameDir) 'Cyan'

# 1. build
$asm = Get-Item -LiteralPath (Join-Path $GameDir 'GameAssembly.dll')
$key = '{0}-{1}' -f $asm.Length, $asm.LastWriteTimeUtc.ToString('yyyyMMddHHmm')
$steam = ''
try {
  $apps = (Get-Item -LiteralPath $GameDir).Parent.Parent.FullName
  foreach ($acf in Get-ChildItem -LiteralPath $apps -Filter 'appmanifest_*.acf' -ErrorAction SilentlyContinue) {
    $t = Get-Content -LiteralPath $acf.FullName -Raw
    if ($t -match '"installdir"\s+"Football Manager 27"' -and $t -match '"buildid"\s+"(\d+)"') { $steam = $Matches[1] + " ($($acf.Name))"; break }
  }
} catch { }
Say ("FM 빌드      GameAssembly $key" + $(if ($steam) { "  ·  Steam 빌드 $steam" } else { '' }))
$state = Join-Path $bep 'config\SeasonRecap-compat.json'
if (Test-Path -LiteralPath $state) {
  $j = Get-Content -LiteralPath $state -Raw | ConvertFrom-Json
  Say ("지난 기록    FM $($j.version) · GameAssembly $($j.key) · 마지막 실행 $($j.seen)")
  if ($j.key -ne $key) { Say '→ 모드가 마지막으로 본 뒤 FM이 바뀌었어요. FM을 메인 메뉴→세이브까지 한 번 켜야 모드가 새 빌드를 검사해요.' 'Yellow' }
  elseif ($j.previousKey) { Say ("→ 모드가 업데이트를 이미 봤어요 (전 FM $($j.previousVersion) / $($j.previousKey)).") 'Green' }
} else { Say '지난 기록 없음 (호환 검사가 들어간 모드가 아직 안 켜졌어요)' 'Yellow' }

# 2. BepInEx / interop
$log = Join-Path $bep 'LogOutput.log'
if (Test-Path -LiteralPath $log) {
  $head = Get-Content -LiteralPath $log -TotalCount 8
  $be = ($head | Select-String 'BepInEx 6' | Select-Object -First 1); $un = ($head | Select-String 'Running under Unity' | Select-Object -First 1)
  if ($be) { Say ("BepInEx      " + ($be.Line -replace '^\[[^\]]+\]\s*', '')) }
  if ($un) { Say ("Unity        " + ($un.Line -replace '^\[[^\]]+\]\s*', '')) }
}
$interop = Join-Path $bep 'interop\FM.UI.dll'
if (Test-Path -LiteralPath $interop) {
  $it = (Get-Item -LiteralPath $interop).LastWriteTimeUtc
  if ($it -lt $asm.LastWriteTimeUtc) { Say ("interop      옛 게임용 (FM.UI.dll {0:u} < GameAssembly {1:u}) → FM을 한 번 켜서 BepInEx가 다시 만들게 해 주세요" -f $it, $asm.LastWriteTimeUtc) 'Yellow' }
  else { Say ("interop      새 게임용으로 다시 만들어짐 ({0:u})" -f $it) 'Green' }
} else { Say 'interop      없음 (BepInEx가 아직 한 번도 안 돌았거나 지워졌어요)' 'Red' }

# 3. the mod's own check
$rep = Join-Path $bep 'SeasonReview\compat-report.txt'
if (Test-Path -LiteralPath $rep) {
  $r = Get-Content -LiteralPath $rep
  Say ''
  Say '── 모드 호환 검사 (FM을 켤 때 모드가 쓴 것) ──' 'Cyan'
  $r | Select-Object -First 6 | ForEach-Object { Say $_ }
  $fails = @($r | Where-Object { $_ -like 'FAIL*' -or $_ -like 'NOTE*' -or $_ -like '꺼짐*' })
  if ($fails.Count) { $fails | ForEach-Object { Say $_ 'Yellow' } } else { Say '실패 없음' 'Green' }
} else { Say '모드 호환 검사 결과 없음 (FM을 켜고 세이브를 불러온 뒤 10초 기다려 주세요)' 'Yellow' }
if (Test-Path -LiteralPath $log) {
  Say ''
  Say '── 로그: [호환] · Season Recap 오류 ──' 'Cyan'
  Select-String -LiteralPath $log -Pattern '\[호환\]', 'Season Recap.*(Error|Warning)', 'Season Review update failed', 'MissingMethod', 'TypeLoad' |
    Select-Object -Last 40 | ForEach-Object { Say $_.Line }
}

# 4. compile against the new interop (optional)
if ($Source) {
  Say ''
  Say '── 새 interop DLL로 모드 컴파일 ──' 'Cyan'
  $proj = Join-Path $Source 'src\SeasonReview\SeasonReview.csproj'
  $dotnet = (Get-Command dotnet -ErrorAction SilentlyContinue | Select-Object -First 1).Source
  if (-not $dotnet) { $dotnet = Get-ChildItem (Join-Path $env:LOCALAPPDATA 'SeasonRecapKR') -Filter dotnet.exe -Recurse -Depth 1 -ErrorAction SilentlyContinue | Select-Object -First 1 -ExpandProperty FullName }
  if (-not (Test-Path -LiteralPath $proj)) { Say "소스 없음: $proj" 'Red' }
  elseif (-not $dotnet) { Say '.NET SDK 없음 (야고비 설치 때 받은 것도 못 찾음)' 'Red' }
  else {
    $tmp = Join-Path $env:TEMP ('yagobi-patchcheck-' + [guid]::NewGuid().ToString('N').Substring(0, 8))
    $res = & $dotnet build $proj -c Release --nologo -v quiet -nodeReuse:false '-p:UseSharedCompilation=false' "-p:GameDir=$GameDir" '-p:DeployToGame=false' "-p:OutDir=$tmp\" 2>&1
    try { & $dotnet build-server shutdown 2>$null | Out-Null } catch { }
    $errs = @($res | Where-Object { $_ -match ' error ' } | Sort-Object -Unique)
    if ($LASTEXITCODE -eq 0) { Say '컴파일 성공: 모드가 직접 쓰는 게임 이름은 모두 그대로예요.' 'Green' }
    else { Say ("컴파일 실패 {0}개 (게임에서 바뀐 이름):" -f $errs.Count) 'Red'; $errs | Select-Object -First 60 | ForEach-Object { Say ('  ' + $_) 'Red' } }
    Remove-Item -LiteralPath $tmp -Recurse -Force -ErrorAction SilentlyContinue
  }
}

# 5. Yagobi Stat
$sim = Join-Path $GameDir 'shared\data\simatch.fmf'
if (Test-Path -LiteralPath $sim) {
  $h = (Get-FileHash -LiteralPath $sim -Algorithm SHA256).Hash
  $known = @{ '6FC7B8A856B08D485D90A4287340A02324E39921415D38D3A1C38D80AE05C745' = 'FM 27.1 원본';
              '7142794EE94749511AE09613896F0A267649DB1B8DEDB59916D129D8EB1CA337' = 'Yagobi Stat 기본';
              '23568A86B157E9C5E122F845C2747B2E07D909EEAD98BFB17636233758432317' = 'Yagobi Stat 짠물';
              '869174E4D1A1963784EDC14205765E891CED9F0A0B811FBA948DA1A9A4EAB654' = 'Yagobi Stat 후함' }
  $k = $known[$h]; if (-not $k) { $k = '모르는 파일 = 새 FM 원본일 가능성 (Yagobi Stat 빌더로 새로 만들어야 해요)' }
  Say ''
  Say ("simatch.fmf  {0}…  {1}  ({2:N0} bytes, {3:u})" -f $h.Substring(0, 12), $k, (Get-Item $sim).Length, (Get-Item $sim).LastWriteTimeUtc)
}

$dir = Join-Path $env:LOCALAPPDATA 'Yagobi\patchday'
[void](New-Item -ItemType Directory -Force -Path $dir)
$file = Join-Path $dir ('patchday-' + (Get-Date -Format 'yyyyMMdd-HHmm') + '.txt')
$out | Set-Content -LiteralPath $file -Encoding UTF8
Write-Host ''; Write-Host "결과 저장: $file" -ForegroundColor Cyan
if (-not $NoPause) { Read-Host '엔터를 누르면 닫혀요' | Out-Null }
