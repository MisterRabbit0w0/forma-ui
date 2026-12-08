# Review Protocols & Subagent Dispatch Guide

This guide is for the **main builder/orchestrator agent**. Never review your own interface in the same conversation context—authors rationalize their own layout compromises and overlook blind-user confusion. Always separate **evidence capture** (local scripts), **visual judgment** (isolated Blind Visual Reviewer), and **functional stress probing** (isolated UX Risk Prober).

---

## 1. The 5 Review Modes (Decision Matrix)

Select the exact mode matching the user's task scope. Do not run heavyweight 3-round polish loops on trivial edits, and do not skip isolated verification on flagship builds.

| Mode | When to Use | Required Evidence Capture | Reviewers Dispatched | Pass Bar & Stop Rule |
| :--- | :--- | :--- | :--- | :--- |
| **1. Explore (Multi-Direction)** | Comparing 2–3 distinct design directions before full build ([design-direction.md](design-direction.md)) | `inspect_page.mjs` on all candidates (`--thumb` or `desktop,mobile`) + `build_compare.py` workbench (`compare.html`) | **Optional** quick Blind Visual Reviewer pass checking **4-Axis Divergence** (`<= 1` shared axis) + baseline legibility across candidates | Every candidate passes zero-error/zero-overflow check and genuinely diverges on >= 3 of 4 axes; user picks winner |
| **2. New-Build: 1-Round vs. Multi-Round 9/10** | **1-Round (Default):** Standard 0->1 pages/apps.<br>**Multi-Round 9/10:** Flagship launches, user asks for "studio-grade / 9/10 polish", or Round 1 scores `< 8.5`. | `inspect_page.mjs <target> --size desktop,mobile --stress-probe --out .forma-ui/round-N` | **Both in parallel:**<br>1. Blind Visual Reviewer ([blind-visual-reviewer.md](blind-visual-reviewer.md))<br>2. UX Risk Prober ([ux-risk-prober.md](ux-risk-prober.md)) | **1-Round:** Zero Blockers + apply targeted fixes + delta re-capture.<br>**Multi-Round:** Up to **3 rounds** targeting `>= 9.0/10` + zero UX Blockers; **Anti-Drift Stop Rule** stops on plateau (`< +0.3`) or regression and restores Best Snapshot. |
| **3. Brownfield Before/After** | Existing-codebase renovation ([brownfield-renovation.md](brownfield-renovation.md)) or Prototype-to-Code ([prototype-to-code.md](prototype-to-code.md)) | Capture `.forma-ui/baseline` before edits, `.forma-ui/after` post-edit, and stitch desktop + mobile via `inspect_page.mjs --stitch ... --label Before --stitch ... --label After` | **Track A / Proto-to-Code:** Blind Visual Reviewer on stitched Before/After PNGs + `report.json` delta.<br>**Track B (Flow Fix):** UX Risk Prober on live renovated route + Blind Visual Reviewer confirming zero visual regression. | Zero Logic-Safety invariant breaks, zero new `report.json` regressions vs baseline, clear net improvement over baseline. |
| **4. Read-Only Audit** | User asks for a UI/UX critique of an existing URL or repo without code edits | `inspect_page.mjs <url> --size desktop,mobile --full --stress-probe` + `scan_tokens.py` (if local repo) | **Both in parallel:** Blind Visual Reviewer (visual rubric + subtraction list) + UX Risk Prober (live 6-probe failure report) | Deliver merged, prioritized report (`Visual Score + Top Defects + Subtraction + UX Risks + Token Drift`) with zero source edits. |
| **5. Component Polish** | Single signature component build or elevation ([multipage-and-component-polish.md](multipage-and-component-polish.md)) | `inspect_page.mjs` standalone states (`--selector`, `--steps` or `--param/--states`, `--stress-probe`) + in-context mount (`desktop,mobile`) | Blind Visual Reviewer on standalone + in-context captures; UX Risk Prober focused on Probes #2 (stress), #3 (hitboxes), #4 (mobile 390), #5 (keyboard/focus) | All 7 micro-states crisp, zero hitbox/focus/stress breaks, visual protagonist clear in context. |

---

## 2. Clean Handoff Hygiene (Anti-Contamination Rules)

Before dispatching **any** blind reviewer or UX prober:
1. **Strip Builder Context:** Never pass your design rationale, CSS implementation details, trade-off excuses, or "what I tried" narratives.
2. **Never Leak a Scripted Happy Path to the UX Prober:** Give only the URL, optional login credentials / mock flag, and a 1-sentence domain label so the prober must perform Blind Goal Inference.
3. **Pass Exact Absolute Paths:** Include exact absolute file paths for every screenshot, `report.json`, and the reviewer manual itself (`<skill>/references/blind-visual-reviewer.md` or `<skill>/references/ux-risk-prober.md`).
4. **Verify Files Exist First:** Confirm every screenshot and `report.json` was actually generated before dispatching.

### Clean Handoff Payload Templates

#### Template A — Blind Visual Review Handoff (New-Build / Multi-Round / Component)
```text
Read and follow EVERY rule in `<abs-skill-path>/references/blind-visual-reviewer.md`.
You are an isolated Blind Visual Reviewer with zero build history.

REVIEW MODE: <New-Build Round N | Component Polish | Read-Only Audit>
PRODUCT GOAL (brief): <1–3 sentences: product type, target user, primary goal>
DESIGN NORTH STAR: <1 concrete line, e.g., "Warm cotton letterpress editorial monograph">
PREVIOUS ROUND SCORE (Round >= 2 only): <Round 1: 8.1/10 — check fixes + regressions>

EVIDENCE FILES TO INSPECT:
- Desktop screenshot: <abs-path>/desktop.png
- Mobile screenshot: <abs-path>/mobile.png
- Additional states/captures: <abs-path>/... (omit if none)
- Automated audit JSON: <abs-path>/report.json

Return ONLY the structured Blind Visual Review format specified in blind-visual-reviewer.md.
```

#### Template B — Brownfield Before/After or Prototype-Parity Handoff
```text
Read and follow EVERY rule in `<abs-skill-path>/references/blind-visual-reviewer.md`.
You are an isolated Blind Visual Reviewer auditing a <Brownfield Renovation | Prototype-to-Production> change.

PRODUCT GOAL: <1–2 sentences + Track A/B/C or Parity target>
LOCKED IDENTITY / CONSTRAINTS: <e.g., "Preserve existing nav order and brand teal #0F766E">

EVIDENCE FILES TO INSPECT:
- Desktop stitched comparison: <abs-path>/compare-desktop.png (Left = Before/Prototype, Right = After/Production)
- Mobile stitched comparison: <abs-path>/compare-mobile.png (Left = Before/Prototype, Right = After/Production)
- Baseline report.json: <abs-path>/baseline/report.json
- Updated report.json: <abs-path>/after/report.json

Evaluate: (1) Score the updated After/Production render using the 10-point rubric, (2) explicitly list every net improvement vs Before/Prototype, and (3) flag any visual regression, token drift, or layout parity break as a Blocking Defect.
```

#### Template C — Isolated UX Risk Prober Handoff
```text
Read and follow EVERY rule in `<abs-skill-path>/references/ux-risk-prober.md`.
You are an isolated UX Risk Prober with zero build history.

TARGET URL / FILE: <http://localhost:PORT/... or file://...>
DOMAIN CONTEXT (1 line only): <e.g., "Invoice approval workspace for finance operators">
OPTIONAL ACCESS NOTE: <e.g., "No login required; local mock mode" — ZERO click instructions>
AUTOMATED AUDIT JSON: <abs-path>/report.json (includes --stress-probe results)

Execute Blind Goal Inference first, then run all 6 Autonomous Risk Probes on the live interface at Desktop (1440x900), Mobile (390x844), and Keyboard-Only.
Return ONLY the structured UX Risk Probe Report specified in ux-risk-prober.md.
```

---

## 3. Antigravity Native Subagent Dispatch Templates

When running inside **Antigravity**, dispatch both isolated reviewers in parallel using `invoke_subagent` so they run in completely clean conversations with zero shared builder history:

### Dispatch 1 — Blind Visual Reviewer (`TypeName: "research"` or vision-capable reader)
Use a fresh read-only subagent that reads the manual, views all screenshots via `read_file`, reads `report.json`, and returns the scored critique:

```json
{
  "TypeName": "research",
  "TaskName": "Blind Visual Review (Round 1)",
  "Task": "Read <abs-skill-path>/references/blind-visual-reviewer.md and execute a strict isolated blind visual review.\n\nPRODUCT GOAL: <1-3 lines>\nDESIGN NORTH STAR: <1 line>\n\nInspect these files using read_file (images + JSON):\n- <abs-path>/.forma-ui/round-1/desktop.png\n- <abs-path>/.forma-ui/round-1/mobile.png\n- <abs-path>/.forma-ui/round-1/report.json\n\nOutput the exact structured Blind Visual Review report required by blind-visual-reviewer.md."
}
```

### Dispatch 2 — Live UX Risk Prober (`TypeName: "browser"`)
Use the native Antigravity `browser` subagent to open the live page cold, infer the goal blindly, click real buttons, resize to `390x844`, test keyboard focus/Escape, and submit invalid inputs:

```json
{
  "TypeName": "browser",
  "TaskName": "Isolated UX Risk Probe",
  "Task": "Read <abs-skill-path>/references/ux-risk-prober.md first (if file read is available; otherwise apply the 6-probe protocol below) and perform an isolated UX Risk Probe on <http://localhost:3000/...>.\n\nDOMAIN CONTEXT: <1 line only — no scripted happy path>.\nAUTOMATED REPORT (if readable): <abs-path>/.forma-ui/round-1/report.json\n\nExecute in order:\n1. Open at 1440x900 cold, state your Inferred Primary Goal, complete it end-to-end, and test full page reload persistence.\n2. Stress copy/counts (35-char unbroken word, mixed CJK+English, 0/100 boundary counts) and check overflow/clipping.\n3. Verify click targets, row action bubbling, and zero overlap/occlusion.\n4. Resize to 390x844 mobile: verify zero horizontal scroll, >=40px/44px touch targets, zero hover-only actions, and zero sticky/keyboard occlusion.\n5. Navigate strictly via keyboard (Tab/Shift+Tab/Enter/Escape): verify focus-visible ring, modal focus trap, and focus restoration.\n6. Test invalid form submit, destructive action friction/Undo, and error recovery.\n\nReturn a severity-ranked UX Risk Report (Blocker / Major / Minor) with exact repro steps and observed evidence."
}
```

> **Tip:** Launch Dispatch 1 and Dispatch 2 in the **same turn** so visual grading and live UX probing execute concurrently. Wait for both responses before planning your diff-scoped fix round.

---

## 4. Host-Neutral Fallback (Non-Antigravity Hosts & Limited Environments)

When running in Claude Code, Cursor, Codex, OpenCode, or headless CLI environments where Antigravity's native `invoke_subagent` (`research`/`browser`) is unavailable, degrade gracefully without ever fabricating visual verification:

| Host Capability | Visual Review Fallback | UX Probing Fallback |
| :--- | :--- | :--- |
| **Host supports isolated subagents + image vision** (e.g., Claude Code `Task` / Agent tool) | Spawn a fresh subagent with Template A/B pointing to `blind-visual-reviewer.md`, screenshots, and `report.json`. | Spawn a fresh subagent with Playwright/MCP browser or `inspect_page.mjs --steps ... --stress-probe` using Template C. |
| **Host has image vision, NO subagents** | Inspect every PNG directly yourself in a dedicated **Critique Turn** applying the 10-point rubric strictly, and **disclose explicitly** in your delivery note that review was self-executed (not blind-isolated). | Script interactive verification via `inspect_page.mjs --steps` (form fill, modal open, Escape, mobile `390x844`, `--stress-probe`) and audit `report.json` + step screenshots thoroughly. |
| **Text-only host (NO image vision AND NO browser)** | **Never fabricate a visual score or claim "looks great."** Run `inspect_page.mjs` (if Chrome exists) or `scan_tokens.py` + static audits, report objective `report.json` metrics only, and explicitly state: *"Visual pixel inspection was not performed in this text-only environment — open `<shot-paths>` to visually confirm."* | Verify automated DOM/geometry/contrast/stress checks via `inspect_page.mjs --stress-probe` (if headless Chrome is available) and report exact unverified interactive areas honestly. |

---

## 5. Post-Review Synthesis & Fix Dispatch

Once both reviewers report back:
1. **Merge & Deduplicate:** Combine Visual Blocking Defects and UX `Blocker` / `Major` findings into one ordered defect list (fix UX Blockers + `report.json` crashes/overflows before aesthetic micro-tweaks).
2. **Apply Diff-Scoped Fixes:** Edit only the targeted components/tokens; never churn passing sections ([multipage-and-component-polish.md](multipage-and-component-polish.md)).
3. **Apply Subtraction Pass:** Execute the reviewer's Subtraction Recommendations (removing redundant borders, wrappers, badges, or copy) before re-capturing.
4. **Re-Capture Delta & Close:** Run `inspect_page.mjs` on the updated views. In Multi-Round 9/10 mode, dispatch Round `N+1` until `>= 9.0` with zero Blockers or the Anti-Drift Stop Rule triggers; always deliver the highest-scoring verified snapshot.
