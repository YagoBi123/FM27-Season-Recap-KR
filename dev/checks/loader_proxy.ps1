# ver-proxy-v1 check: BepInEx's start file as winhttp.dll or version.dll, in install.ps1 and uninstall.ps1 of both editions.
#   pwsh dev/checks/loader_proxy.ps1          (any OS; on Windows also: powershell.exe -ExecutionPolicy Bypass -File ...)
#   -Doorstop <dll>  uses a real Doorstop file instead of the stand-in
# Works only in a temp folder with a stand-in BepInEx zip: no download, no real game folder, nothing uninstalled on this PC.
param([string] $Doorstop = '')
$ErrorActionPreference = 'Stop'
$repo = Split-Path -Parent (Split-Path -Parent $PSScriptRoot)
$root = Join-Path ([IO.Path]::GetTempPath()) ('yproxy-' + [guid]::NewGuid().ToString('N').Substring(0, 8))
$latin = [Text.Encoding]::GetEncoding(28591)
$script:fail = 0; $script:count = 0
function Check([string] $n, [bool] $ok) { $script:count++; if ($ok) { "OK    $n" } else { "FAIL  $n"; $script:fail++ } }
function Put([string] $path, [byte[]] $bytes) { [void] [IO.Directory]::CreateDirectory((Split-Path -Parent $path)); [IO.File]::WriteAllBytes($path, $bytes) }
function Txt([string] $path, [string] $text) { Put $path $latin.GetBytes($text) }
function Has([string] $path) { Test-Path -LiteralPath $path }
function Same([string] $path, [byte[]] $bytes) { (Has $path) -and $latin.GetString([IO.File]::ReadAllBytes($path)) -ceq $latin.GetString($bytes) }
function Threw([scriptblock] $b) { try { & $b | Out-Null; '' } catch { $_.Exception.Message } }

$new = if ($Doorstop) { [IO.File]::ReadAllBytes($Doorstop) } else { $latin.GetBytes('MZ' + ('.' * 301)) + [Text.Encoding]::Unicode.GetBytes('\doorstop_config.ini') + (New-Object byte[] 64) }
$old = $new + [byte[]] @(1, 2, 3)      # an older Doorstop: same kind of file, other bytes
$foreign = $latin.GetBytes('MZ GetFileVersionInfoW doorstop_config.ini MelonLoader') + [Text.Encoding]::Unicode.GetBytes('version.dll')
$ini = "[General]`r`nenabled = true`r`ntarget_assembly = BepInEx\core\BepInEx.Unity.IL2CPP.dll`r`n"

# The stand-in for BepInEx be.793's zip.
$pack = Join-Path $root 'pack'
Put (Join-Path $pack 'winhttp.dll') $new; Txt (Join-Path $pack 'doorstop_config.ini') $ini; Txt (Join-Path $pack '.doorstop_version') '4'
Txt (Join-Path $pack 'dotnet/coreclr.dll') 'rt'; Txt (Join-Path $pack 'changelog.txt') 'c'
foreach ($n in 'BepInEx.Core.dll', 'BepInEx.Unity.IL2CPP.dll') { Txt (Join-Path $pack "BepInEx/core/$n") "793 $n" }
$zipFile = Join-Path $root 'pack.zip'
Add-Type -AssemblyName System.IO.Compression.FileSystem
[IO.Compression.ZipFile]::CreateFromDirectory($pack, $zipFile)

function Game-With([string] $name, $winhttp, $version, [string] $core) {
    $g = Join-Path $root $name
    Txt (Join-Path $g 'fm.exe') 'x'
    if ($winhttp) { Put (Join-Path $g 'winhttp.dll') $winhttp }
    if ($version) { Put (Join-Path $g 'version.dll') $version }
    if ($core) {
        foreach ($n in 'BepInEx.Core.dll', 'BepInEx.Unity.IL2CPP.dll') { Txt (Join-Path $g "BepInEx/core/$n") "$core $n" }
        Txt (Join-Path $g 'doorstop_config.ini') $ini; Txt (Join-Path $g '.doorstop_version') '4'; Txt (Join-Path $g 'dotnet/coreclr.dll') 'rt'
        Txt (Join-Path $g 'BepInEx/config/fm27.seasonrecap.ko.monthly.json') '{}'
    }
    return $g
}

foreach ($ed in @(@('ai', 'SeasonRecapAI', 'SeasonRecapAI'), @('basic', 'SeasonRecap', 'SeasonRecapKR'))) {
    $e = $ed[0]
    . (Join-Path $repo "$e/$($ed[1])/install.ps1")
    $Quiet = $true; $ReplaceLoader = 'yes'      # as the setup program runs it: nothing is asked
    $script:downloads = 0; $script:build = 0
    function Receive-VerifiedZip([string] $Uri, [string] $SaveAs, [string] $Algorithm, [string] $ExpectedHash) { $script:downloads++; Copy-Item -LiteralPath $zipFile -Destination $SaveAs }
    function Get-LoaderBuild([string] $Folder) { $script:build }
    function Get-GameProcess([string] $Folder) { }
    function Mark([string] $Text) { }
    $bin = Join-Path $root "$e-bin"; Txt (Join-Path $bin "$($ed[2]).dll") 'mod'
    function Go([string] $g) { $w = Join-Path $root ('w' + [guid]::NewGuid().ToString('N').Substring(0, 6)); [void] [IO.Directory]::CreateDirectory($w); $script:downloads = 0; Update-OldLoader $g $w; Install-Prebuilt $g $w $bin $ed[2] }
    $mod = "BepInEx/plugins/$($ed[2])/$($ed[2]).dll"
    $script:build = 0

    $g = Game-With "$e-fresh" $null $null ''; Go $g *> $null
    Check "$e fresh: winhttp.dll put in, no version.dll" ((Same (Join-Path $g 'winhttp.dll') $new) -and -not (Has (Join-Path $g 'version.dll')) -and (Has (Join-Path $g $mod)))
    Go $g *> $null
    Check "$e update over winhttp.dll: nothing downloaded" (($script:downloads -eq 0) -and -not (Has (Join-Path $g 'version.dll')))

    $script:build = 791
    $g = Game-With "$e-ver791" $null $old '791'; $m = Threw { Go $g 6> $null }
    Check "$e be.791 + version.dll: installs, no download, no error ($m)" ((-not $m) -and $script:downloads -eq 0 -and (Has (Join-Path $g $mod)))
    Check "$e be.791 + version.dll: loader files as they were, no winhttp.dll" ((Same (Join-Path $g 'version.dll') $old) -and -not (Has (Join-Path $g 'winhttp.dll')) -and (Same (Join-Path $g 'BepInEx/core/BepInEx.Core.dll') $latin.GetBytes('791 BepInEx.Core.dll')))

    $script:build = 793
    $g = Game-With "$e-ver793" $null $new '793'; Go $g *> $null; Go $g *> $null
    Check "$e be.793 + version.dll, installed twice: one start file" ((Same (Join-Path $g 'version.dll') $new) -and -not (Has (Join-Path $g 'winhttp.dll')))
    Remove-Item -LiteralPath (Join-Path $g '.doorstop_version'), (Join-Path $g 'doorstop_config.ini') -Force; Go $g *> $null
    Check "$e be.793 + version.dll, ini lost: ini back, still one start file" ((Has (Join-Path $g 'doorstop_config.ini')) -and -not (Has (Join-Path $g 'winhttp.dll')))

    $g = Game-With "$e-both" $new $new '793'; Go $g *> $null
    Check "$e both names already there: both left alone, nothing downloaded" (($script:downloads -eq 0) -and (Same (Join-Path $g 'winhttp.dll') $new) -and (Same (Join-Path $g 'version.dll') $new))

    $script:build = 0
    $g = Game-With "$e-foreign" $null $foreign ''; Go $g *> $null
    Check "$e another program's version.dll: kept, BepInEx comes as winhttp.dll" ((Same (Join-Path $g 'version.dll') $foreign) -and (Same (Join-Path $g 'winhttp.dll') $new))

    $script:build = 780
    foreach ($c in @(@('winhttp.dll', $old, $null), @('version.dll', $null, $old), @('version.dll', $old, $old), @('version.dll', $foreign, $old), @('winhttp.dll', $old, $foreign))) {
        $w = $c[1]; $v = $c[2]; $tag = "$(if ($null -eq $w) { '-' } elseif ($w.Length -eq $foreign.Length) { 'foreign' } else { 'old' })/$(if ($null -eq $v) { '-' } elseif ($v.Length -eq $foreign.Length) { 'foreign' } else { 'old' })"
        $g = Game-With "$e-old-$($tag -replace '[/-]', '_')" $w $v '780'; Go $g *> $null
        $other = if ($c[0] -eq 'winhttp.dll') { 'version.dll' } else { 'winhttp.dll' }
        $back = Join-Path $g 'BepInEx/backup-be780'
        Check "$e old loader (winhttp/version = $tag): new start file is $($c[0])" ((Same (Join-Path $g $c[0]) $new) -and (Same (Join-Path $g 'BepInEx/core/BepInEx.Core.dll') $latin.GetBytes('793 BepInEx.Core.dll')))
        $was = if ($other -eq 'winhttp.dll') { $w } else { $v }
        if ($null -ne $was -and $was.Length -eq $foreign.Length) { Check "$e old loader ($tag): the other program's $other kept" (Same (Join-Path $g $other) $foreign) }
        else { Check "$e old loader ($tag): no second start file" (-not (Has (Join-Path $g $other))) }
        Check "$e old loader ($tag): old one in the backup folder" ((Same (Join-Path $back $c[0]) $old) -and (Has (Join-Path $back 'core')))
    }

    # two-installs-v1: a second installer waits for the first instead of stopping on install.lock.
    $lockFile = Join-Path $root "$e-install.lock"
    $l = Open-InstallLock $lockFile; Check "$e lock: free, taken at once" (($null -ne $l) -and -not $script:WaitedForInstall); $l.Dispose()
    $flag = Join-Path $root "$e-held.txt"
    $job = Start-Job -ArgumentList $lockFile, $flag { param($f, $h) $x = [IO.File]::Open($f, 'OpenOrCreate', 'ReadWrite', 'None'); [IO.File]::WriteAllText($h, '1'); Start-Sleep -Seconds 3; $x.Dispose() }
    for ($i = 0; $i -lt 300 -and -not (Has $flag); $i++) { Start-Sleep -Milliseconds 100 }
    $m = Threw { (Open-InstallLock $lockFile 1).Dispose() }
    Check "$e lock: held too long, a plain message ($m)" ($m -like '*다른 야고비 설치*')
    $l = Open-InstallLock $lockFile 60 6> $null; Check "$e lock: held by another process, waits and gets it" (($null -ne $l) -and $script:WaitedForInstall); $l.Dispose()
    Remove-Job $job -Force
    $m = Threw { Open-InstallLock (Join-Path $root 'no-such-folder/install.lock') 60 }
    Check "$e lock: any other error is not waited for" (($m -ne '') -and -not $script:WaitedForInstall)
    $g = Game-With "$e-same" $new $null '793'; $core = Join-Path $g "BepInEx/plugins/$($ed[2])/core"
    Txt (Join-Path $g $mod) 'loader'; Txt (Join-Path $core '9.9.9/YagobiCore.bin') 'c'; Txt (Join-Path $core 'current.txt') '9.9.9'
    $script:WaitedForInstall = $false; Check "$e same version, no wait: installs again (repair)" (-not (Test-SameCore $g '9.9.9' $false))
    $script:WaitedForInstall = $true
    Check "$e same version after a wait: nothing left to do" ((Test-SameCore $g '9.9.9' $false) -and (Test-SameCore $g '9.9.9' $true))
    Check "$e another version after a wait: installs" (-not (Test-SameCore $g '9.9.8' $false))
    Txt (Join-Path $core 'current.txt') '9.9.8'; Txt (Join-Path $core 'next.txt') '9.9.9'
    Check "$e prepared with FM on: enough for preparing, not for installing" ((Test-SameCore $g '9.9.9' $true) -and -not (Test-SameCore $g '9.9.9' $false))

    # uninstall.ps1: only its functions are taken (running it would remove 야고비 from this PC).
    $ErrorActionPreference = 'SilentlyContinue'
    $ast = [Management.Automation.Language.Parser]::ParseFile((Join-Path $repo "$e/$($ed[1])/uninstall.ps1"), [ref] $null, [ref] $null)
    foreach ($f in $ast.FindAll({ param($n) $n -is [Management.Automation.Language.FunctionDefinitionAst] -and $n.Name -in 'Gone', 'Test-Doorstop', 'Get-Proxies', 'Remove-Loader' }, $false)) { . ([scriptblock]::Create($f.Extent.Text)) }
    foreach ($keep in $true, $false) {
        $k = "$e uninstall ($(if ($keep) { 'keep records' } else { 'all' }))"; $s = "$e-un-$keep"
        foreach ($c in @(@('winhttp', $new, $null), @('version', $null, $new), @('both', $new, $new))) {
            $g = Game-With "$s-$($c[0])" $c[1] $c[2] '791'; Remove-Loader $g $keep *> $null
            Check "$k, $($c[0]): start file, ini, runtime, core gone; FM kept" (-not (@('winhttp.dll', 'version.dll', 'doorstop_config.ini', '.doorstop_version', 'dotnet', 'BepInEx/core') | Where-Object { Has (Join-Path $g $_) }) -and (Has (Join-Path $g 'fm.exe')) -and ((Has (Join-Path $g 'BepInEx/config/fm27.seasonrecap.ko.monthly.json')) -eq $keep))
        }
        $g = Game-With "$s-foreignv" $new $foreign '791'; Remove-Loader $g $keep *> $null
        Check "$k, another program's version.dll: kept, winhttp.dll gone" ((Same (Join-Path $g 'version.dll') $foreign) -and -not (Has (Join-Path $g 'winhttp.dll')) -and -not (Has (Join-Path $g 'BepInEx/core')))
        $g = Game-With "$s-foreignw" $foreign $new '791'; Remove-Loader $g $keep *> $null; Remove-Loader $g $keep *> $null
        Check "$k twice, another program's winhttp.dll: kept, version.dll gone" ((Same (Join-Path $g 'winhttp.dll') $foreign) -and -not (Has (Join-Path $g 'version.dll')))
        $g = Game-With "$s-mods" $null $new '791'; Txt (Join-Path $g 'BepInEx/plugins/Other/Other.dll') 'x'; Remove-Loader $g $keep *> $null
        Check "$k, another mod installed: BepInEx and version.dll stay" ((Same (Join-Path $g 'version.dll') $new) -and (Has (Join-Path $g 'BepInEx/core/BepInEx.Core.dll')) -and (Has (Join-Path $g 'doorstop_config.ini')))
        # keep-others-v1: what is not BepInEx's or ours is never removed.
        foreach ($off in 'BepInEx/plugins/Other/Other.dll.off', 'BepInEx/plugins_disabled/Other.dll') {
            $g = Game-With "$s-off$($off.Length)" $new $null '791'; Txt (Join-Path $g $off) 'x'; Remove-Loader $g $keep *> $null
            Check "$k, a switched-off mod ($off): it and BepInEx stay" ((Has (Join-Path $g $off)) -and (Has (Join-Path $g 'winhttp.dll')) -and (Has (Join-Path $g 'BepInEx/core/BepInEx.Core.dll')))
        }
        $g = Game-With "$s-files" $new $null '791'
        $mine = 'BepInEx/config/OtherMod.cfg', 'BepInEx/plugins/OtherMod/work.json', 'BepInEx/my-notes.txt'
        foreach ($f in $mine) { Txt (Join-Path $g $f) 'mine' }
        foreach ($f in 'BepInEx/LogOutput.log', 'BepInEx/config/BepInEx.cfg', 'BepInEx/interop/a.dll', 'BepInEx/backup-be780/version.dll') { Txt (Join-Path $g $f) 'x' }
        [void] [IO.Directory]::CreateDirectory((Join-Path $g 'BepInEx/patchers')); Remove-Loader $g $keep *> $null
        $left = @(Get-ChildItem -LiteralPath (Join-Path $g 'BepInEx') -Recurse -File -Force).Count
        Check "$k, other files in BepInEx: only those stay ($left)" (-not ($mine | Where-Object { -not (Has (Join-Path $g $_)) }) -and $left -eq (3 + [int] $keep) -and -not (Has (Join-Path $g 'BepInEx/patchers')) -and -not (Has (Join-Path $g 'winhttp.dll')))
    }
    $ErrorActionPreference = 'Stop'
}
Remove-Item -LiteralPath $root -Recurse -Force -ErrorAction SilentlyContinue
"$($script:count - $script:fail)/$($script:count) passed"
if ($script:fail) { exit 1 }
exit 0
