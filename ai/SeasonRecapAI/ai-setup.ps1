param([string] $GameDir)
# FM27 시즌 결산 AI 에디션 — AI 연결 도우미
# 고른 AI 도구(Claude Code / Codex CLI / Gemini CLI)를 설치하고, 로그인 창을 열고,
# 짧은 시험 요청으로 확인한 뒤, 모드 설정(Engine)을 맞춰 둡니다.
# 각자 자기 계정으로 로그인합니다. 이 도우미는 계정 정보를 보거나 저장하지 않습니다.

$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'
try { [Console]::OutputEncoding = [Text.Encoding]::UTF8 } catch { }
[Net.ServicePointManager]::SecurityProtocol = [Net.ServicePointManager]::SecurityProtocol -bor [Net.SecurityProtocolType]::Tls12

# 게임 폴더 찾기는 설치 프로그램의 함수를 그대로 씁니다(설치는 실행되지 않음).
$RequestedGameDir = $GameDir
. (Join-Path $PSScriptRoot 'install.ps1')
$GameDir = $RequestedGameDir
$ErrorActionPreference = 'Stop'

$Tools = [ordered]@{
    '1' = @{ Id = 'claude'; Name = 'Claude (Claude Code)';     Need = 'Claude Pro 또는 Max 구독'; Npm = $null }
    '2' = @{ Id = 'codex';  Name = 'ChatGPT (Codex CLI)';      Need = 'ChatGPT 계정';             Npm = '@openai/codex' }
    '3' = @{ Id = 'gemini'; Name = 'Gemini (Gemini CLI)';      Need = '지금은 권하지 않음 - 구글이 개인 계정 로그인을 막음'; Npm = '@google/gemini-cli' }
}

function Write-Step([string] $Text) { Write-Host ''; Write-Host "▶ $Text" -ForegroundColor Cyan }
function Write-Ok([string] $Text) { Write-Host "  ✔ $Text" -ForegroundColor Green }
function Write-Warn([string] $Text) { Write-Host "  ! $Text" -ForegroundColor Yellow }

# 새로 설치한 프로그램을 이 창에서도 바로 찾도록 PATH를 다시 읽습니다.
function Update-SessionPath {
    $machine = [Environment]::GetEnvironmentVariable('Path', 'Machine')
    $user = [Environment]::GetEnvironmentVariable('Path', 'User')
    $extra = @(
        (Join-Path $env:APPDATA 'npm'),
        (Join-Path $env:USERPROFILE '.local\bin'),
        (Join-Path $env:ProgramFiles 'nodejs')
    )
    $env:Path = (@($machine, $user) + $extra | Where-Object { $_ }) -join ';'
}

# 모드와 같은 순서로 도구를 찾습니다: .exe, .cmd, .bat (PowerShell 스크립트 실행 제한을 피하려고 .ps1은 쓰지 않음).
function Find-Tool([string] $Name) {
    $folders = @($env:Path -split ';') + @((Join-Path $env:APPDATA 'npm'), (Join-Path $env:USERPROFILE '.local\bin'))
    foreach ($folder in $folders) {
        if (-not $folder) { continue }
        foreach ($ext in '.exe', '.cmd', '.bat') {
            $path = Join-Path $folder.Trim('"') ($Name + $ext)
            if (Test-Path -LiteralPath $path -PathType Leaf) { return $path }
        }
    }
    return $null
}

function Find-Node {
    Update-SessionPath
    $npm = Find-Tool 'npm'
    if ($npm) { return $npm }
    return $null
}

function Install-Node {
    Write-Step 'Node.js(LTS)를 설치합니다. (Codex·Gemini 설치에 필요)'
    $winget = Get-Command winget.exe -ErrorAction SilentlyContinue
    if ($winget) {
        & $winget.Source install --id OpenJS.NodeJS.LTS -e --accept-source-agreements --accept-package-agreements | Out-Host
        Update-SessionPath
        if (Find-Node) { Write-Ok 'Node.js 설치 완료'; return }
        Write-Warn 'winget 설치를 확인하지 못해 공식 설치 파일로 다시 시도합니다.'
    }
    $index = Invoke-RestMethod -Uri 'https://nodejs.org/dist/index.json' -UseBasicParsing
    $lts = $index | Where-Object { $_.lts } | Select-Object -First 1
    if (-not $lts) { throw 'Node.js LTS 버전을 찾지 못했습니다. https://nodejs.org 에서 직접 설치해 주세요.' }
    $msi = Join-Path $env:TEMP ("node-$($lts.version)-x64.msi")
    Write-Host "  Node.js $($lts.version) 내려받는 중…"
    Invoke-WebRequest -Uri ("https://nodejs.org/dist/$($lts.version)/node-$($lts.version)-x64.msi") -OutFile $msi -UseBasicParsing
    Write-Host '  설치 창이 뜨면 허용(예)을 눌러 주세요.'
    $process = Start-Process msiexec.exe -ArgumentList "/i `"$msi`" /passive /norestart" -Wait -PassThru
    Remove-Item -LiteralPath $msi -Force -ErrorAction SilentlyContinue
    Update-SessionPath
    if (-not (Find-Node)) { throw "Node.js 설치를 확인하지 못했습니다(종료 코드 $($process.ExitCode)). https://nodejs.org 에서 LTS를 직접 설치한 뒤 다시 실행해 주세요." }
    Write-Ok 'Node.js 설치 완료'
}

function Install-Tool($Tool) {
    $existing = Find-Tool $Tool.Id
    if ($existing) {
        Write-Ok "$($Tool.Name)이(가) 이미 설치돼 있습니다: $existing"
        return $existing
    }
    Write-Step "$($Tool.Name) 설치"
    if ($Tool.Id -eq 'claude') {
        Write-Host '  설치 중에는 진행 표시가 없습니다. 끝날 때까지 기다려 주세요.'
        & powershell.exe -NoProfile -ExecutionPolicy Bypass -Command 'irm https://claude.ai/install.ps1 | iex' | Out-Host
    }
    else {
        $npm = Find-Node
        if (-not $npm) { Install-Node | Out-Host; $npm = Find-Node }
        & $npm install -g $Tool.Npm | Out-Host
        if ($LASTEXITCODE -ne 0) { throw "$($Tool.Npm) 설치에 실패했습니다. 위의 오류를 확인해 주세요." }
    }
    Update-SessionPath
    $path = Find-Tool $Tool.Id
    if (-not $path) { throw "$($Tool.Name) 설치를 확인하지 못했습니다. 이 창을 닫고 도우미를 한 번 더 실행해 보세요." }
    Write-Ok "설치 완료: $path"
    return $path
}

# 도구를 바로 실행합니다(.cmd는 cmd.exe로). 로그인 화면처럼 사람이 조작하는 단계에 씁니다.
function Invoke-Tool([string] $Path, [string[]] $Arguments) {
    if ($Path -match '\.(cmd|bat)$') { & cmd.exe /d /c "`"$Path`" $($Arguments -join ' ')" }
    else { & $Path @Arguments }
}

function Connect-Tool($Tool, [string] $Path) {
    Write-Step "$($Tool.Name) 로그인 ($($Tool.Need))"
    switch ($Tool.Id) {
        'claude' {
            Write-Host '  잠시 후 Claude Code가 열립니다.'
            Write-Host '  1) 테마 등을 물으면 Enter로 넘기고'
            Write-Host '  2) 로그인 방법은 "Claude 계정(구독)"을 고른 뒤 브라우저에서 로그인'
            Write-Host '  3) 입력창이 나오면 /exit 를 입력하고 Enter → 이 창으로 돌아옵니다'
            Read-Host '  준비되면 Enter' | Out-Null
            Invoke-Tool $Path @()
        }
        'codex' {
            Write-Host '  브라우저가 열리면 ChatGPT 계정으로 로그인하세요. ("Sign in with ChatGPT")'
            Read-Host '  준비되면 Enter' | Out-Null
            Invoke-Tool $Path @('login')
        }
        'gemini' {
            Write-Host '  [알림] 구글이 2026년 6월 18일부터 Gemini CLI의 개인 구글 계정 로그인(Login with Google)을 막았습니다.' -ForegroundColor Yellow
            Write-Host '         로그인이 안 되면 고장이 아니라 구글 쪽 정책입니다. 1번(Claude)이나 2번(ChatGPT)을 써 주세요.' -ForegroundColor Yellow
            Write-Host '  잠시 후 Gemini CLI가 열립니다.'
            Write-Host '  1) 테마 등을 물으면 아무거나 고르고'
            Write-Host '  2) 인증 방법에서 "Login with Google"을 고른 뒤 브라우저에서 로그인'
            Write-Host '  3) 입력창이 나오면 /quit 를 입력하고 Enter → 이 창으로 돌아옵니다'
            Read-Host '  준비되면 Enter' | Out-Null
            Invoke-Tool $Path @()
        }
    }
}

# 모드가 실제로 부르는 방식과 같게, 요청을 표준 입력으로 보내 답이 오는지 확인합니다.
function Test-Tool($Tool, [string] $Path) {
    Write-Step '연결 시험 (짧은 요청 1번, 최대 3분)'
    $work = Join-Path $env:TEMP 'SeasonRecapAI\work'
    New-Item -ItemType Directory -Force -Path $work | Out-Null
    $outFile = Join-Path $work 'setup-test.txt'
    Remove-Item -LiteralPath $outFile -Force -ErrorAction SilentlyContinue
    $toolArgs = switch ($Tool.Id) {
        'claude' { '-p --output-format text' }
        # Same flags as the real run (AiEdition.cs): Codex asks a human for approval by default, which exec cannot give.
        'codex' { "exec --skip-git-repo-check --ephemeral -c approval_policy=never -c sandbox_mode=read-only -c model_reasoning_effort=medium -o `"$outFile`" -" }
        'gemini' { '-p "Follow the instructions given on standard input."' }
    }
    $info = New-Object Diagnostics.ProcessStartInfo
    if ($Path -match '\.(cmd|bat)$') { $info.FileName = "$env:SystemRoot\System32\cmd.exe"; $info.Arguments = "/d /s /c `"`"$Path`" $toolArgs`"" }
    else { $info.FileName = $Path; $info.Arguments = $toolArgs }
    $info.WorkingDirectory = $work
    $info.UseShellExecute = $false
    $info.RedirectStandardInput = $true
    $info.RedirectStandardOutput = $true
    $info.RedirectStandardError = $true
    $info.CreateNoWindow = $true
    $process = [Diagnostics.Process]::Start($info)
    $process.StandardInput.Write('Reply with exactly this JSON and nothing else: {"ok": true}')
    $process.StandardInput.Close()
    $stdout = $process.StandardOutput.ReadToEndAsync()
    $stderr = $process.StandardError.ReadToEndAsync()
    if (-not $process.WaitForExit(180000)) {
        try { $process.Kill() } catch { }
        Write-Warn '3분 안에 답이 없었습니다. 로그인이 끝났는지 확인해 주세요.'
        return $false
    }
    $answer = if (Test-Path -LiteralPath $outFile) { Get-Content -Raw -Encoding UTF8 -LiteralPath $outFile } else { $stdout.Result }
    if ($answer -match '"ok"\s*:\s*true') {
        Write-Ok "답을 받았습니다. $($Tool.Name) 연결 성공!"
        return $true
    }
    Write-Warn '예상한 답이 오지 않았습니다.'
    $detail = ($stderr.Result + ' ' + $answer).Trim()
    if ($detail) { Write-Host ('  ' + $detail.Substring(0, [Math]::Min(400, $detail.Length))) }
    return $false
}

# 모드 설정 파일의 [AI] Engine 값을 맞춥니다. 다른 설정은 그대로 둡니다.
function Set-ModEngine([string] $Engine) {
    Write-Step '모드 설정 맞추기'
    try {
        $folder = Resolve-GameFolder $GameDir (Find-SteamGame @(Get-SteamRoots))
    }
    catch {
        Write-Warn "게임 폴더를 찾지 못해 설정은 건너뜁니다. (Engine = auto 이면 그대로 동작합니다)"
        return
    }
    $config = Join-Path $folder 'BepInEx\config\yagobi.recap.ai.cfg'
    $before = Join-Path $folder 'BepInEx\config\fm27.seasonrecap.ko.ai.cfg'   # name-v1: 새 이름으로 바뀌기 전 설정을 이어받음
    if (-not (Test-Path -LiteralPath $config) -and (Test-Path -LiteralPath $before)) { Copy-Item -LiteralPath $before -Destination $config }
    New-Item -ItemType Directory -Force -Path (Split-Path $config) | Out-Null
    $lines = if (Test-Path -LiteralPath $config) { @(Get-Content -LiteralPath $config -Encoding UTF8) } else { @() }
    $out = New-Object Collections.Generic.List[string]
    $inAi = $false; $done = $false
    foreach ($line in $lines) {
        if ($line -match '^\s*\[(.+)\]\s*$') {
            if ($inAi -and -not $done) { $out.Add("Engine = $Engine"); $done = $true }
            $inAi = $Matches[1] -eq 'AI'
        }
        if ($inAi -and $line -match '^\s*Engine\s*=') { $out.Add("Engine = $Engine"); $done = $true; continue }
        $out.Add($line)
    }
    if (-not $done) {
        if (-not $inAi) { $out.Add(''); $out.Add('[AI]') }
        $out.Add("Engine = $Engine")
    }
    [IO.File]::WriteAllLines($config, $out, (New-Object Text.UTF8Encoding($false)))
    Write-Ok "설정 완료: Engine = $Engine"
}

function Restart-Steam {
    $steam = Get-Process steam -ErrorAction SilentlyContinue
    if (-not $steam) { return }
    Write-Host ''
    Write-Host '게임이 새 도구를 찾으려면 Steam을 한 번 껐다 켜야 합니다.' -ForegroundColor Yellow
    $answer = Read-Host '지금 Steam을 다시 시작할까요? (FM27이 켜져 있으면 먼저 저장 후 종료하세요) [Y/N]'
    if ($answer -notmatch '^[Yy]') { Write-Host '  나중에 Steam을 완전히 종료(트레이 아이콘 → 종료)했다가 다시 켜 주세요.'; return }
    if (Get-Process fm -ErrorAction SilentlyContinue) { Write-Warn 'FM27이 켜져 있어 Steam 재시작을 건너뜁니다. 게임 종료 후 Steam을 직접 다시 켜 주세요.'; return }
    Start-Process 'steam://exit'
    $steam | ForEach-Object { try { $_.WaitForExit(30000) | Out-Null } catch { } }
    Start-Sleep -Seconds 2
    Start-Process 'steam://open/main'
    Write-Ok 'Steam을 다시 시작했습니다.'
}

function Show-Status {
    Update-SessionPath
    Write-Host ''
    Write-Host '설치 상태' -ForegroundColor Cyan
    foreach ($key in $Tools.Keys) {
        $t = $Tools[$key]
        $path = Find-Tool $t.Id
        if ($path) { Write-Host ("  {0}  설치됨  {1}" -f $t.Name, $path) -ForegroundColor Green }
        else { Write-Host ("  {0}  없음" -f $t.Name) -ForegroundColor DarkGray }
    }
    $node = Find-Node
    Write-Host ("  Node.js  {0}" -f ($(if ($node) { '설치됨' } else { '없음 (Codex·Gemini에 필요)' })))
}

function Start-Setup {
    Clear-Host
    Write-Host '=============================================='
    Write-Host ' FM27 시즌 결산 AI 에디션 — AI 연결 도우미'
    Write-Host '=============================================='
    Write-Host '평소 쓰는 AI 하나를 골라 주세요. 각자 자기 계정으로 로그인하고, 사용량도 그 계정에서 나갑니다.'
    Show-Status
    Write-Host ''
    foreach ($key in $Tools.Keys) { Write-Host ("  [{0}] {1}  — {2}" -f $key, $Tools[$key].Name, $Tools[$key].Need) }
    Write-Host '  [4] 설치 없이 복사·붙여넣기로만 쓰기 (Engine = manual)'
    Write-Host '  [5] AI 기능 끄기 (Engine = off)'
    Write-Host '  [Q] 끝내기'
    $choice = (Read-Host '번호를 입력하세요').Trim()
    if ($choice -match '^[Qq]$' -or -not $choice) { return }
    if ($choice -eq '4') { Set-ModEngine 'manual'; return }
    if ($choice -eq '5') { Set-ModEngine 'off'; return }
    $tool = $Tools[$choice]
    if (-not $tool) { Write-Warn '1~5 중에서 골라 주세요.'; return }

    $path = @(Install-Tool $tool)[-1]
    Connect-Tool $tool $path
    $ok = @(Test-Tool $tool $path)[-1]
    if (-not $ok) {
        $retry = Read-Host '로그인을 다시 해 볼까요? [Y/N]'
        if ($retry -match '^[Yy]') { Connect-Tool $tool $path; $ok = @(Test-Tool $tool $path)[-1] }
    }
    Set-ModEngine $tool.Id
    Restart-Steam
    Write-Host ''
    if ($ok) {
        Write-Host '모두 끝났습니다! FM27에서 Ctrl+F6 → 오른쪽 위 "✨ AI 글쓰기"를 눌러 보세요.' -ForegroundColor Green
    }
    else {
        Write-Host '설치와 설정은 했지만 연결 시험은 통과하지 못했습니다. 도우미를 다시 실행하거나 AI_연결_가이드.txt의 "안 될 때"를 봐 주세요.' -ForegroundColor Yellow
        Write-Host '그동안에도 "✨ AI 글쓰기"는 복사·붙여넣기 방식으로 쓸 수 있습니다.'
    }
}

try { Start-Setup }
catch {
    Write-Host ''
    Write-Host ('문제가 생겼습니다: ' + $_.Exception.Message) -ForegroundColor Red
    Write-Host 'AI_연결_가이드.txt의 수동 설치 방법으로도 진행할 수 있습니다.'
    exit 1
}
