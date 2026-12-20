# quiz-forge 一键安装（Windows）
# 装好后对 AI 说：「用 quiz-forge 把这份题库做成刷题网页」
#
# 用法：
#   .\install.ps1                  # 装到 %USERPROFILE%\.agents\skills\quiz-forge（DSH / 通用）
#   .\install.ps1 -Target claude   # 装到 %USERPROFILE%\.claude\skills\quiz-forge（Claude Code）
#   .\install.ps1 -Target project  # 装到当前目录 .agents\skills\quiz-forge（随项目走）
#   .\install.ps1 -Dest D:\some\dir\quiz-forge
param(
  [ValidateSet('dsh','claude','project')][string]$Target = 'dsh',
  [string]$Dest
)
$ErrorActionPreference = 'Stop'
$RepoSlug = 'chengzhuohao99-dev/quiz-forge'
$Branch = 'main'
$cdnts = [DateTimeOffset]::Now.ToUnixTimeSeconds()

if (-not $Dest) {
  switch ($Target) {
    'claude'  { $Dest = Join-Path $env:USERPROFILE '.claude\skills\quiz-forge' }
    'project' { $Dest = Join-Path (Get-Location) '.agents\skills\quiz-forge' }
    default   { $Dest = Join-Path $env:USERPROFILE '.agents\skills\quiz-forge' }
  }
}
$Dest = [IO.Path]::GetFullPath($Dest)
Write-Host "目标目录: $Dest" -ForegroundColor Cyan

$parent = Split-Path -Parent $Dest
if (-not (Test-Path -LiteralPath $parent)) { New-Item -ItemType Directory -Force -Path $parent | Out-Null }
if (Test-Path -LiteralPath $Dest) {
  $backup = "$Dest.bak-" + (Get-Date -Format 'yyyyMMddHHmmss')
  Move-Item -LiteralPath $Dest -Destination $backup
  Write-Host "检测到旧版本，已备份到 $backup" -ForegroundColor Yellow
}

# 全部先下载到临时目录，成功后再落到目标位置（避免半成品）
$tmpRoot = Join-Path $env:TEMP ('qf-install-' + [guid]::NewGuid().ToString('N'))
New-Item -ItemType Directory -Force -Path $tmpRoot | Out-Null
$src = Join-Path $tmpRoot 'quiz-forge'
$prevEAP = $ErrorActionPreference
$ErrorActionPreference = 'Continue'      # native 命令的 stderr 不能触发终止

# 方式 1：git clone（可后续 git pull 升级）
if (Get-Command git -ErrorAction SilentlyContinue) {
  Write-Host '方式 1/3：git clone ...' -ForegroundColor Yellow
  git clone --depth 1 --branch $Branch "https://github.com/$RepoSlug.git" $src 2>&1 | Out-Null
  if (-not (Test-Path (Join-Path $src 'SKILL.md'))) {
    Remove-Item -Recurse -Force $src -ErrorAction SilentlyContinue
  }
}

# 方式 2：GitHub codeload zip
if (-not (Test-Path (Join-Path $src 'SKILL.md'))) {
  Write-Host '方式 2/3：下载 zip ...' -ForegroundColor Yellow
  $zip = Join-Path $tmpRoot 'repo.zip'
  try {
    Invoke-WebRequest -Uri "https://codeload.github.com/$RepoSlug/zip/refs/heads/$Branch" -OutFile $zip -TimeoutSec 90
    Expand-Archive -LiteralPath $zip -DestinationPath $tmpRoot -Force
    $inner = Get-ChildItem -LiteralPath $tmpRoot -Directory |
             Where-Object { $_.Name -ne 'quiz-forge' -and $_.Name -notlike '*install*' } |
             Select-Object -First 1
    if ($inner) { Move-Item -LiteralPath $inner.FullName -Destination $src }
  } catch { }
}

# 方式 3：jsDelivr 逐文件（国内网络更稳）
if (-not (Test-Path (Join-Path $src 'SKILL.md'))) {
  Write-Host '方式 3/3：jsDelivr 逐文件下载 ...' -ForegroundColor Yellow
  New-Item -ItemType Directory -Force -Path $src | Out-Null
  $files = @(
    'SKILL.md', 'README.md', 'LICENSE',
    'templates/template.html', 'templates/app.js', 'templates/parse_qbank.py',
    'templates/build.py', 'templates/selftest.py', 'templates/启动手机刷题.bat',
    'examples/sample-format.txt', 'examples/sample.qbank.json'
  )
  foreach ($f in $files) {
    try {
      $u = "https://fastly.jsdelivr.net/gh/$RepoSlug@$Branch/$f`?t=$cdnts"
      $p = Join-Path $src ($f -replace '/', '\')
      $d = Split-Path -Parent $p
      if (-not (Test-Path -LiteralPath $d)) { New-Item -ItemType Directory -Force -Path $d | Out-Null }
      Invoke-WebRequest -Uri $u -OutFile $p -TimeoutSec 60
    } catch { }
  }
}

$ErrorActionPreference = $prevEAP
$ok = Test-Path (Join-Path $src 'SKILL.md')

if (-not $ok) {
  Remove-Item -Recurse -Force $tmpRoot -ErrorAction SilentlyContinue
  Write-Host '安装失败：三种方式都不通。可手动执行：' -ForegroundColor Red
  Write-Host "  git clone https://github.com/$RepoSlug.git `"$Dest`""
  Read-Host '按回车关闭'
  exit 1
}

Move-Item -LiteralPath $src -Destination $Dest
Remove-Item -Recurse -Force $tmpRoot -ErrorAction SilentlyContinue

Write-Host ''
Write-Host "安装完成：$Dest" -ForegroundColor Green
Write-Host '验证：该目录下应有 SKILL.md、templates/（五个脚本）、examples/'
Write-Host '接着对 AI 说：「用 quiz-forge 把这份题库做成刷题网页」'
Write-Host '升级：git clone 装的在目录里 git pull；zip/jsDelivr 装的重新跑一次本脚本'
Write-Host ''
Read-Host '按回车关闭'
