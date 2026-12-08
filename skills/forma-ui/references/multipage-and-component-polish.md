# Multi-Page Rollout, Revision Rounds and Single-Component Polish

Consistency tends to break in two places: when one good screen is spread across six routes (chrome and spacing drift), and across revision rounds (fixing B quietly undoes A). This file covers both, plus how to polish one component properly.

---

## 1. Rolling out multiple pages

### Lock the shared layer first, in one pass
Before building pages 2..N:
1. **Tokens and `DESIGN.md`:** colours, type scale, spacing, radii, z-index layers and density tier, decided once ([design-system-governance.md](design-system-governance.md)).
2. **Shell and navigation:** header height, nav rail width, active-route indicator, workspace switcher, mobile drawer and page-header layout are identical on every route. Nothing jumps when switching tabs.
3. **Core components:** `Button`, `Input`, `Select`, `Badge`, `DataTable`, `Dialog`, `Drawer`, `EmptyState`, `Toast` are built and checked first, so every route uses the same parts.

### Vary the layout, not the identity
Consistent doesn't mean every route uses one template. Keep identity fixed and let layout follow each page's job.

| Layer | Across routes | Examples |
| :--- | :--- | :--- |
| **Identity** | Identical everywhere | Palette, fonts, weights, radius, border weight, focus ring, shell, button styles |
| **Layout** | Fits the page's job | Dashboard: compact table + metric strip. Detail: master–detail or two-column reading with a metadata rail. Settings: narrow single-column form (~680px). Billing: plan comparison + invoice list. Auth/onboarding: centred card without the app rail. |

### Parallel workers
When routes are split across parallel agents:
- **Each worker owns its route files** (`src/pages/billing/*`, `src/pages/team/*`) and nothing else.
- **Nobody edits shared files in parallel:** `globals.css`, `tokens.css`, `tailwind.config.*`, `DESIGN.md`, `src/components/ui/*`. A worker that needs a new token or component asks the coordinator instead.
- **Check all routes together at the end:**

```bash
node <skill>/scripts/inspect_page.mjs \
  http://localhost:3000/orders \
  http://localhost:3000/customers \
  http://localhost:3000/settings \
  --size desktop,mobile \
  --out .forma-ui/<task>/rollout-sweep
```

With two or more targets, `inspect_page.mjs` also writes a side-by-side `sheet.png`, which makes header shifts, font mismatches and card-style drift easy to spot.

---

## 2. Revision rounds

Vague revisions ("make it pop", "tweak spacing everywhere") damage what already works and go round in circles. Keep each round scoped and keep the previous version.

### Each round
1. **Save the current version.** Before round N, keep the previous screenshots (e.g. `.forma-ui/<task>/round-1/`), its review result ([blind-visual-reviewer.md](blind-visual-reviewer.md)) and the key `report.json` findings.
2. **List 3–5 specific defects.** Name the element and the fix: "`.pricing-card`: remove the inner bordered box; `.hero-cta`: raise contrast from 3.4:1 to ≥ 4.5:1; 390px: fix horizontal overflow in `.tab-bar`". No global rewrites when only local problems remain.
3. **Touch only those.** Don't restyle sections that already work "while you're in the file".
4. **Re-capture what changed** (`--selector` or the affected URLs) and compare with the saved version:

| Result | Action |
| :--- | :--- |
| **Clearly better, nothing new broken** | This becomes the best version. Continue only if it still misses the goal and you've done fewer than 3 rounds. |
| **About the same, or going back and forth** | Stop. Ship the best version so far. |
| **Worse, or a new blocker** | Revert to the best version, isolate the one failing defect, fix just that. |

At most 3 rounds in total. See [review-protocols.md](review-protocols.md).

---

## 3. Polishing one component

When the job is one component — a command palette, pricing selector, audio player, date-range picker, chart tooltip — work at the level of edges, states and content extremes.

### Step 1 — Choose the one thing that should stand out
- Date-range picker: the selected range and its two endpoints. Month headers, weekday labels and inactive dates recede.
- Command palette: the highlighted row and its shortcut keys. Group labels and icons stay quiet.
- Derive hover tints and highlight borders from that element's colour. Don't add a second accent.

### Step 2 — Work through seven states

| State | Standard |
| :--- | :--- |
| **Rest** | Clear edge (1px border or a tonal step); icons and text visually centred, allowing for cap height. |
| **Hover** | Quick, restrained change (100–150ms, transform/opacity/colour); no layout shift (changing `border-width` must not change size). |
| **Pressed** | Feedback within ~100ms: a slight tonal change or a scale of about 0.985–0.99, respecting `prefers-reduced-motion`. |
| **Focus-visible** | `2px solid var(--accent)`, 2px offset, not clipped by an `overflow: hidden` parent. |
| **Selected / checked / current** | Obvious without relying on colour alone: add weight, a check, or a solid indicator. |
| **Loading** | Spinner or shimmer that keeps the exact size (`aria-busy="true"`); ignores repeat clicks. |
| **Extreme content** | Long unbroken strings, mixed CJK and English, zero values, large figures (`$1,248,990.00`), multi-line wrapping — no clipped icons or broken corners. |

### Step 3 — Check it alone and in place
A component that looks good centred on a blank page often breaks in a narrow sidebar or a mobile sheet. Check both:
1. **Alone:** show all seven states (side by side, or via `--steps`, or `--param` + `--states`) at desktop and mobile with the stress probe:
   ```bash
   node <skill>/scripts/inspect_page.mjs http://localhost:3000/component-preview \
     --selector "[data-component='date-picker']" \
     --size desktop,mobile \
     --stress-probe \
     --out .forma-ui/<task>/component-solo
   ```
2. **In place:** mount it in its real parent (a dense table toolbar, a 390px drawer, next to sibling buttons) and check baseline alignment, stacking, backdrop collisions and visual weight next to neighbours.
3. **Review:** use the component review in [review-protocols.md](review-protocols.md).
