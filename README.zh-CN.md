<p align="left">
  <img src="assets/logo.svg" alt="Forma UI" width="44" height="44" />
</p>

# Forma UI

给 AI Agent 用的界面设计 Skill，包含设计规则、按原语和风格隔离的零依赖素材库（`assets/primitives/` 和 `assets/styles/`），以及用本机 Chrome 截图验收的脚本。

[English](README.md) · 简体中文 · MIT · v7.0.0

Forma UI 没有默认风格，色板、字体、圆角、信息密度和图标都由 Agent 按具体产品来定。文档包括 1 份通用入口、3 份按需读取的参考，以及 Web 和桌面端各 1 份平台参考；素材库拆成互不耦合的原语和风格两层，按需取用。

## 安装

```bash
# 通用 Agent Skill（Claude Code / Cursor / Codex / Gemini CLI 等）
npx skills add MisterRabbit0w0/forma-ui

# Antigravity 插件
git clone https://github.com/MisterRabbit0w0/forma-ui.git ~/.gemini/config/plugins/forma-ui
```

## 工作方式

1. 先识别目标平台：Web 额外读 [`platforms/web.md`](skills/forma-ui/references/platforms/web.md)，桌面应用（macOS / Windows / Linux / Electron / Tauri）读 [`platforms/desktop.md`](skills/forma-ui/references/platforms/desktop.md)，原生平台以平台自身规范为基线。再看任务大小和页面类型（[`SKILL.md`](skills/forma-ui/SKILL.md)）：
   - 改动明确的小需求：直接改。
   - 营销、品牌、发布、编辑类页面：写文案之前先定首屏结构；调性、配色、字体和图标都从产品本身推出来（[`craft-and-direction.md`](skills/forma-ui/references/craft-and-direction.md)）。
   - 工具、后台、设置页、工作台：首屏直接放业务对象和主要操作。表单、空状态、出错后怎么恢复、弹窗的无障碍都要做完整；控件文案尽量短，标签本身就要说清用途（[`surfaces-and-usability.md`](skills/forma-ui/references/surfaces-and-usability.md)）。
   - 改造已有项目：一次只做一件事（清理干扰、调整布局或减少步骤），沿用现有的品牌变量、组件、图标库、路由和表单接口。和 `DESIGN.md` 有冲突时，先告诉用户再动手。
2. 动手前写下 6 行决策（[`SKILL.md`](skills/forma-ui/SKILL.md) §2）：给谁用、做什么、在什么平台和尺寸上，并把需求逐条列成清单；唯一的主角和主操作；同类产品通常怎么做，哪里要不一样、为什么；视觉主张、主角画面和版式；从产品推出的配色与字体；动效手感和关键状态。**风格关卡**：在已有产品里新做页面，沿用现有风格；新做项目，先设定风格并记成 tokens，再做第一页。
3. 动效默认用平台原生的动画系统（Web 上是 CSS），交互原语只在确实需要时引入（[`mechanisms-and-verify.md`](skills/forma-ui/references/mechanisms-and-verify.md)）。
4. 在目标平台上按实际尺寸检查真实渲染，关键交互状态也要检查。看三件事：3 秒内能否看懂；480px 宽度是否还正常显示；换成别的产品名，页面是否照样成立（成立就说明太通用）。之后交给没参与设计的 Agent 盲审。最后逐行删掉多余的文案。按平台分三条验收路径：
   - Web：用 [`check_visual.mjs`](skills/forma-ui/scripts/check_visual.mjs) 在真实 Chrome 中按每个目标视口截图（`--size WxH`，或 `desktop`/`tablet`/`mobile`）；`--steps` 在每个视口都会执行，并用 `expect` 断言结果。
   - 桌面壳应用（Electron / Tauri / Wails）：用同一个脚本检查渲染层，覆盖最小、默认和大窗口尺寸，IPC 用桩数据代替；另外在每个系统上截一次真实运行的窗口。
   - 纯原生应用（SwiftUI / AppKit、WinUI / WPF、GTK / Qt、iOS / Android）：用模拟器、仿真器或系统窗口截图，并说明哪些没能截到。

## 素材库与验收脚本

素材库放在 `skills/forma-ui/assets/` 下，原语和风格彻底拆开，全部零依赖、按需取用。

### 原语（`assets/primitives/`）

不写死任何色板、字体或圆角，可挂到任意风格或已有品牌变量上：

| 文件 | 内容 |
| --- | --- |
| [`physics.js`](skills/forma-ui/assets/primitives/physics.js) | 帧率无关的二阶欠阻尼弹簧解析解（`stepSpring`，预设 `crisp` / `balanced` / `bouncy`）；跟随选中项滑动的指示器（`attachTactileLens`）；松手后保留速度的拖拽（`attachDragSpring`） |
| [`motion.css`](skills/forma-ui/assets/primitives/motion.css) | CSS `linear()` 弹簧曲线；`.f-intent-zone` 控制次要操作的显隐，键盘和触屏都能用；从点击位置展开的 View Transition；`prefers-reduced-motion` 降级 |
| [`safe-triangle.js`](skills/forma-ui/assets/primitives/safe-triangle.js) | 桌面端多级悬停菜单：打开延时 `110ms`、关闭延时 `220ms`，加上对角线安全三角区判断，鼠标斜着移向子菜单时不会误关 |
| [`intent.js`](skills/forma-ui/assets/primitives/intent.js) | 滚动接近时激活的意图区（`initIntentZones`）；从点击位置圆形扩散的主题切换（`createThemeController`） |
| [`glass.css`](skills/forma-ui/assets/primitives/glass.css) + [`glass.js`](skills/forma-ui/assets/primitives/glass.js) | 风格无关的液态玻璃材质（`.f-glass`、`.f-glass-overlay`、`.f-glass-lens`），底色、边缘高光和焦散自动吃宿主变量，搭配跟随指针的反光高光（`attachGlassGlint`） |
| [`fluted-glass.css`](skills/forma-ui/assets/primitives/fluted-glass.css) + [`fluted-glass.js`](skills/forma-ui/assets/primitives/fluted-glass.js) | 长虹玻璃竖纹材质（`.f-fluted`、`.f-fluted-overlay`、`.f-fluted-media`）以及可选的 SVG 折射滤镜（`mountFlutedFilter`） |
| [`grain.css`](skills/forma-ui/assets/primitives/grain.css) | 纯 CSS 内联 SVG 单色纸面与胶片噪点（`.f-grain`、`.f-grain-fixed`），不带偏色 |
| [`ink-wash.js`](skills/forma-ui/assets/primitives/ink-wash.js) | 程序化湿边水彩 SVG 滤镜、两端收锋的手绘沾水笔分割线、三层水彩笔触条和脉冲刻线，支持任意宿主色值 |

### 风格预设（`assets/styles/`）

纯 `[data-style="..."]` CSS token 表，只管色板、字体栈、圆角、边线阴影和底纹，不含布局与动效逻辑。仅作按需参考，绝不设为默认：

- [`paper.css`](skills/forma-ui/assets/styles/paper.css)（纸，长文阅读，含明暗两套）
- [`prussian.css`](skills/forma-ui/assets/styles/prussian.css) + [`prussian.md`](skills/forma-ui/assets/styles/prussian.md)（纸本水彩标本 × 瑞士海报极简，普鲁士蓝单色阶与 Raleway 300 / DM Sans / Fragment Mono 三声部字组，含明暗两套与复用手册）
- [`brick.css`](skills/forma-ui/assets/styles/brick.css)（砖，高反差海报与抢票）
- [`night.css`](skills/forma-ui/assets/styles/night.css)（夜，暗色监控台与网格）
- [`cobalt.css`](skills/forma-ui/assets/styles/cobalt.css)（钴蓝，高饱和活泼课程）

### 验收脚本

- [`scripts/check_visual.mjs`](skills/forma-ui/scripts/check_visual.mjs)：用本机 Chrome 在任意视口下渲染截图（`--size WxH` 或 `desktop`/`tablet`/`mobile`，可加 `:desktop`/`:mobile` 指定设备模式）；`--steps` 在每个视口串联 `click`/`hover`/`fill`/`key`/`scroll`/`wait`/`expect`，可用 `@mobile` 这类前缀限定视口，并逐个状态检查渲染出来的视觉问题；`--surface landing` 或 `article` 会追加该页面类型的提醒；退出码 `0` 通过、`2` 检查失败、`1` 参数或检查器错误。

[`site/`](site/) 是部署在 GitHub Pages 上的演示站：同一个界面被撕成 `site/assets/styles/` 里的多套风格，而裂缝两边共用 `site/assets/primitives/` 里的动效、交互和可实时切换的材质原语（素面、液态玻璃、长虹玻璃、纸纹噪点）。`npx skills add` 不会安装演示站。

## 本地开发

```bash
npm run sync   # 把 assets/primitives 和 assets/styles 同步到 site/assets/
npm run check  # 用本机 Chrome 在桌面和移动两个视口下检查 site/index.html
npm test       # 风格中立性、原语与风格隔离、同步一致性、物理与几何算法、Chrome 渲染测试
```
