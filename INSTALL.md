# 把这个 skill 交给别的 AI

仓库：https://github.com/chengzhuohao99-dev/quiz-forge

## 一句话版

> 用 quiz-forge（https://github.com/chengzhuohao99-dev/quiz-forge）把这个题库做成刷题网页。

## 会执行命令的 AI

> 请安装并使用这个技能：https://github.com/chengzhuohao99-dev/quiz-forge
>
> 1. `git clone --depth 1 https://github.com/chengzhuohao99-dev/quiz-forge.git ~/.agents/skills/quiz-forge`
>    （Windows 用 `%USERPROFILE%\.agents\skills\quiz-forge`；Claude Code 用 `~/.claude/skills/quiz-forge`）
> 2. 读 `SKILL.md`，按里面第 1 节的命令把题库做成刷题网页。
> 3. 连不上 GitHub 就用 CDN：https://fastly.jsdelivr.net/gh/chengzhuohao99-dev/quiz-forge@main/SKILL.md

## 只能读网页的 AI

> 请阅读并依据这份说明工作：https://fastly.jsdelivr.net/gh/chengzhuohao99-dev/quiz-forge@main/SKILL.md
> 模板脚本在仓库 `templates/` 目录。

## 关键地址

| 用途 | 地址 |
|---|---|
| 仓库 | https://github.com/chengzhuohao99-dev/quiz-forge |
| 技能说明（CDN，国内可用） | https://fastly.jsdelivr.net/gh/chengzhuohao99-dev/quiz-forge@main/SKILL.md |
| Windows 安装脚本 | https://fastly.jsdelivr.net/gh/chengzhuohao99-dev/quiz-forge@main/install.ps1 |
| macOS/Linux 安装脚本 | https://fastly.jsdelivr.net/gh/chengzhuohao99-dev/quiz-forge@main/install.sh |
| 在线示例（开启 Pages 后） | https://chengzhuohao99-dev.github.io/quiz-forge/ |
| 一键部署包 | https://github.com/chengzhuohao99-dev/quiz-forge/raw/main/docs/deploy.zip |

## 验证装好了没有

让它回答：**「quiz-forge 支持哪几种错题本？」** —— 答出**待刷 / 历史 / 不确定**三栏就对了。
