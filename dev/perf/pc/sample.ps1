# 야고비 PC 무게 점검: CPU and memory of Yagobi.exe, its WebView2 processes and FM, every 5 seconds.
# Windows PowerShell 5.1. Read-only: it only looks at processes, it changes nothing.
#   powershell -ExecutionPolicy Bypass -File sample.ps1 -Label v5.22 -Phase match -Minutes 12
#   -Phase idle   while FM sits on a menu / inbox screen (no match)
# Output: %LOCALAPPDATA%\Yagobi\perfgate\samples-<Label>.csv (appends, so idle and match go in one file)
param([string]$Label = 'run', [ValidateSet('match', 'idle')][string]$Phase = 'match', [int]$Minutes = 10, [int]$Every = 5)
$ErrorActionPreference = 'SilentlyContinue'
$dir = Join-Path $env:LOCALAPPDATA 'Yagobi\perfgate'; New-Item -ItemType Directory -Force -Path $dir | Out-Null
$out = Join-Path $dir ("samples-" + $Label + ".csv")
if (-not (Test-Path $out)) { 'time,phase,group,cpu_pct,private_mb,ws_mb,procs' | Out-File -FilePath $out -Encoding utf8 }
$cores = [Environment]::ProcessorCount
function Groups {
  $all = Get-CimInstance Win32_Process -Property ProcessId, ParentProcessId, Name
  $y = @($all | Where-Object { $_.Name -eq 'Yagobi.exe' } | ForEach-Object { [int]$_.ProcessId })
  # WebView2 = every msedgewebview2.exe under Yagobi.exe (browser process + its children)
  $wv = @(); $front = $y
  for ($i = 0; $i -lt 4 -and $front.Count -gt 0; $i++) {
    $kids = @($all | Where-Object { $front -contains [int]$_.ParentProcessId -and $_.Name -eq 'msedgewebview2.exe' } | ForEach-Object { [int]$_.ProcessId })
    $wv += $kids; $front = $kids
  }
  $fm = @($all | Where-Object { $_.Name -eq 'fm.exe' } | ForEach-Object { [int]$_.ProcessId })
  @{ yagobi = $y; webview = ($wv | Select-Object -Unique); fm = $fm }
}
$last = @{}   # pid -> CPU ms at the previous sample (per process, so a process that starts or ends mid-way is counted right)
function Snap($ids) {
  $cpu = 0.0; $priv = 0; $ws = 0; $n = 0
  foreach ($id in $ids) {
    $p = Get-Process -Id $id
    if ($p) { $c = $p.TotalProcessorTime.TotalMilliseconds; if ($last.ContainsKey($id)) { $cpu += [math]::Max(0, $c - $last[$id]) }; $last[$id] = $c; $priv += $p.PrivateMemorySize64; $ws += $p.WorkingSet64; $n++ }
  }
  @{ cpu = $cpu; priv = $priv; ws = $ws; n = $n }
}
Write-Host ("야고비 무게 점검: {0}, {1}, {2}분 -> {3}" -f $Label, $Phase, $Minutes, $out)
$end = (Get-Date).AddMinutes($Minutes); $g = Groups; foreach ($k in $g.Keys) { Snap $g[$k] | Out-Null }; $t0 = Get-Date
while ((Get-Date) -lt $end) {
  Start-Sleep -Seconds $Every
  $now = Get-Date; $el = ($now - $t0).TotalMilliseconds; $g = Groups; $lines = @()
  foreach ($k in @('yagobi', 'webview', 'fm')) {
    $s = Snap $g[$k]; $pct = [math]::Round($s.cpu / $el / $cores * 100, 2)
    $lines += ('{0},{1},{2},{3},{4},{5},{6}' -f $now.ToString('HH:mm:ss'), $Phase, $k, $pct, [math]::Round($s.priv / 1MB), [math]::Round($s.ws / 1MB), $s.n)
  }
  $t0 = $now; $lines | Out-File -FilePath $out -Append -Encoding utf8
}
Write-Host "끝: $out"
