# Forma UI — Routing

For UI design, interface polish, or front-end interaction work, read `skills/forma-ui/SKILL.md`.

- **Style-neutral by default**: derive palette, typography, spacing density, corner radii, and icon voice from the product or existing codebase — never impose a fixed house aesthetic.
- **Route by task size & surface**: execute explicit small edits directly; follow the 6-line pre-code commitment for new screens, workspaces, or overhauls; preserve brand tokens, component libraries, routes, and form contracts on existing codebases.
- **Mechanics on demand**: use native CSS transitions first; copy zero-dependency primitives from `skills/forma-ui/primitives/` (`physics.js`, `motion.css`, `safe-triangle.js`, `intent.js`) only when an interaction actually requires them.
- **Verify real pixels**: check non-trivial changes in real Chrome with `skills/forma-ui/scripts/check_visual.mjs` and inspect the rendered screenshots before delivering.
- Skip entirely for backend/API work, non-visual refactors, or explicit single-line text/color edits.
