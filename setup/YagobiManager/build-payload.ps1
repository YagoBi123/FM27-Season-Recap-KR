# Puts the files Yagobi-Setup.exe installs into setup\YagobiManager\payload (embedded when the program is built):
#   app.zip    Yagobi.exe and its files (dotnet publish output)
#   basic.zip  the basic edition folder (basic\), as in the release zip
#   ai.zip     the AI edition folder (ai\)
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

function Pack([string] $Folder, [string] $Zip) {
    $stage = Join-Path ([IO.Path]::GetTempPath()) ('yp-' + [guid]::NewGuid().ToString('N'))
    Copy-Item -LiteralPath $Folder -Destination $stage -Recurse
    Get-ChildItem $stage -Recurse -Directory -Force | Where-Object { $_.Name -in 'bin', 'obj' } | Remove-Item -Recurse -Force -ErrorAction SilentlyContinue
    if ($TestPlugin) {
        $ai = (Split-Path -Leaf $Folder) -eq 'ai'
        $bin = Join-Path $stage ($(if ($ai) { 'SeasonRecapAI/bin' } else { 'SeasonRecap/bin' }))
        [void] [IO.Directory]::CreateDirectory($bin)
        Set-Content -LiteralPath (Join-Path $bin ($(if ($ai) { 'SeasonRecapAI.dll' } else { 'SeasonRecapKR.dll' }))) -Value 'test stand-in' -Encoding ASCII
        Set-Content -LiteralPath (Join-Path $bin 'StbImageSharp.dll') -Value 'test stand-in' -Encoding ASCII
    }
    [IO.Compression.ZipFile]::CreateFromDirectory($stage, $Zip)
    Remove-Item -LiteralPath $stage -Recurse -Force
}

if (-not (Test-Path -LiteralPath (Join-Path $AppDir 'Yagobi.exe'))) { throw "Yagobi.exe not found in $AppDir" }
[IO.Compression.ZipFile]::CreateFromDirectory((Resolve-Path $AppDir), (Join-Path $out 'app.zip'))
Pack (Join-Path $repo 'basic') (Join-Path $out 'basic.zip')
Pack (Join-Path $repo 'ai') (Join-Path $out 'ai.zip')

$ai = ''; $basic = ''
if ((Get-Content (Join-Path $repo 'ai/SeasonRecapAI/src/SeasonReview/SeasonReview.csproj') -Raw) -match '<Version>([^<]+)</Version>') { $ai = $Matches[1].Trim() }
if ((Get-Content (Join-Path $repo 'basic/SeasonRecap/src/SeasonReview/SeasonReview.csproj') -Raw) -match '<Version>([^<]+)</Version>') { $basic = $Matches[1].Trim() }
if (-not $ai) { throw 'AI edition version not found' }
Set-Content -LiteralPath (Join-Path $out 'manifest.txt') -Value @("version=$ai", "ai=$ai", "basic=$basic") -Encoding UTF8
$notes = Join-Path $repo "release-notes/v$ai.md"
if (Test-Path -LiteralPath $notes) { Copy-Item -LiteralPath $notes -Destination (Join-Path $out 'notes.md') }
Get-ChildItem $out | ForEach-Object { '{0,-14} {1,12:N0}' -f $_.Name, $_.Length }
"version=$ai" >> $env:GITHUB_OUTPUT
