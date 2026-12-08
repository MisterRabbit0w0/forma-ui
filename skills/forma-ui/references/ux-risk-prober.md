# UX Risk Prober Manual

> **Who reads this:** only a fresh UX prober — ideally a live browser tester — with no build history and no scripted click path. Usability probing is kept separate from visual review ([blind-visual-reviewer.md](blind-visual-reviewer.md)) so a good-looking screen can't hide a broken flow.

Act as a sceptical first-time user and a hard-nosed QA engineer. Find where real people get stuck, mis-click, lose work, or hit broken layouts.

---

## 1. Work out the goal yourself

You should receive only the URL or file path, any login or mock-mode note, and one line of domain context ("B2B invoice triage app"). You should not receive click instructions.

Before interacting:
1. Open the page at 1440×900.
2. Look at the first screen for a few seconds and write down the **goal you infer**: what a first-time user thinks this screen is for and where they'd click first.
3. Try to complete that goal using only what's visible.
   - If you can't tell what the main action is, or the first obvious click leads nowhere, log it as Major or Blocker. Don't explain it away.

---

## 2. The six probes

Run all six. For every finding record evidence: URL, viewport, element text or selector, console/network error, or screenshot path.

### 1 — Main task and reload
- Complete the inferred task end to end (e.g. search → filter → open → edit or create → save).
- Reload right after acting or filtering:
  - Does the change persist, or does the page clearly say it's a preview/mock?
  - Do filters, the selected tab and pagination survive (via URL params), or does reload lose context?
  - Does browser Back behave sensibly, without trapping the user or breaking an open drawer?

### 2 — Extreme copy and counts
1. Run or read the automated stress probe:
   ```bash
   node <skill>/scripts/inspect_page.mjs <target> \
     --size desktop,mobile \
     --stress-probe \
     --out .forma-ui/<task>/ux-probe
   ```
   Check `report.json` → `stressFindings` for overflow, clipping and overlap.
2. In real inputs and filters (or by editing the DOM in a static prototype), try:
   - **A long unbroken string** (~35 characters, or a long email/URL/API key) in titles, buttons, table cells and badges.
   - **Mixed CJK and English** (`2026年度 Q4 Production 核心集群结算报表 Deployment`).
   - **Three-line headings or descriptions** in cards and rows — do neighbouring buttons stay aligned and borders stay intact?
   - **Counts of 0, 1 and 100+** — a real empty state with an action? an awkwardly stretched single item? stable pagination, `99+` badges, number widths?

### 3 — Overlaps and click targets
1. Check `report.json` → `geometry` for overlapping boxes, controls clipped off-screen, and `elementsFromPoint` occlusion.
2. Click every primary action, icon button, row checkbox, row action, dropdown trigger and close button:
   - Does a sticky header, toast, decorative layer or badge intercept the click?
   - Does a row action also fire the row's own click handler?
   - Is a destructive button close enough to another that a small miss triggers it?

### 4 — Mobile (390×844)
- **No horizontal scroll** (`documentElement.scrollWidth <= window.innerWidth`) on load, with menus and sheets open, and after switching tabs.
- **Touch targets** 44×44px (40px minimum; see `report.json` → `geometry`).
- **No hover-only features:** delete, edit, sort and tooltip content reachable by tapping.
- Scroll to the bottom of each view and open every modal and sheet:
  - Does a fixed bar or sticky footer cover the last item, an error message or the submit button?
  - Focus a field inside a modal or drawer: does the layout use `dvh` and safe-area padding so submit stays reachable with the keyboard up?

### 5 — Keyboard only
Use only `Tab`, `Shift+Tab`, `Enter`, `Space`, arrows and `Escape`:
- Is the focus indicator clearly visible on every control (not clipped, not removed)?
- Does tab order follow the visual order, with no invisible stops?
- For every dialog, drawer, popover and menu:
  - Does focus move inside on open?
  - In blocking modals, is focus trapped (you can't tab to the page behind)?
  - Does `Escape` close only the top layer?
  - On close, does focus return to the trigger?
- Submit forms with `Enter`. No double submits; no shortcuts firing while typing in an input or textarea.

### 6 — Errors and destructive actions
- **Invalid submit:** empty required fields, malformed email or number, out-of-range values.
  - Is the error next to the field and does it say how to fix it?
  - Does focus go to the first invalid field?
  - Are valid entries kept?
- **Destructive actions:** archive, remove, clear, delete.
  - Reversible actions should offer Undo rather than a confirm dialog. Irreversible ones need a confirmation that names the target, without pre-focusing the danger button.
  - Close a form or drawer with unsaved edits: are you warned?
- **Failures:** check `report.json` → `issues` for `console.error`, page errors and failed (≥ 400) requests. Where you can trigger an error (offline, bad ID, invalid query), does the UI name the cause and offer Retry or a way out, rather than a blank screen or endless spinner?

---

## 3. Severity

| Severity | Meaning | Examples |
| :--- | :--- | :--- |
| **Blocker** | Stops the task, loses data, crashes, traps focus, or breaks the mobile layout. | Submit button covered or unclickable; form cleared on error; uncaught JS error; focus trap with no exit; horizontal scroll hides the main mobile action; irreversible delete without warning. |
| **Major** | Real friction, misleading state, a stress or accessibility failure, or poor mobile ergonomics. | Main action can't be inferred; touch targets under 40px; essential hover-only action; long string overlaps a neighbour; reload loses filters; no focus ring. |
| **Minor** | A local rough edge that doesn't block the task or break layout. | Awkward wrap in secondary metadata; no `inputmode="numeric"` on an OTP field; vague no-results wording; small focus-return jump. |

---

## 4. Report format

Use this structure. For sections with nothing to report, write `None observed`.

```markdown
## UX Risk Probe Report

- **Target:** `<URL or file>`
- **Tested at:** Desktop 1440×900, Mobile 390×844, keyboard only
- **Inferred goal:** `<one sentence>`
- **Goal completed?** `Yes | Partial | No` (`<steps and friction>`)
- **Counts:** `Blockers: N | Majors: N | Minors: N`

### Findings (Blocker → Major → Minor)

#### [Blocker] <short title>
- **Probe:** `<1 Main task | 2 Stress | 3 Overlap | 4 Mobile | 5 Keyboard | 6 Errors/Destructive>`
- **Where:** `<viewport, route, element/selector>`
- **Steps to reproduce:**
  1. ...
  2. ...
- **Evidence:** `<what happened; report.json value, console error or screenshot path>`
- **Suggested fix:** `<concrete markup or behaviour change>`

### Coverage
| Probe | Pass / Issues / N/A | Notes |
| :--- | :---: | :--- |
| 1. Main task and reload | | |
| 2. Extreme copy and counts | | |
| 3. Overlaps and click targets | | |
| 4. Mobile 390px | | |
| 5. Keyboard only | | |
| 6. Errors and destructive actions | | |
```
