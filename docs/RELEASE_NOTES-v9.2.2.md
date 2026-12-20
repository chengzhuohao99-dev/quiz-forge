# v9.2.2 —— 自动发布流水线打通

## 本版做了什么

- **启用 GitHub Actions**：`ci.yml`（每次 push 自动跑语法检查 + 构建示例 + 产物自检）与 `release.yml`（推 `v*` 标签自动打包并发布 Release）
- 修复 `build.py` 在输出目录不存在时崩溃的问题（这是第一次 CI 失败的原因）
- Release 说明支持中文：以后每版发布前在 `docs/RELEASE_NOTES-<标签>.md` 写说明，发布时自动带上

## 下载

| 资产 | 内容 |
|---|---|
| `quiz-forge-demo.zip` | 示例刷题页（5 题）+ `start-mobile.bat` / `start-mobile.sh` + README |
| `quiz-forge-skill.zip` | `SKILL.md` + `templates/` + `install.ps1` / `install.sh` + LICENSE |
| `quiz-forge-templates.zip` | 只有 `templates/` |

## 平台

纯前端单文件网页：Windows / macOS / Linux / Android / iOS 通用，**没有 x86_64 / aarch64 之分**（不需要按 CPU 架构编译）。
