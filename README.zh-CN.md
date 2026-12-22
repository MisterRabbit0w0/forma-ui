<p align="left">
  <img src="assets/logo.svg" alt="Forma UI" width="44" height="44" />
</p>

# Forma UI

给 AI Agent 用的前端设计 Skill。不带固定风格，只提供三样东西：一套设计判断流程、4 个零依赖的交互原语，和一个用本机 Chrome 截图验收的脚本。

[English](README.md) · 简体中文 · MIT · v6.2.0

Forma UI 不规定色板、字体、圆角、信息密度或图标库，这些由 Agent 按具体产品来定。设计判断部分是 1 份平台中立的入口文档、3 份按需读取的参考，加上按平台拆分的实现层（目前有 Web 和桌面端）。

## 安装

```bash
# 通用 Agent Skill（Claude Code / Cursor / Codex / Gemini CLI 等）
npx skills add MisterRabbit0w0/forma-ui

# Antigravity 插件
git clone https://github.com/MisterRabbit0w0/forma-ui.git ~/.gemini/config/plugins/forma-ui
```

## 工作方式

1. 先识别目标平台：Web 额外读 [`platforms/web.md`](skills/forma-ui/references/platforms/web.md)，桌面应用（macOS / Windows / Linux / Electron / Tauri）读 [`platforms/desktop.md`](skills/forma-ui/references/platforms/desktop.md)，原生平台以平台自身规范为基线。再看任务大小和页面类型（[`SKILL.md`](skills/forma-ui/SKILL.md)）：
   - 改动明确的小需求：直接改，不讨论设计方向，也不做盲审。
   - 营销、品牌、发布、编辑类页面：写文案之前先定首屏结构，避开最常见的布局；调性、配色、字体和图标都从产品本身推出来（[`craft-and-direction.md`](skills/forma-ui/references/craft-and-direction.md)）。
   - 工具、后台、设置页、工作台：首屏直接放业务对象和主要操作。表单、空状态、出错后怎么恢复、弹窗的无障碍都要做完整；控件文案尽量短，标签本身就要说清用途（[`surfaces-and-usability.md`](skills/forma-ui/references/surfaces-and-usability.md)）。
   - 改造已有项目：一次只做一件事（清理干扰、调整布局或减少步骤），沿用现有的品牌变量、组件、图标库、路由和表单接口。和 `DESIGN.md` 有冲突时，先告诉用户再动手。
2. 动手前写下 6 行决策（与 [`SKILL.md`](skills/forma-ui/SKILL.md) §2 一致）：给谁用、做什么、在什么平台和尺寸上，并把需求逐条列成清单；唯一的主角和主操作；同类产品通常怎么做，哪里要不一样、为什么；视觉主张、主角画面和不落俗套的版式；从产品材质推出的配色与字体气质；动效手感和关键状态。**风格关卡**：在已有产品里新做页面，沿用现有风格；新做项目，先设定风格并记成 tokens，再做第一页。不能直接用框架或浏览器的默认样式。
3. 动效默认用平台原生的动画系统（Web 上是 CSS），交互原语只在确实需要时引入（[`mechanisms-and-verify.md`](skills/forma-ui/references/mechanisms-and-verify.md)）。
4. 在目标平台上按实际尺寸检查真实渲染，关键交互状态也要检查。看三件事：3 秒内能否看懂；480px 宽度是否还正常显示；更换产品名称，页面是否照样成立（照样成立说明太通用）。之后交给没参与设计的 Agent 盲审。最后过一遍文案：能用界面表达的就别用文字说，多余的字逐行删掉。按平台分三条验收路径：
   - Web：用 [`check_visual.mjs`](skills/forma-ui/scripts/check_visual.mjs) 在真实 Chrome 中按每个目标视口截图（`--size WxH`，或 `desktop`/`tablet`/`mobile`）；`--steps` 在每个视口都会执行，并用 `expect` 断言结果。
   - 桌面壳应用（Electron / Tauri / Wails）：用同一个脚本检查渲染层，覆盖最小、默认和大窗口尺寸，IPC 用桩数据代替；另外在每个系统上截一次真实运行的窗口。Chrome 覆盖不了原生标题栏、菜单、系统对话框和真实 IPC。
   - 纯原生应用（SwiftUI / AppKit、WinUI / WPF、GTK / Qt、iOS / Android）：用模拟器、仿真器或系统窗口截图，并说明哪些没能截到。

## 交互原语与验收脚本

都是零依赖，按需选用，不带任何视觉样式。

| 文件 | 内容 |
| --- | --- |
| [`primitives/physics.js`](skills/forma-ui/primitives/physics.js) | 帧率无关的二阶弹簧解析解（`stepSpring`，预设 `crisp` / `balanced` / `bouncy`）；跟随选中项滑动的指示器（`attachTactileLens`）；松手后保留速度的拖拽（`attachDragSpring`） |
| [`primitives/motion.css`](skills/forma-ui/primitives/motion.css) | CSS `linear()` 写的弹簧曲线；`.f-intent-zone` 控制次要操作的显隐，键盘和触屏都能用；从点击位置展开的 View Transition；`prefers-reduced-motion` 下的降级 |
| [`primitives/safe-triangle.js`](skills/forma-ui/primitives/safe-triangle.js) | 桌面端多级悬停菜单：打开延时 `110ms`、关闭延时 `220ms`，加上对角线安全三角区判断，鼠标斜着移向子菜单时不会误关 |
| [`primitives/intent.js`](skills/forma-ui/primitives/intent.js) | 滚动接近时激活的意图区（`initIntentZones`）；从点击位置圆形扩散的主题切换（`createThemeController`） |
| [`scripts/check_visual.mjs`](skills/forma-ui/scripts/check_visual.mjs) | 用本机 Chrome 在任意视口下渲染截图（`--size WxH` 或 `desktop`/`tablet`/`mobile`，可加 `:desktop`/`:mobile` 指定设备模式）；`--steps` 在每个视口串联 `click`/`hover`/`fill`/`key`/`scroll`/`wait`/`expect`，可用 `@mobile` 这类前缀限定视口，并逐个状态检查渲染出来的视觉问题；退出码 `0` 通过、`2` 检查失败、`1` 参数或检查器错误 |

[`site/`](site/) 是部署在 GitHub Pages 上的演示站：同一个界面被撕成四种按产品推出来的风格（长文阅读、音乐节抢票、交易监控台、少儿编程课），而 `site/primitives/` 里同步过来的 4 个原语在每道裂缝两边手感都一样。演示站自己的样式（[`site/rift.css`](site/rift.css)、[`site/rift.js`](site/rift.js)）不属于 Skill，`npx skills add` 不会把它们装进你的项目。

## 本地开发

```bash
npm run sync   # 把 4 个原语同步到 site/primitives/
npm run check  # 用本机 Chrome 在桌面和移动两个视口下检查 site/index.html
npm test       # 风格未写死的断言、同步一致性、物理与几何算法、Chrome 渲染测试
```
