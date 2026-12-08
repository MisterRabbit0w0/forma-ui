<p align="left">
  <img src="assets/logo.svg" alt="Forma UI" width="56" height="56" />
</p>

# Forma UI

**让 AI 编程 Agent 交付一位好的自由设计师会交付的东西，并在真实浏览器里验收。**

落地页会带上定位、文案、属于这个产品的概念、能用的表单、链接预览卡片、性能预算和交接文档。工具和后台打开就是工作区，而不是一张宣传横幅。改造老项目时，不改坏字段名、路由和品牌。每个结果都会在 Chrome 里按 1440 和 390 两个宽度渲染，检查布局、对比度、字体、模板化套路和上线准备，过了才算完成。

[English](README.md) · 简体中文 · MIT · v4.0.0

<p align="center">
  <img src="assets/readme/site-hero.jpg" alt="Forma UI 项目主页，按 forma-landing 流程完整做出（真实 Chrome 1440px 渲染）" width="100%" />
</p>
<p align="center"><em><a href="site/">site/</a> 里的项目主页是严格按 <code>forma-landing</code> 走完全流程做出来的。定位卡、文案稿、概念、线框和评审记录的摘要见 <a href="site/HANDOFF.md">site/HANDOFF.md</a>。</em></p>

---

## 包含什么

| Skill | 用于 | 带来什么 |
| --- | --- | --- |
| [`forma-landing`](skills/forma-landing/SKILL.md) | 落地页、品牌官网、发布页、活动页、预约页 | 一套完整的交付流程：摸底 → 定位卡与信息结构 → 全页文案稿 → 三个概念（替换检验、套路警报）→ 线框 → 实现 → 表单、统计、法务链接、404 → SEO、分享图、favicon → 性能预算 → 部署准备 → `HANDOFF.md` 和两轮修改。不编造任何证据：缺少的评价和数据会以醒目的占位符留在页面上，并列进交接清单。 |
| [`forma-ui`](skills/forma-ui/SKILL.md) | 工具、后台、老项目、设计规范 | 按页面类型分流、六行决策卡、工作区和表单的全状态设计、老项目的三种改法、`DESIGN.md` 冲突扫描、多方向对比、原型转生产代码，以及由没有制作历史的独立评审做盲审和 UX 走查。 |
| [`forma-motion`](skills/forma-motion/SKILL.md) | 交互手感与滚动叙事 | 按组件给出时长和缓动、可打断的退出、减少动态效果时的对等体验，以及在真实 Chrome 里点击、连点、按 Esc、滚动的运行时检查。 |

制作落地页时会同时调用这三个 skill：`forma-landing` 负责流程与交付，`forma-ui` 负责视觉工艺与盲审，`forma-motion` 负责动效系统与运行时审计。

多数任务只需读 `SKILL.md`、一份流程文件和一份对应页面类型的文件，其余按需加载。常驻规则大约 1 KB。

## 自动检查

所有脚本只用 Node 22+ 和 Python 3.9+ 的标准库，加上本机的 Chrome。不需要 `npm install`，也不需要 `pip install`。

- **[`inspect_page.mjs`](skills/forma-ui/scripts/inspect_page.mjs)**：截图，并检查横向溢出、控件重叠或被遮挡、对比度、过小字号、静默加载失败的字体、空白画布和长文本压力，另有 15 条模板化套路检测。其中 6 条专门针对当下的"高级感 AI 模板"：照片底图加右侧卡片的首屏、标题里的斜体强调词、满屏等宽大写标签、编号小标签、没有出处的数字行。加 `--ship` 会再做 15 项上线检查：title、description、OG 和 Twitter 标签、favicon、`lang`、唯一的 `h1`、alt 文本、图片尺寸、过重图片、旧格式、页面总重、LCP、`font-display`。
- **[`motion_check.mjs`](skills/forma-motion/scripts/motion_check.mjs)**：静态动效检查；运行时 `--audit` 检查连点后卡住的浮层、被定时器截断的退出、`scale(0)` 弹出、焦点归还、滚动锁定、Esc、减少动态效果时的对等；`--scroll-film` 生成前进再后退的逐帧对照，证明滚动叙事能干净地倒回去。
- **[`build_compare.py`](skills/forma-ui/scripts/build_compare.py)**：离线的 2–3 方向同屏对比页。任意两个方向在版式、字体、配色、主视觉中有超过一项相同时会发出警告。
- **[`scan_tokens.py`](skills/forma-ui/scripts/scan_tokens.py)**：识别技术栈，扫描 CSS 变量和 Tailwind 主题冲突、硬编码颜色漂移，以及设计文档之间的矛盾。
- **[`prep_occlusion.mjs`](skills/forma-landing/scripts/prep_occlusion.mjs)**：从照片取色生成 token，并为前景遮挡抠出透明图层。
- **[`curate_assets.py`](skills/forma-ui/scripts/curate_assets.py)**、**[`init_editorial_stack.mjs`](skills/forma-ui/scripts/init_editorial_stack.mjs)**：开放许可图片检索与署名；静态页或 Vite + React + Tailwind 的占位起步模板。

完整参数见 [tools.md](skills/forma-ui/references/tools.md)。

## 证据，实话实说

- **公开横评还没有跑。** [`evals/`](evals/README.md) 里已经定义好方案：六道题（三个落地页，其中一个中文；两个工具；一个老项目），六个参赛方（不装 skill、`frontend-design`、Impeccable、UI UX Pro Max、Oil UI、Forma），每道题各跑三次。产物用公开的随机种子打乱后盲评，评分表是中立的、不是 Forma 自己的那份；评审来自至少两个模型家族，另加人工评审团。所有结果都公开，包括 Forma 输掉的。
- **v3 的分数不再作为证据。** "9.40 vs 5.50" 是作者自己跑的一组任务，用的还是 Forma 自己的评分表。旧记录保留在 [`benchmarks/`](benchmarks/README.md)，并如实标注。
- **现在就能自己核对的：** [`site/`](site/) 里的项目主页、它的交接文档，以及测试套件（`npm test`）。测试会在 Chrome 里渲染样例页，并断言上面这些检查。

## 安装

**Antigravity 插件**（skills + 路由规则）：

```bash
git clone https://github.com/MisterRabbit0w0/forma-ui.git ~/.gemini/config/plugins/forma-ui
```

**Claude Code、Cursor、Codex、Gemini CLI 等支持 `SKILL.md` 的宿主：**

```bash
npx skills add MisterRabbit0w0/forma-ui                        # 全部三个 skill
npx skills add MisterRabbit0w0/forma-ui --skill forma-motion   # 只装动效（可独立使用）
```

也可以把 `skills/forma-ui`、`skills/forma-landing`、`skills/forma-motion` 复制到宿主的 skills 目录（`~/.claude/skills/`、`.cursor/skills/`、`.agents/skills/`）。

## 试试这些

- *"给我的命令行工具做一个落地页。先做定位和文案，开工前给我看概念和主标题，然后交付页面，带分享图、favicon、表单接口位和交接文档。"*
- *"为杭州一家社区面包店做三个真正不同的首页方向，中文，放进一个对比页让我选。"*
- *"给我们的推理 API 做账单工作区。打开就是按 key 的用量，设计空状态、加载中、超额和扣款失败，在 Chrome 里检查 1440 和 390。"*
- *"翻新 `src/pages/settings/`，不要动字段名和接口调用。先扫描 token，给我改造前后的截图。"*
- *"什么都别改。对 http://localhost:3000 做一次盲审和 UX 走查，给我按严重程度排好的清单。"*

## 运行要求与边界

| 依赖 | 版本 | 用于 |
| --- | --- | --- |
| Node.js | ≥ 22（原生 `WebSocket`、`fetch`） | `inspect_page.mjs`、`motion_check.mjs`、`prep_occlusion.mjs`、`init_editorial_stack.mjs` |
| Python | ≥ 3.9，仅标准库 | `build_compare.py`、`scan_tokens.py`、`curate_assets.py`、`evals/scripts/pack_blind.py` |
| 浏览器 | Chrome、Chromium、Edge 或 Brave（自动识别，可用 `CHROME_PATH` 指定） | 所有渲染检查 |

- 没有浏览器时，静态检查照常运行，并且 Agent 会明说视觉验收没有做，不会假装做过。
- 视觉判断需要宿主能看图，独立评审需要能派子 Agent。缺了这两样时会退回自查，并如实说明。
- 这些 skill 改进的是 Agent 的流程和检查。最终质量仍然取决于模型、需求描述和你提供的素材。

## v4 的变化

- 新增 `forma-landing`（取代 `forma-art-landing`），覆盖定位、文案、概念、页面结构、上线与交接，并与 `forma-ui`（视觉工艺、盲审）和 `forma-motion`（必选动效方案、运行时审计与滚动胶片）协同运行。
- 去掉了强制的"画册氛围"风格（照片底图、内置衬线、遥测卡片、默认开启的平滑滚动），以及沿用这套风格的 v3 展示页。这些页面也和其他项目公开发布的展示作品过于接近。
- `inspect_page.mjs` 新增 6 条套路检测和 15 项 `--ship` 检查。
- 重写评审评分表：概念、信息、层级、工艺、响应式，最后只问一个问题：工作室愿不愿意把它原样交给付费客户？
- 文档改用平实的语言，篇幅缩短约三分之一。
- `evals/` 里新增可复现的评测方案。

## 许可

MIT。`skills/forma-ui/assets/fonts/` 中内置的字体采用 SIL Open Font License 1.1。项目主页使用的字体及其许可列在 `site/fonts/`。
