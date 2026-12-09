<p align="left">
  <img src="assets/logo.svg" alt="Forma UI" width="44" height="44" />
</p>

# Forma UI

**风格中立的 AI Agent 前端设计与交互工程 Skill：普遍化设计判断 + 零依赖交互机制原语 + 真实 Chrome 视觉验收。**

[English](README.md) · 简体中文 · MIT · v6.0.0

Forma UI **不预设任何固定审美风格**——不强制绑定色板、字体组合、圆角尺寸、信息密度或图标库。它由轻量的渐进披露设计判断协议（1 份入口 + 3 份按需参考，总计约 300 行）、4 个风格中立的零依赖交互机制原语，以及真实 Chrome 渲染验收脚本组成。

---

## 安装

```bash
# 通用 Agent Skill（Claude Code / Cursor / Codex / Gemini CLI 等）
npx skills add MisterRabbit0w0/forma-ui

# Antigravity 插件
git clone https://github.com/MisterRabbit0w0/forma-ui.git ~/.gemini/config/plugins/forma-ui
```

---

## 工作方式

1. **先按任务规模与页面类型路由**（[`SKILL.md`](skills/forma-ui/SKILL.md)）：
   - **明确小改动**：直接修改，不走方向仪式与盲审。
   - **说服 / 品牌 / 发布 / 编辑页**：写文案前先定非默认首屏骨架，按产品推导调性、色彩、字体与图标语言（[`craft-and-direction.md`](skills/forma-ui/references/craft-and-direction.md)）。
   - **工具 / 后台 / 设置页 / 工作台**：首屏直出业务对象与核心操作，覆盖表单、空态、报错恢复、弹窗无障碍闭环与“标签即说明”精简控件文案（[`surfaces-and-usability.md`](skills/forma-ui/references/surfaces-and-usability.md)）。
   - **存量项目改造**：明确单轨（清噪 / 改布局 / 缩步骤），严守既有品牌变量、组件与图标库、路由和表单契约；发现 `DESIGN.md` 冲突先呈现再改。
2. **动手前先写 6 行具体决策**：用户与主视口、唯一主角与主动作、品类基线与有据偏离、五轴调性（安静↔喧闹、粗粝↔精致、疏↔密、轻↔重、活泼↔庄重）、产品派生视觉系统、动效手感与关键状态。
3. **默认原生 CSS 动效，机制原语严格按需引入**（[`mechanisms-and-verify.md`](skills/forma-ui/references/mechanisms-and-verify.md)）。
4. **真实 Chrome 看图与独立盲审**：按产品实际目标视口实测（支持任意 `--size WxH` 及 `desktop`/`tablet`/`mobile` 别名）与关键交互态，过 3 秒测试、480px 缩略图与“换产品名”检验，最后以 Show, Not Tell 与逐行删字自检收口。

---

## 内置风格中立工程原语（按需选用，零依赖）

| 文件 | 能力 |
| --- | --- |
| [`primitives/physics.js`](skills/forma-ui/primitives/physics.js) | 帧率无关二阶解析弹簧（`stepSpring`，`crisp` / `balanced` / `bouncy`）、滑动选中指示器（`attachTactileLens`）、速度接力拖拽（`attachDragSpring`） |
| [`primitives/motion.css`](skills/forma-ui/primitives/motion.css) | CSS `linear()` 弹簧曲线、键盘与触屏无障碍的 `.f-intent-zone` 次级操作显隐、点击原点 View Transition 过渡、克制的 `prefers-reduced-motion` |
| [`primitives/safe-triangle.js`](skills/forma-ui/primitives/safe-triangle.js) | 桌面悬浮多级菜单：开启延时（`110ms`）+ 关闭延时（`220ms`）+ 对角线安全三角区算法 |
| [`primitives/intent.js`](skills/forma-ui/primitives/intent.js) | 滚动临近意图区（`initIntentZones`）+ 点击坐标圆形扩散主题切换辅助（`createThemeController`） |
| [`scripts/check_visual.mjs`](skills/forma-ui/scripts/check_visual.mjs) | 本机 Chrome 任意目标视口（`--size WxH` 与 `desktop`/`tablet`/`mobile`）渲染抓取、多 `--steps`（`click`/`hover`/`fill`/`key`/`scroll`/`wait`）交互态验收与真实视觉缺陷检查 |

> **关于交互实验室（`site/`）**：[`site/`](site/) 是部署于 GitHub Pages 的独立机制体验站，仅同步并运行 `site/primitives/` 下的 4 个风格中立原语；展示站自身视觉样式（[`site/lab-theme.css`](site/lab-theme.css)、[`site/lab-icons.js`](site/lab-icons.js)）已与 Agent Skill 彻底解耦，不会被 `npx skills add` 打包或强加给用户项目。

---

## 本地开发与校验

```bash
npm run sync   # 同步 4 个风格中立工程原语 -> site/primitives/
npm run check  # 本机 Chrome 双视口验收 site/index.html
npm test       # 运行反固化断言、同步一致性、物理/几何算法与 Chrome 渲染测试
```
