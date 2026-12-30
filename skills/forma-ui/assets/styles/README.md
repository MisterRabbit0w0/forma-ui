# Style presets (`assets/styles/`)

Optional visual token presets. None of these is a default house aesthetic.

Read the **Style gate** in [craft-and-direction.md](../../references/craft-and-direction.md) before picking one. Existing products inherit their own tokens. New projects derive their palette and type from the product, or opt into one of these files only when its mood matches the brief or the user asks for it.

## Files

| File | Attribute | Product fit |
| --- | --- | --- |
| `paper.css` | `data-style="paper"` | Long-form reading, journals, quiet knowledge tools (light and dark) |
| `prussian.css` + [prussian.md](prussian.md) | `data-style="prussian"` | Editorial watercolor specimen and Swiss poster (Prussian blue ramp, Raleway 300 / DM Sans / Fragment Mono, light and dark) |
| `brick.css` | `data-style="brick"` | Ticket drops, poster launches, high-energy print promos |
| `night.css` | `data-style="night"` | Trading monitors, telemetry consoles, dense dark archives |
| `cobalt.css` | `data-style="cobalt"` | Playful courses, creative camps, energetic youth apps |

## Separation contract

A style file owns only visual identity:
- Palette tokens (`--bg`, `--surface`, `--pop`, `--ink`, `--mute`, `--line`, `--hover`, `--accent`, `--on-accent`, `--accent-ink`)
- Control polarity tokens (`--seg-bg`, `--seg-ink`, `--seg-on`, `--lens`)
- Radii, edges, and elevation (`--r-sm`, `--r-md`, `--r-lg`, `--edge`, `--lift`, `--lens-shadow`, `--pop-shadow`)
- Type stacks and weights (`--f-display`, `--f-body`, `--f-text`, `--f-mono`, `--w-display`, `--w-brand`, `--ls-display`, `--ls-label`)
- Optional canvas pattern (`background-image` / `background-size`) and tuning variables for material primitives (`--f-glass-*`, `--f-flute-*`, `--f-grain-*`)

A style file contains zero layout rules (`display`, `position`, `grid`, `flex`, sizing, spacing) and zero motion or interaction logic.

## Usage

Attach `data-style` to `<html>` for a whole page, or to a container when comparing styles side by side:

```html
<link rel="stylesheet" href="./assets/primitives/motion.css" />
<link rel="stylesheet" href="./assets/primitives/glass.css" />
<link rel="stylesheet" href="./assets/styles/prussian.css" />

<html data-style="prussian" data-theme="light">
  <div class="card f-glass">...</div>
</html>
```

Any primitive in [../primitives/](../primitives/) works with any style here, or with a project's own tokens. For hand-inked dividers and watercolor bars paired with `prussian.css`, see [prussian.md](prussian.md) and [../primitives/ink-wash.js](../primitives/ink-wash.js).
