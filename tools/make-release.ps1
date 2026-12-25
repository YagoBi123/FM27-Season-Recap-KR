param([string] $GameDir, [switch] $InstallAi, [switch] $InstallBasic)

# Builds both editions on this PC and writes the release ZIPs (plugin already built, no
# source code) to the release folder. Users of these ZIPs need no build tools.
$ErrorActionPreference = 'Stop'
$repo = Split-Path -Parent $PSScriptRoot
$basicRoot = Join-Path $repo 'basic'
$aiRoot = Join-Path $repo 'ai'

# The installer's functions (finding the game, BepInEx, the .NET SDK). Dot-sourcing runs its
# param block, which would clear ours: keep the values.
$requestedGame = $GameDir
$installAiNow = [bool] $InstallAi
$installBasicNow = [bool] $InstallBasic
. (Join-Path $basicRoot 'SeasonRecap/install.ps1')

$editions = @(
    [pscustomobject]@{ Root = $basicRoot; Mod = 'SeasonRecap'; Dll = 'SeasonRecapKR'; Zip = 'FM27_시즌결산_기본판(AI없음)_v{0}.zip' },
    [pscustomobject]@{ Root = $aiRoot; Mod = 'SeasonRecapAI'; Dll = 'SeasonRecapAI'; Zip = 'FM27_시즌결산_AI판_v{0}.zip' }
)

function Get-Version([string] $Project) {
    [xml] $xml = Get-Content -LiteralPath $Project -Raw -Encoding UTF8
    $version = @($xml.SelectNodes('/Project/PropertyGroup/Version') | ForEach-Object { $_.InnerText })[0]
    if (-not $version) { throw "버전을 찾지 못했습니다: $Project" }
    return $version.Trim()
}

function Copy-Tree([string] $From, [string] $To, [string[]] $SkipFolders) {
    [void] [IO.Directory]::CreateDirectory($To)
    foreach ($item in (Get-ChildItem -LiteralPath $From -Force)) {
        if ($item.PSIsContainer) {
            if ($item.Name -in $SkipFolders) { continue }
            Copy-Tree $item.FullName (Join-Path $To $item.Name) $SkipFolders
        }
        else { Copy-Item -LiteralPath $item.FullName -Destination (Join-Path $To $item.Name) -Force }
    }
}

Write-Host 'FM27 시즌 결산 배포 파일 만들기' -ForegroundColor Cyan
$steamGame = Find-SteamGame @(Get-SteamRoots)
$folder = Resolve-GameFolder $requestedGame $steamGame
Write-Host "게임 폴더  $folder"

$cache = Join-Path ([Environment]::GetFolderPath('LocalApplicationData')) 'SeasonRecapKR'
[void] [IO.Directory]::CreateDirectory($cache)
$work = Join-Path $cache ('release-' + [guid]::NewGuid().ToString('N'))
$out = Join-Path $repo 'release'
[void] [IO.Directory]::CreateDirectory($out)
$issues = $null
$urlFile = Join-Path $PSScriptRoot 'github-url.txt'
if (Test-Path -LiteralPath $urlFile) {
    $url = (Get-Content -LiteralPath $urlFile -Raw -Encoding UTF8).Trim()
    if ($url -match '(?m)^https://github\.com/[^/\s]+/[^/\s]+') {
        $found = $Matches[0].TrimEnd('/')
        if ($found -notlike '*YOUR-NAME*') { $issues = $found }
    }
}

try {
    [void] [IO.Directory]::CreateDirectory($work)
    [Net.ServicePointManager]::SecurityProtocol = [Net.ServicePointManager]::SecurityProtocol -bor [Net.SecurityProtocolType]::Tls12

    # The build needs BepInEx and the files it makes on the first game start.
    $project = Join-Path $basicRoot 'SeasonRecap/src/SeasonReview/SeasonReview.csproj'
    [xml] $projectFile = Get-Content -LiteralPath $project -Raw
    $refs = @($projectFile.SelectNodes('/Project/ItemGroup/GameReference') | ForEach-Object {
        ([string] $_.Include).Replace('$(BepInExDir)', 'BepInEx')
    })
    $core = @($refs | Where-Object { $_ -like 'BepInEx/core/*' })
    $interop = @($refs | Where-Object { $_ -like 'BepInEx/interop/*' })
    if (@(Get-MissingFiles $folder $core).Count -gt 0 -or
        ((Get-MissingFiles $folder $interop) -and (Get-MissingFiles $folder @((Get-LoaderProxy $folder), 'doorstop_config.ini')))) {
        Install-Loader $folder $work
    }
    Initialize-Game $folder $steamGame $interop

    $env:DOTNET_CLI_TELEMETRY_OPTOUT = '1'
    $env:DOTNET_NOLOGO = '1'
    $dotnet = Get-Sdk $cache $work

    $made = @()
    foreach ($edition in $editions) {
        $modRoot = Join-Path $edition.Root $edition.Mod
        $csproj = Join-Path $modRoot 'src/SeasonReview/SeasonReview.csproj'
        $version = Get-Version $csproj
        Write-Host ''
        Write-Host "$($edition.Dll) v$version 빌드 중..." -ForegroundColor Cyan
        $buildOut = Join-Path $work ($edition.Dll + '-build')
        & $dotnet build $csproj -c Release --nologo -v quiet "-p:GameDir=$folder" -o $buildOut
        if ($LASTEXITCODE -ne 0) { throw "$($edition.Dll) 빌드에 실패했습니다. 위에 나온 첫 오류(error CS...)를 캡처해 주세요." }

        # The ZIP: the edition's start files, its mod folder without source code, and bin/ with the built plugin.
        $stage = Join-Path $work ($edition.Dll + '-zip')
        Copy-Tree $edition.Root $stage @($edition.Mod)
        $stageMod = Join-Path $stage $edition.Mod
        Copy-Tree $modRoot $stageMod @('src', 'tests', 'bin', 'obj', 'docs')
        $bin = Join-Path $stageMod 'bin'
        [void] [IO.Directory]::CreateDirectory($bin)
        foreach ($name in @("$($edition.Dll).dll", 'StbImageSharp.dll')) {
            $file = Join-Path $buildOut $name
            if (-not (Test-Path -LiteralPath $file)) { throw "빌드 결과에서 $name 을(를) 찾지 못했습니다." }
            Copy-Item -LiteralPath $file -Destination $bin -Force
        }

        # The start guide: no build tools any more; where to report problems.
        $guide = Join-Path $stage '시작하기.txt'
        if (Test-Path -LiteralPath $guide) {
            $text = [IO.File]::ReadAllText($guide, [Text.Encoding]::UTF8)
            $text = $text.Replace('필요한 BepInEx와 빌드 도구를 자동으로 준비합니다.', '필요한 BepInEx(모드 로더)를 자동으로 내려받습니다. 빌드 도구는 필요 없습니다.')
            if ($issues) { $text = $text.TrimEnd() + "`r`n`r`n문제 제보·새 버전   $issues/issues  ·  $issues/releases`r`n" }
            [IO.File]::WriteAllText($guide, $text, (New-Object Text.UTF8Encoding($true)))
        }

        $zip = Join-Path $out ([string]::Format($edition.Zip, $version))
        if (Test-Path -LiteralPath $zip) { Remove-Item -LiteralPath $zip -Force }
        Add-Type -AssemblyName System.IO.Compression.FileSystem
        [IO.Compression.ZipFile]::CreateFromDirectory($stage, $zip, [IO.Compression.CompressionLevel]::Optimal, $false, [Text.Encoding]::UTF8)
        $made += $zip

        # Optionally install the fresh build into this PC's game as well.
        $install = ($edition.Dll -eq 'SeasonRecapAI' -and $installAiNow) -or ($edition.Dll -eq 'SeasonRecapKR' -and $installBasicNow)
        if ($install) {
            $target = Join-Path $folder "BepInEx/plugins/$($edition.Dll)"
            [void] [IO.Directory]::CreateDirectory($target)
            Copy-Item -Path (Join-Path $bin '*.dll') -Destination $target -Force
            Write-Host "이 PC의 게임에도 $($edition.Dll)을(를) 설치했습니다."
        }
    }

    Write-Host ''
    Write-Host '완료! release 폴더에 배포 파일을 만들었습니다:' -ForegroundColor Green
    foreach ($zip in $made) { Write-Host ('  ' + (Split-Path -Leaf $zip)) -ForegroundColor Green }
    Write-Host '이 ZIP 두 개를 GitHub의 Releases에 올리면 됩니다.'
    Start-Process explorer.exe $out
}
catch {
    Write-Host "배포 파일을 만들지 못했습니다. $($_.Exception.Message)" -ForegroundColor Red
    exit 1
}
finally {
    Remove-Item -LiteralPath $work -Force -Recurse -ErrorAction SilentlyContinue
}
