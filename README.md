# quiz-forge

> Turn a question bank into a single-file quiz web app — **works offline, opens on any phone**.

[![CI](https://github.com/chengzhuohao99-dev/quiz-forge/actions/workflows/ci.yml/badge.svg)](https://github.com/chengzhuohao99-dev/quiz-forge/actions)
[![version](https://img.shields.io/badge/version-v10.1.0-2563eb)](https://github.com/chengzhuohao99-dev/quiz-forge/releases/latest)
[![license](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![AI skill](https://img.shields.io/badge/AI%20skill-SKILL.md-8b5cf6)](SKILL.md)

A tiny build tool + a single-file quiz player for students. Give it a question bank (`.docx`, `.xlsx`, `.pdf`), get an `.html` file you can send over WeChat — no server, no account, no app store, no network required.

[中文说明](README.zh.md)

![Home](docs/screenshots/home.png)

## Why it is useful

- **One file, zero dependencies** — the whole quiz lives inside a single `.html`; send it, drop it on a phone, open it
- **Grading that cannot be fooled** — options get shuffled on every attempt, but grading is done by option *content*, so the answer is never wrong
- **A wrong-answer book that remembers** — three buckets: *to redo*, *history*, *unsure*; answering correctly only removes an item from "to redo", history is kept forever
- **Full-text search** — search inside stems **and** options; a hit in any option also counts
- **Multi-language UI** — 中文 / English / Français / Русский / 日本語, switchable at the bottom of the home screen
- **Phone friendly** — same file on desktop, tablet and phone; optional LAN server script included

## Features

| Area | What you get |
|---|---|
| Selection | pick whole chapters or single sessions; **question range** (from No. N to No. M); **limit** the draw (all / 20 / 50 / 100 / custom); **in order** or **random**; shuffle the drawn order |
| Answering | single choice / multiple choice / true-false; options shuffled by default; **instant grading** or **grade after submit**; question map with four states; previous question; keyboard A–D + Enter |
| Review | accuracy and score by original points; wrong list with 错/不确定 tags that jump to the question; **review all questions** (read-only, colour-coded strip); **practice history** (last 60 sessions, replay any of them) |
| Wrong book | three tabs (to redo / history / unsure), delete single items, clear history, mix sources when drawing |
| Extras | star questions and practise them alone; **search** across stems and options; explanation shown when the bank provides one; local-storage self check; light/dark theme |

## Screenshots

| Choose what to practise | Answering (grade after submit) |
|---|---|
| ![select](docs/screenshots/select.png) | ![quiz](docs/screenshots/quiz.png) |

| Question map | Wrong book |
|---|---|
| ![navigator](docs/screenshots/navigator.png) | ![wrongbook](docs/screenshots/wrongbook.png) |

| Practice history | Search |
|---|---|
| ![history](docs/screenshots/history.png) | *(search hits stems and options)* |

![mobile](docs/screenshots/mobile.png)

## Quick start

Python 3.9+ (only `python-docx` for `.docx`, `openpyxl` for `.xlsx`, `pypdf` for `.pdf`).

```bash
cd templates

# 1) question bank → JSON
python parse_qbank.py  bank.docx  qbank.json          # Word
python parse_qbank_xlsx.py  bank.xlsx  qbank.json     # Excel (grouped by knowledge point)

# 2) build the single-file app (also writes index.html / shuati.html)
python build.py --qbank qbank.json --out "quiz.html"

# 3) self check
python selftest.py "quiz.html"
```

One-liner: `python build.py --src bank.docx --out quiz.html`

| Output | Purpose |
|---|---|
| `quiz.html` | double-click to open on a computer |
| `index.html` | serve it over LAN (`start-mobile.sh` / `start-mobile.bat`) |
| `shuati.html` | send it to a phone over WeChat |
| `quiz-forge-*.zip` | release assets (demo / skill / templates) |

## Question bank formats

Plain text (docx / pdf / txt), one question per line:

```
 1.(3.4分) 多选题  衡量电能质量的标准有（ ） A  电压  B  频率  C  波形  D  功率  参考答案： A B C
 2.(1.8分) 单选题  世界上最早出售电力的工厂是（ ）。 A  旧金山试验电厂  B  珍珠街电厂 …  参考答案： A
 8.(1分) 判断题  二次设备是承担低电压、大电流的设备。（） A) 正确 B) 错误 参考答案： B

绪论（第一次作业）        ← any non-question line becomes a chapter / session title
```

Excel (`.xlsx`), header aliases are auto-detected and column order does not matter:

`序号 / 题干 / 题型 / 答案 / 知识点 / 解析 / 分值 / 选项A … 选项H`

- options A–H supported (six-option questions work)
- answers may be `A`, `BC`, `A,B,C`, or `正确 / 错误`
- `解析` (explanation) column is shown after answering
- `.pdf` needs `--merge` (joins lines broken by the PDF layout)

## Install as an AI skill

`SKILL.md` is a standard skill file, readable by DSH, Claude Code, Codex and friends.

```powershell
# Windows
irm https://fastly.jsdelivr.net/gh/chengzhuohao99-dev/quiz-forge@main/install.ps1 -OutFile "$env:TEMP\qf.ps1"
powershell -NoProfile -ExecutionPolicy Bypass -File "$env:TEMP\qf.ps1"
```

```bash
# macOS / Linux
curl -fsSL https://fastly.jsdelivr.net/gh/chengzhuohao99-dev/quiz-forge@main/install.sh | sh
```

Manual install (three commands):

```bash
git clone https://github.com/chengzhuohao99-dev/quiz-forge.git ~/.agents/skills/quiz-forge
```

| Tool | Skill directory |
|---|---|
| DSH (user level) | `~/.agents/skills/` |
| DSH (project level, higher priority) | `<project>/.agents/skills/` |
| Claude Code | `~/.claude/skills/` |

Then just tell your AI: **“Use quiz-forge to turn this question bank into a quiz web app.”**

## Platforms

The output is a single HTML file executed by the browser — **there is nothing to compile per CPU architecture**.

| Platform | Supported | How |
|---|---|---|
| Windows 10/11 (x86_64 / ARM64) | ✅ | double-click the `.html`, or `install.ps1` |
| macOS (Intel / Apple Silicon) | ✅ | double-click the `.html`, or `sh install.sh` |
| Linux (x86_64 / ARM64) | ✅ | `xdg-open quiz.html`, or `sh install.sh` |
| Android / iOS | ✅ | receive it in WeChat → open with Chrome / Safari |
| Raspberry Pi / NAS / any web server | ✅ | drop it into a static directory |

## Downloads

Prebuilt assets are in [`docs/release/`](docs/release) and attached to every [release](https://github.com/chengzhuohao99-dev/quiz-forge/releases):

| Asset | Contents |
|---|---|
| `quiz-forge-demo.zip` | 5-question demo page + start scripts + README |
| `quiz-forge-skill.zip` | `SKILL.md` + `templates/` + install scripts |
| `quiz-forge-templates.zip` | only `templates/` |

> Every `vX.Y.Z` tag triggers GitHub Actions: CI checks, packaging and a new release with these three assets.

## Project layout

```
quiz-forge/
├─ SKILL.md                  # AI skill description (also the detailed manual)
├─ README.md / README.zh.md  # English / Chinese readme
├─ templates/
│  ├─ template.html          # HTML shell + all CSS (__DATA__ / __JS__ placeholders)
│  ├─ app.js                 # state machine, grading, wrong book, search, i18n
│  ├─ parse_qbank.py         # docx / pdf / txt  → qbank.json
│  ├─ parse_qbank_xlsx.py    # xlsx / csv        → qbank.json (grouped by knowledge point)
│  ├─ build.py               # qbank.json + template + app → single-file html
│  ├─ selftest.py            # static + headless self check
│  └─ 启动手机刷题.bat / start-mobile.sh
├─ tools/ci_check.py         # CI artifact checker
├─ examples/                 # sample bank + format notes
├─ docs/screenshots/         # screenshots used by this README
└─ .github/workflows/        # CI + automatic release
```

## FAQ

**Q: The wrong book is empty after reopening on a phone.**
`file://` blocks `localStorage` in some browsers (notably iOS Safari). The home screen shows a green/amber storage badge — amber means “open it over http or use another browser”.

**Q: I changed the question bank, now the wrong book looks wrong.**
Records are keyed by `session-questionNo`. After swapping banks, clear site data once.

**Q: Options are shuffled — will grading break?**
No. Each question keeps a `display → original option` mapping; grading and the “correct answer” display both resolve through it.

**Q: Can I add explanations?**
Yes — add them in the bank (docx line `解析：…`, or the `解析` column in Excel); the player shows them after answering.

## License

[MIT](LICENSE) · Question bank content belongs to its authors/schools; this repository only provides the converter.