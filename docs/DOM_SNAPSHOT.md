# DOM 结构快照（dom-snapshot）

本仓 verify 门挂载了第六波的 DOM 结构快照步（自 EKPO 试点推广）。
本文件说明它的口径、接入点与基线维护方式。先说清边界（最重要）：

- 这是**结构快照**：把 jsdom 渲染后的 DOM 规范化序列化成文本树，
  与基线逐节点比对。它抓的是**文案、结构、属性、列表条目级**的
  回归（改版删了按钮、改错表格列、文案被误改这类）。
- **它抓不到任何视觉问题**：颜色、布局、溢出、字体、计算样式、
  样式表内容全不在覆盖内。纯 CSS 改动在本步产生零差异——这是
  设计边界，已由探针钉死（见下）。**禁止称其为「视觉回归」**；
  真截图比对需要真实渲染引擎，另行挂起，不在本步范围内。

## 能抓与不能抓（探针实证，2026-11-30）

| 探针 | 操作 | 结果 |
|---|---|---|
| 文案探针 | assets/js/astronomy-classroom-v3.js 里「开始今天的学习任务」改一字（务→物） | 渲染该文案的 initial 与 tab:home 两视图各报出恰好 1 处 text 差异，路径定位到 `#text` 节点，基线/当前文本并列；运行器 exit 3 |
| 样式探针 | assets/css/product-system.css 中 `--ds-brand:#a78bfa` 改为 `#dc2626` | **零差异**（exit 0）——样式表不进快照，颜色变化与本步无关 |
| 门禁报告模式 | 把文案探针改动放进带新 verify 的副本跑整门 | verify 整体 **GREEN（14 步）**，dom-snapshot 步 passed，details 如实记 2 个视图有差异、2 处差异 / 2 个差异节点——报告模式「报而不拦」全链路成立 |
| 确定性 | 同一代码连续两次全量比对 | 两次均零差异、exit 0；基线由按远端 blob SHA 逐一核对过的快照树（70/70 文件一致）生成 |

## 序列化与剥离清单

快照范围是渲染后 `<body>` 的规范化树（标签 + 属性 + 文本，属性
按名排序、每节点一行、2 空格缩进）。以下剥离/掩盖规则固化在
harness 源码与 `docs/dom-snapshots/manifest.json` 里，三处必须
同步（改规则 = 改基线口径，须显式重刷基线并说明）。规则与 EKPO
共用同一份 harness 实现，本仓无专属新增剥离项：

| 规则 | 理由 |
|---|---|
| 只序列化 `<body>`，不含 `<head>` | head 里是带 `?v=` 缓存令牌的资源引用（发布元数据、每版必变）与样式表载荷，都不是渲染结构 |
| 跳过 script / style / template 子树 | 代码与样式表文本不是渲染结构；这也是纯 CSS 改动零差异的来源 |
| 跳过 HTML 注释 | 不渲染、随构建工具变动 |
| 丢弃 data-timestamp / data-time / data-date / data-now 属性 | 值为渲染时墙钟派生、每跑必变 |
| 属性值以 ISO 日期开头或为 13 位 epoch 毫秒时掩盖为 `<volatile-value>` | 同上（datetime、value 等普通属性里的墙钟值） |
| id 含 6 位以上连续数字时掩盖为 `<generated-id>` | 自动生成 id 内嵌计数器/时间戳；语义 id 无此特征、原样保留——它们本身就是结构 |
| href / src / action 在 `?` 处截断 | 查询串是缓存令牌（`?v=…`），路径与 `#` 片段才是结构事实 |
| class 值去重并按字母排序 | token 顺序随 JS 执行顺序（classList 追加）变动，集合才是结构事实 |
| 文本中 ISO 日期与「YYYY年M月D日」掩盖为 `<date>`、HH:MM(:SS) 掩盖为 `<time>`、相对时间（刚刚、N 分钟前等）掩盖为 `<relative-time>`、13 位数字掩盖为 `<ts>` | 种子/演示数据与时钟渲染的墙钟字符串跨运行、跨天必变；其余数字原样保留（固定种子的计数是结构信号）。代价：静态文案里形如「3:25」的时间样字符串也会被掩盖 |
| 只记属性、不记 DOM property | 当前输入值、property 设的勾选态等是瞬时交互状态，不是结构 |
| 空白折叠、去空白文本节点 | 排版缩进不是结构 |

本仓实测触发情况（与 EKPO 的差异点）：文本日期掩盖在本仓**真实
触发**——tab:news 视图的天文资讯日期（「YYYY年M月D日」形状）
共 10 处被掩盖为 `<date>`；资讯正文里的静态年份表述（如
「2026年全国中学生…」）不带月日、不触发掩盖、原样保留。其余
掩盖规则（generated-id、volatile-value、time、relative-time、
ts）在当前基线触发次数为 0。jsdom 渲染时的页面错误仅有
「Window's scrollTo() 未实现」提示（7 次，jsdom 环境缺口），
视图切换实际生效、不影响结构完整度。

## 接入形态（仓外共享 harness）

- 本仓**零依赖纪律不变**：jsdom 只装在 goal 工作区的共享
  harness 里（与 axe 无障碍审计同一 harness：
  `goals/seven-repo-deep-optimization-and-app-releases/hidden_files/wave6-a11y-harness/`），
  本仓 `package.json` 无新依赖。
- `scripts/verify.cjs` 的 `dom-snapshot` 步按以下顺序找 harness：
  环境变量 `A11Y_HARNESS_DIR` → 本 checkout 同级 goal 工作区的
  默认路径。找不到记 `skipped`（与浏览器步、a11y 步同一政策），
  不记 pass；找到则真跑，完整报告落
  `artifacts/dom-snapshot-report.json`，摘要（比对视图数、有差异
  视图数、差异总数与差异节点数、逐视图状态）写进
  `artifacts/verify-report.json` 该步的 `details`。
- 视图不写死：从页面 `[data-tab]` 枚举、逐个切换渲染后序列化
  （与 a11y 步同一走法）。当前 7 个视图（initial + home / learn /
  ai / news / wrong / profile 六个 tab），共 3,132 个节点、基线
  约 149 KB，单次比对约 4–7 秒。（2026-11-30 基线重刷：profile
  页新增家长视图「学习轨迹」区，tab:profile 基线 215 → 222 节点，
  其余六视图不变；重刷后连续两次比对零差异。）（2026-11-30 第八
  波基线重刷：profile 页新增「FSRS-6 预测校准」行，tab:profile
  222 → 228 节点、总节点 3,132 → 3,138；该行数值由领域模块异步
  填充，harness 无法加载模块、恒呈现占位文案「计算中…」（加载
  失败不回写 DOM 是刻意纪律，保证快照确定性）；其余六视图不变，
  重刷后连续两次比对零差异。）

## 门禁纪律（报告模式）

- 本步现为**报告模式**：与基线不一致只在 verify 报告 details
  里报出差异摘要（哪个视图、差异节点数），**不拦红**。与 a11y
  试点同样的「先基线、后门禁」节奏；何时升级为拦红另行决定。
- 运行器退出码：0 = 与基线一致；3 = 有差异（报告模式下 verify
  记 passed 并附 details）；2 = 运行本身失败或基线缺失（verify
  记 failed——基线缺失绝不当作通过）。
- 基线在 `docs/dom-snapshots/`：`manifest.json`（口径、剥离
  清单、生成日期、逐视图节点数与 SHA-256）+ 每视图一个
  `<视图>.dom.txt`。

## 基线晋升（显式动作）

刷新基线是显式动作，不许为了让差异消失而无理由重刷；重刷须在
提交信息里写明对应的真实改版原因：

```bash
node <harness>/run-dom-snapshot.cjs --repo <本仓路径> --write-baseline
```

- 基线文件带生成日期；发布对账周跑会顺带检查基线是否长期
  不动（与 a11y 基线同一政策）。
- 已知误报面：种子数据若新增墙钟派生文本（当前没有）、图表
  库在 jsdom 下的降级 DOM 变化（CDN 库不加载、只拍容器结构）。
  本步只拍渲染结构：孩子专区题池、FSRS 影子模式与调度逻辑均
  不在本步改动范围内，快照拍到的只是它们渲染出的界面结构。
