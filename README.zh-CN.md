<p align="left">
  <img src="assets/logo.svg" alt="Forma UI" width="44" height="44" />
</p>

# Forma UI

**集 AI Agent Skill 与交互式 Lab 于一体的可复用前端设计原语库。**

[English](README.md) · 简体中文 · MIT · v5.0.0

所有原语均按 **OR（按需组合）** 设计，不为凑齐规则而强行堆叠。[`skills/forma-ui/primitives/`](skills/forma-ui/primitives/) 中同一套零依赖代码原语，同时驱动 `npx skills add` 安装的 Agent Skill 与 [`site/`](site/) 下的 GitHub Pages 交互实验室。

---

## 安装

```bash
# 通用 Agent Skill（Claude Code / Cursor / Codex / Gemini CLI 等）
npx skills add MisterRabbit0w0/forma-ui

# Antigravity 插件
git clone https://github.com/MisterRabbit0w0/forma-ui.git ~/.gemini/config/plugins/forma-ui
```

---

## 核心原语清单（均取 OR 按需组合）

| 原语 | 文件 | 可选分支（OR） |
| --- | --- | --- |
| 色彩、栅格与字体 | [`tokens.css`](skills/forma-ui/primitives/tokens.css) | 90/10 苹果中性色（`#181818` / `#6A6A6A`）**∨** OKLCH 暖纸/黑曜夜色 · 单一 OKLCH `--accent-h` · Geist **∨** Maple Mono CN · 严格 `4px` 栅格 · `8–40px` 分级圆角 |
| 表面材质 | [`surface.css`](skills/forma-ui/primitives/surface.css) | 哑光纯面（Matte）**∨** Liquid Glass（顶部高光唇、底部强调色焦散、内描边、双层阴影、折射模糊与指针微光；参考 [Liquid Glass](https://liquidglass.onemorethink.dev/docs)） |
| 弹簧曲线 | [`motion.css`](skills/forma-ui/primitives/motion.css) | CSS `linear()` 二阶弹簧采样：`crisp`（`ζ=0.88`）**∨** `spica`（`ζ=0.62`）**∨** `jelly`（`ζ=0.44`）· 按意图显隐基础类 · 克制减弱动效 |
| 运行时物理 | [`physics.js`](skills/forma-ui/primitives/physics.js) | 帧率无关解析弹簧 `stepSpring`、滑动触觉透镜 `attachTactileLens`、带初速度拖拽 `attachDragSpring`、指针高光 |
| 桌面多级菜单 | [`safe-triangle.js`](skills/forma-ui/primitives/safe-triangle.js) | 同时实现开启延时（`110ms`）+ 关闭延时（`220ms`）+ 几何安全三角区（Safe Triangle） |
| 意图显隐与主题 | [`intent.js`](skills/forma-ui/primitives/intent.js) | 悬停/聚焦/滚动临近显隐次要控件 + 点击坐标圆形扩散 View Transition 主题切换 |
| 图标规范 | [`icons.js`](skills/forma-ui/primitives/icons.js) | [Reicon](https://reicon.dev/docs) 规格：`18px` 本体、`1.5px` 线宽、居中于 `24×24` 透明外框 |
| 真实渲染验收 | [`check_visual.mjs`](skills/forma-ui/scripts/check_visual.mjs) | 本机 Chrome `1440×900` & `390×844` 截图，只报影响真实视觉的缺陷（报错、断图、横向溢出、遮挡重叠、严重低对比度），零无意义压力测试噪音 |

---

## 本地开发与校验

```bash
npm run sync   # 同步 skills/forma-ui/primitives/ -> site/primitives/
npm run check  # 本机 Chrome 双视口渲染验收 site/index.html
npm test       # 运行同步一致性、几何算法与真实渲染测试
```

## 参考与致谢

- [Liquid Glass](https://liquidglass.onemorethink.dev/docs) — 光学玻璃交互语言参考
- [Reicon](https://reicon.dev/docs) — `18px / 1.5px` 图标规范
- [Spica](https://misterrabbit0w0.github.io) — OKLCH 暖纸/黑曜色阶与 `ω/ζ` 弹簧物理文法
