param([string] $GameDir, [switch] $FromSetup, [switch] $Quiet, [string] $ReplaceLoader = 'yes', [string] $RecapOnly = '', [string] $Overlays = '', [switch] $StageCore)

$ErrorActionPreference = 'Stop'
# Build tools write their messages as UTF-8: without this their Korean text is garbled in Windows PowerShell 5.1.
try { [Console]::OutputEncoding = [Text.Encoding]::UTF8 } catch { }
try { $OutputEncoding = [Text.Encoding]::UTF8 } catch { }
$SteamAppId = '4530370'

# -Quiet: started by the Yagobi setup program (Yagobi-Setup.exe), which shows its own window. Nothing is asked
# here then, and '@@' lines tell that window which step is running (an ordinary console run shows none of them).
function Mark([string] $Text) {
    if (-not $Quiet) { return }
    try { [Console]::Out.WriteLine('@@' + $Text); [Console]::Out.Flush() } catch { }
}
$LoaderUri = 'https://builds.bepinex.dev/projects/bepinex_be/793/BepInEx-Unity.IL2CPP-win-x64-6.0.0-be.793%2Bdbc82f0.zip'
$LoaderHash = '5b63d7d0e92a2448ccd13b738ff95ff1cc1026c6d718555d4df8e6c824953ac4'
$SdkVersion = '10.0.404'
$SdkUri = "https://builds.dotnet.microsoft.com/dotnet/Sdk/$SdkVersion/dotnet-sdk-$SdkVersion-win-x64.zip"
$SdkHash = '330ddd2665b43cd2e428216a0d8ea1ac7bb19b5434fdc530e62010dc3b52823a620bf95489d628e1ed6f5122401793ee4887cca4a019122361a1231497f632ee'
# .NET SDK 9 and later stop with "Your Windows doesn't fully support CET" on Windows builds whose CET support
# is incomplete (Windows 10 before 22H2, or 22H2 without its later updates). Those PCs build with SDK 8 instead.
$OldSdkVersion = '8.0.416'
$OldSdkUri = "https://builds.dotnet.microsoft.com/dotnet/Sdk/$OldSdkVersion/dotnet-sdk-$OldSdkVersion-win-x64.zip"

# Steam counts every process started from the game as part of FM27; build servers left running (or a
# Yagobi window opened from here) kept FM27 "running" in Steam after the game closed. Build servers are
# stopped after each build, and Yagobi is opened through Explorer so it is not part of the game.
function Stop-BuildServers($Tool) {
    if (-not $Tool) { return }
    $code = $global:LASTEXITCODE
    try { & $Tool build-server shutdown 2>$null | Out-Null } catch { }
    $global:LASTEXITCODE = $code
}

function Start-Outside([string] $File, [string] $Folder) {
    try { Start-Process -FilePath (Join-Path $env:WINDIR 'explorer.exe') -ArgumentList ('"' + $File + '"') -WorkingDirectory $Folder }
    catch { Start-Process -FilePath $File -WorkingDirectory $Folder }
}

function New-LiveShortcut {
    # Yagobi: a desktop icon that opens the dashboard as an app window (Edge without the address bar).
    $desktop = [Environment]::GetFolderPath('Desktop')
    if (-not $desktop) { return }
    $edge = @("${env:ProgramFiles(x86)}\Microsoft\Edge\Application\msedge.exe", "$env:ProgramFiles\Microsoft\Edge\Application\msedge.exe") |
        Where-Object { $_ -and (Test-Path -LiteralPath $_ -PathType Leaf) } | Select-Object -First 1
    # The test build called it 'MOTTA Live': one icon is enough.
    $old = Join-Path $desktop 'MOTTA Live.lnk'
    if (Test-Path -LiteralPath $old) { Remove-Item -LiteralPath $old -Force -ErrorAction SilentlyContinue }
    $shell = New-Object -ComObject WScript.Shell
    $link = $shell.CreateShortcut((Join-Path $desktop 'Yagobi.lnk'))
    if ($edge) {
        $link.TargetPath = $edge
        $link.Arguments = '--app=http://127.0.0.1:27027/ --window-size=1440,920'
        $link.IconLocation = "$edge,0"
    }
    else {
        $link.TargetPath = Join-Path $env:WINDIR 'explorer.exe'
        $link.Arguments = 'http://127.0.0.1:27027/'
    }
    $link.Description = 'Yagobi - FM27 실시간 대시보드 (FM27을 켠 뒤 열어 주세요)'
    $link.Save()
}

# name-v1 (jacob 01-02 "우리 motta랑 안겹치게 뿌리부터 yagobi recap으로"): another mod, "MOTTA Season Recap KR", uses the folder
# plugins\SeasonRecapKR, the DLL SeasonRecapKR.dll, the id fm27.seasonrecap.ko and that id's settings file, and its updater puts its
# own files there at every start of FM27. 야고비 now has names of its own: plugins\YagobiRecap (AI판 YagobiRecapAI) and yagobi.recap.
# The first install under the new name copies the settings and records (Copy-OldRecords) and then takes the old folder away
# (Remove-OldInstall). The other mod's files are never touched.
$ModName = 'YagobiRecap'
$OldModName = 'SeasonRecapKR'
$CfgStem = 'yagobi.recap'
$OldCfgStem = 'fm27.seasonrecap.ko'

# $Words inside a DLL, as .NET keeps them: an attribute (UTF-8) or a string in the code (UTF-16).
function Test-DllText([string] $File, [string[]] $Words) {
    try {
        if (-not (Test-Path -LiteralPath $File -PathType Leaf)) { return $false }
        if ((New-Object IO.FileInfo $File).Length -gt 64MB) { return $false }
        $text = [Text.Encoding]::GetEncoding(28591).GetString([IO.File]::ReadAllBytes($File))
        foreach ($w in $Words) {
            if ($text.IndexOf($w, [StringComparison]::Ordinal) -ge 0 -or $text.IndexOf(($w.ToCharArray() -join "`0"), [StringComparison]::Ordinal) -ge 0) { return $true }
        }
    }
    catch { }
    return $false
}
function Test-OtherMod([string] $File) { return ((Split-Path -Leaf $File) -notlike 'YagobiRecap*' -and (Test-DllText $File @('MOTTA Season Recap'))) }
function Test-OurOldDll([string] $File) { return ((Test-DllText $File @('YagobiLoader', 'Yagobi')) -and -not (Test-OtherMod $File)) }

# Where this edition is now: the new folder once its DLL is there, else the folder with the old name.
function Get-PluginHome([string] $Folder) {
    $new = Join-Path $Folder "BepInEx/plugins/$ModName"
    $old = Join-Path $Folder "BepInEx/plugins/$OldModName"
    if (-not (Test-Path -LiteralPath (Join-Path $new "$ModName.dll") -PathType Leaf) -and (Test-Path -LiteralPath $old -PathType Container)) { return $old }
    return $new
}

function Copy-Safe([string] $From, [string] $To) {
    $half = "$To.tmp"
    Copy-Item -LiteralPath $From -Destination $half -Force
    Move-Item -LiteralPath $half -Destination $To -Force
}

# Free bytes on the drive of a folder; -1 when Windows cannot say (a network folder).
function Get-FreeSpace([string] $Folder) {
    try { return [long] ([IO.DriveInfo]::new([IO.Path]::GetPathRoot([IO.Path]::GetFullPath($Folder)))).AvailableFreeSpace } catch { return [long] -1 }
}

# Settings and record books go over as copies; the old files stay where they are (going back to an older version still finds them,
# and the .cfg may by now be the other mod's). A file that is already there under the new name stays, except when 야고비 was running
# under the old name until now (first update, or an older version used in between) and the old file is newer.
# A failure here stops the install before anything old is taken away.
function Copy-OldRecords([string] $Folder, [string] $Docs = [Environment]::GetFolderPath('MyDocuments')) {
    $dll = Join-Path $Folder "BepInEx/plugins/$OldModName/$OldModName.dll"
    $inUse = (Test-Path -LiteralPath $dll -PathType Leaf) -and -not (Test-OtherMod $dll)
    $dir = Join-Path $Folder 'BepInEx/config'
    $n = 0
    foreach ($file in @(Get-ChildItem -LiteralPath $dir -File -Filter "$OldCfgStem.*" -ErrorAction SilentlyContinue)) {
        $rest = $file.Name.Substring($OldCfgStem.Length)
        if ($file.Name -notmatch '\.(cfg|json|txt)(\.bak)?$') { continue }   # .bak: the spare copy a record book falls back to
        if ($OldCfgStem -notlike '*.ai' -and $rest -like '.ai.*') { continue }   # the AI판's
        $to = Join-Path $dir ($CfgStem + $rest)
        if ((Test-Path -LiteralPath $to) -and -not ($inUse -and $file.LastWriteTimeUtc -gt (Get-Item -LiteralPath $to).LastWriteTimeUtc)) { continue }
        Copy-Safe $file.FullName $to
        $n++
    }
    if ($n) { Write-Host "설정과 기록 파일 $($n)개를 새 이름으로 옮겨 적었습니다. (예전 파일도 그대로 둡니다)" }

    # The season reports: the other mod writes reports with the same file names into SeasonReviews-KO. The mod itself keeps reading the old folder until the new one is there.
    if (-not $Docs) { return }
    $base = Join-Path $Docs 'Sports Interactive\Football Manager 27'
    $old = Join-Path $base 'SeasonReviews-KO'
    $new = Join-Path $base 'YagobiRecap'
    if (-not (Test-Path -LiteralPath $old -PathType Container)) { return }
    $half = "$new.tmp"
    try {
        if (-not (Test-Path -LiteralPath $new)) {
            if (Test-Path -LiteralPath $half) { Remove-Item -LiteralPath $half -Recurse -Force }
            # The reports can be hundreds of MB: never fill the drive the install itself needs.
            $need = [long] (Get-ChildItem -LiteralPath $old -Recurse -File -Force | Measure-Object -Property Length -Sum).Sum
            $free = Get-FreeSpace $base
            if ($free -ge 0 -and $free -lt $need + 1GB) { throw "빈 공간이 모자랍니다 (필요 $([Math]::Ceiling(($need + 1GB) / 1MB))MB, 남은 공간 $([Math]::Floor($free / 1MB))MB)" }
            Copy-Item -LiteralPath $old -Destination $half -Recurse -Force
            Move-Item -LiteralPath $half -Destination $new
            Write-Host "지난 시즌 결산 파일을 새 폴더로 복사했습니다: $new"
        }
        elseif ($inUse) {
            $root = (Get-Item -LiteralPath $old).FullName.TrimEnd('\', '/')
            foreach ($file in @(Get-ChildItem -LiteralPath $old -Recurse -File)) {
                $to = Join-Path $new $file.FullName.Substring($root.Length + 1)
                if ((Test-Path -LiteralPath $to) -and $file.LastWriteTimeUtc -le (Get-Item -LiteralPath $to).LastWriteTimeUtc) { continue }
                [void] [IO.Directory]::CreateDirectory((Split-Path -Parent $to))
                Copy-Safe $file.FullName $to
            }
        }
    }
    catch {
        Remove-Item -LiteralPath $half -Recurse -Force -ErrorAction SilentlyContinue   # only our own unfinished copy
        Write-Host ('지난 시즌 결산 파일을 복사하지 못했습니다. 예전 폴더를 계속 씁니다: ' + $_.Exception.Message) -ForegroundColor Yellow
    }
}

# After the new folder is complete: this edition's old folder goes. Only when its DLL is surely 야고비's; the other mod's DLL stays
# (only what 야고비 left beside it goes), and a DLL of unknown origin is left to Disable-OtherCopies (.off, nothing deleted).
function Remove-OldInstall([string] $Folder) {
    $old = Join-Path $Folder "BepInEx/plugins/$OldModName"
    $new = Join-Path $Folder "BepInEx/plugins/$ModName"
    Remove-Item -LiteralPath (Join-Path $new "$ModName.dll.off") -Force -ErrorAction SilentlyContinue
    if (-not (Test-Path -LiteralPath $old -PathType Container)) { return }
    # own-live-v1: these two are filled on the PC (the rating formula in the game, moved records)
    foreach ($name in @('mod-ystatcfg.js', 'mod-unpark.js')) {
        $from = Join-Path $old "live/$name"; $to = Join-Path $new "live/$name"
        if (-not (Test-Path -LiteralPath $from) -or (Get-Item -LiteralPath $from).Length -le 3 -or -not (Test-Path -LiteralPath (Join-Path $new 'live'))) { continue }
        if ((Test-Path -LiteralPath $to) -and (Get-Item -LiteralPath $to).Length -gt 3) { continue }
        Copy-Item -LiteralPath $from -Destination $to -Force
    }
    $dll = Join-Path $old "$OldModName.dll"
    $off = "$dll.off"
    if (-not (Test-Path -LiteralPath $dll) -and -not (Test-Path -LiteralPath $off)) { $ours = Test-Path -LiteralPath (Join-Path $old 'core') }
    else { $ours = -not (Test-OtherMod $dll) -and -not (Test-OtherMod $off) -and ((Test-OurOldDll $dll) -or (Test-OurOldDll $off)) }
    if ($ours) {
        # The DLL first and by name: even if a file of the folder is held, two copies never start together.
        if (Test-Path -LiteralPath $dll) { Move-Item -LiteralPath $dll -Destination $off -Force }
        Remove-Item -LiteralPath $old -Recurse -Force -ErrorAction SilentlyContinue
        Write-Host "예전 이름의 폴더를 정리했습니다: plugins\$OldModName"
        return
    }
    if (-not (Test-OtherMod $dll) -and -not (Test-OtherMod $off)) { return }
    foreach ($name in @('core', 'recap-only.txt', 'overlays.txt', 'test-build.txt', 'Jint.dll', 'Acornima.dll')) {
        $path = Join-Path $old $name
        if (Test-Path -LiteralPath $path) { Remove-Item -LiteralPath $path -Recurse -Force -ErrorAction SilentlyContinue }
    }
    if (Test-Path -LiteralPath (Join-Path $old 'live/mod-notes.js')) { Remove-Item -LiteralPath (Join-Path $old 'live') -Recurse -Force -ErrorAction SilentlyContinue }
    if (Test-OurOldDll $off) { Remove-Item -LiteralPath $off -Force -ErrorAction SilentlyContinue }
    Write-Host "plugins\$OldModName 폴더는 다른 모드(MOTTA Season Recap KR)의 것이라 그대로 두었습니다."
}

# motta-lang-v1 (PC 01-02, both mods on): MOTTA Season Recap KR reads language files beside its DLL before its own, so the ones an older
# 야고비 left in plugins\SeasonRecapKR\lang showed up in its window as raw "{title}". Only files that name 야고비 are ours; they are moved
# to BepInEx\SeasonRecap-logs\old-lang, never deleted. Nothing happens while 야고비's own DLL is still on there.
function Move-OldLang([string] $Folder) {
    $old = Join-Path $Folder 'BepInEx/plugins/SeasonRecapKR'
    $lang = Join-Path $old 'lang'
    $dll = Join-Path $old 'SeasonRecapKR.dll'
    if (-not (Test-Path -LiteralPath $lang -PathType Container)) { return }
    if ((Test-Path -LiteralPath $dll) -and -not (Test-OtherMod $dll)) { return }
    $n = 0
    foreach ($file in @(Get-ChildItem -LiteralPath $lang -Filter '*.txt' -File -ErrorAction SilentlyContinue)) {
        try {
            if ([IO.File]::ReadAllText($file.FullName) -notmatch 'Yagobi|야고비') { continue }
            $to = Join-Path $Folder 'BepInEx/SeasonRecap-logs/old-lang'
            [void] [IO.Directory]::CreateDirectory($to)
            Move-Item -LiteralPath $file.FullName -Destination (Join-Path $to $file.Name) -Force
            $n++
        }
        catch { Write-Host ('예전 글 파일을 옮기지 못했습니다: ' + $_.Exception.Message) -ForegroundColor Yellow }
    }
    if ($n) { Write-Host "예전 야고비 글 파일 $($n)개를 다른 모드의 폴더에서 BepInEx\SeasonRecap-logs\old-lang으로 옮겼습니다." }
    if (-not @(Get-ChildItem -LiteralPath $lang -Force).Count) { Remove-Item -LiteralPath $lang -Force -ErrorAction SilentlyContinue }
}

function Get-LivePort([string] $Folder) {
    # The [Live] Port the mod uses (both editions share the default 27027).
    foreach ($name in @('yagobi.recap.cfg', 'yagobi.recap.ai.cfg', 'fm27.seasonrecap.ko.cfg', 'fm27.seasonrecap.ko.ai.cfg')) {
        $cfg = Join-Path $Folder "BepInEx/config/$name"
        if (-not (Test-Path -LiteralPath $cfg -PathType Leaf)) { continue }
        $section = ''
        foreach ($line in (Get-Content -LiteralPath $cfg -ErrorAction SilentlyContinue)) {
            if ($line -match '^\s*\[(.+)\]\s*$') { $section = $Matches[1]; continue }
            if ($section -eq 'Live' -and $line -match '^\s*Port\s*=\s*(\d+)\s*$') {
                $port = [int] $Matches[1]
                if ($port -ge 1024 -and $port -le 65535) { return $port }
            }
        }
    }
    return 27027
}

function New-YagobiShortcuts([string] $Exe) {
    $shell = New-Object -ComObject WScript.Shell
    $places = @([Environment]::GetFolderPath('Desktop'), (Join-Path ([Environment]::GetFolderPath('Programs')) ''))
    foreach ($place in $places) {
        if (-not $place) { continue }
        foreach ($old in @('MOTTA Live.lnk', 'Yagobi.lnk')) {
            $path = Join-Path $place $old
            if (Test-Path -LiteralPath $path) { Remove-Item -LiteralPath $path -Force -ErrorAction SilentlyContinue }
        }
        $link = $shell.CreateShortcut((Join-Path $place 'Yagobi.lnk'))
        $link.TargetPath = $Exe
        $link.WorkingDirectory = Split-Path -Parent $Exe
        $link.IconLocation = "$Exe,0"
        $link.Description = 'Yagobi - FM27 실시간 대시보드'
        $link.Save()
    }
}

# Closes every Yagobi and waits until each has really exited: a process that is still closing keeps
# its files (WebView2Loader.dll, Yagobi.exe) locked, and the copy then fails.
function Stop-Yagobi {
    $list = @(Get-Process -Name 'Yagobi' -ErrorAction SilentlyContinue)
    foreach ($process in $list) { try { $process.CloseMainWindow() | Out-Null } catch { } }
    foreach ($process in $list) { try { if (-not $process.WaitForExit(3000)) { $process.Kill() } } catch { } }
    foreach ($process in $list) { try { [void] $process.WaitForExit(5000) } catch { } }
    return $list.Count
}

# Copies Yagobi file by file. A file that stays in use is renamed aside (Windows allows renaming a
# loaded file) and copied again; old copies are removed on the next install. Throws when a file
# could not be replaced, so the installer never reports success with the old Yagobi left in place.
function Copy-YagobiFiles([string] $Source, [string] $Target) {
    Get-ChildItem -LiteralPath $Target -Recurse -File -Filter '*.old-yagobi' -ErrorAction SilentlyContinue |
        Remove-Item -Force -ErrorAction SilentlyContinue
    $root = (Get-Item -LiteralPath $Source).FullName.TrimEnd('\', '/')
    $failed = @()
    foreach ($file in (Get-ChildItem -LiteralPath $root -Recurse -File)) {
        $relative = $file.FullName.Substring($root.Length).TrimStart('\', '/')
        $destination = Join-Path $Target $relative
        [void] [IO.Directory]::CreateDirectory((Split-Path -Parent $destination))
        $copied = $false
        for ($attempt = 0; $attempt -lt 6 -and -not $copied; $attempt++) {
            try { Copy-Item -LiteralPath $file.FullName -Destination $destination -Force -ErrorAction Stop; $copied = $true }
            catch {
                if (Test-Path -LiteralPath $destination) {
                    $aside = $destination + '.' + [guid]::NewGuid().ToString('N').Substring(0, 8) + '.old-yagobi'
                    try { Move-Item -LiteralPath $destination -Destination $aside -Force -ErrorAction Stop } catch { }
                }
                Start-Sleep -Milliseconds 500
            }
        }
        if (-not $copied) { $failed += $relative }
    }
    if ($failed.Count -gt 0) {
        throw ('Yagobi 파일을 바꾸지 못했습니다(다른 프로그램이 사용 중): ' + ($failed -join ', ') + '. 트레이 아이콘을 오른쪽 클릭 → Yagobi 끝내기로 완전히 끈 뒤 다시 설치해 주세요.')
    }
}

function Install-Yagobi([string] $Folder, [string] $Dotnet, [string] $WorkFolder) {
    # Yagobi.exe: the dashboard's own window. Built here (or shipped prebuilt) and kept in
    # %LOCALAPPDATA%\Programs\Yagobi; when that is not possible, an Edge app-window icon instead.
    $target = Join-Path ([Environment]::GetFolderPath('LocalApplicationData')) 'Programs/Yagobi'
    $source = $null
    $prebuilt = Join-Path $PSScriptRoot 'yagobi'
    if (Test-Path -LiteralPath (Join-Path $prebuilt 'Yagobi.exe') -PathType Leaf) { $source = $prebuilt }
    elseif ($Dotnet) {
        $project = Join-Path $PSScriptRoot 'src/Yagobi/Yagobi.csproj'
        if (Test-Path -LiteralPath $project -PathType Leaf) {
            Write-Host 'Yagobi 프로그램을 만들고 있습니다.'
            $out = Join-Path $WorkFolder 'yagobi'
            & $Dotnet publish $project -c Release --nologo -v quiet '-clp:ErrorsOnly;NoSummary' -nodeReuse:false '-p:UseSharedCompilation=false' -o $out | Out-Host
            Stop-BuildServers $Dotnet
            if ($LASTEXITCODE -eq 0 -and (Test-Path -LiteralPath (Join-Path $out 'Yagobi.exe') -PathType Leaf)) { $source = $out }
        }
    }
    if (-not $source) { return $false }
    $running = Stop-Yagobi
    [void] [IO.Directory]::CreateDirectory($target)
    Copy-YagobiFiles $source $target
    # Files from a downloaded zip can carry the 'from the internet' mark; Yagobi is opened through Explorer,
    # which would then show a SmartScreen warning.
    try { Get-ChildItem -LiteralPath $target -Recurse -File | Unblock-File -ErrorAction SilentlyContinue } catch { }
    $exe = Join-Path $target 'Yagobi.exe'
    Set-Content -LiteralPath (Join-Path $target 'Yagobi.ini') -Value ("Port=" + (Get-LivePort $Folder)) -Encoding ASCII
    New-YagobiShortcuts $exe
    Register-ZipUninstall $target $Folder
    if ($running -gt 0) { Start-Outside $exe $target }
    return $true
}

# zip-uninstall-v1 (12-05 FM코리아 "Yagobi 안보이네요"): a ZIP install was missing from Windows 설정 → 앱, so it could
# only be removed by hand. Lists it there with uninstall.ps1 (the same two choices as 야고비 설치·관리). When 야고비
# 설치·관리 has its own entry, that one stays.
function Register-ZipUninstall([string] $Target, [string] $Folder, [bool] $Recap = $false) {
    if ($FromSetup) { return }
    $script = Join-Path $PSScriptRoot 'uninstall.ps1'
    if (-not (Test-Path -LiteralPath $script -PathType Leaf)) { return }
    try {
        [void] [IO.Directory]::CreateDirectory($Target)
        Copy-Item -LiteralPath $script -Destination (Join-Path $Target 'uninstall.ps1') -Force
        $key = 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Uninstall\Yagobi'
        $old = Get-ItemProperty -LiteralPath $key -ErrorAction SilentlyContinue
        if ($old -and $old.UninstallString -and $old.UninstallString -notmatch 'uninstall\.ps1') { return }
        $run = 'powershell.exe -NoProfile -ExecutionPolicy Bypass -File "' + (Join-Path $Target 'uninstall.ps1') + '" -GameDir "' + $Folder + '"'
        [void] (New-Item -Path $key -Force)
        $icon = if ($Recap) { Join-Path $env:WINDIR 'System32\WindowsPowerShell\v1.0\powershell.exe' } else { Join-Path $Target 'Yagobi.exe' }
        foreach ($pair in @(@('DisplayName', 'Yagobi · 야고비 (FM27)'), @('Publisher', 'YagoBi123 (무료 팬 프로젝트)'), @('DisplayIcon', $icon), @('Comments', $(if ($Recap) { '결산만' } else { '기본판' })),
                            @('InstallLocation', $Target), @('UninstallString', $run), @('QuietUninstallString', $run + ' -Quiet'))) {
            Set-ItemProperty -LiteralPath $key -Name $pair[0] -Value $pair[1]
        }
        Set-ItemProperty -LiteralPath $key -Name 'NoRepair' -Value 1 -Type DWord
    } catch { }
}

# recap-v1 (jacob 12-06 "설치할 때 게임 안 시즌 결산만"): the 결산만 form of this edition = the mod with recap-only.txt
# beside its DLL. The mod then starts no Yagobi server and reads nothing during matches; only the season review inside
# FM27 (Ctrl+F6) is there. Which form: -RecapOnly on/off when asked (야고비 설치·관리), else the 결산만 ZIP's own
# recap-only.txt beside this script, else what is installed now (so an in-game update keeps the form it found).
$RecapMarkerName = 'recap-only.txt'
function Get-RecapChoice([string] $Folder) {
    if ($RecapOnly -eq 'on') { return $true }
    if ($RecapOnly -eq 'off') { return $false }
    if (Test-Path -LiteralPath (Join-Path $PSScriptRoot $RecapMarkerName) -PathType Leaf) { return $true }
    return (Test-Path -LiteralPath (Join-Path (Get-PluginHome $Folder) $RecapMarkerName) -PathType Leaf)
}

# feed-v1 (jacob 12-23 "설치 때 고르기"): the two overlay kinds are the 결산만 form plus overlays.txt ("recap" = with the season
# review, "only" = overlays alone). -Overlays off/recap/only when asked (야고비 설치·관리), else the ZIP's own overlays.txt,
# else what is installed now, so an in-game update keeps the kind it found.
$OverlayMarkerName = 'overlays.txt'
function Get-OverlayChoice([string] $Folder, [bool] $Recap) {
    if (-not $Recap -or $Overlays -eq 'off') { return '' }
    if ($Overlays -in 'recap', 'only') { return $Overlays }
    foreach ($at in $PSScriptRoot, (Get-PluginHome $Folder)) {
        $file = Join-Path $at $OverlayMarkerName
        if (Test-Path -LiteralPath $file -PathType Leaf) {
            if ([IO.File]::ReadAllText($file).Trim() -eq 'only') { return 'only' } else { return 'recap' }
        }
    }
    return ''
}
function Set-OverlayForm([string] $Folder, [string] $Kind) {
    $marker = Join-Path $Folder "BepInEx/plugins/YagobiRecap/$OverlayMarkerName"
    if ($Kind) { [IO.File]::WriteAllText($marker, $Kind, (New-Object Text.UTF8Encoding($false))) }
    else {   # nothing else runs the match scripts, so their engine need not lie there
        foreach ($name in $OverlayMarkerName, 'Jint.dll', 'Acornima.dll') {
            Remove-Item -LiteralPath (Join-Path $Folder "BepInEx/plugins/YagobiRecap/$name") -Force -ErrorAction SilentlyContinue
        }
    }
}

# 결산만 after the copy: the marker in, the Yagobi screen files out (the mod carries them inside its DLL as well, so
# turning 야고비 전부 on again needs nothing from here). 야고비 전부: the marker out.
function Set-RecapForm([string] $Folder, [bool] $Recap, [string] $Kind = '') {
    $plugin = Join-Path $Folder 'BepInEx/plugins/YagobiRecap'
    $marker = Join-Path $plugin $RecapMarkerName
    if ($Recap) {
        [IO.File]::WriteAllText($marker, "$(if ($Kind -eq 'only') { '오버레이만: 게임 안 오버레이만' } elseif ($Kind) { '시즌 결산 + 오버레이: 게임 안 시즌 결산과 오버레이만' } else { '결산만: 게임 안 시즌 결산만' }) (야고비 프로그램 없음). 이 파일은 지우지 마세요. 야고비 전부로 바꾸려면 시작 메뉴의 야고비 설치·관리 › 판 바꾸기.`r`n", (New-Object Text.UTF8Encoding($true)))
        foreach ($live in @((Join-Path $plugin 'live')) + @(Get-ChildItem -LiteralPath (Join-Path $plugin 'core') -Directory -ErrorAction SilentlyContinue | ForEach-Object { Join-Path $_.FullName 'live' })) {
            if (Test-Path -LiteralPath $live) { Remove-Item -LiteralPath $live -Recurse -Force -ErrorAction SilentlyContinue }
        }
    }
    elseif (Test-Path -LiteralPath $marker) { Remove-Item -LiteralPath $marker -Force -ErrorAction SilentlyContinue }
}

# 결산만 from a ZIP: a Yagobi program left by an earlier 야고비 전부 install goes (its window could only wait for a
# game that no longer talks to it). The records in %LOCALAPPDATA%\Yagobi stay, and so does 야고비 설치·관리.
# rh-v1 (PC 211: the 결산만 auto-update wrote no line in %LOCALAPPDATA%\Yagobi\setup\history.txt): same tab format as YagobiManager History
function Add-RecapHistory([string] $folder) {
    $ver = Get-PackageVersion   # hot-v1: the loader's own number is not 야고비's
    if (-not $ver) { return }
    $dir = Join-Path ([Environment]::GetFolderPath('LocalApplicationData')) 'Yagobi/setup'
    New-Item -ItemType Directory -Force -Path $dir | Out-Null
    $file = Join-Path $dir 'history.txt'
    $action = if ($Quiet) { '업데이트' } else { '설치' }
    $line = (Get-Date).ToString('yyyy-MM-dd HH:mm', [Globalization.CultureInfo]::InvariantCulture) + "`t" + $ver + "`t$(if ($overlayKind -eq 'only') { 'overlay' } elseif ($overlayKind) { 'recap-overlay' } else { 'recap' })`t" + $action
    $lines = @(); if (Test-Path $file) { $lines = @([IO.File]::ReadAllLines($file, [Text.Encoding]::UTF8)) }
    $lines += $line
    [IO.File]::WriteAllLines($file, [string[]] $lines, (New-Object Text.UTF8Encoding($false)))
}

function Remove-YagobiProgram {
    $target = Join-Path ([Environment]::GetFolderPath('LocalApplicationData')) 'Programs/Yagobi'
    foreach ($place in @([Environment]::GetFolderPath('Desktop'), [Environment]::GetFolderPath('Programs'), (Join-Path ([Environment]::GetFolderPath('Programs')) 'Yagobi'))) {
        if (-not $place) { continue }
        $link = Join-Path $place 'Yagobi.lnk'
        if (Test-Path -LiteralPath $link) { Remove-Item -LiteralPath $link -Force -ErrorAction SilentlyContinue }
    }
    if (-not (Test-Path -LiteralPath (Join-Path $target 'Yagobi.exe'))) { return }
    [void] (Stop-Yagobi)
    foreach ($item in @(Get-ChildItem -LiteralPath $target -Force)) {
        if ($item.Name -in @('Yagobi-Setup.exe', 'package', 'uninstall.ps1')) { continue }
        Remove-Item -LiteralPath $item.FullName -Recurse -Force -ErrorAction SilentlyContinue
    }
    Write-Host '결산만: 야고비 프로그램은 지웠어요. 기록(Y코인 · 카드 · 기록실)은 그대로 남아서 나중에 야고비 전부를 다시 켜면 이어져요.'
}

# mgr-fresh-v1 (PC check 12-24): an update from inside 야고비 or FM runs this script from the zip, which carries no
# 야고비 설치·관리 program, so the old one stayed and '판 바꾸기' there put the old version back. The new version's
# setup program is fetched from the same release (size and SHA-256 as GitHub lists them) and takes its place.
# Only where one is installed and older. Never fails the install: on any problem the old one simply stays.
function Update-Manager([string] $Version, [string] $Api = 'https://api.github.com/repos/YagoBi123/FM27-Season-Recap-KR/releases/tags/v', [string] $Folder) {
    if ($FromSetup -or $Version -notmatch '^\d+\.\d+\.\d+$') { return }
    if (-not $Folder) { $Folder = Join-Path ([Environment]::GetFolderPath('LocalApplicationData')) 'Programs/Yagobi' }
    $manager = Join-Path $Folder 'Yagobi-Setup.exe'
    if (-not (Test-Path -LiteralPath $manager -PathType Leaf)) { return }
    $part = $manager + '.part'
    try {
        $info = [Diagnostics.FileVersionInfo]::GetVersionInfo($manager)
        if ((New-Object Version ($info.FileMajorPart, $info.FileMinorPart, $info.FileBuildPart)) -ge [Version] $Version) { return }
        Write-Host '야고비 설치·관리 프로그램도 새 버전으로 바꾸고 있어요.'
        $web = New-Object Net.WebClient
        try {
            $web.Encoding = [Text.Encoding]::UTF8
            $web.Headers['User-Agent'] = 'Yagobi-Setup'
            $name = "Yagobi-Setup-v$Version.exe"
            $asset = @(($web.DownloadString($Api + $Version) | ConvertFrom-Json).assets | Where-Object { $_.name -eq $name }) | Select-Object -First 1
            if (-not $asset -or $asset.digest -notmatch '^sha256:([0-9a-fA-F]{64})$') { throw '릴리스에서 파일을 확인하지 못했어요' }
            $sha = $Matches[1]
            $web.Headers['User-Agent'] = 'Yagobi-Setup'
            $web.DownloadFile($asset.browser_download_url, $part)
        }
        finally { $web.Dispose() }
        if ((Get-Item -LiteralPath $part).Length -ne [long] $asset.size -or (Get-FileHash -LiteralPath $part -Algorithm SHA256).Hash -ne $sha) { throw '받은 파일이 원본과 달라요' }
        Move-Item -LiteralPath $part -Destination $manager -Force -ErrorAction Stop
        $key = 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Uninstall\Yagobi'
        $old = Get-ItemProperty -LiteralPath $key -ErrorAction SilentlyContinue
        if ($old -and $old.UninstallString -match 'Yagobi-Setup\.exe') { Set-ItemProperty -LiteralPath $key -Name 'DisplayVersion' -Value $Version }
        Write-Host "야고비 설치·관리 프로그램: v$Version"
    }
    catch {
        Remove-Item -LiteralPath $part -Force -ErrorAction SilentlyContinue
        Write-Host ('야고비 설치·관리 프로그램은 예전 버전 그대로예요: ' + $_.Exception.Message)
    }
}

# The version this package builds.
function Get-PackageVersion {
    try { if ((Get-Content -LiteralPath (Join-Path $PSScriptRoot 'src/SeasonReview/SeasonReview.csproj') -Raw) -match '<Version>\s*([\d.]+)') { return $Matches[1] } } catch { }
    return ''
}

# rh-v2 (PC 12-24): an update from inside 야고비 left no line in 설치 기록. Same tab format as YagobiManager's History.
function Add-ZipHistory([string] $Edition, [string] $Dir) {
    $ver = Get-PackageVersion
    if (-not $ver) { return }
    if (-not $Dir) { $Dir = Join-Path ([Environment]::GetFolderPath('LocalApplicationData')) 'Yagobi/setup' }
    [void] [IO.Directory]::CreateDirectory($Dir)
    $file = Join-Path $Dir 'history.txt'
    $lines = @(); if (Test-Path -LiteralPath $file) { $lines = @([IO.File]::ReadAllLines($file, [Text.Encoding]::UTF8)) }
    $action = if ($lines.Count) { '업데이트' } else { '설치' }
    $lines += (Get-Date).ToString('yyyy-MM-dd HH:mm', [Globalization.CultureInfo]::InvariantCulture) + "`t$ver`t$Edition`t$action`t"
    [IO.File]::WriteAllLines($file, [string[]] @($lines | Select-Object -Last 40), (New-Object Text.UTF8Encoding($false)))
}

function Save-GameFolder([string] $Cache, [string] $Folder) {
    # Remembered for Setup's uninstaller (it removes the mod from this folder).
    try { Set-Content -LiteralPath (Join-Path $Cache 'gamedir.txt') -Value $Folder -Encoding UTF8 } catch { }
}

function Test-GameFiles([string] $Folder) {
    if (-not $Folder) { return $false }
    foreach ($file in @('fm.exe', 'GameAssembly.dll', 'fm_Data/il2cpp_data/Metadata/global-metadata.dat')) {
        if (-not (Test-Path -LiteralPath (Join-Path $Folder $file) -PathType Leaf)) { return $false }
    }
    return $true
}

function Get-SteamRoots {
    foreach ($key in @('HKCU:\Software\Valve\Steam', 'HKLM:\SOFTWARE\WOW6432Node\Valve\Steam', 'HKLM:\SOFTWARE\Valve\Steam')) {
        $entry = Get-ItemProperty -LiteralPath $key -ErrorAction SilentlyContinue
        if ($entry.SteamPath) { $entry.SteamPath }
        if ($entry.InstallPath) { $entry.InstallPath }
    }
    foreach ($programFiles in @(${env:ProgramFiles(x86)}, $env:ProgramFiles)) {
        if ($programFiles) { Join-Path $programFiles 'Steam' }
    }
}

function Find-SteamGame([string[]] $Roots) {
    # #180: a library on a drive that is no longer there (old external SSD still listed in libraryfolders.vdf) made
    # Join-Path throw and stopped the whole install; every root and library is now checked on its own and skipped
    # when it cannot be read.
    foreach ($root in ($Roots | Where-Object { $_ } | Select-Object -Unique)) {
        $libraries = @($root)
        try { $libraryFile = Join-Path $root 'steamapps/libraryfolders.vdf' } catch { continue }
        if (Test-Path -LiteralPath $libraryFile -PathType Leaf -ErrorAction SilentlyContinue) {
            $body = Get-Content -LiteralPath $libraryFile -Raw -Encoding UTF8
            foreach ($match in [regex]::Matches($body, '(?i)"path"\s*"([^"\r\n]+)"')) {
                $libraries += $match.Groups[1].Value.Replace('\\', '\')
            }
        }
        foreach ($library in ($libraries | Select-Object -Unique)) {
            if (-not $library -or -not (Test-Path -LiteralPath $library -PathType Container -ErrorAction SilentlyContinue)) { continue }
            try { $steamApps = Join-Path $library 'steamapps' } catch { continue }
            $manifest = Join-Path $steamApps "appmanifest_$SteamAppId.acf"
            if (-not (Test-Path -LiteralPath $manifest -PathType Leaf)) { continue }
            $entry = [regex]::Match((Get-Content -LiteralPath $manifest -Raw -Encoding UTF8), '(?i)"installdir"\s*"([^"\\/:\r\n]+)"')
            if (-not $entry.Success -or $entry.Groups[1].Value -in @('.', '..')) { continue }
            $folder = Join-Path (Join-Path $steamApps 'common') $entry.Groups[1].Value
            if (Test-GameFiles $folder) { return (Resolve-Path -LiteralPath $folder).ProviderPath }
        }
    }
}

function Select-GameFolder {
    Add-Type -AssemblyName System.Windows.Forms
    $dialog = New-Object System.Windows.Forms.FolderBrowserDialog
    try {
        $dialog.Description = 'FM27의 fm.exe 파일이 들어 있는 게임 폴더를 선택하세요.'
        $dialog.ShowNewFolderButton = $false
        if ($dialog.ShowDialog() -eq [System.Windows.Forms.DialogResult]::OK) { return $dialog.SelectedPath }
    }
    finally { $dialog.Dispose() }
}

# gp-v1: FM27 from the Xbox app (Game Pass) lives in X:\XboxGames\Football Manager 27\Content.
function Test-XboxFolder([string] $Folder) {
    return [bool] ($Folder -and ($Folder.TrimEnd('\', '/') -match '(?i)\\XboxGames\\[^\\]*(Football Manager 27|FM ?27)[^\\]*\\Content$'))
}

function Find-XboxGame {
    foreach ($drive in @([IO.DriveInfo]::GetDrives())) {
        try {
            if ($drive.DriveType -ne 'Fixed' -or -not $drive.IsReady) { continue }
            $root = Join-Path $drive.RootDirectory.FullName 'XboxGames'
            if (-not (Test-Path -LiteralPath $root -PathType Container)) { continue }
            foreach ($game in @(Get-ChildItem -LiteralPath $root -Directory -ErrorAction SilentlyContinue)) {
                $content = Join-Path $game.FullName 'Content'
                if ((Test-XboxFolder $content) -and (Test-GameFiles $content)) { return $content }
            }
        }
        catch { }
    }
}

function Resolve-GameFolder([string] $RequestedFolder, [string] $SteamGame) {
    if (-not $RequestedFolder) {
        if ($SteamGame) { return $SteamGame }
        $xbox = Find-XboxGame
        if ($xbox) { Write-Host "게임패스(Xbox 앱) FM27을 찾았습니다: $xbox"; $RequestedFolder = $xbox }
        else { $RequestedFolder = Select-GameFolder }
    }
    if (-not $RequestedFolder) { throw 'FM27 게임 폴더 선택이 취소됐습니다.' }
    $folder = (Resolve-Path -LiteralPath $RequestedFolder.Trim().Trim('"')).ProviderPath
    if (-not (Test-GameFiles $folder)) {
        throw 'fm.exe, GameAssembly.dll, fm_Data가 있는 FM27 게임 폴더를 선택하세요.'
    }
    $appInfo = Join-Path $folder 'fm_Data/app.info'
    $isFM27 = ((Split-Path -Leaf $folder) -eq 'Football Manager 27') -or ($folder -eq $SteamGame) -or (Test-XboxFolder $folder)
    if (Test-Path -LiteralPath $appInfo -PathType Leaf) {
        $product = @(Get-Content -LiteralPath $appInfo -Encoding UTF8)
        if ($product.Count -gt 1 -and $product[1] -match '(?i)^Football Manager \d{2}\b') {
            $isFM27 = $product[1] -match '(?i)^Football Manager 27\b'
        }
    }
    if (-not $isFM27) { throw '선택한 폴더에서 Football Manager 27 설치를 확인하지 못했습니다.' }
    return $folder
}

function Get-MissingFiles([string] $Folder, [string[]] $RelativePaths) {
    foreach ($relative in $RelativePaths) {
        $file = Get-Item -LiteralPath (Join-Path $Folder $relative) -ErrorAction SilentlyContinue
        if (-not $file -or $file.PSIsContainer -or $file.Length -eq 0) { $relative }
    }
}

function Receive-VerifiedZip([string] $Uri, [string] $SaveAs, [string] $Algorithm, [string] $ExpectedHash) {
    # curl.exe (built into Windows 10/11) shows a progress bar and has no overall time limit;
    # Invoke-WebRequest is the fallback for older systems.
    $curl = Join-Path $env:SystemRoot 'System32\curl.exe'
    $done = $false
    if (Test-Path -LiteralPath $curl) {
        & $curl -L --fail --retry 3 --connect-timeout 30 --progress-bar -o $SaveAs $Uri
        $done = ($LASTEXITCODE -eq 0) -and (Test-Path -LiteralPath $SaveAs)
        if (-not $done) { Write-Host '다른 방법으로 다시 내려받습니다.' }
    }
    if (-not $done) {
        $ProgressPreference = 'SilentlyContinue'
        Invoke-WebRequest -Uri $Uri -OutFile $SaveAs -UseBasicParsing -TimeoutSec 3600
    }
    if (-not $ExpectedHash) { return }
    Write-Host '내려받은 파일을 확인하고 있습니다.'
    if ((Get-FileHash -LiteralPath $SaveAs -Algorithm $Algorithm).Hash -ne $ExpectedHash) {
        throw '다운로드한 파일을 확인하지 못했습니다. 설치 파일을 다시 실행해 주세요.'
    }
}

# ver-proxy-v1 (FM코리아 12-25 "winhttp.dll은 없고 version.dll로 고쳐 써요"): BepInEx is started by one small file (Doorstop) next to
# fm.exe. It ships as winhttp.dll, and BepInEx's own help says to rename it to version.dll when that does not work, so both
# names count here. Other programs also use the name version.dll: only a file that holds Doorstop's settings file name is ours.
function Test-Doorstop([string] $File) {
    try {
        if (-not (Test-Path -LiteralPath $File -PathType Leaf)) { return $false }
        $size = (New-Object IO.FileInfo $File).Length
        if ($size -eq 0 -or $size -gt 4MB) { return $false }
        $text = [Text.Encoding]::GetEncoding(28591).GetString([IO.File]::ReadAllBytes($File))
        return $text.IndexOf(('doorstop_config.ini'.ToCharArray() -join "`0"), [StringComparison]::Ordinal) -ge 0   # UTF-16 in the DLL
    }
    catch { return $false }
}

# The name BepInEx's start file has in this game folder (winhttp.dll when there is none yet).
function Get-LoaderProxy([string] $Folder) {
    if (Test-Doorstop (Join-Path $Folder 'version.dll')) { return 'version.dll' }
    return 'winhttp.dll'
}

function Copy-LoaderFiles([string] $Source, [string] $Destination) {
    $proxy = Get-LoaderProxy $Destination   # a second start file under the other name is never added
    $filesToCopy = foreach ($file in (Get-ChildItem -LiteralPath $Source -File -Force -Recurse)) {
        $relative = $file.FullName.Substring($Source.Length + 1)
        if ($relative -eq 'changelog.txt') { continue }
        if ($relative -eq 'winhttp.dll') { $relative = $proxy }
        $target = Join-Path $Destination $relative
        if (Test-Path -LiteralPath $target) {
            if ($relative -eq 'doorstop_config.ini' -and
                (Get-Content -LiteralPath $target -Raw) -match '(?im)^\s*target_assembly\s*=\s*BepInEx[/\\]+core[/\\]+BepInEx\.Unity\.IL2CPP\.dll\s*$') { continue }
            if (-not (Test-Path -LiteralPath $target -PathType Leaf) -or
                (Get-FileHash -LiteralPath $target).Hash -ne (Get-FileHash -LiteralPath $file.FullName).Hash) {
                throw "기존 게임 로더 파일과 충돌합니다. 기존 파일을 유지했습니다. 대상: $relative"
            }
            continue
        }
        [pscustomobject]@{ From = $file.FullName; To = $target; IsBootstrap = $relative -eq $proxy }
    }

    # Copy the proxy last. A retry can reuse files already copied from the verified archive.
    foreach ($file in ($filesToCopy | Sort-Object IsBootstrap)) {
        [void] [IO.Directory]::CreateDirectory((Split-Path -Parent $file.To))
        [IO.File]::Copy($file.From, $file.To)
    }
}

function Install-Loader([string] $Folder, [string] $WorkFolder) {
    Mark 'step loader'
    Write-Host '게임에서 모드를 읽는 데 필요한 파일을 준비하고 있습니다.'
    $zip = Join-Path $WorkFolder 'bepinex.zip'
    $staged = Join-Path $WorkFolder 'loader'
    Receive-VerifiedZip $LoaderUri $zip 'SHA256' $LoaderHash
    Expand-Archive -LiteralPath $zip -DestinationPath $staged
    Copy-LoaderFiles $staged $Folder
}

function Get-GameProcess([string] $Folder) {
    # fm-run-v2 (FM코리아 12-11: 'FM27이 켜져 있어요' after closing FM, killing it and a reboot): another program named fm.exe whose
    # path Windows would not show counted as FM27. Now: its path is this game's fm.exe, or (path hidden) its window says Football Manager.
    $expected = Join-Path $Folder 'fm.exe'
    try { $expected = [IO.Path]::GetFullPath($expected) } catch { }
    Get-Process -Name fm -ErrorAction SilentlyContinue | Where-Object {
        $p = $null; try { $p = $_.Path } catch { }
        if ($p) { try { [IO.Path]::GetFullPath($p) -eq $expected } catch { $p -eq $expected } }
        else { "$($_.MainWindowTitle)" -match 'Football Manager|FM ?27' }
    }
}

function Wait-ForGameExit([string] $Folder, [string] $Why = 'game') {
    $found = @(Get-GameProcess $Folder)
    if (-not $found) { return }
    foreach ($g in $found) { $gp = $null; try { $gp = $g.Path } catch { }; Write-Host "FM27 켜짐 확인: pid $($g.Id) · $(if ($gp) { $gp } else { '(경로 안 보임)' }) · 창 '$($g.MainWindowTitle)'" }   # fm-run-v2: for a report
    Mark "wait $Why"
    while (Get-GameProcess $Folder) { Start-Sleep -Seconds 1 }
    Mark 'wait-end'
}

function Initialize-Game([string] $Folder, [string] $SteamGame, [string[]] $InteropPaths) {
    if (-not (Get-MissingFiles $Folder $InteropPaths)) { return }
    Mark 'step firstrun'
    Write-Host 'FM27이 열리면 메인 메뉴까지 기다린 뒤 게임을 종료해 주세요. 종료하면 설치를 이어갑니다.'
    $detected = $false
    try {
        if ($Folder -eq $SteamGame) { Start-Process "steam://rungameid/$SteamAppId" }
        else { Start-Process -FilePath (Join-Path $Folder 'fm.exe') -WorkingDirectory $Folder }
        for ($seconds = 0; $seconds -lt 45; $seconds++) {
            if (Get-GameProcess $Folder) {
                $detected = $true
                Wait-ForGameExit $Folder 'firstrun'
                break
            }
            if (-not (Get-MissingFiles $Folder $InteropPaths)) {
                $detected = $true
                break
            }
            Start-Sleep -Seconds 1
        }
    }
    catch { Write-Host 'FM27 자동 실행을 확인하지 못했습니다.' }
    if (-not $detected -and $Quiet) {
        # The setup window asks the person to start FM27 from Steam; the files appear on that start.
        Mark 'wait firstrun-manual'
        for ($seconds = 0; $seconds -lt 3600 -and -not (Get-GameProcess $Folder) -and (Get-MissingFiles $Folder $InteropPaths); $seconds++) { Start-Sleep -Seconds 1 }
        Mark 'wait-end'
        Wait-ForGameExit $Folder 'firstrun'
    }
    elseif (-not $detected) {
        [void] (Read-Host 'Steam(게임패스는 Xbox 앱)에서 FM27을 열고 메인 메뉴에 도착하면 종료한 뒤 Enter를 눌러 주세요')
        Wait-ForGameExit $Folder
    }
    $missing = @(Get-MissingFiles $Folder $InteropPaths)
    if ($missing.Count -gt 0) {
        throw "FM27 첫 실행에서 모드 파일을 만들지 못했습니다. 게임 폴더의 BepInEx\LogOutput.log를 확인해 주세요. 누락: $($missing[0])"
    }
}

function Test-Sdk([string] $Dotnet) {
    if (-not $Dotnet -or -not (Test-Path -LiteralPath $Dotnet -PathType Leaf)) { return $false }
    try { $installed = & $Dotnet --list-sdks 2>$null }
    catch { return $false }
    if ($LASTEXITCODE -ne 0) { return $false }
    foreach ($entry in $installed) {
        if ($entry -match '^(\d+)\.' -and [int] $Matches[1] -ge 6) { return $true }
    }
    return $false
}

function Test-OldWindows {
    try {
        $os = [Environment]::OSVersion.Version
        if ($os.Major -lt 10) { return $true }
        if ($os.Build -lt 19045) { return $true }
        if ($os.Build -eq 19045) {
            $patch = 0
            try { $patch = [int] (Get-ItemProperty -Path 'HKLM:\SOFTWARE\Microsoft\Windows NT\CurrentVersion' -Name UBR -ErrorAction Stop).UBR } catch { $patch = 0 }
            if ($patch -gt 0 -and $patch -lt 5007) { return $true }
        }
    }
    catch { }
    return $false
}

function Test-MicrosoftFile([string] $File) {
    try {
        $signature = Get-AuthenticodeSignature -FilePath $File
        if ($signature.Status -ne 'Valid') { return $false }
        return ([string] $signature.SignerCertificate.Subject) -like '*O=Microsoft Corporation*'
    }
    catch { return $false }
}

function Get-Sdk([string] $CacheFolder, [string] $WorkFolder, [bool] $Old = $false) {
    if (-not $Old) { $Old = [bool] (Test-OldWindows) }
    $version = $SdkVersion
    $uri = $SdkUri
    $hash = $SdkHash
    if ($Old) {
        # Not the SDK on PATH here: a newer one installed on this PC would be picked and stop the same way.
        $version = $OldSdkVersion
        $uri = $OldSdkUri
        $hash = ''
    }
    else {
        $installed = Get-Command dotnet -CommandType Application -ErrorAction SilentlyContinue | Select-Object -First 1
        if ($installed -and (Test-Sdk $installed.Source)) { return $installed.Source }
    }
    $sdkFolder = Join-Path $CacheFolder "sdk-$version"
    $dotnet = Join-Path $sdkFolder 'dotnet.exe'
    if (Test-Sdk $dotnet) { return $dotnet }

    if ($Old) { Write-Host '이 PC의 윈도우에 맞는 빌드 도구(.NET SDK 8)를 사용합니다.' }
    Mark 'step sdk'
    Write-Host '모드를 만들 때 필요한 도구(.NET SDK, 약 300MB)를 자동으로 내려받습니다. 처음 한 번만 시간이 걸립니다(인터넷 속도에 따라 수 분~20분).'
    $zip = Join-Path $WorkFolder ("sdk-$version.zip")
    # sdk-unzip-v1 (FM코리아 12-20 'ExtractToDirectory 호출 예외'): the SDK unzips to ~1 GB of deep paths. It now unzips next to the
    # cache (short path, under Windows' 260-character limit even with a long user name), checks free space first, and on a failure
    # (broken download, file held by antivirus) downloads and unzips once more before stopping with a clear message.
    $staged = Join-Path $CacheFolder ("u" + [guid]::NewGuid().ToString('N').Substring(0, 6))
    # Fable S-2: a closed installer leaves its unzip folder behind (install.lock keeps two installs apart, so old ones can go).
    Get-ChildItem -LiteralPath $CacheFolder -Directory -ErrorAction SilentlyContinue | Where-Object { $_.Name -match '^u[0-9a-f]{6}$' } |
        ForEach-Object { Remove-Item -LiteralPath $_.FullName -Recurse -Force -ErrorAction SilentlyContinue }
    Receive-VerifiedZip $uri $zip 'SHA512' $hash
    Write-Host '압축을 풀고 있습니다. 파일이 많아 몇 분 걸릴 수 있습니다. 창을 닫지 마세요.'
    # ZipFile is much faster than Expand-Archive in Windows PowerShell 5.1.
    Add-Type -AssemblyName System.IO.Compression.FileSystem
    $free = $null
    try { $free = (New-Object IO.DriveInfo ([IO.Path]::GetPathRoot($CacheFolder))).AvailableFreeSpace } catch { }
    if ($null -ne $free -and $free -lt 2GB) {
        throw ("드라이브 " + [IO.Path]::GetPathRoot($CacheFolder) + " 남은 공간이 부족합니다 (지금 " + [math]::Round($free / 1GB, 1) + "GB). 2GB 이상 비운 뒤 설치 파일을 다시 실행해 주세요.")
    }
    for ($try = 1; $try -le 2; $try++) {
        try {
            if (Test-Path -LiteralPath $staged) { Remove-Item -LiteralPath $staged -Recurse -Force -ErrorAction SilentlyContinue }
            [IO.Compression.ZipFile]::ExtractToDirectory($zip, $staged)
            break
        }
        catch {
            $why = $_.Exception.GetBaseException().Message
            Remove-Item -LiteralPath $staged -Recurse -Force -ErrorAction SilentlyContinue
            if ($try -ge 2) {
                throw ("빌드 도구 압축을 풀지 못했습니다: $why`n" +
                    "· 드라이브 남은 공간(2GB 이상)을 확인해 주세요.`n" +
                    "· 백신(알약·V3 등)이 막았다면 잠시 끄거나 예외로 두고 다시 실행해 주세요.`n" +
                    "· 그래도 안 되면 %LOCALAPPDATA%\SeasonRecapKR 폴더를 지우고 다시 실행해 주세요.")
            }
            Write-Host "압축 풀기에 실패해서 다시 내려받습니다. ($why)" -ForegroundColor Yellow
            Remove-Item -LiteralPath $zip -Force -ErrorAction SilentlyContinue
            Receive-VerifiedZip $uri $zip 'SHA512' $hash
        }
    }
    Remove-Item -LiteralPath $zip -Force -ErrorAction SilentlyContinue
    Write-Host '빌드 도구 준비 완료.'
    $stagedDotnet = Join-Path $staged 'dotnet.exe'
    # No fixed checksum for this one: the file must carry Microsoft's own signature.
    if ($Old -and -not (Test-MicrosoftFile $stagedDotnet)) { Remove-Item -LiteralPath $staged -Recurse -Force -ErrorAction SilentlyContinue; throw '내려받은 빌드 도구의 서명을 확인하지 못했습니다. 설치 파일을 다시 실행해 주세요.' }
    if (-not (Test-Sdk $stagedDotnet)) { Remove-Item -LiteralPath $staged -Recurse -Force -ErrorAction SilentlyContinue; throw '빌드 도구 준비에 실패했습니다.' }
    if (Test-Path -LiteralPath $sdkFolder) {
        # Recover from an unusable local cache without replacing unrelated files.
        Move-Item -LiteralPath $sdkFolder -Destination "$sdkFolder.invalid-$([guid]::NewGuid().ToString('N'))"
    }
    Move-Item -LiteralPath $staged -Destination $sdkFolder
    return (Join-Path $sdkFolder 'dotnet.exe')
}

# v5.17.4 (GitHub #5): BepInEx builds before be.785 lose the value names this mod asks the game for, so nothing is
# ever read ("감독 중인 구단과 시즌을 확인할 수 없습니다"). Other mods often bring such an old BepInEx. It is moved to a
# backup folder and replaced by the verified be.793, after asking (other mods use the same loader).
$MinLoaderBuild = 785
function Get-LoaderBuild([string] $Folder) {
    $core = Join-Path $Folder 'BepInEx/core/BepInEx.Core.dll'
    if (-not (Test-Path -LiteralPath $core -PathType Leaf)) { return 0 }
    try {
        $info = [Diagnostics.FileVersionInfo]::GetVersionInfo($core)
        $text = "$($info.ProductVersion) $($info.FileVersion)"
        if ($text -match 'be\.(\d+)') { return [int] $Matches[1] }
    }
    catch { }
    return 0
}

function Update-OldLoader([string] $Folder, [string] $WorkFolder) {
    $build = Get-LoaderBuild $Folder
    if ($build -le 0 -or $build -ge $MinLoaderBuild) { return }
    Write-Host ''
    Write-Host "이 게임 폴더의 BepInEx가 오래된 버전(be.$build)입니다. 이 버전으로는 시즌 결산·Yagobi가 게임 정보를 읽지 못합니다." -ForegroundColor Yellow
    Write-Host "BepInEx를 be.793으로 바꾸면 해결됩니다. 지금 쓰는 BepInEx는 지우지 않고 BepInEx\backup-be$build 폴더에 옮겨 둡니다."
    Write-Host '(다른 모드도 같은 BepInEx를 씁니다. 대부분 새 버전에서도 그대로 동작합니다.)'
    $answer = ''
    if ($Quiet) { $answer = $ReplaceLoader }
    else { try { $answer = Read-Host 'BepInEx를 be.793으로 바꿀까요? [Y/n]' } catch { $answer = 'y' } }
    if ($answer -and $answer.Trim() -match '^(n|no|아니|ㄴ)') {
        Write-Host 'BepInEx를 그대로 두었습니다. 이대로면 시즌 결산이 게임 정보를 읽지 못할 수 있습니다.' -ForegroundColor Yellow
        return
    }
    Mark 'step loader-update'
    $proxy = Get-LoaderProxy $Folder   # ver-proxy-v1: the new loader keeps the name this person uses
    $zip = Join-Path $WorkFolder 'bepinex-update.zip'
    $staged = Join-Path $WorkFolder 'loader-update'
    Receive-VerifiedZip $LoaderUri $zip 'SHA256' $LoaderHash
    Expand-Archive -LiteralPath $zip -DestinationPath $staged
    $backup = Join-Path $Folder ("BepInEx/backup-be$build")
    if (Test-Path -LiteralPath $backup) { $backup = $backup + '-' + (Get-Date -Format 'yyyyMMddHHmmss') }
    [void] [IO.Directory]::CreateDirectory($backup)
    # The loader itself, and the game's interop files it made: the new loader makes those again on the first start.
    foreach ($name in @('core', 'interop', 'cache')) {
        $path = Join-Path $Folder "BepInEx/$name"
        if (Test-Path -LiteralPath $path) { Move-Item -LiteralPath $path -Destination (Join-Path $backup $name) }
    }
    foreach ($name in (@('winhttp.dll', $proxy, 'doorstop_config.ini', '.doorstop_version') | Select-Object -Unique)) {
        $path = Join-Path $Folder $name
        if (Test-Path -LiteralPath $path) { Copy-Item -LiteralPath $path -Destination (Join-Path $backup $name) -Force }
    }
    foreach ($file in (Get-ChildItem -LiteralPath $staged -File -Force -Recurse)) {
        $relative = $file.FullName.Substring($staged.Length + 1)
        if ($relative -eq 'changelog.txt') { continue }
        if ($relative -eq 'winhttp.dll') { $relative = $proxy }
        $target = Join-Path $Folder $relative
        [void] [IO.Directory]::CreateDirectory((Split-Path -Parent $target))
        Copy-Item -LiteralPath $file.FullName -Destination $target -Force
    }
    # Both names held a start file: one is enough, the old winhttp.dll is in the backup folder.
    $second = Join-Path $Folder 'winhttp.dll'
    if ($proxy -ne 'winhttp.dll' -and (Test-Doorstop $second)) { Remove-Item -LiteralPath $second -Force }
    Write-Host "BepInEx를 be.793으로 바꿨습니다. (예전 파일: $backup)" -ForegroundColor Green
    Write-Host 'FM27 첫 실행은 준비 작업 때문에 평소보다 1~3분 더 걸립니다. 멈춘 게 아니니 기다려 주세요.' -ForegroundColor Yellow
}

# v5.17.4 (GitHub #4): an older copy of this mod in another folder (an old ZIP extracted straight into plugins,
# say) loads first with the same class names, and then this copy cannot start at all. Every Season Recap DLL
# outside the folder just installed is switched off (renamed to .dll.off, nothing is deleted).
function Disable-OtherCopies([string] $Folder, [string] $Keep) {
    $plugins = Join-Path $Folder 'BepInEx/plugins'
    if (-not (Test-Path -LiteralPath $plugins)) { return }
    $keepPath = [IO.Path]::GetFullPath((Join-Path $plugins $Keep)).TrimEnd('\', '/') + [IO.Path]::DirectorySeparatorChar
    foreach ($dll in (Get-ChildItem -LiteralPath $plugins -Filter '*.dll' -File -Recurse -ErrorAction SilentlyContinue)) {
        if ($dll.FullName.StartsWith($keepPath, [StringComparison]::OrdinalIgnoreCase)) { continue }
        $product = ''
        try { $vi = [Diagnostics.FileVersionInfo]::GetVersionInfo($dll.FullName); $product = "$($vi.ProductName) $($vi.FileDescription)" } catch { }
        if (Test-OtherMod $dll.FullName) { continue }   # name-v1: a mod of its own now, with its own names
        $ours = $dll.BaseName -like 'YagobiRecap*' -or $dll.BaseName -like 'SeasonRecap*' -or $dll.BaseName -like 'SeasonReview*' -or
            $product -like '*Season Recap*' -or $product -like '*SeasonReview*'
        if (-not $ours) { continue }
        $off = $dll.FullName + '.off'
        if (Test-Path -LiteralPath $off) { Remove-Item -LiteralPath $off -Force }
        Move-Item -LiteralPath $dll.FullName -Destination $off
        Write-Host ("예전 시즌 결산 파일을 껐습니다: plugins\" + $dll.FullName.Substring($plugins.Length + 1)) -ForegroundColor Yellow
    }
}

# Release ZIPs carry the plugin already built in bin/: no build tools are needed then.
function Install-Prebuilt([string] $Folder, [string] $WorkFolder, [string] $Prebuilt, [string] $Name) {
    $loader = @('BepInEx/core/BepInEx.Core.dll', 'BepInEx/core/BepInEx.Unity.IL2CPP.dll', (Get-LoaderProxy $Folder), 'doorstop_config.ini')
    $fresh = @(Get-MissingFiles $Folder $loader).Count -gt 0
    if ($fresh) { Install-Loader $Folder $WorkFolder }
    if (Get-GameProcess $Folder) {
        Write-Host 'FM27을 종료하면 시즌 결산 파일을 복사합니다.'
        Wait-ForGameExit $Folder
    }
    Mark 'step copy'
    Write-Host '시즌 결산 모드 파일을 복사하고 있습니다.'
    $target = Join-Path $Folder "BepInEx/plugins/$Name"
    [void] [IO.Directory]::CreateDirectory($target)
    foreach ($dll in (Get-ChildItem -LiteralPath $Prebuilt -Filter '*.dll' -File)) {
        Copy-Item -LiteralPath $dll.FullName -Destination $target -Force
    }
    $live = Join-Path $PSScriptRoot 'live'
    if (Test-Path -LiteralPath $live) {
        $liveTarget = Join-Path $target 'live'
        [void] [IO.Directory]::CreateDirectory($liveTarget)
        foreach ($file in (Get-ChildItem -LiteralPath $live -File)) {
            # own-live-v1 (PC 12-24): these two ship empty and are filled on the PC (the rating formula in the game, moved records)
            if ($file.Name -in @('mod-ystatcfg.js', 'mod-unpark.js') -and (Test-Path -LiteralPath (Join-Path $liveTarget $file.Name))) { continue }
            Copy-Item -LiteralPath $file.FullName -Destination $liveTarget -Force
        }
    }
    $lang = Join-Path $PSScriptRoot 'lang'
    if (Test-Path -LiteralPath $lang) {
        $langTarget = Join-Path $target 'lang'
        [void] [IO.Directory]::CreateDirectory($langTarget)
        foreach ($file in (Get-ChildItem -LiteralPath $lang -Filter '*.txt' -File)) {
            Copy-Item -LiteralPath $file.FullName -Destination $langTarget -Force
        }
    }
    if ($fresh) {
        Write-Host 'BepInEx를 처음 설치했습니다. FM27 첫 실행은 준비 작업 때문에 평소보다 1~3분 더 걸릴 수 있습니다. 멈춘 게 아니니 기다려 주세요.' -ForegroundColor Yellow
    }
}

# v5.19.4: BepInEx opens a black log window next to FM unless its config says otherwise. Yagobi does
# not need it, and players took it for an error, so a fresh BepInEx starts with it off.
# v5.21.5 (FM코리아 "업뎃 때마다 Enabled = false로 바뀐다"): only when there is no BepInEx.cfg yet. A config that
# exists is the player's own (some keep the console on for other mods' logs) and is never changed again.
function Set-QuietConsole([string] $Folder) {
    $dir = Join-Path $Folder 'BepInEx/config'
    if (Test-Path -LiteralPath (Join-Path $dir 'yagobi-keep-console.txt')) { return }
    $cfg = Join-Path $dir 'BepInEx.cfg'
    if (Test-Path -LiteralPath $cfg -PathType Leaf) { return }
    [void] [IO.Directory]::CreateDirectory($dir)
    [IO.File]::WriteAllText($cfg, "[Logging.Console]`r`n`r`nEnabled = false`r`n", (New-Object Text.UTF8Encoding($false)))
    Write-Host 'BepInEx 검은 로그 창은 꺼 둔 채로 시작해요. (BepInEx\config\BepInEx.cfg 의 [Logging.Console] Enabled 로 바꿀 수 있어요.)'
}

# hot-v1 (jacob 12-05 "매번 FM 껐다 킬 필요없게"): the plugin YagobiRecap.dll is a small loader that stays; the
# 야고비 itself is core/<version>/YagobiCore.bin. A normal install points core/current.txt at the new one (FM27 off).
# -StageCore (FM27 may be running): only the core is built and core/next.txt written last; the loader swaps it in at
# a quiet moment (never in a match), or at the next FM27 start when 'FM 켠 채로 바로 적용' is off.
function Get-CoreVersion {
    [xml] $p = Get-Content -LiteralPath (Join-Path $PSScriptRoot 'src/SeasonReview/SeasonReview.csproj') -Raw
    return ([string] ($p.Project.PropertyGroup | ForEach-Object { $_.Version } | Where-Object { $_ } | Select-Object -First 1)).Trim()
}

# The FM-켠-채 loader is installed: core/current.txt, and YagobiRecap.dll is not a one-piece plugin (product
# "YagobiRecap": an older or prebuilt install copied over an earlier hot install). The loader's product is "YagobiLoader".
function Test-HotLoader([string] $Folder) {
    $plugin = Join-Path $Folder 'BepInEx/plugins/YagobiRecap'
    if (-not (Test-Path -LiteralPath (Join-Path $plugin 'core/current.txt') -PathType Leaf)) { return $false }
    $dll = Join-Path $plugin 'YagobiRecap.dll'
    if (Test-Path -LiteralPath $dll -PathType Leaf) {
        try { if ([Diagnostics.FileVersionInfo]::GetVersionInfo($dll).ProductName -eq 'YagobiRecap') { return $false } } catch { }
    }
    return $true
}

# A one-piece plugin goes in (prebuilt bin\): the core folder of an earlier hot install would only mislead the
# version readers and the hot path, so it goes.
function Clear-HotState([string] $Folder) {
    $core = Join-Path $Folder 'BepInEx/plugins/YagobiRecap/core'
    if (Test-Path -LiteralPath $core) { Remove-Item -LiteralPath $core -Recurse -Force -ErrorAction SilentlyContinue }
}

function Remove-Line([string] $File, [string] $Line) {
    if (-not (Test-Path -LiteralPath $File -PathType Leaf)) { return }
    $keep = @(Get-Content -LiteralPath $File | Where-Object { $_.Trim() -and $_.Trim() -ne $Line })
    [IO.File]::WriteAllLines($File, [string[]] $keep, (New-Object Text.UTF8Encoding($false)))
}

function Set-CoreState([string] $Folder, [string] $Version, [bool] $Stage) {
    $core = Join-Path $Folder 'BepInEx/plugins/YagobiRecap/core'
    if (-not (Test-Path -LiteralPath (Join-Path $core "$Version/YagobiCore.bin") -PathType Leaf)) { throw '새 야고비 본체 파일을 찾지 못했습니다.' }
    $utf8 = New-Object Text.UTF8Encoding($false)
    # A fresh build of this version: whatever an earlier build of it did is forgotten.
    Remove-Line (Join-Path $core 'bad.txt') $Version
    Remove-Line (Join-Path $core 'good.txt') $Version
    if ($Stage) {
        [IO.File]::WriteAllText((Join-Path $core 'next.txt'), $Version, $utf8)
        return
    }
    $currentFile = Join-Path $core 'current.txt'
    $current = if (Test-Path -LiteralPath $currentFile) { (Get-Content -LiteralPath $currentFile -Raw).Trim() } else { '' }
    if ($current -and $current -ne $Version) { [IO.File]::WriteAllText((Join-Path $core 'previous.txt'), $current, $utf8) }
    foreach ($name in @('next.txt', 'starting.txt')) { Remove-Item -LiteralPath (Join-Path $core $name) -Force -ErrorAction SilentlyContinue }
    [IO.File]::WriteAllText($currentFile, $Version, $utf8)
}

# two-installs-v1 (jacob 12-27): the button pressed while Yagobi was already updating by itself started a second installer, which
# stopped with a red "install.lock is used by another process". The later one now waits for the first to finish.
function Open-InstallLock([string] $Path, [int] $Seconds = 900) {
    $script:WaitedForInstall = $false
    $until = [DateTime]::UtcNow.AddSeconds($Seconds)
    while ($true) {
        try { return [IO.File]::Open($Path, 'OpenOrCreate', 'ReadWrite', 'None') }
        catch {
            $e = $_.Exception.GetBaseException()
            # 32 / 33: the file is open in, or locked by, another process. Anything else is a real error.
            if (-not ($e -is [IO.IOException]) -or (($e.HResult -band 0xFFFF) -ne 32 -and ($e.HResult -band 0xFFFF) -ne 33)) { throw }
            if ([DateTime]::UtcNow -ge $until) { throw '다른 야고비 설치가 아직 끝나지 않았습니다. 잠시 뒤 다시 실행해 주세요.' }
            if (-not $script:WaitedForInstall) { $script:WaitedForInstall = $true; Write-Host '다른 야고비 설치가 진행 중입니다. 끝날 때까지 기다립니다.' }
            Start-Sleep -Milliseconds 500
        }
    }
}

# The install we waited for put in this very version (or, with $Stage, prepared it): nothing is left to do.
function Test-SameCore([string] $Folder, [string] $Version, [bool] $Stage) {
    if (-not $script:WaitedForInstall -or -not (Test-HotLoader $Folder)) { return $false }
    $core = Join-Path $Folder 'BepInEx/plugins/YagobiRecap/core'
    if (-not (Test-Path -LiteralPath (Join-Path $core "$Version/YagobiCore.bin") -PathType Leaf)) { return $false }
    $next = Join-Path $core 'next.txt'
    if (Test-Path -LiteralPath $next -PathType Leaf) { return ($Stage -and (Get-Content -LiteralPath $next -Raw).Trim() -eq $Version) }
    return (Get-Content -LiteralPath (Join-Path $core 'current.txt') -Raw).Trim() -eq $Version
}

function Invoke-Build([string] $Dotnet, [string] $Project, [string] $Folder, [string[]] $Extra) {
    & $Dotnet build $Project -c Release --nologo -v quiet '-clp:ErrorsOnly;NoSummary' -nodeReuse:false '-p:UseSharedCompilation=false' "-p:GameDir=$Folder" '-p:DeployToGame=true' @Extra | Out-Host
    $code = $LASTEXITCODE
    Stop-BuildServers $Dotnet
    return $code
}

# Builds the core (and, unless staging, the loader). On some Windows builds .NET SDK 9+ cannot run ("doesn't fully
# support CET"): the build tool itself stops (not 1 = an ordinary build error), then one more try with SDK 8.
function Build-Yagobi([string] $Cache, [string] $Work, [string] $Folder, [bool] $Stage) {
    $env:DOTNET_CLI_TELEMETRY_OPTOUT = '1'
    $env:DOTNET_NOLOGO = '1'
    $coreProject = Join-Path $PSScriptRoot 'src/SeasonReview/SeasonReview.csproj'
    $loaderProject = Join-Path $PSScriptRoot 'src/YagobiLoader/YagobiLoader.csproj'
    $dotnet = Get-Sdk $Cache $Work
    $extra = @("-p:CoreStage=$($Stage.ToString().ToLowerInvariant())")
    $code = Invoke-Build $dotnet $coreProject $Folder $extra
    if ($code -ne 0 -and $code -ne 1 -and -not (Test-OldWindows)) {
        Write-Host '빌드 도구가 이 윈도우에서 실행되지 않았습니다. 다른 버전(.NET SDK 8)으로 다시 시도합니다.' -ForegroundColor Yellow
        $dotnet = Get-Sdk $Cache $Work $true
        $code = Invoke-Build $dotnet $coreProject $Folder $extra
    }
    if ($code -eq 0 -and -not $Stage) { $code = Invoke-Build $dotnet $loaderProject $Folder @() }
    if ($code -ne 0) { throw '시즌 결산 빌드에 실패했습니다. 위에 나온 첫 오류를 확인해 주세요. (CET 관련 오류라면 윈도우 업데이트를 모두 설치한 뒤 다시 실행해 주세요.)' }
    return $dotnet
}

# -StageCore: FM27 may be running. Nothing outside core/<version>/ and core/next.txt is touched (the loader, BepInEx,
# the screens in use and the image decoder stay as they are). Exit 3 = no loader yet: the caller waits for FM27 to
# close and runs a normal install.
function Install-CoreStaged([string] $RequestedGame) {
    $steamGame = Find-SteamGame @(Get-SteamRoots)
    $folder = Resolve-GameFolder $RequestedGame $steamGame
    Write-Host "게임 폴더  $folder"
    if (-not (Test-HotLoader $folder)) { Mark 'noloader'; Write-Host '아직 FM 켠 채 업데이트를 받을 수 없는 설치입니다. FM27을 끈 뒤 설치합니다.'; return 3 }
    $missing = @(Get-MissingFiles $folder @('BepInEx/core/BepInEx.Core.dll', 'BepInEx/interop/Il2Cppmscorlib.dll'))
    if ($missing.Count -gt 0) { Mark 'noloader'; return 3 }
    $cache = Join-Path ([Environment]::GetFolderPath('LocalApplicationData')) 'SeasonRecapKR'
    [void] [IO.Directory]::CreateDirectory($cache)
    $lock = Open-InstallLock (Join-Path $cache 'install.lock')
    $work = Join-Path $cache ("setup-" + [guid]::NewGuid().ToString('N'))
    try {
        if (Test-SameCore $folder (Get-CoreVersion) $true) { Mark 'step done'; Write-Host '다른 설치가 같은 버전을 이미 준비했습니다.' -ForegroundColor Green; return 0 }
        [void] [IO.Directory]::CreateDirectory($work)
        [Net.ServicePointManager]::SecurityProtocol = [Net.ServicePointManager]::SecurityProtocol -bor [Net.SecurityProtocolType]::Tls12
        Mark 'step build'
        Write-Host '새 야고비를 준비하고 있습니다. (FM27은 그대로 두셔도 됩니다)'
        [void] (Build-Yagobi $cache $work $folder $true)
        Set-CoreState $folder (Get-CoreVersion) $true
        Save-GameFolder $cache $folder
        Mark 'step done'
        Write-Host '준비 완료. 경기 중이 아닐 때 FM을 끄지 않아도 새 버전으로 바뀝니다.' -ForegroundColor Green
        return 0
    }
    finally {
        Remove-Item -LiteralPath $work -Force -Recurse -ErrorAction SilentlyContinue
        $lock.Dispose()
    }
}

function Install-SeasonRecap([string] $RequestedGame) {
    if ($env:OS -ne 'Windows_NT' -or -not [Environment]::Is64BitOperatingSystem) {
        throw '이 설치 파일은 Windows 64비트 FM27 PC판에서 실행하세요.'
    }

    Write-Host 'FM27 시즌 결산 [기본판 · AI 기능 없음] 설치'
    $steamGame = Find-SteamGame @(Get-SteamRoots)
    $folder = Resolve-GameFolder $RequestedGame $steamGame
    Write-Host "게임 폴더  $folder"
    $recap = Get-RecapChoice $folder
    $overlayKind = Get-OverlayChoice $folder $recap
    $kindName = if ($overlayKind -eq 'only') { '오버레이만' } elseif ($overlayKind) { '시즌 결산 + 오버레이' } else { '게임 안 시즌 결산만' }
    if ($recap) { Write-Host "설치 형태  $kindName (야고비 프로그램 없이)" }
    Mark 'step start'
    if (Get-GameProcess $folder) {
        Write-Host 'FM27을 종료하면 설치를 시작합니다.'
        Wait-ForGameExit $folder
    }

    $cache = Join-Path ([Environment]::GetFolderPath('LocalApplicationData')) 'SeasonRecapKR'
    [void] [IO.Directory]::CreateDirectory($cache)
    $lock = Open-InstallLock (Join-Path $cache 'install.lock')
    $work = Join-Path $cache ("setup-" + [guid]::NewGuid().ToString('N'))
    $hotBuilt = $false
    try {
        if ((Test-SameCore $folder (Get-CoreVersion) $false) -and -not $recap) {
            Mark 'step done'
            Write-Host '다른 설치가 같은 버전을 이미 끝냈습니다. 더 할 일이 없습니다.' -ForegroundColor Green
            return
        }
        [void] [IO.Directory]::CreateDirectory($work)
        [Net.ServicePointManager]::SecurityProtocol = [Net.ServicePointManager]::SecurityProtocol -bor [Net.SecurityProtocolType]::Tls12
        Update-OldLoader $folder $work
        $prebuilt = Join-Path $PSScriptRoot 'bin'
        if (Test-Path -LiteralPath (Join-Path $prebuilt 'YagobiRecap.dll') -PathType Leaf) {
            Install-Prebuilt $folder $work $prebuilt 'YagobiRecap'
            Clear-HotState $folder
        }
        else {
            $project = Join-Path $PSScriptRoot 'src/SeasonReview/SeasonReview.csproj'
            [xml] $projectFile = Get-Content -LiteralPath $project -Raw
            $refs = @($projectFile.SelectNodes('/Project/ItemGroup/GameReference') | ForEach-Object {
                ([string] $_.Include).Replace('$(BepInExDir)', 'BepInEx')
            })
            $core = @($refs | Where-Object { $_ -like 'BepInEx/core/*' })
            $interop = @($refs | Where-Object { $_ -like 'BepInEx/interop/*' })
            if ($core.Count -eq 0 -or $interop.Count -eq 0) { throw '설치 ZIP을 폴더에 모두 풀고 다시 실행해 주세요.' }
            $needsCore = @(Get-MissingFiles $folder $core).Count -gt 0
            $needsBootstrap = (Get-MissingFiles $folder $interop) -and
                (Get-MissingFiles $folder @((Get-LoaderProxy $folder), 'doorstop_config.ini'))
            if ($needsCore -or $needsBootstrap) { Install-Loader $folder $work }
            Initialize-Game $folder $steamGame $interop

            if (Get-GameProcess $folder) {
                Write-Host 'FM27을 종료하면 시즌 결산 파일을 복사합니다.'
                Wait-ForGameExit $folder
            }
            Mark 'step build'
            Write-Host '시즌 결산 모드를 설치하고 있습니다.'
            $dotnet = @(Build-Yagobi $cache $work $folder $false) | Select-Object -Last 1
            Set-CoreState $folder (Get-CoreVersion) $false
            $hotBuilt = $true
        }
        $plugins = @(
            'BepInEx/plugins/YagobiRecap/YagobiRecap.dll',
            'BepInEx/plugins/YagobiRecap/StbImageSharp.dll'
        )
        if ($overlayKind) { $plugins += 'BepInEx/plugins/YagobiRecap/Jint.dll', 'BepInEx/plugins/YagobiRecap/Acornima.dll' }
        if ($hotBuilt) { $plugins += 'BepInEx/plugins/YagobiRecap/core/current.txt' }   # hot-v1: the built core is pointed at
        if (Get-MissingFiles $folder $plugins) { throw '설치된 시즌 결산 파일을 찾지 못했습니다.' }
        Copy-OldRecords $folder
        Remove-OldInstall $folder
        Disable-OtherCopies $folder 'YagobiRecap'
        Move-OldLang $folder
        Set-RecapForm $folder $recap $overlayKind
        Set-OverlayForm $folder $overlayKind
        try { Set-QuietConsole $folder } catch { Write-Host 'BepInEx 로그 창 설정은 건너뛰었습니다.' }
        Save-GameFolder $cache $folder
        if ($recap -and -not $FromSetup) {
            # recap-v1: no program to install; the ZIP install still shows in Windows 설정 → 앱, for removing it
            try { Remove-YagobiProgram } catch { Write-Host ('야고비 프로그램 정리는 건너뛰었어요: ' + $_.Exception.Message) }
            Register-ZipUninstall (Join-Path ([Environment]::GetFolderPath('LocalApplicationData')) 'Programs/Yagobi') $folder $true
            try { Add-RecapHistory $folder } catch { }   # rh-v1: the 결산만 ZIP / auto-update leaves a line in 설치 기록 like the setup does
        }
        elseif (-not $FromSetup) {
            $sdk = $null
            if (Get-Variable -Name dotnet -Scope Local -ErrorAction SilentlyContinue) { $sdk = $dotnet }
            $made = $false
            $yagobiError = $null
            try { $made = [bool] (@(Install-Yagobi $folder $sdk $work) | Select-Object -Last 1) } catch { $made = $false; $yagobiError = $_.Exception.Message }
            # The mod is in place, but Yagobi itself was not replaced: say so instead of '설치 완료'.
            if ($yagobiError) { throw $yagobiError }
            try { Add-ZipHistory 'basic' } catch { }   # rh-v2
            if ($made) { Write-Host '바탕화면과 시작 메뉴에 Yagobi 프로그램을 설치했습니다. FM27을 켜면 자동으로 연결됩니다.' }
            else {
                try { New-LiveShortcut; Write-Host '바탕화면에 Yagobi 아이콘을 만들었습니다. FM27을 켠 뒤 열면 실시간 대시보드가 나옵니다.' }
                catch { Write-Host 'Yagobi 아이콘을 만들지 못했습니다. 게임 안 결산 창의 Yagobi 버튼으로 여세요.' }
            }
        }
        Mark 'step done'
        if ($overlayKind) { Write-Host "설치 완료 ($kindName). FM27에서 경기를 시작하면 정보판이 나와요. Ctrl+F6으로 설정이나 결산을 열어요." -ForegroundColor Green }
        elseif ($recap) { Write-Host '설치 완료 (게임 안 시즌 결산만). FM27에서 커리어를 불러온 뒤 Ctrl+F6을 눌러 주세요. 시즌 끝과 시즌 중간에는 저절로 떠요.' -ForegroundColor Green }
        else { Write-Host '설치 완료. FM27에서 커리어를 불러온 뒤 Ctrl+F6을 눌러 주세요.' -ForegroundColor Green }
        Update-Manager (Get-PackageVersion)   # mgr-fresh-v1: last, when everything else is in place
    }
    finally {
        Remove-Item -LiteralPath $work -Force -Recurse -ErrorAction SilentlyContinue
        $lock.Dispose()
    }
}

if ($MyInvocation.InvocationName -ne '.') {
    # Everything this window shows also goes to 설치기록.txt beside the installer, for support.
    $installLog = $null
    try {
        $installLog = Join-Path (Split-Path -Parent $PSScriptRoot) '설치기록.txt'
        Start-Transcript -LiteralPath $installLog -Force | Out-Null
        Write-Host ("PowerShell " + $PSVersionTable.PSVersion + " · " + [Environment]::OSVersion.VersionString + " · " + $PSScriptRoot)
    }
    catch { $installLog = $null }
    $exitCode = 0
    try {
        if ($StageCore) { $exitCode = [int] (@(Install-CoreStaged $GameDir) | Select-Object -Last 1) }
        else { Install-SeasonRecap $GameDir }
    }
    catch {
        Write-Host "설치를 완료하지 못했습니다. $($_.Exception.Message)" -ForegroundColor Red
        Mark ('fail ' + ($_.Exception.Message -replace '[\r\n]+', ' '))
        if ($installLog) { Write-Host "문제가 계속되면 이 파일을 보내 주세요: $installLog" -ForegroundColor Yellow }
        # Where it failed, for the report (the window shows it too, in grey).
        try { Write-Host ("위치: " + $_.InvocationInfo.PositionMessage + "`n" + $_.ScriptStackTrace) -ForegroundColor DarkGray } catch { }
        $exitCode = 1
    }
    if ($installLog) {
        try { Stop-Transcript | Out-Null } catch { }
        # A copy kept for "문제 보고" in Yagobi (the folder beside the installer may be a temporary one).
        try {
            $logs = Join-Path ([Environment]::GetFolderPath('LocalApplicationData')) 'FM27-SeasonRecap\logs'
            [void] [IO.Directory]::CreateDirectory($logs)
            Copy-Item -LiteralPath $installLog -Destination (Join-Path $logs ('install-' + (Get-Date -Format 'yyyyMMdd-HHmmss') + '.log')) -Force
            Get-ChildItem -LiteralPath $logs -Filter 'install-*.log' | Sort-Object LastWriteTime -Descending | Select-Object -Skip 5 | Remove-Item -Force -ErrorAction SilentlyContinue
        }
        catch { }
    }
    exit $exitCode
}
