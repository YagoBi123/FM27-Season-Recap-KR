param([string] $GameDir, [switch] $All, [switch] $Keep, [switch] $Quiet)
# 야고비 삭제 for ZIP installs (zip-uninstall-v1, 12-05 FM코리아 "Yagobi 안보이네요"). install.ps1 copies this next to
# Yagobi.exe and lists 야고비 in Windows 설정 → 앱 when 야고비 설치·관리 is not there. Same two choices and the same
# targets as the manager's uninstaller (setup/YagobiManager/Engine/Jobs.cs, del-v2):
#   기록 남기고 지우기 (default): only Y코인 · 카드 · 기록실 (the screen engine's Local Storage / IndexedDB), 야고비 백업,
#     season reports and the mod's .json record books stay.
#   -All 싹 다 지우기: every file 야고비 made goes.
# Never touched: FM27, saves, BepInEx itself, other mods, logo packs.
$ErrorActionPreference = 'SilentlyContinue'
$local = [Environment]::GetFolderPath('LocalApplicationData')
$app = Join-Path $local 'Programs\Yagobi'
$yag = Join-Path $local 'Yagobi'
$cache = Join-Path $local 'SeasonRecapKR'
$key = 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Uninstall\Yagobi'

function Done([int] $code) { if (-not $Quiet) { [void] (Read-Host '창을 닫으려면 Enter') }; exit $code }

if (-not $Quiet) {
    Write-Host ''
    Write-Host '  야고비 삭제' -ForegroundColor Cyan
    Write-Host '  FM27 게임 · 세이브 · BepInEx · 다른 모드 · 로고 팩은 건드리지 않아요.'
    Write-Host ''
    Write-Host '  1) 기록 남기고 지우기 (추천)  기록 · Y코인 · 카드만 남기고 나머지는 모두 지워요.'
    Write-Host '  2) 싹 다 지우기               야고비가 만든 파일을 하나도 남김없이 지워요. 되돌릴 수 없어요.'
    Write-Host ''
    # zip-del-btn-v1: 야고비 안의 삭제 버튼에서 이미 고르고 왔으면 (-Keep / -All) 번호는 다시 묻지 않고 확인만 해요.
    if ($All) { Write-Host '  고른 것: 2) 싹 다 지우기' } elseif ($Keep) { Write-Host '  고른 것: 1) 기록 남기고 지우기' }
    else {
        $pick = Read-Host '  번호를 눌러 주세요 (그냥 Enter = 취소)'
        if ($pick -eq '2') { $All = $true } elseif ($pick -ne '1') { Write-Host '  취소했어요.'; Done 1 }
    }
    $sure = Read-Host ('  정말 ' + $(if ($All) { '싹 다 지울까요' } else { '지울까요' }) + '? 지우려면 y')
    if ($sure -notmatch '^[yYㅛ]$') { Write-Host '  취소했어요.'; Done 1 }
}
$keep = -not $All

# FM27 folders: the one given, the remembered one, Steam's, Game Pass.
$games = [System.Collections.Generic.List[string]]::new()
if ($GameDir) { $games.Add($GameDir) }
try { $games.Add((Get-Content -LiteralPath (Join-Path $cache 'gamedir.txt') -Raw -Encoding UTF8).Trim()) } catch { }
foreach ($k in @('HKCU:\Software\Valve\Steam', 'HKLM:\SOFTWARE\WOW6432Node\Valve\Steam')) {
    $p = (Get-ItemProperty -LiteralPath $k).SteamPath; if (-not $p) { $p = (Get-ItemProperty -LiteralPath $k).InstallPath }
    if ($p) {
        $games.Add((Join-Path $p 'steamapps\common\Football Manager 27'))
        $vdf = Join-Path $p 'steamapps\libraryfolders.vdf'
        if (Test-Path -LiteralPath $vdf) { foreach ($m in [regex]::Matches((Get-Content -LiteralPath $vdf -Raw), '(?i)"path"\s*"([^"\r\n]+)"')) { $games.Add((Join-Path ($m.Groups[1].Value -replace '\\\\', '\') 'steamapps\common\Football Manager 27')) } }
    }
}
foreach ($d in [IO.DriveInfo]::GetDrives()) {
    if ($d.DriveType -ne 'Fixed') { continue }
    foreach ($g in @(Get-ChildItem -LiteralPath (Join-Path $d.RootDirectory.FullName 'XboxGames') -Directory -Filter '*Football Manager 2*')) { $games.Add((Join-Path $g.FullName 'Content')); $games.Add($g.FullName) }
}
$games = @($games | Where-Object { $_ -and (Test-Path -LiteralPath (Join-Path $_ 'fm.exe')) } | Select-Object -Unique)

if (Get-Process -Name 'fm' -ErrorAction SilentlyContinue) { Write-Host '  FM27이 켜져 있어요. FM27을 끈 뒤 다시 해 주세요.' -ForegroundColor Yellow; Done 2 }
Get-Process -Name 'Yagobi', 'Yagobi-Setup' -ErrorAction SilentlyContinue | Where-Object { $_.Id -ne $PID } | Stop-Process -Force
Start-Sleep -Milliseconds 800

function Gone([string] $path) { if (Test-Path -LiteralPath $path) { Remove-Item -LiteralPath $path -Recurse -Force } }

foreach ($g in $games) {
    $bep = Join-Path $g 'BepInEx'
    Gone (Join-Path $bep 'plugins\SeasonRecapKR'); Gone (Join-Path $bep 'plugins\SeasonRecapAI')
    Get-ChildItem -LiteralPath (Join-Path $bep 'plugins') -Recurse -File | Where-Object { $_.Name -like 'SeasonRecapKR.dll*' -or $_.Name -like 'SeasonRecapAI.dll*' } | ForEach-Object { Gone $_.FullName }
    Get-ChildItem -LiteralPath (Join-Path $bep 'config') -File -Filter 'fm27.seasonrecap.ko*' | Where-Object { -not ($keep -and $_.Extension -eq '.json') } | ForEach-Object { Gone $_.FullName }
    foreach ($n in @('SeasonRecap-logs', 'Yagobi-update', 'SeasonReview')) { Gone (Join-Path $bep $n) }
    Get-ChildItem -LiteralPath (Join-Path $bep 'cache') -Filter 'yagobi-*' | ForEach-Object { Gone $_.FullName }
}
$desktop = [Environment]::GetFolderPath('Desktop'); $programs = [Environment]::GetFolderPath('Programs')
foreach ($l in @((Join-Path $desktop 'Yagobi.lnk'), (Join-Path $desktop 'MOTTA Live.lnk'), (Join-Path $desktop '야고비.lnk'), (Join-Path $programs 'Yagobi.lnk'), (Join-Path $programs 'Yagobi'))) { Gone $l }
if (Test-Path -LiteralPath $key) { Remove-Item -LiteralPath $key -Recurse -Force }

$kept = @((Join-Path $yag 'WebView2\EBWebView\Default\Local Storage'), (Join-Path $yag 'WebView2\EBWebView\Default\IndexedDB'), (Join-Path $yag '야고비 백업'))
function Prune([string] $dir) {
    foreach ($e in @(Get-ChildItem -LiteralPath $dir -Force)) {
        $p = $e.FullName
        if ($kept | Where-Object { $p -ieq $_ }) { continue }
        if ($kept | Where-Object { $_.StartsWith($p + '\', 'OrdinalIgnoreCase') }) { Prune $p } else { Gone $p }
    }
}
if ($keep) { if (Test-Path -LiteralPath $yag) { Prune $yag } } else { Gone $yag }
Gone $cache; Gone (Join-Path $local 'FM27-SeasonRecap')
if (-not $keep) {
    $docs = @((Join-Path ([Environment]::GetFolderPath('MyDocuments')) 'Sports Interactive\Football Manager 27'))
    foreach ($v in @($env:OneDrive, $env:OneDriveConsumer, $env:OneDriveCommercial)) { if ($v) { $docs += (Join-Path $v 'Documents\Sports Interactive\Football Manager 27'); $docs += (Join-Path $v '문서\Sports Interactive\Football Manager 27') } }
    foreach ($r in $docs) { Gone (Join-Path $r 'SeasonReviews-KO'); Gone (Join-Path $r '야고비 백업') }
}
Get-ChildItem -LiteralPath $env:TEMP -Directory -Filter 'yagobi-setup-*' | ForEach-Object { Gone $_.FullName }
Get-ChildItem -LiteralPath $env:TEMP -File -Filter 'yagobi-*.zip' | ForEach-Object { Gone $_.FullName }
# Last: the program folder (this script included; PowerShell has already read it).
Gone $app

$left = @()
foreach ($p in @($app, (Join-Path $programs 'Yagobi'), (Join-Path $desktop 'Yagobi.lnk'), $cache, (Join-Path $local 'FM27-SeasonRecap'))) { if (Test-Path -LiteralPath $p) { $left += $p } }
foreach ($g in $games) { foreach ($n in @('plugins\SeasonRecapKR', 'plugins\SeasonRecapAI', 'SeasonRecap-logs')) { $p = Join-Path $g ('BepInEx\' + $n); if (Test-Path -LiteralPath $p) { $left += $p } } }
if (-not $keep -and (Test-Path -LiteralPath $yag)) { $left += $yag }
Write-Host ''
if ($left.Count -eq 0) { Write-Host '  야고비를 지웠어요. 남은 야고비 파일 0개.' -ForegroundColor Green; if ($keep) { Write-Host '  다시 설치하면 남겨 둔 기록부터 이어져요.' } }
else { Write-Host ('  남은 파일 ' + $left.Count + '개 (FM27 · 야고비를 끄고 다시 해 주세요):') -ForegroundColor Yellow; $left | ForEach-Object { Write-Host ('   ' + $_) } }
Done $(if ($left.Count -eq 0) { 0 } else { 3 })
