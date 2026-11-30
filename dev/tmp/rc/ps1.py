import io
for p in ['/home/claude/src_ai/SeasonRecapAI/install.ps1','/home/claude/src/SeasonRecap/install.ps1']:
    raw=open(p,'rb').read(); assert raw.startswith(b'\xef\xbb\xbf'); crlf=b'\r\n' in raw
    s=raw[3:].decode('utf-8').replace('\r\n','\n')
    def rep(x,y,n=1):
        global s
        assert s.count(x)==n,(p,s.count(x),x[:70]); s=s.replace(x,y)
    rep("$ErrorActionPreference = 'Stop'\n","""$ErrorActionPreference = 'Stop'
# Build tools write their messages as UTF-8: without this their Korean text is garbled in Windows PowerShell 5.1.
try { [Console]::OutputEncoding = [Text.Encoding]::UTF8 } catch { }
try { $OutputEncoding = [Text.Encoding]::UTF8 } catch { }
""")
    rep("$SdkHash = '330ddd2665b43cd2e428216a0d8ea1ac7bb19b5434fdc530e62010dc3b52823a620bf95489d628e1ed6f5122401793ee4887cca4a019122361a1231497f632ee'\n",
"""$SdkHash = '330ddd2665b43cd2e428216a0d8ea1ac7bb19b5434fdc530e62010dc3b52823a620bf95489d628e1ed6f5122401793ee4887cca4a019122361a1231497f632ee'
# .NET SDK 9 and later stop with "Your Windows doesn't fully support CET" on Windows builds whose CET support
# is incomplete (Windows 10 before 22H2, or 22H2 without its later updates). Those PCs build with SDK 8 instead.
$OldSdkVersion = '8.0.416'
$OldSdkUri = "https://builds.dotnet.microsoft.com/dotnet/Sdk/$OldSdkVersion/dotnet-sdk-$OldSdkVersion-win-x64.zip"
""")
    rep("""    Write-Host '내려받은 파일을 확인하고 있습니다.'
    if ((Get-FileHash -LiteralPath $SaveAs -Algorithm $Algorithm).Hash -ne $ExpectedHash) {""","""    if (-not $ExpectedHash) { return }
    Write-Host '내려받은 파일을 확인하고 있습니다.'
    if ((Get-FileHash -LiteralPath $SaveAs -Algorithm $Algorithm).Hash -ne $ExpectedHash) {""")
    rep("""function Get-Sdk([string] $CacheFolder, [string] $WorkFolder) {
    $installed = Get-Command dotnet -CommandType Application -ErrorAction SilentlyContinue | Select-Object -First 1
    if ($installed -and (Test-Sdk $installed.Source)) { return $installed.Source }
    $sdkFolder = Join-Path $CacheFolder "sdk-$SdkVersion"
""","""function Test-OldWindows {
    try {
        $os = [Environment]::OSVersion.Version
        if ($os.Major -lt 10) { return $true }
        if ($os.Build -lt 19045) { return $true }
        if ($os.Build -eq 19045) {
            $patch = 0
            try { $patch = [int] (Get-ItemProperty -Path 'HKLM:\\SOFTWARE\\Microsoft\\Windows NT\\CurrentVersion' -Name UBR -ErrorAction Stop).UBR } catch { $patch = 0 }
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
""")
    rep("""    Write-Host '모드를 만들 때 필요한 도구(.NET SDK, 약 300MB)를 자동으로 내려받습니다. 처음 한 번만 시간이 걸립니다(인터넷 속도에 따라 수 분~20분).'
    $zip = Join-Path $WorkFolder 'sdk.zip'
    $staged = Join-Path $WorkFolder 'sdk'
    Receive-VerifiedZip $SdkUri $zip 'SHA512' $SdkHash
""","""    if ($Old) { Write-Host '이 PC의 윈도우에 맞는 빌드 도구(.NET SDK 8)를 사용합니다.' }
    Write-Host '모드를 만들 때 필요한 도구(.NET SDK, 약 300MB)를 자동으로 내려받습니다. 처음 한 번만 시간이 걸립니다(인터넷 속도에 따라 수 분~20분).'
    $zip = Join-Path $WorkFolder ("sdk-$version.zip")
    $staged = Join-Path $WorkFolder ("sdk-$version")
    Receive-VerifiedZip $uri $zip 'SHA512' $hash
""")
    rep("""    $stagedDotnet = Join-Path $staged 'dotnet.exe'
    if (-not (Test-Sdk $stagedDotnet)) { throw '빌드 도구 준비에 실패했습니다.' }
""","""    $stagedDotnet = Join-Path $staged 'dotnet.exe'
    # No fixed checksum for this one: the file must carry Microsoft's own signature.
    if ($Old -and -not (Test-MicrosoftFile $stagedDotnet)) { throw '내려받은 빌드 도구의 서명을 확인하지 못했습니다. 설치 파일을 다시 실행해 주세요.' }
    if (-not (Test-Sdk $stagedDotnet)) { throw '빌드 도구 준비에 실패했습니다.' }
""")
    old_build = """            & $dotnet build $project -c Release --nologo -v quiet -nodeReuse:false '-p:UseSharedCompilation=false' "-p:GameDir=$folder" '-p:DeployToGame=true' | Out-Host
            Stop-BuildServers $dotnet
            if ($LASTEXITCODE -ne 0) { throw '시즌 결산 빌드에 실패했습니다. 위에 나온 첫 오류를 확인해 주세요.' }
"""
    new_build = """            & $dotnet build $project -c Release --nologo -v quiet -nodeReuse:false '-p:UseSharedCompilation=false' "-p:GameDir=$folder" '-p:DeployToGame=true' | Out-Host
            Stop-BuildServers $dotnet
            # The build tool itself stopped (not an ordinary build error, which ends with 1): on some Windows
            # builds .NET SDK 9+ cannot run ("doesn't fully support CET"). One more try with SDK 8.
            if ($LASTEXITCODE -ne 0 -and $LASTEXITCODE -ne 1 -and -not (Test-OldWindows)) {
                Write-Host '빌드 도구가 이 윈도우에서 실행되지 않았습니다. 다른 버전(.NET SDK 8)으로 다시 시도합니다.' -ForegroundColor Yellow
                $dotnet = Get-Sdk $cache $work $true
                & $dotnet build $project -c Release --nologo -v quiet -nodeReuse:false '-p:UseSharedCompilation=false' "-p:GameDir=$folder" '-p:DeployToGame=true' | Out-Host
                Stop-BuildServers $dotnet
            }
            if ($LASTEXITCODE -ne 0) { throw '시즌 결산 빌드에 실패했습니다. 위에 나온 첫 오류를 확인해 주세요. (CET 관련 오류라면 윈도우 업데이트를 모두 설치한 뒤 다시 실행해 주세요.)' }
"""
    rep(old_build,new_build)
    out=s.replace('\n','\r\n') if crlf else s
    open(p,'wb').write(b'\xef\xbb\xbf'+out.encode('utf-8'))
    # crude structure check: braces and quotes balance outside comments
    depth=0
    for line in s.split('\n'):
        t=line.split('#')[0] if not ("'" in line or '"' in line) else line
        depth+=t.count('{')-t.count('}')
    print(p[-40:], 'crlf',crlf,'brace balance',depth, 'lines',s.count('\n'))
