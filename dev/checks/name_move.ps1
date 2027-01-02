# name-v1: 예전 이름(SeasonRecapKR / SeasonRecapAI, fm27.seasonrecap.ko)에서 Yagobi Recap 이름으로 옮기기. 기록과 설정이 그대로 오는지,
# 다른 모드(MOTTA Season Recap KR)의 파일이 그대로인지. 게임 없이 가짜 파일로, 두 판의 install.ps1 함수를 직접 부름.
# 쓰는 법: pwsh dev/checks/name_move.ps1   (윈도우에서는 PowerShell 5.1로도)
$ErrorActionPreference = 'Stop'
$repo = Split-Path -Parent (Split-Path -Parent $PSScriptRoot)
$root = Join-Path ([IO.Path]::GetTempPath()) ('ynm-' + [guid]::NewGuid().ToString('N').Substring(0, 8))
$script:bad = 0; $script:count = 0
function Check([string] $n, $ok) { $script:count++; if ($ok) { "OK   $n" } else { "FAIL $n"; $script:bad++ } }
function Txt([string] $f, [string] $t) { [void] [IO.Directory]::CreateDirectory((Split-Path -Parent $f)); [IO.File]::WriteAllText($f, $t) }
function Read-Txt([string] $f) { if (Test-Path -LiteralPath $f) { [IO.File]::ReadAllText($f) } else { $null } }
function Age([string] $f, [int] $min) { (Get-Item -LiteralPath $f).LastWriteTimeUtc = [DateTime]::UtcNow.AddMinutes(-$min) }
$ours = 'MZ loader YagobiLoader'
$motta = 'MZ ' + ('MOTTA Season Recap KR'.ToCharArray() -join "`0") + ' end'     # UTF-16, as in code
$mottaAttr = 'MZ attr MOTTA Season Recap KR 2.0.0'                               # UTF-8, as in [BepInPlugin]

foreach ($e in @(@('basic', 'SeasonRecap', 'SeasonRecapKR', 'YagobiRecap', 'fm27.seasonrecap.ko', 'yagobi.recap'), @('ai', 'SeasonRecapAI', 'SeasonRecapAI', 'YagobiRecapAI', 'fm27.seasonrecap.ko.ai', 'yagobi.recap.ai'))) {
    $tag = $e[0]; $old = $e[2]; $new = $e[3]; $oc = $e[4]; $nc = $e[5]
    . (Join-Path $repo "$tag/$($e[1])/install.ps1")
    function Plug([string] $g, [string] $rel) { Join-Path $g "BepInEx/plugins/$rel" }
    function Conf([string] $g, [string] $rel) { Join-Path $g "BepInEx/config/$rel" }
    function Docs([string] $g, [string] $rel) { Join-Path $g "docs/Sports Interactive/Football Manager 27/$rel" }
    # what an install has done by the time the move starts: the new folder is complete
    function New-In([string] $g) { Txt (Plug $g "$new/$new.dll") $ours; Txt (Plug $g "$new/core/current.txt") '9.9.9'; Txt (Plug $g "$new/live/app.js") 'new' }
    function Move-It([string] $g) { New-In $g; Copy-OldRecords $g (Join-Path $g 'docs') *> $null; Remove-OldInstall $g *> $null; Disable-OtherCopies $g $new *> $null; Move-OldLang $g *> $null }
    function Old-In([string] $g, [string] $dll) {
        Txt (Plug $g "$old/$old.dll") $dll; Txt (Plug $g "$old/core/current.txt") '7.11.3'; Txt (Plug $g "$old/StbImageSharp.dll") 'stb'
        Txt (Plug $g "$old/live/mod-notes.js") 'old'; Txt (Plug $g "$old/live/mod-ystatcfg.js") 'window.YG_YSTAT = {};'; Txt (Plug $g "$old/live/mod-unpark.js") ''
        foreach ($x in '.cfg', '.live-months.json', '.tactic-book.json', '.reported.txt', '.popup.txt', '.achievements.txt') { Txt (Conf $g "$oc$x") "old$x" }
        Txt (Join-Path $g "BepInEx/$oc.trail.log") 'log'; Txt (Conf $g 'com.other.mod.cfg') 'other'
        Txt (Docs $g 'SeasonReviews-KO/careers/a_1/Club_2027-28.html') 'past'; Txt (Docs $g 'SeasonReviews-KO/careers/a_1/career.json') '{"n":1}'
    }

    # 1. first update from the old name
    $g = Join-Path $root "$tag-1"; Old-In $g $ours
    Check "$tag 1 kind/home read from the old folder before the move" ((Get-PluginHome $g) -eq (Plug $g $old))
    Check "$tag 1 FM open: no hot update from the old folder (waits for FM to close)" (-not (Test-HotLoader $g))
    Move-It $g
    $all = $true; foreach ($x in '.cfg', '.live-months.json', '.tactic-book.json', '.reported.txt', '.popup.txt', '.achievements.txt') { if ((Read-Txt (Conf $g "$nc$x")) -ne "old$x" -or (Read-Txt (Conf $g "$oc$x")) -ne "old$x") { $all = $false } }
    Check "$tag 1 settings and record books under the new name, the old ones kept" $all
    Check "$tag 1 past reviews copied, the old ones kept" ((Read-Txt (Docs $g 'YagobiRecap/careers/a_1/Club_2027-28.html')) -eq 'past' -and (Read-Txt (Docs $g 'SeasonReviews-KO/careers/a_1/career.json')) -eq '{"n":1}' -and -not (Test-Path (Docs $g 'YagobiRecap.tmp')))
    Check "$tag 1 old folder gone, one DLL left on" (-not (Test-Path (Plug $g $old)) -and (Test-Path (Plug $g "$new/$new.dll")))
    Check "$tag 1 rating formula file carried over" ((Read-Txt (Plug $g "$new/live/mod-ystatcfg.js")) -eq 'window.YG_YSTAT = {};')
    Check "$tag 1 other mods' settings untouched, no half files" ((Read-Txt (Conf $g 'com.other.mod.cfg')) -eq 'other' -and -not @(Get-ChildItem (Join-Path $g 'BepInEx/config') -Filter '*.tmp').Count)
    Check "$tag 1 hot update works from now on" ((Test-HotLoader $g) -and (Get-PluginHome $g) -eq (Plug $g $new))

    # 2. the next update: what was changed since stays
    Txt (Conf $g "$nc.cfg") 'changed later'; Txt (Docs $g 'YagobiRecap/careers/a_1/career.json') '{"n":2}'; Txt (Conf $g "$oc.cfg") 'the other mod wrote here'
    Move-It $g
    Check "$tag 2 second update keeps the new settings and records" ((Read-Txt (Conf $g "$nc.cfg")) -eq 'changed later' -and (Read-Txt (Docs $g 'YagobiRecap/careers/a_1/career.json')) -eq '{"n":2}')

    # 3. gone back to an old version, played, updated again: the newer old files win, the older ones do not
    Old-In $g $ours; Move-Item (Plug $g "$new/$new.dll") (Plug $g "$new/$new.dll.off")
    Txt (Conf $g "$oc.live-months.json") 'played on the old version'; Age (Conf $g "$oc.cfg") 90; Age (Conf $g "$nc.live-months.json") 60
    Txt (Docs $g 'SeasonReviews-KO/careers/a_1/Club_2028-29.html') 'next season'; Age (Docs $g 'SeasonReviews-KO/careers/a_1/career.json') 90
    Check "$tag 3 gone back: the old folder is the one in use" ((Get-PluginHome $g) -eq (Plug $g $old))
    Move-It $g
    Check "$tag 3 records of the time on the old version come along" ((Read-Txt (Conf $g "$nc.live-months.json")) -eq 'played on the old version' -and (Read-Txt (Docs $g 'YagobiRecap/careers/a_1/Club_2028-29.html')) -eq 'next season')
    Check "$tag 3 newer settings are not written over" ((Read-Txt (Conf $g "$nc.cfg")) -eq 'changed later' -and (Read-Txt (Docs $g 'YagobiRecap/careers/a_1/career.json')) -eq '{"n":2}')
    Check "$tag 3 no .off copy left" (-not (Test-Path (Plug $g "$new/$new.dll.off")))

    # 4. a DLL of unknown origin in the old place: switched off, nothing deleted
    $g = Join-Path $root "$tag-4"; Old-In $g 'MZ something else'; Move-It $g
    Check "$tag 4 unknown DLL only switched off" ((Read-Txt (Plug $g "$old/$old.dll.off")) -eq 'MZ something else' -and -not (Test-Path (Plug $g "$old/$old.dll")))

    # 5. fresh PC
    $g = Join-Path $root "$tag-5"; [void] [IO.Directory]::CreateDirectory((Join-Path $g 'BepInEx/plugins')); Move-It $g
    Check "$tag 5 fresh install: nothing to move, nothing made" (-not (Test-Path (Docs $g 'YagobiRecap')) -and -not (Test-Path (Plug $g $old)))

    # 6. the other mod in plugins\SeasonRecapKR (both ways its name is kept in the file)
    foreach ($m in $motta, $mottaAttr) {
        $g = Join-Path $root ("$tag-6" + $m.Length)
        Txt (Plug $g 'SeasonRecapKR/SeasonRecapKR.dll') $m; Txt (Plug $g 'SeasonRecapKR/StbImageSharp.dll') 'stb'; Txt (Plug $g 'SeasonRecapKR/lang/ko.txt') 'theirs'
        Txt (Plug $g 'SeasonRecapKR/core/current.txt') '7.11.3'; Txt (Plug $g 'SeasonRecapKR/live/mod-notes.js') 'left by us'; Txt (Plug $g 'SeasonRecapKR/SeasonRecapKR.dll.off') $ours
        Txt (Conf $g 'fm27.seasonrecap.ko.cfg') 'theirs now'; Txt (Conf $g 'fm27.seasonrecap.updater.cfg') 'Enabled = true'; Txt (Join-Path $g 'BepInEx/patchers/SeasonRecap.Updater.dll') $mottaAttr
        Move-It $g
        Check "$tag 6 the other mod stays on, its files as they were" ((Read-Txt (Plug $g 'SeasonRecapKR/SeasonRecapKR.dll')) -eq $m -and (Read-Txt (Plug $g 'SeasonRecapKR/StbImageSharp.dll')) -eq 'stb' -and (Read-Txt (Plug $g 'SeasonRecapKR/lang/ko.txt')) -eq 'theirs' -and (Read-Txt (Conf $g 'fm27.seasonrecap.ko.cfg')) -eq 'theirs now' -and (Read-Txt (Conf $g 'fm27.seasonrecap.updater.cfg')) -eq 'Enabled = true' -and (Test-Path (Join-Path $g 'BepInEx/patchers/SeasonRecap.Updater.dll')))
        if ($tag -eq 'basic') { Check "$tag 6 only what we left beside it is gone" (-not (Test-Path (Plug $g 'SeasonRecapKR/core')) -and -not (Test-Path (Plug $g 'SeasonRecapKR/live')) -and -not (Test-Path (Plug $g 'SeasonRecapKR/SeasonRecapKR.dll.off'))) }
        # our language files left in its folder (it would read them before its own) are moved away, its own stay
        Txt (Plug $g 'SeasonRecapKR/lang/en.txt') 'app = Yagobi'; Txt (Plug $g 'SeasonRecapKR/lang/check-ko.txt') 'check.title = 야고비 점검'; Move-It $g
        Check "$tag 6 our language files moved out of its folder, its own kept" (-not (Test-Path (Plug $g 'SeasonRecapKR/lang/en.txt')) -and -not (Test-Path (Plug $g 'SeasonRecapKR/lang/check-ko.txt')) -and (Read-Txt (Plug $g 'SeasonRecapKR/lang/ko.txt')) -eq 'theirs' -and (Read-Txt (Join-Path $g 'BepInEx/SeasonRecap-logs/old-lang/en.txt')) -eq 'app = Yagobi')
        # its updater writes the folder again at FM's start
        Txt (Plug $g 'SeasonRecapKR/SeasonRecapKR.dll') ($m + '2'); Txt (Conf $g 'fm27.seasonrecap.ko.cfg') 'theirs again'
        $mine = Read-Txt (Conf $g "$nc.cfg"); Move-It $g
        Check "$tag 6 the next update does not take its settings" ((Read-Txt (Conf $g "$nc.cfg")) -eq $mine -and (Read-Txt (Plug $g "$new/$new.dll")) -eq $ours)
    }

    # 11. a switched-off old basic edition: its language files must not wait there for the other mod
    $g = Join-Path $root "$tag-11"; Txt (Plug $g 'SeasonRecapKR/SeasonRecapKR.dll.off') $ours; Txt (Plug $g 'SeasonRecapKR/lang/ko.txt') '야고비'; Move-It $g
    Check "$tag 11 old language files gone from the old folder" (-not (Test-Path (Plug $g 'SeasonRecapKR/lang')))

    # 10. a full drive: the reports stay where they are (the mod goes on reading them there), settings still move; next time there is room
    $g = Join-Path $root "$tag-10"; Old-In $g $ours; Txt (Conf $g "$oc.youth-book.json.bak") 'spare'
    $realFree = ${function:Get-FreeSpace}; Check "$tag 10 free space can be read" ((Get-FreeSpace $root) -gt 0)
    function Get-FreeSpace([string] $x) { [long] 1MB }
    Move-It $g
    Check "$tag 10 full drive: no half copy, old reports as they were" (-not (Test-Path (Docs $g 'YagobiRecap')) -and -not (Test-Path (Docs $g 'YagobiRecap.tmp')) -and (Read-Txt (Docs $g 'SeasonReviews-KO/careers/a_1/Club_2027-28.html')) -eq 'past')
    Check "$tag 10 full drive: settings moved, a record book's spare copy too" ((Read-Txt (Conf $g "$nc.cfg")) -eq 'old.cfg' -and (Read-Txt (Conf $g "$nc.youth-book.json.bak")) -eq 'spare')
    Set-Item function:Get-FreeSpace $realFree
    Move-It $g
    Check "$tag 10 room again: reports copied by the next install" ((Read-Txt (Docs $g 'YagobiRecap/careers/a_1/Club_2027-28.html')) -eq 'past')

    # 7. the other edition is switched off, under the new and the old name
    $g = Join-Path $root "$tag-7"; $o = if ($tag -eq 'ai') { 'YagobiRecap', 'SeasonRecapKR' } else { 'YagobiRecapAI', 'SeasonRecapAI' }
    foreach ($n in $o) { Txt (Plug $g "$n/$n.dll") $ours }; Txt (Conf $g 'fm27.seasonrecap.ko.cfg') 'b'; Txt (Conf $g 'fm27.seasonrecap.ko.ai.cfg') 'a'; Move-It $g
    Check "$tag 7 the other edition is off" (-not @($o | Where-Object { Test-Path (Plug $g "$_/$_.dll") }).Count -and -not @($o | Where-Object { -not (Test-Path (Plug $g "$_/$_.dll.off")) }).Count)
    Check "$tag 7 each edition takes its own settings" ((Read-Txt (Conf $g "$nc.cfg")) -eq $tag.Substring(0, 1) -and @(Get-ChildItem (Join-Path $g 'BepInEx/config') -Filter 'yagobi.recap*').Count -eq 1)

    if ($tag -eq 'basic') {
        # 8. 결산만 / 오버레이 kinds are found in the old folder
        $g = Join-Path $root 'basic-8'; Old-In $g $ours; Txt (Plug $g "$old/recap-only.txt") 'x'; Txt (Plug $g "$old/overlays.txt") 'only'
        Check 'basic 8 the light kind is kept' ((Get-RecapChoice $g) -and (Get-OverlayChoice $g $true) -eq 'only')
        New-In $g; Check 'basic 8 once moved, only the new folder counts' (-not (Get-RecapChoice $g))
    }
    else {
        # 9. 원래버전으로_되돌리기
        function Find-SteamGame($r) { }; function Get-SteamRoots { }; function Resolve-GameFolder($a, $b) { $a }; function Get-GameProcess($f) { }
        $g = Join-Path $root 'ai-9'; New-In $g; Txt (Plug $g 'YagobiRecap/YagobiRecap.dll.off') $ours; Restore-Original $g *> $null
        Check 'ai 9 back to the basic edition' (-not (Test-Path (Plug $g 'YagobiRecapAI')) -and (Test-Path (Plug $g 'YagobiRecap/YagobiRecap.dll')))
    }
}
Remove-Item -LiteralPath $root -Recurse -Force -ErrorAction SilentlyContinue
"$($script:count - $script:bad)/$($script:count)"
if ($script:bad) { exit 1 }
