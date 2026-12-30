---
name: forma-ui
description: >-
  Style-neutral, platform-neutral UI/UX design craft, interaction mechanics, and
  real-pixel visual verification for AI coding agents. Identifies the target
  platform, routes by task scope and surface type (persuasion pages,
  workspaces/dashboards, existing-codebase renovation, read-only review),
  commits concrete product-derived visual decisions before coding, pairs native
  motion with optional zero-dependency primitives (spring physics, Safe
  Triangle menus, intent controls, style-agnostic materials) separated from
  opt-in style presets, and checks rendered pixels (web in real Chrome).
  风格与平台中立的界面设计与交互工程 Skill：先识别目标平台，再按任务与页面类型路由（说服页、工作台、存量改造、只读评审），写代码前确立基于产品的视觉与状态决策，将零依赖交互与材质原语和可选风格素材完全隔离按需组合，并以真实渲染截图与盲看验收交付（Web 端用真实 Chrome）。
metadata:
  version: "7.0.0"
  compatibility: "Host-neutral SKILL.md (Claude Code, Cursor, Codex, Gemini CLI, Antigravity). Optional: Node 22+ and local Chrome for check_visual.mjs. Zero npm or pip dependencies."
---

# Forma UI

Derive the visual language from the product, reuse interaction code, and check the rendered result on the target platform.

Forma UI has **no default house aesthetic**. Palette, fonts, corner radius, density, and icons come from the product. This file holds the rules for every platform. Read it first, then your platform reference, then only the references your task needs.

---

## 0. Identify the target platform

| Signal in repo or brief | Platform | Read |
| --- | --- | --- |
| HTML/CSS, web framework in `package.json` | Web | [platforms/web.md](references/platforms/web.md), required for every non-small web task |
| Electron / Tauri / Wails; macOS targets (AppKit, SwiftUI `macOS`); WinUI / WPF / WinForms; GTK / libadwaita / Qt; Flutter or RN desktop targets | Desktop app | [platforms/desktop.md](references/platforms/desktop.md), required. Electron, Tauri, and Wails apps also read web.md |
| iOS `*.xcodeproj` (UIKit, SwiftUI iOS); `build.gradle(.kts)` (Compose, Views); `pubspec.yaml`; React Native `app.json`; mini program `project.config.json`; HarmonyOS `module.json5` | Mobile native / cross-platform / mini program | No platform reference. Apply the rules below |

- **Which platform wins.** A platform the user names, then the build target of the app being changed, then generic dependency files. In a monorepo, load only the target app's platform reference.
- **Units.** `px` in this file means CSS px on web, `pt` on Apple platforms, `dp`/`vp` on Android/HarmonyOS, and `rpx ÷ 2` on 750rpx-wide mini programs.
- **Platforms without a reference.** The platform's own guidelines (Apple HIG, Material 3, HarmonyOS design, mini program design guides) are the category baseline in line 3. Use system navigation, controls, gestures, sheets, dynamic type, and system symbols before custom ones. Palette, type voice, imagery, and copy still come from the product.
- **Cross-platform apps.** Navigation, controls, gestures, and system UI follow each host platform. Color, type voice, illustration, and content stay the same everywhere.

---

## 1. Route by scope and page type

| Task | Workflow | Read on demand |
| --- | --- | --- |
| **Small explicit edit** (the user named the element and the exact change) | Edit directly. Skip the 6 lines and the blind review. If layout or style changed, look at the affected area at the target size. "Make it look better" is not a small edit. | None |
| **Persuasion / Brand / Launch / Editorial page** | Commit the 6 lines below. Choose a hero layout and a main visual before writing copy. Build 3–5 proof sections and a closing conversion band, then verify and blind-review. Portfolio and index homepages follow the next row. | [craft-and-direction.md](references/craft-and-direction.md) |
| **Multi-view Content / Catalog / Editorial + Index + Detail** | Open with a compact lead (headline, one line, main visual) so the first index row appears within ~1.5 screens. At most one short positioning strip comes before the index. Offer distinct browse and comparison-list modes, keep filter, view, and scroll state across detail round-trips, and make media viewers uncropped and navigable by keyboard and gesture. In image-led grids, 6–12 items scan within 2–3 wide screens, every card has its own image, a featured item spans its row, and filters use 14–16px type with counts. Each card carries name, type, a one-line summary of what is distinctive, and key facts. Detail leads with image and facts. On wide screens it opens over the list (dialog, drawer, or split pane). On native phones it uses the system push or sheet, and Back returns to the same list state. | [craft-and-direction.md](references/craft-and-direction.md), [surfaces-and-usability.md](references/surfaces-and-usability.md), [mechanisms-and-verify.md](references/mechanisms-and-verify.md) |
| **Shop / Catalog / Product listing** | Products lead the first screen under a 1-line masthead with a compact filter and sort bar. Every item has product art (a real photo or a drawing based on its real attributes). Price is the strongest type in each card. Each card has one add action. Include quick view and a cart drawer with live totals and empty/added states. Take the palette from the goods. | [craft-and-direction.md](references/craft-and-direction.md) §3–4, [surfaces-and-usability.md](references/surfaces-and-usability.md) §2 |
| **Tool / Dashboard / Settings / Forms / Workspace** | Open on real objects and controls: a 1-line header, with the first row or controls fully visible at the target size. No marketing hero or explanatory prose. Cover the key states and forms. Labels carry the meaning, with no helper lines under controls ("Replies in threads you follow", not "Thread replies" plus a description). On desktop, settings pages have a title, section nav rail, content column, and a sticky save/review bar when edits are staged. Every column and row action fits from the target width down to the narrowest supported size. | [surfaces-and-usability.md](references/surfaces-and-usability.md) |
| **Existing codebase (Brownfield)** | Pick one track: **Tidy noise** / **Upgrade layout** / **Rework flow**. Keep brand assets, design tokens, component and icon libraries, routes, and form contracts. Finish with no card inside a card, each block's decision fact (e.g. current plan price) as its headline, the current or selected item emphasized, and every table usable at the narrowest supported size. Report `DESIGN.md` conflicts to the user before changing it. | [surfaces-and-usability.md](references/surfaces-and-usability.md) |
| **Multi-direction comparison** | Compare grayscale wireframes first. Any two directions share at most 1 trait across hero layout, typography, palette, and main visual. | [craft-and-direction.md](references/craft-and-direction.md) |
| **Read-only UI/UX review** | Inspect real screenshots and flows. Report prioritized issues, the 3-second test, and a score without modifying files. | [mechanisms-and-verify.md](references/mechanisms-and-verify.md) |

---

## 2. Commit 6 concrete lines before coding

For any new screen, overhaul, or non-trivial component, write these 6 lines in your plan or reply. Replace vague adjectives ("clean", "premium", "modern") with observable choices. **Style gate.** A new page inherits the product's existing style (name its source in lines 4–5). A new project sets one in lines 4–5 and records it as tokens before the first page. Framework themes, browser defaults, and habitual palettes do not count as a style ([craft-and-direction.md](references/craft-and-direction.md) §3).

1. **User, task, platform and size, brief checklist.** Who uses it, on what platform and device, to do what. List every feature, state, fact, and constraint in the brief and map each to a visible, working element. If users *add*, *filter*, *compare*, *review*, or *cancel* something, that action exists as a control. Preset sample rows do not satisfy "add". Tick the list again before delivery.
2. **One main subject and one primary action.** One of each per screen or state. State how secondary actions step back.
3. **Category baseline and one departure.** Keep the structure users expect, including the platform's conventions. Add one departure if the product gives a reason for it.
4. **Visual idea, main visual, and layout.** Write one sentence for the visual idea and pick the layout before writing copy: full-bleed stage, borderless object blended into the background, live product as hero, full-width typographic masthead, or the workspace itself. Name the **main visual and its source**, in this order: user/repo asset, real photo via `fetch_assets.mjs media`, host image generation, drawing of the actual product or material in code. On persuasion pages it fills at least ~40% of the first screen. Use a 50/50 split of text left and boxed photo right only when the user asks for it.
5. **Palette and type from the product.** Name the font families: at most 2, plus a tabular-figure mono for numbers, codes, and IDs. The platform system face counts as a UI family. An all-mono design is fine when CJK text has an explicit partner font. Sample the palette from the product's material and context: cool white, engineering grey, or obsidian for precision hardware, software, and clinical tools; warm or earthen grounds for food, drink, wood, textiles, hospitality, heritage architecture, and craft (roasted-bean brown, crema, kraft paper, fired clay, old brick, lime plaster); bold color blocks for youth, culture, and events. Let **one brand color fill a large area** (hero, header band, or closing band). Hero and body share one palette family. Do not use stone-beige with terracotta on a product with no warm material, or cold grey on a warm one.
6. **Motion and critical states.** Primary action feedback, where one state transition starts from (an object that persists across states travels between them), first-entry motion if any, and the empty, loading, error with recovery, and success states.

---

## 3. Craft rules for all styles and platforms

- **Show, don't tell.** Outside long-form reading, use inline bars, gauges, scale contrast, state changes, and live output instead of sentences. Put verbs and nouns first. Keep UI copy to one line. Delete any line the user can do without.
- **Main visual and proof (persuasion and commerce).** Show the main visual at real scale. If no photo can be verified, draw the product or material in code with simple geometry and a consistent stroke. Do not use flat tiles holding only a label as imagery. Below the hero, a launch or landing page has **3–5 proof sections**, each built on one visual demonstration (to-scale comparison, scenario, before/after, live demo, spec table). It ends with a **closing conversion band** that repeats price, date, or offer beside the form and shows a concrete confirmation. Commerce cards differ by real attributes (roast tone, origin, material).
- **Hero.** Run hero media full-bleed, or blend the object into the exact canvas color. No padded picture frame, no `FIG. 01` / `PLATE 01` labels. A persuasion hero holds **a headline, at most 1 short lead line, and the primary action**. Specs go in their own section below.
- **Grouping and contrast.** Group with spacing first: less space inside a group than around it, and more above a heading than below. Add a tonal shift or hairline only where spacing is not enough, such as dense tables. When a block reads flat, fix its spacing before adding a label, description, or divider. No nested boxes, repeated status pills, decorative side strips, or tinted status boxes. Queues of `10+` rows use a compact table, plus 1 overview chart when monitoring a fleet. Text-led catalogs of `4–12` items use an **open 2-column hairline grid** directly on the canvas. On light canvases, keep a solid brand-primary or dark header or band, filled controls, and the brand accent on conversion actions and scarcity cues.
- **Small type, `·`, and footers.** No ALL-CAPS English eyebrows or `01 / 02 /` numbers above headings. No `9–11px` labels. Give CJK text in a mono design an explicit CJK partner, or a mono whose Hanzi are exactly 2× the Latin advance (e.g. Sarasa Mono SC). Use `·` in proper names (`列夫·托尔斯泰`) and for one run of 2–3 secondary facts of the same kind (byline, source and time). Use aligned columns for anything longer, mixed, or repeated per row. **Omit the footer** on workspaces, consoles, single-flow apps, and pages without real cross-page navigation or required legal links.
- **The decision fact leads.** In every block, the fact the user decides on (price, temperature, plan cost, slot time, deviation) is the largest or strongest type. Mark the current or selected item with fill or border.
- **Nothing clipped.** At the target size, every table column, row action, and button label is fully visible. Drop or merge secondary columns, move row actions into the detail pane, or narrow side panels. At the narrowest supported size, tables become stacked label/value rows or a horizontal scroller with a sticky first column and a visible cue, side panels stack below, and navigation collapses.
- **Readability and fold.** At 100% size, reading body is 15–18px, UI 14–16px, and dense tools 13–14px. Body line-height is 1.5–1.75, multiline CJK titles 1.2–1.35. No CJK last line of 1–2 characters, no split 2-character CJK words, no split number and unit. Balance headings and break CJK display headlines at phrase boundaries, so the last line is at least ⅓ of the longest. On wide single-screen views, remove small vertical spills and keep headings and primary actions whole above the fold. On phones, let the page scroll with `3–4+` complete rows above the fold.
- **Realistic data.** Use uneven, domain-authentic names, long and short titles side by side, realistic counts (`1,238`, `+1.83%`), varied timestamps, and concrete action verbs.
- **Icons and media.** For UI icons, use the repo's icon package, then system symbols or open-source icons via `<skill>/scripts/fetch_assets.mjs icons`, or typographic marks (`→ ↗ ×`). **Never** hand-draw multi-path icons. For photos and textures, use repo assets, host image generation (one shared material, geometry, and lighting description across shots), or `<skill>/scripts/fetch_assets.mjs media` (`--sheet` makes a contact sheet). Do not guess URLs or use placeholder-image services. Check that every image renders.
- **Small graphics.** First ask whether the slot needs one. Feature rows, stat tiles, and section heads rarely do. Draw information (status, quantity, trend, swatch, plan) in plain geometry from real values. For an empty state, onboarding, 404, or editorial card (≥ ~96px), use repo illustrations or host image generation, then code under the drawing rules in [craft-and-direction.md](references/craft-and-direction.md) §3. Never draw hands, faces, animals, plants, mascots, or blobs freehand.
- **Multi-step flows and confirmation.** On mobile, a flow with 3+ dependent choices runs as steps: one decision group per screen, Back keeps earlier choices, and completed steps collapse to one line. A sticky bar shows the running summary and names the next step, and reserves its own height. Availability has a legend (available / full / selected), and full options are labelled (`约满`, `Sold out`). Mark required fields and show format cues on the label line. Option grids leave no single orphan cell. Success is a receipt: confirmation heading, reference number, what, when, where, who, and next steps (arrival notes, add to calendar, change or cancel).
- **Consistent controls.** Buttons, inputs, tabs, badges, and drawers share one logic for radii, elevation, focus rings, active feedback, and keyboard/touch access. Submit stays enabled while editing, and clicking it validates every field and shows errors inline. Use `disabled` only during submission or when permission or stock rules the action out. Touch targets meet the platform minimum (web ≥ 36px, iOS 44pt, Android 48dp).
- **Subtract at the end.** Remove filler copy, duplicate metrics, eyebrow pills, nested boxes, and decorative borders. Keep every section that proves a claim or completes the task.

---

## 4. Motion and interaction

Use the **platform's native animation system** with easing that fits the product's tone. Exits run 30–40% faster than entrances. Animate position, scale, opacity, and clip, not the layout size of panels with content. Keep springs for drag and flick with velocity handoff, sliding active indicators, and tactile widgets. On native, use the system springs (SwiftUI `.spring`, Compose `spring()`, Flutter `SpringDescription`). Web defaults, optional interaction and material files in [assets/primitives/](assets/primitives/), and opt-in token presets in [assets/styles/](assets/styles/) are documented in [platforms/web.md](references/platforms/web.md) §4.

**Shared-element transitions.** When one object persists across two states (card to detail, thumbnail to lightbox, chip to expanded field), move that object between them. Name only the moving element, clip it instead of stretching it, and return to the restored list. Web uses View Transitions. Native uses `matchedGeometryEffect`, Compose `SharedTransitionLayout`, or Flutter `Hero`. Code and when to skip it: [mechanisms-and-verify.md](references/mechanisms-and-verify.md) §1.

---

## 5. Verify rendered pixels

Render the product on its **target platform at its target sizes**. Web runs `check_visual.mjs` in real Chrome ([platforms/web.md](references/platforms/web.md) §5). Native platforms use simulator or emulator screenshots.

1. **Clear defects and advisories.** Runtime errors, broken images, overflow, occluded or overlapping controls, webfont load failures, unreadable contrast, and every advisory the checker reports. On multi-view apps, step through every view mode, filter, detail overlay, lightbox, and back-navigation.
2. **Inspect the PNGs at 100% and at 480px.** Tick the brief checklist from line 1. Pass the **3-second test** (main subject and primary action are clear). Check text wrapping, that graphics match their numbers, spacing, and reachability on narrow screens.
3. **Blind review (new screens and overhauls).** If the host supports isolated subagents, give a fresh reviewer the screenshots, the original brief, and the path to `<skill>/references/mechanisms-and-verify.md` §4. Do not give it code or your reasoning. Tell it to follow only that checklist and not to load other UI skills or read source files.
4. **Report.** What changed, the style source (inherited or set), which platforms, sizes, and states you verified, the review findings you fixed, and what you did not verify.

---

## 6. References

- [references/platforms/web.md](references/platforms/web.md): viewports, CSS type and wrapping, media delivery, motion, `check_visual.mjs`.
- [references/platforms/desktop.md](references/platforms/desktop.md): window chrome per OS, panes and state restore, keyboard and menus, density, settings, dialogs, verification.
- [references/craft-and-direction.md](references/craft-and-direction.md): hero layouts, tone, color, type, icons, small graphics, photography, comparing directions.
- [references/surfaces-and-usability.md](references/surfaces-and-usability.md): workspaces and dashboards, forms and UI states, settings and control copy, existing codebases, `DESIGN.md` conflicts.
- [references/mechanisms-and-verify.md](references/mechanisms-and-verify.md): motion rules, shared-element transitions, primitives, full `check_visual.mjs` reference, blind review.
