<p align="left">
  <img src="assets/logo.svg" alt="Forma UI" width="64" height="64" />
</p>

# Forma UI `v3.1.0`

**面向 AI 编程代理的按表面分流四层 UI/UX 设计工程套件 —— 兼顾 $2,000 精品工作室买断水准与工程克制（绝不对后台工作台和存量代码库滥用着陆页特效），同时作为 Antigravity 原生插件与通用 `SKILL.md` 技能包发布。**

[English](README.md) · [简体中文](README.zh-CN.md) · [MIT 许可证](LICENSE)

Forma UI 既清除一阶 AI 味（紫蓝渐变、标签堆砌），也清除二阶 AI 味（寡淡黑白线框盒、静默退化为系统 `Georgia` 字体、用粗糙内联 `<svg>` 手画实体产品）。所有巡检、脚手架与羽化抠图脚本均基于 Node 22+ 与 Python 3.9+ 标准库实现，零第三方运行时依赖。

<p align="center">
  <img src="assets/readme/verre-hero.jpg" alt="Verre —— Forma UI v3 全栈一体艺术氛围旗舰（真实 Chrome 1440px 实拍渲染）" width="100%" />
</p>
<p align="center">
  <em>v3 全栈一体旗舰 <a href="benchmarks/06-verre-flagship/index.html">Verre</a>：内置 <code>Instrument Serif</code>、阳光温室实拍像素取色、羽化龟背竹前景遮挡、实时 WebGL2 玻璃焦散着色器、高分 Canvas 2D 日照热工模拟器与 GSAP + ScrollTrigger + Lenis 一镜到底滚动（桌面/移动/压测 0 严重缺陷，12/12 动效审计全过）。</em>
</p>

---

## 为什么选择 Forma UI v3.0？（“以 $2,000 精品工作室买断标准打造”）

绝大多数 UI 技能包败在割裂：艺术提示词只产出静态配图加退化系统字体，动效提示词则在纯黑画布上驱动粗糙矢量卡通。Forma UI v3.0 将整条链路统一为四层联动体系：

1. **四层联动主脊（彻底消灭技能孤岛）**：
   激活 `forma-art-landing` 或 `forma-motion` 绝不允许丢弃字体排版、像素取色和谐、可读性、真实交互产品 UI 工艺或运行时动效质检。每次交付贯通四层联动（详见 [editorial-atmosphere-bible.md](skills/forma-ui/references/editorial-atmosphere-bible.md) 与 [creative-tech-stack.md](skills/forma-ui/references/creative-tech-stack.md)）：
   - **第一层 · 氛围与光学落地**：真实物理光影材质空间、实拍像素取色、内置正版编辑字体与充沛留白呼吸感。
   - **第二层 · 活体产品核心**：高工艺可点击软件界面以定向环境光遮蔽阴影稳妥落座场景中，严禁用粗糙内联 `<svg>` 手画手表/音箱/设备/植物等物理产品。
   - **第三层 · 现代创意技术动效栈**：编辑叙事滚动视差使用 GSAP 3 + ScrollTrigger + Lenis（高密度仪表盘/表单明确关闭 Lenis）、光学氛围使用 WebGL2 GLSL 着色器、实时数据模拟使用高分 Canvas 2D，常规界面过渡采用原生 CSS 指数减速曲线（`cubic-bezier(0.22, 1, 0.36, 1)`）。
   - **第四层 · 双重验证门禁**：真实 Chrome 视觉与动效机械巡检 **+ $2,000 工作室买断审美门禁**（[blind-visual-reviewer.md](skills/forma-ui/references/blind-visual-reviewer.md)），对静默字体退化、粗糙 SVG 产品卡通、寡淡黑白线框与孤岛式交付施加 `<= 7.2` 硬封顶拦截（机械 0 错也不予放行）。

2. **内置 SIL OFL 出版级字体库 + 真实 Chrome 字体/WebGL 遥测**：
   [skills/forma-ui/assets/fonts/](skills/forma-ui/assets/fonts/) 直接打包经魔数校验的正版字体（`Instrument Serif` 正体/斜体、`Inter` 400/500/600、`JetBrains Mono` 400 及许可 [OFL-InstrumentSerif.txt](skills/forma-ui/assets/fonts/OFL-InstrumentSerif.txt)）。[inspect_page.mjs](skills/forma-ui/scripts/inspect_page.mjs) 自动核验 `document.fonts` 与 WebGL 上下文，实时拦截静默 `display-font-fallback`、空白/报错的 `webgl` 画布及 `crude-svg-hero-illustration` 粗糙矢量插画。

3. **一条命令脚手架（`init_editorial_stack.mjs`）**：
   [init_editorial_stack.mjs](skills/forma-ui/scripts/init_editorial_stack.mjs) 一键初始化 `--stack standalone-editorial` 或 `--stack vite-react-tailwind` 生产工程（含 Vite + React + Tailwind v4 + GSAP 3 + ScrollTrigger + Lenis + WebGL2 光学微光着色器 + 内置 OFL 字体 + 预接 `prep_occlusion.mjs` 变量体系的 `tokens.css` 与权威 `DESIGN.md`）。

4. **实拍像素取色引擎与双平面前景遮挡（`prep_occlusion.mjs`）**：
   串联 Antigravity 零积分原生 `image-generator` -> 零依赖 [prep_occlusion.mjs](skills/forma-art-landing/scripts/prep_occlusion.mjs)（纯白/纯黑键控羽化 Alpha 抠图、边缘去溢色、光学排版安全区测算，以及 `--analyze-only` **实拍像素级 `palette` 提取**，自动输出匹配照片色温的 `ground`、`surface`、WCAG AAA `ink`、WCAG AA `mutedInk`、有机焦点 `accent`、`hairline`、环境光阴影 `shadowTint` 与开箱即用的 `recommendedTokensCss`）。

5. **运行时动效事故巡检器（`forma-motion` v3.0）**：
   坚持原生 CSS 指数减速优先（`cubic-bezier(0.22, 1, 0.36, 1)`，第 1 帧推进 21.5% 位移，远胜零初速弹簧的 3.5%），配套 6 套零事故配方（[interaction-patterns.md](skills/forma-motion/references/interaction-patterns.md)）与 GSAP+ScrollTrigger+Lenis 一镜到底可逆编排手册（[one-take-choreography.md](skills/forma-motion/references/one-take-choreography.md)）。[motion_check.mjs](skills/forma-motion/scripts/motion_check.mjs) 运行 `--audit`（**12 项真实 Chrome 运行时事故检测**：60ms 连点卡死弹层、`setTimeout` 退场截断、`scale(0)` 突兀弹出、缺失/过慢退场、非等比缩放变形、焦点回还、滚动锁、`Escape`、滚动闪回重放与 CDP `prefers-reduced-motion: reduce` 核验）及 `--scroll-film`（13 帧正向+倒放接触表量化 1:1 可逆性）。

6. **全栈一体旗舰样板与双盲消融实证**：
   - **v3.0 全栈一体旗舰 —— `Verre`**（[benchmarks/06-verre-flagship/index.html](benchmarks/06-verre-flagship/index.html)）：融合内置 `Instrument Serif` / `Inter` / `JetBrains Mono`、阳光玻璃温室实拍底板、像素取色色板、羽化龟背竹前景遮挡（`1.12×` 视差）、实时 **WebGL2 GLSL 玻璃焦散着色器**、高分 **Canvas 2D** 日照热工模拟器（`06:00 -> 20:00` 实时拖动联动着色器色温）以及 **GSAP 3 + ScrollTrigger + Lenis** 三章节可逆建筑剖面过渡（`12/12` 动效运行时全过、`12/12` 连续过渡帧、`reversible=true` `Δ=0.0078`、1440px 桌面与 390px 移动及极限压测 `0` 严重缺陷、`webgl=1 err=0 blank=0`）。
   - **双平面艺术着陆页旗舰集**（`benchmarks/04-art-landing-flagship/`）：[Solstice Grid](benchmarks/04-art-landing-flagship/solstice-grid.html)、[Vespera Bio](benchmarks/04-art-landing-flagship/vespera-bio.html)、[Aurelia](benchmarks/04-art-landing-flagship/aurelia.html) 与 [showcase-compare.html](benchmarks/04-art-landing-flagship/showcase-compare.html)。

![双平面艺术着陆页三套旗舰样板 —— Solstice Grid / Vespera Bio / Aurelia](assets/readme/flagship-3way.jpg)

   - **双盲视觉与工作台消融实验**（[blind-scores.json](benchmarks/03-ablation-study/blind-scores.json)）：同底座模型翻转盲评 **9.40 vs. 5.50** 均分（**+3.90 分差**）—— 任务 A 奢侈制表官网（[compare-task-a.html](benchmarks/03-ablation-study/compare-task-a.html)）**9.3 vs. 6.4**（`0` vs. `50` 严重缺陷），任务 B API 计费工作台（[compare-task-b.html](benchmarks/03-ablation-study/compare-task-b.html)）**9.5 vs. 4.6**（`0` vs. `10` 行操作遮挡与 `34` 对比度失败）。

![双盲消融实验任务 B —— 无技能对照组 4.6/10 vs Forma UI 9.5/10（完全相同底座模型）](assets/readme/ablation-task-b.jpg)

   - **运行时动效消融实测与可逆滚动胶片**（[motion-ablation-summary.json](benchmarks/05-motion-ablation/motion-ablation-summary.json)、[compare-motion.html](benchmarks/05-motion-ablation/compare-motion.html)）：Forma Motion **12/12 运行时零事故全过**（`0` 错 `0` 警告、`12/12` 连续可逆滚动、`0` 视觉缺陷），对照组 FAIL（`2` 运行时错、`2` 警告、`11` 对比度失败、`6` 移动热区过小）。下图为 `Verre` 的 13 帧正向+倒放 `--scroll-film` 接触表，实测严格 1:1 可逆（`#7 FWD 50% vs #13 REV 50% Δ = 0.0078`）。

![Verre 13 帧一镜到底可逆滚动胶片接触表](assets/readme/verre-scroll-film.jpg)

---

## 渐进式披露与四类表面激活矩阵（拒绝过度设计）

并非所有界面都需要实拍氛围、衬线标题、WebGL2 或平滑滚动。Forma UI v3.1 执行严格的**四类表面激活门禁**与按需加载预算（常驻 `rules/AGENTS.md` 压至 `1.45 KB` 以内；常规任务仅读 `SKILL.md` + `fast-path.md` + **1** 份对应表面手册）：

| 表面模式 | 适用场景 | 激活技术栈与手册 | 明确禁止 / 防呆边界 |
| :--- | :--- | :--- | :--- |
| **艺术氛围型（Editorial Atmospheric）** | 品牌官网、新品发布页、营销与展览着陆页 | 四层联动主脊、`forma-art-landing`（`prep_occlusion.mjs`）、`forma-motion`、内置 OFL 字体、[editorial-atmosphere-bible.md](skills/forma-ui/references/editorial-atmosphere-bible.md)、[creative-tech-stack.md](skills/forma-ui/references/creative-tech-stack.md)、艺术买断封顶条款 | 粗糙内联 SVG 手画实体产品、静默退化为系统 `Georgia`、花哨 3D 倾斜 UI 框、在照片上糊一层脏黑渐变遮罩 |
| **功能工作台型（Functional Workspace）** | SaaS 仪表盘、管理后台、高密度表格、文档、表单 | [workspaces-and-dashboards.md](skills/forma-ui/references/workspaces-and-dashboards.md)、[usability-depth.md](skills/forma-ui/references/usability-depth.md)、功能买断封顶条款（0 遮挡控件、首屏直达真实对象） | **严禁**堆砌首屏摄影背景、前景遮挡、Lenis 滚动劫持、装饰性 WebGL2 与大号展示衬线噱头 |
| **存量改造型（Brownfield Codebase）** | 既有项目的 UI 翻新、流程修复或新功能融入 | [brownfield-renovation.md](skills/forma-ui/references/brownfield-renovation.md)、[design-system-governance.md](skills/forma-ui/references/design-system-governance.md)、[scan_tokens.py](skills/forma-ui/scripts/scan_tokens.py)、存量安全封顶条款 | 覆写既有品牌色与字体资产、引入第二套 CSS/UI 框架、破坏表单字段名或路由/接口契约 |
| **微小定向修改（Trivial Targeted Edit）** | 明确的单行文案、色值或间距微调 | 直接修改 + 快速视口抽检 | 预读参考手册、创建 `.forma-ui/` 目录、三方向探索或子代理盲评循环 |

### 工作区卫生规范（`.forma-ui/<task>/` 与 `--root`）

Forma UI 保证生产仓库零垃圾污染（完整协议见 [workdir.md](skills/forma-ui/references/workdir.md)）：
- 简单微调与单页直出任务**不会**预先创建 `.forma-ui/` 目录。
- 需要中间探索稿、抠图底板或截图时，产物隔离于 `.forma-ui/<task-slug>/`，并自动写入局部 `.forma-ui/.gitignore`（`*\n!.gitignore`）—— 绝不擅改项目根目录 `.gitignore`，生产 HTML/CSS/JS 严禁引用 `.forma-ui/`。
- `inspect_page.mjs` 与 `motion_check.mjs` 均支持 `--root <project_root> --out .forma-ui/<task>/shots`，将本地静态服务器根目录（保证嵌套原型可正常加载共享静态资源）与审查产物输出目录彻底解耦。

---

## 能力矩阵

| 模块 / 技能 | 定位 | 核心能力 | 关键产物 |
| :--- | :--- | :--- | :--- |
| **Antigravity 原生插件层**（`v3.1.0`） | 超轻量表面门禁与宿主加速 | `<= 1.45 KB` 常驻规则执行四类表面门禁与按需加载，过滤纯后端/单行微调，接入 `image-generator`、`browser` 及零历史 `invoke_subagent` | [plugin.json](plugin.json)、[rules/AGENTS.md](rules/AGENTS.md) |
| **[`forma-ui`](skills/forma-ui/SKILL.md)**（`v3.1.0`） | 核心表面路由、工程与治理 | 内置 OFL 字体库、`init_editorial_stack.mjs`、`creative-tech-stack.md`、`editorial-atmosphere-bible.md`、工作区卫生（`workdir.md`）、三方案差异化对比、存量三轨改造、`DESIGN.md` 统一、原型转生产、八态工作台与按表面分流的 `$2,000` 盲评探针 | `skills/forma-ui/assets/fonts/`、18 份按需手册、6 个零依赖脚本 |
| **[`forma-art-landing`](skills/forma-art-landing/SKILL.md)**（`v3.1.0`） | 双平面艺术指导品牌与发布页 | 严格作用域围栏（仅艺术氛围着陆页）、品牌优先预检、正交直面 UI 与开阔天空构图律、星型参考多屏机位轮转 + 图生图分层拆解、实拍像素取色 + 羽化抠图（`prep_occlusion.mjs`）、12 锚点、20 卡片、6 容器、6 着色器 | [prep_occlusion.mjs](skills/forma-art-landing/scripts/prep_occlusion.mjs)、[visual-anchors.md](skills/forma-art-landing/references/visual-anchors.md)、[card-and-container-prototypes.md](skills/forma-art-landing/references/card-and-container-prototypes.md)、4 套离线模板 |
| **[`forma-motion`](skills/forma-motion/SKILL.md)**（`v3.1.0`） | 独立触感动效与运行时 QA | “拒绝真空动效”联动约束、GSAP+ScrollTrigger+Lenis 同步与一镜到底视差（后台工作台关闭 Lenis）、CSS 指数减速、6 套零事故配方、按需 `forma-spring.js`、12 项 Chrome `--audit`、`--root` 与 13 帧 `--scroll-film` | [motion_check.mjs](skills/forma-motion/scripts/motion_check.mjs)、[forma-spring.js](skills/forma-motion/assets/forma-spring.js)、[one-take-choreography.md](skills/forma-motion/references/one-take-choreography.md) 及另外 3 份动效手册 |

---

## 架构概览

Forma UI 围绕三项工程原则构建：**极低常驻 Token 成本**、**零外部依赖漂移**，以及**构建与评审严格隔离**。

1. **渐进式按需披露（Progressive Disclosure）**：
   - 常驻路由规则（[rules/AGENTS.md](rules/AGENTS.md)）压缩至 `<= 1,450` 字节，即便在纯后端轮次也几乎不占上下文开销。
   - 每个技能的 `SKILL.md` 仅承担分诊与联动路由职责；常规任务只加载 `SKILL.md` + `fast-path.md` + **1** 份对应表面手册。
   - 深度手册（[editorial-atmosphere-bible.md](skills/forma-ui/references/editorial-atmosphere-bible.md)、[creative-tech-stack.md](skills/forma-ui/references/creative-tech-stack.md)、[brownfield-renovation.md](skills/forma-ui/references/brownfield-renovation.md)、[workspaces-and-dashboards.md](skills/forma-ui/references/workspaces-and-dashboards.md)、[usability-depth.md](skills/forma-ui/references/usability-depth.md)、[one-take-choreography.md](skills/forma-motion/references/one-take-choreography.md)）仅在命中对应阶段时按需加载。
2. **零依赖本地验证、脚手架与抠图引擎**：
   - 页面巡检（含 `typography` / `webgl` / `crude-svg-hero-illustration` 遥测）、双平面羽化抠图与像素取色（`prep_occlusion.mjs`）、工程脚手架（`init_editorial_stack.mjs`）以及运行时动效巡检均直接通过 Node 22+ 原生 `WebSocket` 对话本机 Chrome/Chromium/Edge，无需 Playwright、Puppeteer、Sharp 或 `npm install`。
   - 方案对比工作台、Token 与规范冲突扫描、开放许可素材策展全部仅使用 Python 3.9+ 标准库。
3. **隔离式盲评与自主探针**：
   - **视觉盲评**（[blind-visual-reviewer.md](skills/forma-ui/references/blind-visual-reviewer.md)）在无构建上下文的隔离视角下，依据 10 分锚定评分表、$2,000 工作室买断封顶条款与 5 问编辑审美核查进行评审，支持最多 3 轮的 9/10 打磨循环及防漂移停止规则。
   - **UX 风险探针**（[ux-risk-prober.md](skills/forma-ui/references/ux-risk-prober.md)）通过盲态目标推断、极端文案压测（`--stress-probe`）、遮挡重叠检测、390px 移动端折行与纯键盘焦点探测输出分级风险报告（[review-protocols.md](skills/forma-ui/references/review-protocols.md)）。

```text
forma-ui/
├── plugin.json                            # Antigravity 原生插件清单（v3.1.0）
├── assets/logo.svg                        # 深浅双背景高对比几何标识
├── rules/AGENTS.md                        # 常驻 v3.1 表面门禁规则（<= 1.45 KB）
├── package.json                           # 零依赖 npm 快捷脚本与 Node >=22 约束
├── benchmarks/
│   ├── 01-art-landing-compare/            # 三方向分叉艺术着陆页对比样例
│   ├── 02-saas-workspace/                 # 对象驱动高密度 SaaS 运维工作台
│   ├── 03-ablation-study/                 # 双盲消融实证（9.40 vs 5.50 均分）
│   ├── 04-art-landing-flagship/           # 双平面实景旗舰样例（Solstice/Vespera/Aurelia）
│   ├── 05-motion-ablation/                # 运行时动效与一镜到底消融实验
│   └── 06-verre-flagship/                 # v3.0 全栈一体旗舰样板（Verre）
└── skills/
    ├── forma-ui/                          # 核心表面分流设计、存量治理与盲评技能
    │   ├── SKILL.md
    │   ├── assets/fonts/                  # 内置 SIL OFL Instrument Serif / Inter / JetBrains Mono
    │   ├── references/                    # 18 份按需手册（含画册风圣经、创意技术栈、workdir）
    │   └── scripts/                       # chrome_cdp.mjs, inspect_page.mjs, init_editorial_stack.mjs,
    │                                      # build_compare.py, scan_tokens.py, curate_assets.py
    ├── forma-art-landing/                 # 双平面艺术指导着陆页与可编码原型技能
    │   ├── SKILL.md
    │   ├── references/                    # 12 套材质视觉锚点 + 卡片/容器/着色器目录
    │   ├── scripts/prep_occlusion.mjs     # 零依赖羽化抠图、安全区与实拍像素取色 CLI
    │   └── templates/                     # card-gallery.html, spatial-containers.html,
    │                                      # material-shaders.html, occlusion-stage.html
    └── forma-motion/                      # 独立 v3.1 触感动效与运行时事故 QA 技能
        ├── SKILL.md
        ├── references/                    # principles-and-feel, one-take-choreography,
        │                                  # interaction-patterns, motion-audit
        ├── assets/forma-spring.js         # 零依赖拖拽抛投弹簧、FLIP 与滚动进度模块
        └── scripts/motion_check.mjs       # 静态检查 + 12 项 Chrome --audit、--root 与 --scroll-film
```

---

## 快速安装

### 1. Antigravity 原生插件安装（推荐）

将仓库直接克隆、复制或软链到 Antigravity 全局插件目录或项目插件目录：

```bash
# 全局安装（所有工作区生效）
git clone https://github.com/MisterRabbit0w0/forma-ui.git ~/.gemini/config/plugins/forma-ui

# 或软链接本地仓库
ln -s /path/to/forma-ui ~/.gemini/config/plugins/forma-ui

# 或项目级安装（仅当前工作区生效）
mkdir -p .agents/plugins
cp -R /path/to/forma-ui .agents/plugins/forma-ui
```

下一轮对话即可自动加载完整插件，无需重启，三个技能、内置字体库与 `rules/AGENTS.md` 将作为整体启用。

### 2. Claude Code / Cursor / Codex 及通用 `SKILL.md` 代理

通过 `npx skills add` 安装完整套件或单独安装任意子技能：

```bash
# 安装完整套件
npx skills add MisterRabbit0w0/forma-ui

# 仅独立安装动效技能（forma-motion 零跨目录外部依赖）
npx skills add MisterRabbit0w0/forma-ui --skill forma-motion
```

或手动复制技能目录至对应宿主的技能根目录：

```bash
# Claude Code（全局）
cp -R skills/forma-ui skills/forma-art-landing skills/forma-motion ~/.claude/skills/

# Cursor（项目级）
mkdir -p .cursor/skills
cp -R skills/forma-ui skills/forma-art-landing skills/forma-motion .cursor/skills/

# Codex / 通用 .agents 目录
mkdir -p .agents/skills
cp -R skills/forma-ui skills/forma-art-landing skills/forma-motion .agents/skills/
```

---

## CLI 脚本速查

所有脚本均可直接用 `node` 或 `python3` 运行，无需 `npm install` 或 `pip install`。同时也在 `package.json` 中提供了快捷命令。

| 脚本 | 用途 | 核心参数 |
| :--- | :--- | :--- |
| [init_editorial_stack.mjs](skills/forma-ui/scripts/init_editorial_stack.mjs) | 一键编辑氛围感工程脚手架（内置 OFL 字体、`tokens.css`、GSAP+Lenis `motion.js`、WebGL2 `shader.js`、`DESIGN.md`） | `--stack standalone-editorial\|vite-react-tailwind`、`--name <slug>`、`--dry-run` |
| [inspect_page.mjs](skills/forma-ui/scripts/inspect_page.mjs) | 真实 Chrome 截图、DOM/对比度/重叠/反 AI 味巡检、`typography`（字体退化）、`webgl`、`crude-svg-hero-illustration`、拼图与文案压测 | `--size`、`--root <dir>`、`--out`、`--full`、`--selector`、`--steps`、`--frames`、`--mark`、`--stitch`、`--stress-probe`、`--dry-run` |
| [build_compare.py](skills/forma-ui/scripts/build_compare.py) | 零外链离线 2–3 方向对比工作台 + 四轴差异化矩阵告警 | `--out`、`--dir`、`--candidate`、`--baseline`、`--title`、`--brief`、`--dry-run` |
| [scan_tokens.py](skills/forma-ui/scripts/scan_tokens.py) | 技术栈、同名异值 CSS 变量冲突、Tailwind `@theme`、多文档规范冲突与色值漂移扫描 | `--out-json`、`--out-md`、`--max-files` |
| [curate_assets.py](skills/forma-ui/scripts/curate_assets.py) | 开放许可素材搜索、离线接触表、字节校验下载与 `SOURCES.md` 自动署名 | `search --kind --limit --dir`、`fetch --dir --note` |
| [prep_occlusion.mjs](skills/forma-art-landing/scripts/prep_occlusion.mjs) | 纯白/纯黑键控羽化 Alpha 抠图、边缘去溢色、光学排版安全区测算与实拍像素级 `palette` 提取 | `--out`、`--mode white-key\|black-key\|auto`、`--threshold`、`--feather`、`--edge-decontaminate`、`--analyze-only`、`--report`、`--dry-run` |
| [motion_check.mjs](skills/forma-motion/scripts/motion_check.mjs) | 静态 CSS 动效检查 + 12 项 Chrome 运行时 `--audit` + 13 帧可逆 `--scroll-film` | `--audit`、`--scroll-film <sel>`、`--root <dir>`、`--action`、`--timeline`、`--steps`、`--frames`、`--interval`、`--static-only`、`--dry-run` |

### 完整命令行参考

#### 一键编辑氛围感工程脚手架（`init_editorial_stack.mjs`）
```bash
node skills/forma-ui/scripts/init_editorial_stack.mjs <target_dir> \
  [--stack standalone-editorial|vite-react-tailwind] [--name <slug>] [--dry-run] [--help]
```

#### 真实浏览器巡检、字体/WebGL 遥测、拼图与压测（`inspect_page.mjs`）
```bash
node skills/forma-ui/scripts/inspect_page.mjs <target...> \
  [--size desktop,mobile|tablet|WxH] [--root <dir>] [--out <dir>] [--full] [--selector <css>] \
  [--thumb] [--param <name> --states <a,b>] \
  [--steps "<label>: click .a; fill #x val"] \
  [--frames <n> --interval <ms>] [--mark "1=.a; 2=.b"] \
  [--stitch a.png --label Before --stitch b.png --label After] \
  [--stress-probe] [--dry-run] [--help]
```

#### 离线多方案对比工作台（`build_compare.py`）
```bash
python3 skills/forma-ui/scripts/build_compare.py --out <compare.html> \
  [--title <str>] [--brief <str>] [--baseline <path-or-url>] \
  (--dir <folder> | --candidate '<json>' ...) [--dry-run] [--help]
```

#### 代码库 Token、技术栈与规范冲突扫描器（`scan_tokens.py`）
```bash
python3 skills/forma-ui/scripts/scan_tokens.py <project_dir> \
  [--out-json <path>] [--out-md <path>] [--max-files 500] [--help]
```

#### 开放许可素材搜索与署名策展（`curate_assets.py`）
```bash
python3 skills/forma-ui/scripts/curate_assets.py search "<query>" \
  [--kind all|photo|art|texture|science] [--limit 8] [--dir <dir>]

python3 skills/forma-ui/scripts/curate_assets.py fetch <id1,id2|url> \
  [--dir <dir>] [--note <str>]
```

#### 双平面前景羽化抠图与实拍像素取色（`prep_occlusion.mjs`）
```bash
node skills/forma-art-landing/scripts/prep_occlusion.mjs <input.png> \
  [--out <output.png>] [--mode white-key|black-key|auto] \
  [--threshold <0-255>] [--feather <0-128>] [--edge-decontaminate] \
  [--analyze-only] [--report <path.json>] [--dry-run] [--help]
```

#### 运行时动效事故巡检与可逆滚动胶片（`motion_check.mjs`）
```bash
node skills/forma-motion/scripts/motion_check.mjs <target> \
  [--audit] [--scroll-film "<selector>"] [--root <dir>] \
  [--action "click:<sel>|spam:<sel>|hover:<sel>|key:<Key>|scroll:<y|pct%>|wait:<ms>"] \
  [--timeline <ms>] [--steps "<cmd1>; <cmd2>"] \
  [--frames 10] [--interval 40] [--size desktop|mobile|WxH] \
  [--out <dir>] [--static-only] [--dry-run] [--help]
```

### npm 快捷命令

```bash
npm run init-stack -- ./my-flagship --stack standalone-editorial --name atelier-optics
npm run inspect -- path/to/page.html --size desktop,mobile --stress-probe
npm run compare -- --dir .forma-ui/directions --out .forma-ui/compare.html
npm run scan-tokens -- . --out-md .forma-ui/token-report.md
npm run curate-assets -- search "architectural travertine" --kind photo
npm run prep-occlusion -- assets/bg.jpg --analyze-only --report .forma-ui/palette.json
npm run motion-check -- path/to/page.html --audit --scroll-film "#one-take-stage"
npm test                # 运行完整性、CLI 脚本、动效与旗舰回归测试
```

---

## 示例提示词

### 1. v3.0 四层一体全栈旗舰页
> “用 `init_editorial_stack.mjs` 初始化 `./verre-site`，通过 `prep_occlusion.mjs --analyze-only` 从实拍温室底板提取色板，挂载羽化前景遮挡，将实时 WebGL2 光学微光、高分 Canvas 2D 产品模拟器与 GSAP+ScrollTrigger+Lenis 三章节可逆滚动串联在一起，并以 `inspect_page.mjs`、`motion_check.mjs --audit --scroll-film` 和 $2,000 工作室买断门禁完成验收。”

### 2. 0->1 对象驱动工作台
> “为推理 API 平台设计并实现用量与计费工作台。首屏直接进入实时用量明细与配额控制面板（不要营销 Hero，关闭 Lenis 滚动劫持），在真实 Chrome 中核验 1440px 桌面端与 390px 移动端，并在交付前完成独立视觉盲评。”

### 3. 三方向探索对比
> “为一个精品咖啡烘焙品牌官网探索 3 个真正分叉的视觉方向。严格遵守四轴差异化门禁（任意两方案最多共享 1 个轴），用 `build_compare.py` 生成离线 `compare.html` 供我拍板后再展开完整页面。”

### 4. 存量项目改造（Brownfield）
> “对 `src/pages/settings/` 执行 Track A 视觉翻新。先扫描现有 Token 与硬编码漂移，从共享 Token 层统一排版与间距，严禁改动表单字段名与 API 事件绑定，并输出改造前后的双端拼接对比图。”

### 5. `DESIGN.md` 规范统一
> “扫描当前仓库中相互冲突的 CSS 变量、硬编码十六进制色值，以及 `AGENTS.md`、`README.md` 和 Tailwind 配置中的矛盾样式指令。先向我展示冲突矩阵，确认后再生成权威 `DESIGN.md`。”

### 6. 只读 UX 风险探针审计
> “暂不修改代码。对 `http://localhost:3000` 执行独立 UX 风险探针审计，覆盖盲态主任务走查、极端中英文文案压测（`--stress-probe`）、390px 移动端折行、点击区域重叠及纯键盘导航，输出按严重度排序的风险清单。”

---

## 可直接运行的交互原型模板与旗舰样板

`skills/forma-art-landing/templates/` 内置 4 套零外链、离线即可在 Chrome 中查看的原型模板：

- [card-gallery.html](skills/forma-art-landing/templates/card-gallery.html) —— 20 套风格迥异的可编码卡片原型，支持分类筛选、深浅主题切换与一键复制代码。
- [spatial-containers.html](skills/forma-art-landing/templates/spatial-containers.html) —— 6 套空间展开容器（FLIP 详情展开、形态变换底栏、触发源菜单、建筑风手风琴、可拖拽分栏检查器、动态扇出卡组）。
- [material-shaders.html](skills/forma-art-landing/templates/material-shaders.html) —— 6 套零依赖光学与材质效果（长虹玻璃 SVG 折射、胶片颗粒、半调网点场、带 Canvas 降级的 WebGL2 水波焦散、树影斑驳光效、孔版双色叠印）。
- [occlusion-stage.html](skills/forma-art-landing/templates/occlusion-stage.html) —— 三层前景遮挡滚动叙事舞台，从 1440px 桌面端平滑适配至 390px 移动端。

已通过真实 Chrome 验收的旗舰与消融基准：

- **v3.0 全栈一体旗舰样板**：[Verre（`benchmarks/06-verre-flagship/index.html`）](benchmarks/06-verre-flagship/index.html)
- **v2.0 双平面实景旗舰集**：[solstice-grid.html](benchmarks/04-art-landing-flagship/solstice-grid.html) · [vespera-bio.html](benchmarks/04-art-landing-flagship/vespera-bio.html) · [aurelia.html](benchmarks/04-art-landing-flagship/aurelia.html) · [showcase-compare.html](benchmarks/04-art-landing-flagship/showcase-compare.html)
- **双盲与动效消融对比页**：[compare-task-a.html](benchmarks/03-ablation-study/compare-task-a.html) · [compare-task-b.html](benchmarks/03-ablation-study/compare-task-b.html) · [compare-motion.html](benchmarks/05-motion-ablation/compare-motion.html)

---

## 运行环境要求与能力边界

| 依赖项 | 版本与说明 | 使用方 |
| :--- | :--- | :--- |
| **Node.js** | `>= 22.0.0`（原生 ESM、`WebSocket`、`fetch`，零 npm 包） | [init_editorial_stack.mjs](skills/forma-ui/scripts/init_editorial_stack.mjs)、[inspect_page.mjs](skills/forma-ui/scripts/inspect_page.mjs)、[chrome_cdp.mjs](skills/forma-ui/scripts/chrome_cdp.mjs)、[prep_occlusion.mjs](skills/forma-art-landing/scripts/prep_occlusion.mjs)、[motion_check.mjs](skills/forma-motion/scripts/motion_check.mjs) |
| **Python** | `>= 3.9`（仅标准库，零 pip 包） | [build_compare.py](skills/forma-ui/scripts/build_compare.py)、[scan_tokens.py](skills/forma-ui/scripts/scan_tokens.py)、[curate_assets.py](skills/forma-ui/scripts/curate_assets.py) |
| **本地浏览器** | Chrome、Chromium、Edge 或 Brave（自动探测 macOS/Linux/Windows 路径，或通过 `CHROME_PATH` 指定） | 无头截图、字体/WebGL/DOM/对比度/重叠审计、前后拼图、`prep_occlusion.mjs` 羽化抠图与像素取色、运行时 `--audit` / `--scroll-film` 抓拍 |

**优雅降级与诚实边界：**
- 当运行环境缺少本地 Chromium 系浏览器时，静态检查与脚手架工具（`init_editorial_stack.mjs`、`scan_tokens.py`、`build_compare.py`、`motion_check.mjs --static-only` 及 `--dry-run`）仍可完整运行。
- 在无视觉读图能力或纯文本宿主中，代理会如实说明哪些视觉核验未能执行，绝不伪造截图检查结论。
- Antigravity 原生能力（`image-generator`、`browser`、`invoke_subagent`）为宿主加速层；所有核心流程均可在通用 `SKILL.md` 代理宿主上独立工作。

---

## 开源许可

基于 [MIT License](LICENSE) 协议开源。`skills/forma-ui/assets/fonts/` 中内置的编辑字体遵循 SIL Open Font License 1.1（[OFL-InstrumentSerif.txt](skills/forma-ui/assets/fonts/OFL-InstrumentSerif.txt)）。
