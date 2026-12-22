# Forma UI routing

For UI design, interface polish, or front-end interaction work, read `skills/forma-ui/SKILL.md`, plus `skills/forma-ui/references/platforms/web.md` for web and `platforms/desktop.md` for desktop apps (Electron/Tauri read both).

- **Style comes from the product.** Derive palette, typography, density, corner radii, and icons from it. A new page inherits the existing product style. A new project sets its own before the first page.
- **Route by task.** Do small explicit edits directly. Write the 6 lines before coding new screens, workspaces, or overhauls. On existing codebases, keep brand tokens, component libraries, routes, and form contracts.
- **Platform first.** Identify the target platform before routing. Native platforms keep their own navigation, controls, and system symbols.
- **Native motion first.** On web, copy a file from `skills/forma-ui/primitives/` (`physics.js`, `motion.css`, `safe-triangle.js`, `intent.js`) only when an interaction needs it.
- **Check rendered pixels.** Check non-trivial changes on the target platform. On web, run `skills/forma-ui/scripts/check_visual.mjs` and look at the screenshots.
- Skip this skill for backend/API work, non-visual refactors, and single-line text or color edits.
