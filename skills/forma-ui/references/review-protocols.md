# Review Protocols and Reviewer Handoff

This guide is for the agent that built the interface. Don't review your own work in the same conversation: authors explain away their own compromises and can't see what a first-time user would miss. Keep three things separate:

- **Evidence** — screenshots and `report.json` from the local scripts.
- **Visual judgment** — a fresh reviewer following [blind-visual-reviewer.md](blind-visual-reviewer.md).
- **Usability probing** — a fresh prober following [ux-risk-prober.md](ux-risk-prober.md).

The reviewer manuals define what is scored and how. This file only covers when to review, what to hand over, and when to stop.

---

## 1. Which review to run

Match the review to the task. Small edits don't need review rounds; important builds shouldn't skip them.

| Review | When | Evidence | Reviewers | Done when |
| :--- | :--- | :--- | :--- | :--- |
| **Explore** | Comparing 2–3 directions before building ([design-direction.md](design-direction.md)) | `inspect_page.mjs` on every candidate (`--thumb` or `desktop,mobile`) + `build_compare.py` → `compare.html` | Optional quick visual review: are the directions genuinely different, and is each legible? | Every candidate renders without errors or overflow; the user picks one |
| **New build** | Any new page or app. One round by default; up to 3 when the work is important, the user asks for high polish, or round 1 leaves significant problems | `inspect_page.mjs <target> --size desktop,mobile --stress-probe --out .forma-ui/<task>/round-N` | Visual reviewer and UX prober, in parallel | No blockers. Multi-round: stop at 3 rounds, or earlier on a plateau or regression, and keep the best version |
| **Before / after** | Existing codebase ([brownfield-renovation.md](brownfield-renovation.md)) or prototype to code ([prototype-to-code.md](prototype-to-code.md)) | Baseline before editing, capture after, stitched desktop + mobile (`--stitch … --label Before --stitch … --label After`) | UI refresh / parity: visual reviewer on the stitched images + both reports. Flow fix: UX prober on the live route + visual reviewer checking for regressions | No logic-safety breaks, no new `report.json` regressions, a clear improvement over the baseline |
| **Read-only audit** | The user wants a critique of an existing URL or repo, no edits | `inspect_page.mjs <url> --size desktop,mobile --full --stress-probe` + `scan_tokens.py` for a local repo | Visual reviewer and UX prober, in parallel | One merged, prioritised report (visual findings, what to remove, UX risks, token drift). No source edits |
| **Component** | One component built or polished ([multipage-and-component-polish.md](multipage-and-component-polish.md)) | Standalone states (`--selector`, `--steps` or `--param`/`--states`, `--stress-probe`) + the component in its real parent at desktop and mobile | Visual reviewer on both captures; UX prober focused on stress copy, hit areas, 390px and keyboard/focus | All seven states hold up; no hit-area, focus or stress failures; the key element reads clearly in context |

---

## 2. What the reviewer gets — and nothing else

Each review uses a **fresh reviewer with no build history**. It receives exactly:

1. The screenshots (absolute paths).
2. `report.json` (absolute path).
3. A goal of 2–4 lines: what the product is, who uses it, the main task, and the intended character.
4. The reviewer manual (`<skill>/references/blind-visual-reviewer.md` or `ux-risk-prober.md`).

Do not pass your rationale, CSS details, trade-offs, previous scores or a list of what you tried. Don't give the UX prober a scripted happy path: a URL, any login or mock-mode note, and a one-line domain label are enough, so it has to work out the goal itself. Confirm the files exist before you hand them over.

Use a new reviewer for every round. You compare the rounds yourself.

### Template A — visual review (new build, component, audit)
```text
Read and follow every rule in <abs-skill-path>/references/blind-visual-reviewer.md.
You have no history with this build.

GOAL (2–4 lines): <product, user, main task, intended character>

FILES:
- Desktop: <abs-path>/desktop.png
- Mobile: <abs-path>/mobile.png
- Other states: <abs-path>/... (omit if none)
- Audit: <abs-path>/report.json

Return only the report format defined in the manual.
```

### Template B — before/after or prototype parity
```text
Read and follow every rule in <abs-skill-path>/references/blind-visual-reviewer.md.
You have no history with this build.

GOAL (2–4 lines): <product and user; UI refresh / flow fix / new feature / parity; what must not change, e.g. "keep nav order and brand teal #0F766E">

FILES:
- Desktop comparison: <abs-path>/compare-desktop.png (left = before/prototype, right = after/production)
- Mobile comparison: <abs-path>/compare-mobile.png (same order)
- Baseline audit: <abs-path>/baseline/report.json
- New audit: <abs-path>/after/report.json

Review the right-hand version as the manual describes, list what improved over the left, and flag any regression, token drift or parity break as blocking.
```

### Template C — UX probe
```text
Read and follow every rule in <abs-skill-path>/references/ux-risk-prober.md.
You have no history with this build.

TARGET: <http://localhost:PORT/... or file://...>
DOMAIN (one line): <e.g. "Invoice approval workspace for finance staff">
ACCESS: <e.g. "No login; local mock mode" — no click instructions>
AUDIT: <abs-path>/report.json (includes --stress-probe results)

Infer the goal first, then run all six probes at 1440×900, 390×844 and keyboard-only.
Return only the report format defined in the manual.
```

---

## 3. Dispatching in Antigravity

Start both reviewers in the same turn with `invoke_subagent` so they run in parallel, in clean conversations. Wait for both before planning fixes.

**Visual reviewer** — a read-only subagent that can view images with `read_file`:

```json
{
  "TypeName": "research",
  "Role": "Blind Visual Reviewer",
  "Prompt": "<Template A or B, filled in, with absolute paths to .forma-ui/<task>/round-N/desktop.png, mobile.png and report.json>"
}
```

**UX prober** — the `browser` subagent, which opens the live page, clicks, resizes and uses the keyboard:

```json
{
  "TypeName": "browser",
  "Role": "UX Risk Prober",
  "Prompt": "<Template C, filled in>. If you cannot read the manual, run these in order: 1) open at 1440x900, state the goal you infer, complete it, reload and check what persists; 2) stress copy and counts (long unbroken word, mixed CJK and English, 0 and 100 items) and look for overflow or clipping; 3) check click targets, row-action bubbling, overlaps; 4) at 390x844 check horizontal scroll, touch targets (44px, 40px minimum), hover-only actions, sticky bars or keyboard covering content; 5) keyboard only: focus ring, modal focus trap, focus return; 6) invalid submit, destructive-action friction or Undo, error recovery. Return findings ranked Blocker / Major / Minor with repro steps and evidence."
}
```

---

## 4. Other hosts and limited environments

Without Antigravity's subagents (Claude Code, Cursor, Codex, OpenCode, headless CLI), fall back as follows. Never invent a visual verdict.

| Host can… | Visual review | UX probing |
| :--- | :--- | :--- |
| **Spawn subagents and see images** (e.g. Claude Code's Task/Agent tool) | Fresh subagent with Template A or B. | Fresh subagent with a browser tool (Playwright/MCP) or `inspect_page.mjs --steps … --stress-probe`, using Template C. |
| **See images, no subagents** | Review the PNGs yourself in a separate critique step, following the manual strictly, and say in your delivery note that the review was not independent. | Script the flows with `inspect_page.mjs --steps` (fill forms, open modals, `Escape`, 390×844, `--stress-probe`) and read `report.json` and the step screenshots. |
| **Text only** | Don't give a visual score or say it "looks great". Run `inspect_page.mjs` if Chrome is available (otherwise `scan_tokens.py` and static checks), report only what `report.json` measures, and say: *"Visual inspection was not performed in this text-only environment — open `<shot paths>` to confirm."* | Report the automated geometry, contrast and stress results, and list which interactions were not verified. |

---

## 5. After the reviews

1. **Merge.** Combine the visual reviewer's blocking defects with the prober's Blocker and Major findings into one ordered list. Fix usability blockers and `report.json` errors or overflow before visual details.
2. **Fix only what's listed.** Leave passing sections alone ([multipage-and-component-polish.md](multipage-and-component-polish.md)).
3. **Remove what the reviewer said to remove** — redundant borders, wrappers, badges, copy — before re-capturing.
4. **Re-capture and decide.** Run `inspect_page.mjs` on the changed views. If another round is warranted, start a fresh reviewer. Stop after 3 rounds, or as soon as a round doesn't clearly improve or makes things worse, and deliver the best verified version.
