# Forma UI — Routing

For UI design, interface polish, or front-end interaction work, read `skills/forma-ui/SKILL.md` (platform-neutral core), plus `skills/forma-ui/references/platforms/web.md` for web work and `platforms/desktop.md` for desktop apps (Electron/Tauri read both).

- **Style-neutral, never default**: derive palette, typography, spacing density, corner radii, and icon voice from the product — a new page inherits the existing product style, a new project sets its own before the first page; never ship a framework/browser default look or impose a fixed house aesthetic.
- **Route by task size & surface**: execute explicit small edits directly; follow the 6-line pre-code commitment for new screens, workspaces, or overhauls; preserve brand tokens, component libraries, routes, and form contracts on existing codebases.
- **Platform first**: identify the target platform (web, desktop, iOS, Android, cross-platform, mini program) before routing; native platforms keep their own navigation, controls, and system symbols as the baseline.
- **Mechanics on demand**: use native CSS transitions (or the platform's native animation system) first; on web copy zero-dependency primitives from `skills/forma-ui/primitives/` (`physics.js`, `motion.css`, `safe-triangle.js`, `intent.js`) only when an interaction actually requires them.
- **Verify real pixels**: check non-trivial changes on the target platform — web in real Chrome with `skills/forma-ui/scripts/check_visual.mjs` and inspect the rendered screenshots before delivering.
- Skip entirely for backend/API work, non-visual refactors, or explicit single-line text/color edits.
