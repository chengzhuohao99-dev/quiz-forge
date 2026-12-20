# Release v9.1 —— 跨平台脚本 + 预打包资产

> 这个小程序是**纯前端单文件网页**：产物是 `index.html`，浏览器直接跑，Windows / macOS / Linux / Android / iOS 通用，**没有 x86_64 / aarch64 之分**（不需要按 CPU 架构编译）。跟系统相关的只有"起本地服务"和"装技能"的脚本，两种系统都给了。

## 下载

| 资产 | 内容 | 适合 |
|---|---|---|
| **quiz-forge-demo.zip** | 示例刷题页 `index.html`（5 题）+ `start-mobile.bat` / `start-mobile.sh` + README | 想先体验、或不用 Python 的人：解压后双击 `index.html` 即可 |
| **quiz-forge-skill.zip** | `SKILL.md` + `templates/`（4 个脚本）+ `install.ps1` / `install.sh` + LICENSE | 要把它装成 AI 技能的人：解压到 `~/.agents/skills/quiz-forge` |
| **quiz-forge-templates.zip** | 只有 `templates/` | 想嵌进自己项目的人 |

## 本版变更

- 新增 **跨平台启动脚本**：`start-mobile.sh`（macOS / Linux，自动探测本机 IP）、`start-mobile.bat`（Windows 英文名副本）
- 新增 **`tools/ci_check.py`**：不依赖浏览器即可校验构建产物（题数、选项完整性、7 项核心能力）
- 新增 **`docs/workflows/`**：CI 自检 + 打 tag 自动发布的工作流（需在网页侧添加到 `.github/workflows/` 才会启用）
- README 增加「下载即用」「平台支持」两节；修复 `build.py` 输出名为 `index.html` 时的自复制报错

## 全量功能（截至本版）

按章节/作业选择 · 题目区间（第 N–M 题）· 限量抽取 · 按顺序/随机 · 打乱出题顺序 · 选项乱序但按内容判分 · 即时判分或交卷统一批改 · 题号导航 · 上一题 · 练习回顾（最近 60 次，可回放）· 错题本三栏（待刷/历史/不确定，可删）· 多来源混合抽题 · 收藏 · 回看四色题号条 · 手机交付（微信文件 / 局域网 / Netlify）

## 平台

| 平台 | 用法 |
|---|---|
| Windows 10/11 | 双击 `index.html`；装技能 `powershell -ExecutionPolicy Bypass -File install.ps1` |
| macOS | 双击 `index.html`；`sh install.sh` |
| Linux | `xdg-open index.html`；`sh install.sh` |
| Android | 微信收文件 → Chrome/Edge 打开；或 `start-mobile.*` 起局域网服务 |
| iOS | 微信收文件 → 存储到「文件」→ Safari 打开 |