# quiz-forge 一键上传到 GitHub
# 用法：右键本文件 →「使用 PowerShell 运行」；或在 PowerShell 里执行  .\一键上传GitHub.ps1
$ErrorActionPreference = 'Stop'
Set-Location -LiteralPath $PSScriptRoot

Write-Host ''
Write-Host '===== quiz-forge -> GitHub 上传向导 =====' -ForegroundColor Cyan
Write-Host '需要事先在网页上建好同名空仓库（创建时不要勾 README / .gitignore / license）'
Write-Host ''

$user = Read-Host '1) GitHub 用户名（不是邮箱）'
if ([string]::IsNullOrWhiteSpace($user)) { Write-Host '用户名不能为空' -ForegroundColor Red; Read-Host '按回车关闭'; exit 1 }
$user = $user.Trim()

$repo = Read-Host '2) 仓库名（直接回车 = quiz-forge）'
if ([string]::IsNullOrWhiteSpace($repo)) { $repo = 'quiz-forge' }
$repo = $repo.Trim()

Write-Host '3) 粘贴访问令牌 PAT（粘贴时屏幕上可能不显示，粘完直接回车）'
$token = Read-Host '   PAT'
if ([string]::IsNullOrWhiteSpace($token)) { Write-Host '令牌不能为空' -ForegroundColor Red; Read-Host '按回车关闭'; exit 1 }
$token = $token.Trim()

$authUrl = "https://$user`:$token@github.com/$user/$repo.git"
git remote remove origin 2>$null
git remote add origin $authUrl

Write-Host ''
Write-Host '正在推送，请稍候...' -ForegroundColor Yellow
git push -u origin main

if ($LASTEXITCODE -ne 0) {
  Write-Host ''
  Write-Host '推送失败，对照下面排查：' -ForegroundColor Red
  Write-Host '  401 / Authentication failed ：PAT 复制不全或已过期，重新生成'
  Write-Host '  403                           ：PAT 没勾 repo 权限'
  Write-Host '  404 / Repository not found    ：用户名或仓库名写错，或网页上还没建仓库'
  Write-Host '  src refspec main does not match：当前分支不叫 main，先在目录里执行 git branch -M main'
  git remote set-url origin "https://github.com/$user/$repo.git" 2>$null
  Read-Host '按回车关闭'
  exit 1
}

# 推送成功后，把令牌从本地配置里抹掉（只保留干净的仓库地址）
git remote set-url origin "https://github.com/$user/$repo.git"

Write-Host ''
Write-Host "完成：https://github.com/$user/$repo" -ForegroundColor Green
Write-Host '本地 .git/config 里的令牌已清除，下次推送会重新询问'
Write-Host ''
Read-Host '按回车关闭窗口'
