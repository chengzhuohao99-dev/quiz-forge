# quiz-forge · 刷题工坊

[English](README.md) | 中文

> 把一份题库文件，变成能刷的网页：**一次生成、离线可用、手机也能刷**。

[![license](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![skill](https://img.shields.io/badge/AI%20skill-SKILL.md-8b5cf6)](SKILL.md)
[![single file](https://img.shields.io/badge/output-single%20HTML-16a34a)](#为什么好用)
[![CI](https://github.com/chengzhuohao99-dev/quiz-forge/actions/workflows/ci.yml/badge.svg)](https://github.com/chengzhuohao99-dev/quiz-forge/actions)
[![latest release](https://img.shields.io/badge/release-v9.2.2-16a34a)](https://github.com/chengzhuohao99-dev/quiz-forge/releases/latest)
[![version](https://img.shields.io/badge/version-v10.0.0-2563eb)](https://github.com/chengzhuohao99-dev/quiz-forge/releases)

一个面向学生的题库转换器 + 单文件刷题程序。给它 `题库.docx`，它给你一个双击就能做的刷题网页（数据全部内嵌，没有任何依赖、不需要服务器、不需要联网）。

![首页](docs/screenshots/home.png)

## 让别的 AI 装上这个 skill（可直接复制）

把下面任意一段 + 仓库地址发给那个 AI，它就懂你要它干什么。

**A. 会执行命令的 AI（Claude Code / Codex CLI / DSH / Cursor 等）**

> 请安装并使用这个技能：`https://github.com/chengzhuohao99-dev/quiz-forge`
>
> 1. 安装到你的技能目录：
>    - 通用 / DSH：`git clone --depth 1 https://github.com/chengzhuohao99-dev/quiz-forge.git ~/.agents/skills/quiz-forge`
>      （Windows：`%USERPROFILE%\.agents\skills\quiz-forge`）
>    - Claude Code：`~/.claude/skills/quiz-forge`
> 2. 读 `SKILL.md`，按里面的流程把题库做成刷题网页。
> 3. 如果连不上 GitHub，改用 CDN：
>    `https://fastly.jsdelivr.net/gh/chengzhuohao99-dev/quiz-forge@main/SKILL.md`
>    以及同目录 `templates/` 下的 `template.html`、`app.js`、`parse_qbank.py`、`build.py`、`selftest.py`。

**B. 只能读网页、不能装东西的 AI（网页版助手）**

> 请阅读这份技能说明并据此工作：
> `https://fastly.jsdelivr.net/gh/chengzhuohao99-dev/quiz-forge@main/SKILL.md`
> 需要的模板脚本在同一个仓库的 `templates/` 目录下，按 SKILL.md 第 1 节的命令流程执行即可。

**C. 最省事的一句话**

> 用 quiz-forge（`https://github.com/chengzhuohao99-dev/quiz-forge`）把这个题库做成刷题网页。

装完可以让它自检一句：**「确认你能看到 quiz-forge 这个技能，并说出它支持哪几种错题本」**——答得出待刷 / 历史 / 不确定三栏，就说明装对了。

## 为什么好用

- **单文件**：一个 `.html` 装下全部题目和逻辑，发给同学、拖到手机都能用
- **不糊弄**：选项可以打乱，但判分按「选项内容」反查，答案永远不会错
- **真能复盘**：待刷错题 / 历史错题 / 不确定，三本分开；刷对只从待刷移出，历史永久留着
- **两套作答节奏**：即时判分（边做边看）／交卷后统一批改（模拟考试）
- **手机友好**：`index.html` + `启动手机刷题.bat`，同一 WiFi 手机浏览器直接刷

## 功能一览

| 类别 | 能力 |
|---|---|
| 选题 | 按章节整章勾选 / 按作业单勾；**题目区间「从第 N 题到第 M 题」**；**限量抽 N 题**（范围内全部·20·50·100·自定义）；**按顺序 or 随机抽取**；独立「打乱出题顺序」开关 |
| 作答 | 单选/多选/判断自动适配；选项乱序（可关，默认开）；即时判分或**交卷后统一批改**；题号导航（已答/未答/不确定/当前）；上一题；键盘 A–D + Enter |
| 复盘 | 结果页正确率与按原卷分值计分；错题回顾（带「错/不确定」标签，点击直达该题）；**查看本次全部题目**（只读回看 + 四色题号条）；**练习回顾**（最近 60 次练习历史，可回放任意一次逐题看对错）；重做错题 |
| 三本错题 | 待刷（刷对即移出）/ 历史（永久，可单删、可清空）/ 不确定（🚩 一键标记），可多选来源混合抽题 |
| 其他 | 收藏题目并单独刷；本地存储自检（file:// 能否记住进度一目了然）；深浅色跟随系统；全中文界面 |

## 截图

| 选题（章节 + 题数 + 出题方式 + 起点） | 作答（交卷后批改） |
|---|---|
| ![选题](docs/screenshots/select.png) | ![作答](docs/screenshots/quiz.png) |

| **题目区间 + 限量抽取** | 错题本 / 导航 |
|---|---|
| ![range](docs/screenshots/range.png) | 见下两图 |

| 题号导航（含不确定筛选） | 错题本（历史可删） |
|---|---|
| ![导航](docs/screenshots/navigator.png) | ![错题本](docs/screenshots/wrongbook.png) |

![手机](docs/screenshots/mobile.png)
| **练习回顾（历史记录）** | 历史里的某一次（逐题回放） |
|---|---|
| ![history](docs/screenshots/history.png) | ![replay](docs/screenshots/replay.png) |

| **回看题号四色标识**（蓝=对 / 红=错 / 绿底=不确定 / 红边+绿底=错+不确定） |
|---|
| ![review](docs/screenshots/review-colors.png) |



## 在线体验

仓库根目录的 `index.html` 就是 5 题示例页（`docs/demo.html` 为同一份副本）。

- **GitHub Pages**：仓库 Settings → Pages → Source 选 main 分支 / root 目录 → Save，等约 1 分钟后访问
  https://chengzhuohao99-dev.github.io/quiz-forge/
- **不部署也能玩**：下载 index.html 双击打开（数据全部内嵌，离线可用）
- **要一个能发微信的链接**：下载 docs/deploy.zip 拖到 https://app.netlify.com/drop ，几秒得到 https://xxx.netlify.app ，微信里发链接即可打开
## 下载即用（Releases）

不想跑命令？直接去 [Releases](https://github.com/chengzhuohao99-dev/quiz-forge/releases) 下载现成包：

| 资产 | 里面是什么 | 谁用 |
|---|---|---|
| `quiz-forge-demo.zip` | `index.html`（5 题示例刷题页）+ `start-mobile.bat` / `start-mobile.sh` | 想先体验一下、或不会 Python 的人 |
| `quiz-forge-skill.zip` | `SKILL.md` + `templates/` + 安装脚本 | 要装成 AI 技能的人 |
| `quiz-forge-templates.zip` | 只有 `templates/`（四个脚本 + 模板） | 想嵌进自己项目的人 |

> 每个 vX.Y 标签都会由 GitHub Actions 自动打包并发布，见 [Actions](https://github.com/chengzhuohao99-dev/quiz-forge/actions)。

## 平台支持（不需要按 CPU 架构编译）

**这个程序是纯前端单文件网页**：产物是 `*.html`，浏览器解释执行，所以：

| 平台 | 支持 | 怎么用 |
|---|---|---|
| Windows 10/11（x86_64 / ARM64） | ✅ | 双击 `刷题.html`；或 `powershell -ExecutionPolicy Bypass -File install.ps1` |
| macOS（Intel / Apple Silicon） | ✅ | 双击 `刷题.html`；装技能用 `sh install.sh` |
| Linux（x86_64 / ARM64） | ✅ | `xdg-open 刷题.html`；`sh install.sh` |
| Android（任意芯片） | ✅ | 微信收文件 → 用 Chrome/Edge 打开；或局域网 `start-mobile.sh/.bat` |
| iOS / iPadOS | ✅ | 微信收文件 → 存储到「文件」→ 用 Safari/Chrome 打开 |
| 服务器 / 树莓派 / NAS | ✅ | 丢到任意静态站点目录即可（和 CPU 架构无关） |

也就是说：**没有 x86_64 / ARM 之分，只有"有没有浏览器"之分**。唯一跟系统相关的是"起本地服务"和"安装技能"的脚本，Windows 用 `.ps1/.bat`、macOS/Linux 用 `.sh`，两种都给了。

## 一键安装（任选一个 AI 工具）

`SKILL.md` 是通用技能格式，DSH、Claude Code、Codex 等都能直接加载。装到对应目录即可被"随时调用"。

**Windows（PowerShell）**

```powershell
# 推荐：先下载再执行（能看清脚本内容，PS 5.1 / 7 都稳）
irm https://fastly.jsdelivr.net/gh/chengzhuohao99-dev/quiz-forge@main/install.ps1 -OutFile "$env:TEMP\install-quiz-forge.ps1"
powershell -NoProfile -ExecutionPolicy Bypass -File "$env:TEMP\install-quiz-forge.ps1"

# 参数（可选）：
#   ... -File "$env:TEMP\install-quiz-forge.ps1" -Target claude    # Claude Code 目录
#   ... -File "$env:TEMP\install-quiz-forge.ps1" -Target project   # 装进当前项目
# 若 PowerShell 7 下想一行搞定：irm <上面的地址> | iex
```

**macOS / Linux**

```bash
curl -fsSL https://fastly.jsdelivr.net/gh/chengzhuohao99-dev/quiz-forge@main/install.sh | sh
```

**手动（三条命令，最透明）**

```bash
# macOS / Linux
git clone https://github.com/chengzhuohao99-dev/quiz-forge.git ~/.agents/skills/quiz-forge
# Windows PowerShell
git clone https://github.com/chengzhuohao99-dev/quiz-forge.git "$env:USERPROFILE\.agents\skills\quiz-forge"
```

装好后对 AI 说：**「用 quiz-forge 把这个题库做成刷题网页」**，或直接说「照 quiz-forge 那样给这个题库做个刷题程序」。

| AI 工具 | 技能目录 |
|---|---|
| DSH（通用 / 用户级） | `%USERPROFILE%\.agents\skills\` 或 `~/.agents/skills/` |
| DSH（项目级，优先级更高） | `<项目根>/.agents/skills/` |
| Claude Code | `%USERPROFILE%\.claude\skills\` 或 `~/.claude/skills/` |
| 其他支持 SKILL.md 的框架 | 放它的 skills 根目录即可 |

> 说明：DSH 会监听 skills 目录，装完不需要重启；升级就 `git pull`（zip 方式装的重新跑一次脚本）。

## 快速开始

需要 Python 3.9+（只用标准库 + `python-docx`，读 PDF 再装 `pypdf`）。

```bash
cd templates

# 1) 题库 → JSON
python parse_qbank.py "../题库.docx" qbank.json
#    PDF 题库：python parse_qbank.py "../题库.pdf" qbank.json --merge

# 2) 生成单文件网页（自动同时产出 index.html / shuati.html）
python build.py --qbank qbank.json --out "刷题.html"

# 3) 自检（题目字段、选项乱序判分、交卷批改）
python selftest.py "刷题.html"
```

一步到位：`python build.py --src "题库.docx" --out "刷题.html"`

产物：

| 文件 | 用途 |
|---|---|
| `刷题.html` | 电脑双击打开 |
| `index.html` | 局域网 `http://电脑IP:8000/` 访问 |
| `shuati.html` | 微信「文件传输助手」发手机用 |
| `启动手机刷题.bat` | 双击起本地服务，窗口里列出手机可用地址 |
| `刷题-上传部署.zip` | 拖到 netlify.com/drop 即得 https 链接 |

## 支持的题库格式

```
 1.(3.4分) 多选题  衡量电能质量的标准有（ ） A  电压  B  频率  C  波形  D  功率  参考答案： A B C
 2.(1.8分) 单选题  世界上最早出售电力的工厂是（ ）。 A  旧金山试验电厂  B  珍珠街电厂 …  参考答案： A
 8.(1分) 判断题  二次设备是承担低电压、大电流的设备。（） A) 正确 B) 错误 参考答案： B

绪论（第一次作业）      ← 非题目行 = 章节/作业标题
```

- 选项支持 A–H（六选项多选题也 OK）
- 答案支持全角/半角冒号、答案含空格
- 格式详见 `examples/sample-format.txt`，解析结果示例见 `examples/sample.qbank.json`


## 目录结构

```
quiz-forge/
├─ SKILL.md                  # AI 技能说明（也当详细文档看）
├─ templates/
│  ├─ template.html          # HTML 骨架 + 全部 CSS（__DATA__ / __JS__ 占位）
│  ├─ app.js                 # 前端逻辑：状态机、order 判分、错题本、导航、交卷
│  ├─ parse_qbank.py         # 题库 docx/pdf → qbank.json
│  ├─ build.py               # 合成单文件 html（并复制 index/shuati）
│  ├─ selftest.py            # 静态 + 无头浏览器动态自检
│  └─ 启动手机刷题.bat         # 局域网起服务给手机
├─ examples/                 # 格式样例与解析结果样例
├─ docs/screenshots/         # 截图
└─ LICENSE
```

## 手机怎么刷（三种，按省事程度）

1. **微信发文件**：把 `shuati.html` 发到「文件传输助手」→ 安卓「用其他应用打开 → Chrome」；iPhone「存储到文件 → 共享 → Safari」
2. **同一 WiFi**：双击 `启动手机刷题.bat`，手机浏览器打开窗口里显示的 `http://电脑IP:8000/`（校园网/公司网可能禁止设备互访）
3. **公网链接**：`刷题-上传部署.zip` 拖到 [netlify.com/drop](https://app.netlify.com/drop)，几秒得到 `https://xxx.netlify.app`，微信里发给自己点开即可

## 常见问题

**Q：手机上打开后错题本不保存？**
`file://` 方式在部分浏览器（尤其 iOS Safari）禁止本地存储。页面首页有自检条：绿条＝可用，黄条＝不可用，换 http/https 打开即可。

**Q：换了新题库，旧错题本对不上？**
错题记录以「作业号-题号」为键。换题库后建议清一次浏览器数据，或换浏览器打开。

**Q：选项被打乱会不会判错？**
不会。每道题会生成「显示位置 → 原始选项」映射，判分和「正确答案」展示都按内容反查。

**Q：题库里有 6 个选项的题？**
支持 A–H，解析、渲染、键盘都覆盖。

## 作为 AI 技能的原理

`SKILL.md` 是通用的技能描述文件（YAML frontmatter + 正文），DSH、Claude Code、Codex 等支持 "skills 目录 + SKILL.md" 约定的框架都能加载。装到对应目录后，AI 在遇到「题库 / 刷题页 / 错题本」这类请求时就会自动命中并套用本文档里的做法：

- DSH 的技能来源按优先级：项目 `.agents/skills`（200）> 用户 `.agents/skills`（500）> 随包 bundled（600）
- 有文件监听：装完不必重启，目录一出现就能被列出
- 技能名必须 kebab-case，目录名即技能名（`quiz-forge`），且不支持 `**/SKILL.md` 递归发现

## License

[MIT](LICENSE) · 题库内容版权归原作者/学校所有，本仓库只提供转换工具。
