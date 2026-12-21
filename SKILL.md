---
name: quiz-forge
description: 把题库文件（docx / pdf，格式为「1.(3.4分) 多选题 题干 A 选项… 参考答案： A B C」）一键做成单文件刷题网页：按章节/作业选择、**题目区间（从第 N 题到第 M 题）内随机或顺序抽取**、**限量抽取 N 题**、**打乱出题顺序**、选项乱序但判分跟随、即时判分或交卷后统一批改、题号导航、错题本（待刷/历史/不确定可删）、收藏、本地存储自检、手机交付物（index.html / shuati.html / 启动手机刷题.bat / Netlify zip）。当用户说「给这个题库做个刷题网页 / 刷题网址 / 刷题程序」「把这些题做成能随机抽的练习」「要错题本、收藏、手机也能刷」「从某题到某题之间随机抽」「限量抽 N 题」「打乱题目顺序」时使用。
---

# quiz-forge（刷题工坊）· 题库 → 单文件刷题网页

把任意「题号 + 分值 + 题型 + 题干 + A/B/C/D 选项 + 参考答案」格式的题库，做成一个**双击即用、无网络依赖、手机可刷**的 HTML 刷题程序，并保持功能与本 skill 记录完全一致。

> 曾用名 quiz-web-builder；仓库名 quiz-forge，中文名「刷题工坊」。说「用 quiz-web-builder」也能对上。

## 0. 产出物（一次生成五件事）

| 文件 | 用途 |
|---|---|
| `<名称>-刷题.html` | 电脑双击打开的主文件（数据内嵌，离线可用，跨平台无需编译） |
| `index.html` | 同一内容副本，供局域网 `http://电脑IP:8000/` 直接访问 |
| `shuati.html` | 英文名副本，微信「文件传输助手」发手机后用浏览器打开 |
| `启动手机刷题.bat` | 双击起 `python -m http.server 8000 --bind 0.0.0.0`，窗口里列出手机可用的 IP 地址 |
| `刷题-上传部署.zip` | 内含 index.html，拖到 netlify.com/drop 秒得 https 链接（微信发链接即可刷） |

## 1. 快速路径（3 条命令）

```bash
cd <skill>/templates
python parse_qbank.py "<题库.docx>" qbank.json        # 解析题库（pdf 加 --merge）
python build.py --qbank qbank.json --out "刷题.html"   # 合成单文件（自动复制 index/shuati）
python selftest.py "刷题.html"                        # 自检（静态必过；动态取到则打印明细）
```

也可以一步：`python build.py --src "<题库.docx>" --out "刷题.html"`（内部调用 parse_qbank.py）。

**Excel 题库**（.xlsx，或扩展名写成 `.xls` 实为 xlsx 的文件）：

```bash
python parse_qbank_xlsx.py "设备.xls" qbank.json      # 表头自动识别，按知识点分组
python build.py --qbank qbank.json --out "刷题.html"
```

`parse_qbank_xlsx.py` 认这些表头别名（列顺序随便）：序号/编号、题干/题目/试题、题型/类型、答案/参考答案、知识点/章节/分类、解析、分值、选项A..选项H；判断题允许「答案＝正确/错误」且选项留空，脚本自动合成 `A) 正确 B) 错误` 并把答案映射成 `A`/`B`；答案写 `A,B,D`、`A B D`、`1,3` 都能归一成 `ABD`。缺列直接报错并打印真实表头。

生成后把 `启动手机刷题.bat` 复制到输出目录，并把 `index.html` 打包成 zip 供部署。

## 2. 题库格式与解析

标准题干（题库导出/复制常见形态）：

```
 1.(3.4分) 多选题  衡量电能质量的标准有（ ） A  电压  B  频率  C  波形  D  功率  参考答案： A B C
 8.(1分) 判断题  二次设备是承担低电压、大电流的设备。（） A) 正确 B) 错误 参考答案： B
绪论（第一次作业）        ← 非题目行 = 章节/作业标题
```

解析规则（`templates/parse_qbank.py` 已实现）：

- 题目正则：`^\s*(\d+)[.、．]\((\d+(\.\d+)?)\s*分\)\s*(单选题|多选题|判断题)\s*(.*)$`
- 答案：`参考答案[：:]\s*([A-H][A-H\s\u00a0\u2003]*)$`（**必须支持 A–H**，题库里真的有 6 选项多选题）
- 选项切分：`(?<=\s)([A-H])\s` 且要求字母从 A 连续递增（防止题干里的 `A`、`GIS` 被误判）；判断题用 `([A-B])[)）]`
- 标题：`X（第N次作业）` → 章节 `X` + 作业名 `第N次作业`；无“第N次作业”的标题本身就是章节名
- PDF 题库：必须开 `--merge`（把断行续接到当前题），否则题干会被切断

**核对要点**：解析完打印「作业 N 次 / 章节 N 个 / 题目 N 道」并与原文档末尾题号对照；`selftest.py` 会报字段异常（缺选项/缺答案）题数，必须为 0。

### Excel 题库（parse_qbank_xlsx.py）

典型表头：`序号 | 题干 | 题型 | 难易度 | 答案 | 知识点 | 解析 | 选项A..选项F`。

- **分组 = 知识点**：每个知识点一个 group（`chapter` 与 `label` 都填知识点名），`meta.unit` 写成「个知识点」，前端就把「次作业」全部改说「个知识点」。
- **判断题**：题干带 `（）`、题型「判断题」、答案「正确/错误」、选项列空 → 自动补 `A) 正确 B) 错误`，`ans` 变 `A`/`B`。
- **多选题**：答案 `A,B,D` → `ABD`；`answer` 里出现不在选项范围内的字母会整题跳过并打印。
- **分值**：有「分值」列就用，没有则单选 1 / 多选 2 / 判断 1。
- **老 BIFF 的 .xls**（文件头不是 `PK`）要先用 Excel 另存为 .xlsx；脚本会明确报错提示。
- **只读源文件**：输出永远写别处（桌面/输出目录），不要写回题库所在文件夹。

## 3. 数据模型（qbank.json）

```json
{ "meta": {"source":"xxx.docx","total":738,"chapters":10,"sessions":11},
  "chapters": ["绪论","电力系统中性点运行方式", "..."],
  "groups": [ { "id":1, "title":"绪论（第一次作业）", "chapter":"绪论", "chapterIndex":1,
                "hw":"第一次作业", "count":38,
                "questions":[ {"id":"1-1","no":1,"type":"单选题","score":1.8,
                               "stem":"题干（ ）","opts":[{"k":"A","t":"电压"}],"ans":"ABC"} ] } ] }
```

`id = "作业号-题号"`，前端所有记录（错题、收藏、不确定）都以它为键，**换题库重建会保留旧记录但 id 对不上**，提示用户换题库时清一次浏览器存储。

两个可选的显示字段（Excel 题库用得上，docx 题库不填则行为不变）：

- `meta.unit`：分组单位文案，缺省「次作业」；Excel 题库传「个知识点」，界面显示「共 10 个知识点 · 314 题 · 10 个章节」。
- `group.label`：分组显示名，缺省「第 N 次作业」；Excel 题库填知识点名，做题页 tag、错题本 badge、选章节页标题都用它。当 `label === chapter` 时前端自动省掉重复的「所属章节：…」与重复 tag。

## 4. 功能矩阵（必须全部实现，缺一不可）

| # | 功能 | 关键实现点 |
|---|---|---|
| 1 | 首页三入口 | 按章节/作业刷题、错题本、我的收藏；显示总数/待刷/不确定/收藏 + **本地存储自检条** |
| 2 | 按章节/作业选择 | 章节头可点击整章选中（全选 ✓ / 半选 —），也可单勾某次作业；分组单位由 `meta.unit` 决定（docx=次作业 / Excel=个知识点），分组名由 `group.label` 决定 |
| 3 | 题目区间 | 「从第 N 题 到第 M 题」按所选范围顺序数；留空=从头/到末尾；越界自动夹取；「整个范围」一键还原 |
| 3b | 限量抽取 | 范围内全部 / 20 / 50 / 100 / 自定义；实时显示「范围内随机取 K 题」；不足自动取全部 |
| 4 | 出题方式 | `按顺序`（区间内从前往后取 N）/ `随机抽取`（区间内洗牌后取 N）；另有「打乱出题顺序」开关只打乱做题顺序、不改变抽取集合 |
| 5 | 起始题号 | 仅顺序模式：从第 N 题开始；单章节时显示章节名，多章节按整体顺序；越界自动夹取 |
| 6 | 选项乱序 | 每题生成 `order[]`（显示位置→原选项索引），判分用内容反查，答案永远不会错 |
| 7 | 即时判分 / 交卷批改 | `paperMode` 开关：开=只可下一题，全部做完统一批改；关=提交立即判分 |
| 8 | 题号导航 | 面板网格：已答/未答/不确定/当前四态，「只看不确定」筛选，点号跳题；面板内可提前交卷 |
| 9 | 上一题 / 下一题 | 箭头按钮 + 键盘 ←/→；已答状态在跳转时保留 |
| 10 | 不确定 | 做题中 🚩 一键标记；交卷后进入「不确定」栏；本次结束结果页可跳转查看 |
| 11 | 错题本三栏 | 待刷（刷对即移出）、历史（永久保留，可单删/清空）、不确定（可移出）；三栏语义独立 |
| 12 | 错题本抽题来源 | 待刷/历史/不确定多选并可组合，去重合并后随机抽或按顺序，实时显示「= N 题」 |
| 13 | 收藏 | 刷题页星标、错题本列表星标、收藏页单独刷 |
| 14 | 交卷后回看 | 结果页「查看本次全部题目」：只读逐题，显示你的选择/正确答案/是否标记不确定；**题号面板四色标识**：蓝=答对、红=答错、绿底=不确定、红边+绿底=答错且不确定、外框=当前，标题显示答对/答错/不确定统计 |
| 16 | **练习回顾（历史记录）** | 首页「练习回顾」列出最近 60 次练习（模式 / 时间 / 题数 / 对错 / 不确定数 / 得分），点进去只读回放那次全部题目；回放页有横向题号条（蓝=对、红=错、绿底=不确定）+ 面板四色标识；结果页错题条目可点击直达该题 |
| 15 | 手机适配 | 响应式 + 安全区 + 底部固定栏留白 + 存储自检提示；三种发手机方式写在首页折叠说明里 |

## 5. 关键实现（改代码前必读）

- **状态机**：`ST` 持有 `view/mode/queue/pos/ans[]/pickMode/startAt/limit/paperMode/shuffleOpts/store{...}`；`ST.ans[i] = {order:[], picked:[], flagged, locked, ok}`，**每题一份状态**，这是支持跳题/回看/交卷的基础。
- **判分**：`picked` 存“显示位置索引”，提交时映射回原字母：`picked.map(d => q.opts[order[d]].k)`，再与 `q.ans.split('')` 做集合比较；反馈里显示的“正确答案”也要用 `correctDisp(q, order)` 转成显示字母。
- **抽题**：`rangeOf(total)` 先把 `[startAt, endAt]` 夹成合法区间 → `pickPool(qs, useStart)` 切出区间，随机模式洗牌后取 `limit`，顺序模式先取 `limit` 再按 `shuffleQ` 打乱做题顺序；收藏页/重做错题不传 `useStart`。
- **错题流转**：答错/跳过 → 写 `wrongHistory[qid].wrong++` 且 `wrongTodo[qid]=true`；在错题本模式（todo/history/unsure）里答对 → `delete wrongTodo[qid]`、`wrongHistory[qid].cleared++`（历史永不删除）。
- **存储**：`localStorage['dqkt-v3']`，字段 `{sel,pickMode,startAt,shuffleOpts,limit,paperMode,src,wrongHistory,wrongTodo,fav,unsure}`；读取时回退旧键 `dqkt-v2` 迁移旧数据。
- **存储自检**：`storageOK()` 试写试删一个探针键，首页据此显示绿条「可用」或黄条「不可用（建议换 http/https）」——`file://` 在部分手机浏览器禁 localStorage。

## 6. 验证清单（每次生成后必须跑）

1. `selftest.py`：静态检查题数/字段；动态部分取到则确认 `gradeShuffled=true`、`gradePlain=true`、`graded=true`、`queue=3`。
2. 若动态被跳过，用 pwsh 直接截图人工确认：
   `& "<Edge>" --headless=new --disable-gpu --window-size=1000,1200 --virtual-time-budget=5000 --screenshot=out.png "file:///<html>"`
3. 抽查断言（本次实测值，供回归对照）：
   - 顺序+5 题 → 队列为 `1-1..1-5`
   - 随机+5 题 → 5 道、无重复
   - 起点 21+5 题 → `1-21..1-25`；起点 999 → 只剩最后 1 题
   - 起 10 止 20 → 11 题（10..20）；起 10 止 999 → 到末尾 29 题；起 10 止 3（止<起）→ 至少 1 题
   - 起 10 限量 5 顺序 → `10..14`；同配置 + 打乱出题顺序 → 同 5 题集合、顺序变化
   - 区间内随机 5 → 5 题且全部落在区间内；起止同值 → 1 题
   - 练习历史：连做 3 次（6/9/12 题）→ 记录 3 条且题数逆序；从历史回放 12 题 → 题号条 12 格、`ST.replay=true`；回放中再做新练习 → `replay` 自动复位、记录 +1、结果页按钮不显示「返回历史」
   - 回看题号着色（5 题：对/错/对+不确定/错+不确定/未答）→ className 依次含 `right`、`wrong`、`right flag`、`wrong flag`、`wrong`；当前题用 outline 而非实心覆盖颜色
   - 选项乱序 order=[3,0,1,2]、ans=ABC → 正确显示位置为 B/C/D，选 B/C/D 判对
   - 交卷模式答 3 题后交卷 → `log.length == queue.length`，未作答计入错题
   - 待刷 2 题在错题本里刷对 → `待刷=0、历史=2、cleared=1`
4. 手机：`启动手机刷题.bat` 起服务后 `Invoke-WebRequest http://127.0.0.1:8000/` 应 200。
5. Excel 题库实测（`设备.xls`，314 题 / 10 知识点 / 单选 182 + 多选 91 + 判断 41）：
   - 解析后 `meta.total=314`、`sessions=10`、`unit=个知识点`，字段异常 0 题
   - 判断题 `opts` 为 `A:正确|B:错误`、`ans` 为 `A` 或 `B`，判分 `tfGrade=true`
   - 顺序 21–40 + 限量 5 → 恰为所选范围第 21–25 题；随机 21–40 + 限量 10 → 10 题全在区间、无重复
   - 起点 99999 → 夹到 1 题；起 5 止 2 → 降级 1 题；不限量 `pickCount=314`
   - 界面读回：`label0 = GIS组合电器的运行与维护`、`sessLabel0` 同值、底栏「已选 10 个知识点 · 共 314 题」不重复「章节」

## 7. 常见坑（都踩过）

1. **Python 字符串转义**：用 `'''...'''` 写 JS 探针时，`\n`、`\d` 会被 Python 吃掉 → 一律 `r'''...'''`。
2. **`</script>` 出现在 JSON 里**会截断页面 → 注入前 `json.replace('</', '<\\/')`。
3. **Edge headless 最小视口约 500px**，`--window-size=390` 会得到 504 的实际 innerWidth，别用它判断移动端溢出。
4. **Python subprocess 直启 Edge 可能不退出/抓不到 console**：优先用 `--dump-dom` + 把结果写进 `document.title`（本 skill 的 selftest 做法），或经 pwsh 调用并写文件。
5. **`--log-file` 收不到 console**（INFO:CONSOLE 只走 stderr）；stderr 经管道可能挂住进程。
6. **固定底栏遮挡内容**：`main` 必须有 `padding-bottom`（≈116px），否则最后几题被盖住。
7. **file:// 下的 localStorage**：Chromium 内核可用；iOS Safari 常禁止 → 首页自检条 + 推荐 http/https。
8. **微信传 html**：安卓要「用其他应用打开→Chrome」，iOS 要「存储到文件→共享→Safari」；微信内置预览不执行 JS。
9. **`0x0.st` 已关闭匿名上传**，别指望用它拿公网链接；公网方案用 Netlify Drop（免登录）或用户自己的账号。
10. **选项字母可能到 F**（题库确有 6 选项多选题），解析与键盘绑定都要支持 A–H。
11. **解析丢题**：先看「跳过」日志（缺选项/缺答案），90% 是“参考答案”用了全角冒号或答案里有空格/全角空格。
12. **改造时必须保序号/题号对应**：本程序的 `id` 一旦变化，用户已有的错题本、收藏会全部对不上。

## 8. 迭代更新流程（用户要求加功能时，技能要同步升级）

1. **只在 `templates/app.js` 改功能**（HTML/CSS 在 `template.html`；确需改结构时同步改 template，并保持 `id="qbank"` 与 `<script>\n(function(){...})();` 注入点）。
2. 用 `build.py` 重建到临时目录，跑 `selftest.py` + 手工抽查断言（第 6 节）。
3. 用新题库/旧题库各回归一次，确认：错题本、收藏、存储键、旧数据迁移都没坏。
4. **升级本 skill**：用 `skill_manage(action=patch, name=quiz-web-builder, body=<完整 SKILL.md>)` 全量覆盖，并：
   - 更新第 4 节功能矩阵（新增一行）
   - 更新第 6 节断言（把新功能的实测值补进去）
   - 更新第 9 节版本记录（版本号、日期、新增/改动、验证结论）
   - 若新增了模板文件，写进第 0/1 节
5. 升级后立刻用一次「空题库 + 现成题库」重建验证，确认 skill 自洽（模板文件齐全、命令可跑）。

### 发布三步（每次改完必做，方便仓库主人一眼看出更新）

1. `git add -A && git commit -m "feat: 一句话说明"`（署名用仓库主人的 GitHub 用户名/邮箱）
2. `git tag -a vX.Y -m "一句话说明" && git push origin main --tags` —— Tags 页出现新版本号 = 这次真的发布了
3. 同步更新 README 顶部 version 徽章的版本号，并在本文件第 9 节版本记录补一行
4. **重建 `docs/release/` 里的三个 zip**（demo / skill / templates），一并提交——这样即使没建 Release，别人也能从仓库目录直接下到最新包

仓库主人自查路径：仓库首页最新提交说明 → 右侧 Commits 数字 → `/commits/main` → `/tags` → 本文件第 9 节。

**变更怎么看**：`Releases → 某个版本 → What's Changed` 只存在于 Release 页面（tag 页里没有）。手动建 Release 时点 **Generate release notes** 会汇总这段时间的提交；若列表为空，直接粘贴 `docs/RELEASE_NOTES-*.md`。两次发布之间的精确差异用 `/compare/v旧...v新` 查看；文字版 changelog 就是本文件第 9 节。

`.github/workflows/ci.yml` 在每次 push main 时跑语法检查 + 构建示例 + 产物自检；`release.yml` 在推 `v*` 标签时自动打包三个 zip（demo / skill / templates）并创建 GitHub Release —— 所以只需 `git push --tags`，下载页资产会自动出现。

**判断标准**：一个没看过本次对话的执行者，仅凭本 SKILL.md + templates 就能重做出同款页面并自检通过 = 技能有效。

## 9. 版本记录

| 版本 | 日期 | 变更 |
|---|---|---|
| v9.3 | 2026-12-20 | Excel 题库支持：新增 `parse_qbank_xlsx.py`（表头别名自动识别、按知识点分组、判断题合成选项、`A,B,D`/`1,3` 归一成 `ABD`、缺列即报错、老 BIFF 提示另存）；前端加 `meta.unit` 与 `group.label`（单位/分组名可配，同值时不重复显示章节），docx 题库行为不变；已用 314 题 `设备.xls` 全链路验证 |
| v5 | 2026-12-20 | 历史错题单删/清空；顺序模式起始题号（单章节识别）；切 tab 自动勾选抽题来源 |
| v6 | 2026-12-20 | 题目区间「从第 N 题到第 M 题」+ 限量抽取模块 + 独立「打乱出题顺序」开关；`rangeOf/rangeSize/pickCount/pickPool` 重写，区间内随机/顺序再限量，其余功能回归通过 |
| v7 | 2026-12-20 | 回看页题号面板四色着色（蓝=对、红=错、绿底=不确定、红边+绿底=错且不确定）、标题显示答对/答错/不确定统计，当前题改用外框标识不遮挡状态色 |
| v8 | 2026-12-20 | 练习回顾（历史记录，最近 60 次，可回放逐题看对错）、回看页横向题号条四色、结果页错题条目加「错/不确定」标签并可点击跳题；修复 begin() 未重置 sessionSaved 导致第二次练习不记录 |
| v8.1 | 2026-12-20 | 文档：迭代流程新增「发布三步」（commit → tag → 徽章/版本记录），统一发布纪律 |
| v9 | 2026-12-20 | 工程化：GitHub Actions（CI 自检 + 打 tag 自动发布三个 zip 资产）、新增 start-mobile.sh / start-mobile.bat、README 增加 Releases 下载段与跨平台说明、修复 build.py 输出名为 index.html 时自复制报错 |
| v9.1 / v9.2.x | 2026-12-20 | 发布工程化：`docs/release/` 预置三个 zip、`docs/workflows/` 提供 CI 与自动发布工作流、`tools/ci_check.py` 产物自检；启用 GitHub Actions 后推 `v*` 标签即自动打包并创建 Release（中文说明来自 `docs/RELEASE_NOTES-<tag>.md`）；修 `build.py` 输出目录不存在时崩溃 |
| v10.0.0 | 2026-12-21 | 新增 parse_qbank_xlsx.py（Excel/CSV 题库，按知识点分组、支持解析列）；答题反馈区显示「解析」；界面文案支持「作业/知识点」两种分组单位 |
| v10.1.0 | 2026-12-21 | 新增全文搜题（题干+选项）与界面多语言（中/英/法/俄/日，切换后本地记忆）；README 改为英文版并提供 README.zh.md 中文版 |
| v10.1.1 | 2026-12-21 | 修语言切换按钮的点击绑定丢失（此前点口号无反应）；README 徽章同步 |
| v10.1.2 | 2026-12-21 | 补全界面翻译覆盖（顶栏副标题、卡片副标题、存储提示、空态提示、动态后缀），新增 applyI18nPage 同时翻译顶栏与底栏 |
| v4 | 2026-12-20 | 出题方式「按顺序 / 随机抽取」与题数解耦（`pickMode` + `pickPool`） |
| v3 | 2026-12-20 | 交卷后统一批改、题号导航、上一题、🚩不确定栏、错题本多来源抽题、结果页回看、存储自检 |
| v2 | 2026-12-20 | 待刷/历史双错题本、收藏、选项乱序（order 映射）、手机交付物 |
| v1 | 2026-12-20 | 章节/作业选择、随机抽题、即时判分、结果页 |

## 10. 模板文件

```
templates/
  template.html         # 完整 HTML 骨架 + 全部 CSS（含 __DATA__ / __JS__ 占位符）
  app.js                # 全部前端逻辑（状态机、判分、错题本、导航、交卷、存储）
  parse_qbank.py        # 题库 → qbank.json（docx/pdf）
  parse_qbank_xlsx.py   # Excel 题库 → qbank.json（表头别名识别、按知识点分组、判断题合成选项）
  build.py              # qbank.json + template.html + app.js → 单文件 html（并复制 index/shuati）
  selftest.py           # 静态 + 无头浏览器动态自检
  启动手机刷题.bat       # Windows：局域网起服务，供手机访问
  start-mobile.sh       # macOS/Linux：同上的 sh 版本
  start-mobile.bat      # Windows 英文名副本（发布资产里用）
```

改 CSS 时直接改 `template.html` 的 `<style>`；改逻辑只改 `app.js`。