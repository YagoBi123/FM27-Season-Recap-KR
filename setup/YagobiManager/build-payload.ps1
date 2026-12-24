# Puts the files Yagobi-Setup.exe installs into setup\YagobiManager\payload (embedded when the program is built):
#   app.zip    Yagobi.exe and its files (dotnet publish output)
#   basic.zip  the basic edition folder (basic\), as in the release zip
#   ai.zip     the AI edition folder (ai\), minus the files basic.zip has byte-for-byte (listed in _from-basic.txt)
#   manifest.txt  version=<AI edition version> basic=<basic edition version>
#   notes.md   release-notes\v<version>.md when there is one
# -TestPlugin adds a stand-in plugin (bin\SeasonRecapKR.dll) to the basic edition so a test install needs no game.
param([Parameter(Mandatory)] [string] $AppDir, [switch] $TestPlugin)

$ErrorActionPreference = 'Stop'
$repo = Resolve-Path (Join-Path $PSScriptRoot '../..')
$out = Join-Path $PSScriptRoot 'payload'
Get-ChildItem -LiteralPath $out -File -ErrorAction SilentlyContinue | Where-Object { $_.Name -ne '.gitignore' } | Remove-Item -Force
[void] [IO.Directory]::CreateDirectory($out)
Add-Type -AssemblyName System.IO.Compression.FileSystem

function Pack([string] $Folder, [string] $Zip, [string] $SharedWith = '') {
    $stage = Join-Path ([IO.Path]::GetTempPath()) ('yp-' + [guid]::NewGuid().ToString('N'))
    Copy-Item -LiteralPath $Folder -Destination $stage -Recurse
    Get-ChildItem $stage -Recurse -Directory -Force | Where-Object { $_.Name -in 'bin', 'obj' } | Remove-Item -Recurse -Force -ErrorAction SilentlyContinue
    if ($TestPlugin) {
        $ai = (Split-Path -Leaf $Folder) -eq 'ai'
        $bin = Join-Path $stage ($(if ($ai) { 'SeasonRecapAI/bin' } else { 'SeasonRecap/bin' }))
        [void] [IO.Directory]::CreateDirectory($bin)
        Set-Content -LiteralPath (Join-Path $bin ($(if ($ai) { 'SeasonRecapAI.dll' } else { 'SeasonRecapKR.dll' }))) -Value 'test stand-in' -Encoding ASCII
        Set-Content -LiteralPath (Join-Path $bin 'StbImageSharp.dll') -Value 'test stand-in' -Encoding ASCII
        if (-not $ai) { foreach ($dll in 'Jint.dll', 'Acornima.dll') { Set-Content -LiteralPath (Join-Path $bin $dll) -Value 'test stand-in' -Encoding ASCII } }
    }
    if ($SharedWith) { Remove-Shared $stage $SharedWith }
    [IO.Compression.ZipFile]::CreateFromDirectory($stage, $Zip)
    Remove-Item -LiteralPath $stage -Recurse -Force
}

# setup-dedup-v1 (12-23): most files are byte-for-byte the same in both editions (live/, infm/, docs), so the setup
# carried them twice (7.0.0: 41.3 MB). A file of the AI stage whose basic twin (SeasonRecapAI/ -> SeasonRecap/) has the
# same bytes is left out of ai.zip and listed in _from-basic.txt (ai path TAB basic path TAB size); Payload.Extract
# copies it back out of basic.zip. Only this payload: the release zips the in-app update downloads stay whole.
function Remove-Shared([string] $Stage, [string] $BasicZip) {
    $zip = [IO.Compression.ZipFile]::OpenRead($BasicZip)
    try {
        $twins = @{}
        foreach ($e in $zip.Entries) { if ($e.Name) { $twins[$e.FullName.Replace('\', '/')] = $e } }
        $sha = [Security.Cryptography.SHA256]::Create()
        $lines = [Collections.Generic.List[string]]::new()
        $root = (Resolve-Path -LiteralPath $Stage).Path.TrimEnd('\', '/')
        foreach ($f in Get-ChildItem -LiteralPath $Stage -Recurse -File -Force) {
            $rel = $f.FullName.Substring($root.Length + 1).Replace('\', '/')
            $twin = if ($rel.StartsWith('SeasonRecapAI/')) { 'SeasonRecap/' + $rel.Substring(14) } else { $rel }
            $e = $twins[$twin]
            if (-not $e -or $e.Length -ne $f.Length) { continue }
            $s = $e.Open(); try { $h1 = [BitConverter]::ToString($sha.ComputeHash($s)) } finally { $s.Dispose() }
            $s = [IO.File]::OpenRead($f.FullName); try { $h2 = [BitConverter]::ToString($sha.ComputeHash($s)) } finally { $s.Dispose() }
            if ($h1 -ne $h2) { continue }
            $lines.Add("$rel`t$twin`t$($f.Length)")
            Remove-Item -LiteralPath $f.FullName -Force
        }
        if ($lines.Count) { [IO.File]::WriteAllLines((Join-Path $Stage '_from-basic.txt'), $lines, [Text.UTF8Encoding]::new($false)) }
        "ai.zip: $($lines.Count) files taken from basic.zip"
    } finally { $zip.Dispose() }
}

if (-not (Test-Path -LiteralPath (Join-Path $AppDir 'Yagobi.exe'))) { throw "Yagobi.exe not found in $AppDir" }
[IO.Compression.ZipFile]::CreateFromDirectory((Resolve-Path $AppDir), (Join-Path $out 'app.zip'))
Pack (Join-Path $repo 'basic') (Join-Path $out 'basic.zip')
Pack (Join-Path $repo 'ai') (Join-Path $out 'ai.zip') (Join-Path $out 'basic.zip')

$ai = ''; $basic = ''
if ((Get-Content (Join-Path $repo 'ai/SeasonRecapAI/src/SeasonReview/SeasonReview.csproj') -Raw) -match '<Version>([^<]+)</Version>') { $ai = $Matches[1].Trim() }
if ((Get-Content (Join-Path $repo 'basic/SeasonRecap/src/SeasonReview/SeasonReview.csproj') -Raw) -match '<Version>([^<]+)</Version>') { $basic = $Matches[1].Trim() }
if (-not $ai) { throw 'AI edition version not found' }
Set-Content -LiteralPath (Join-Path $out 'manifest.txt') -Value @("version=$ai", "ai=$ai", "basic=$basic") -Encoding UTF8
$notes = Join-Path $repo "release-notes/v$ai.md"
if (Test-Path -LiteralPath $notes) { Copy-Item -LiteralPath $notes -Destination (Join-Path $out 'notes.md') }
Get-ChildItem $out | ForEach-Object { '{0,-14} {1,12:N0}' -f $_.Name, $_.Length }
"version=$ai" >> $env:GITHUB_OUTPUT
