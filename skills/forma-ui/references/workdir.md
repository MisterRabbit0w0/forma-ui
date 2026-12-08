# Workspace & Git Hygiene (`workdir.md`)

Intermediate explorations, ideation plates, comparison benches, and browser capture reports must never pollute tracked source directories or leave unsolicited diffs in repository config. Follow this protocol whenever Forma UI generates scratch artifacts.

---

## 1. Six Non-Negotiable Hygiene Rules

1. **Respect Existing Repo Workdirs First.** If the repository already has a designated scratch folder (e.g., `_work/`, `shots/`, `artifacts/`, or a user-specified path), write intermediate outputs there instead of creating a competing directory.
2. **Zero Preemptive `.forma-ui/` Creation.** Do **not** create `.forma-ui/` for trivial targeted edits, read-only audits that produce no files, or single-file direct builds that need no intermediate plates, drafts, or captures.
3. **Isolate Multi-Step Scratch Under `.forma-ui/<task-slug>/`.** Whenever intermediate assets, explorations, or verification captures are needed, scope them cleanly by task slug:
   ```text
   .forma-ui/
     .gitignore                 # self-ignoring: "*\n!.gitignore"
     <task-slug>/
       explore/                 # 3-direction drafts, meta.json, compare.html
       plates/                  # ideation key frames, prep_occlusion.mjs outputs
       shots/                   # inspect_page.mjs PNGs, sheet.png, report.json
       motion/                  # motion_check.mjs scroll-film.png, motion-report.json
   ```
4. **Self-Ignoring `.forma-ui/.gitignore` — NEVER Edit Root `.gitignore`.** Immediately upon creating `.forma-ui/`, write `.forma-ui/.gitignore` with exactly two lines:
   ```gitignore
   *
   !.gitignore
   ```
   Never modify the user's repository root `.gitignore` unless the user explicitly asks you to. Keeping ignore rules self-contained inside `.forma-ui/` guarantees zero unsolicited diffs in tracked project configuration.
5. **Hard Ban on Production References to `.forma-ui/`.** Production HTML, CSS, JS, TS, JSX, Vue, or Svelte files MUST NEVER load images, fonts, stylesheets, vendor scripts, or JSON from `.forma-ui/`. Before shipping, promote any approved asset (photographic plates, bundled fonts, vendored libraries) into the project's canonical asset directory (`public/`, `assets/`, `src/assets/`, or `static/`) and verify zero `.forma-ui/` strings remain in shipped code.
6. **Decouple Serve Root (`--root`) from Scratch Output (`--out`).** Always serve from the project root while writing captures into `.forma-ui/<task-slug>/` so nested drafts or app pages resolve shared assets identically to production without dropping screenshots into source directories.

---

## 2. Canonical `--root` + `--out` Verification Commands

Use `--root <project_root>` on both `inspect_page.mjs` and `motion_check.mjs` whenever inspecting nested drafts (`.forma-ui/<task>/explore/dir-a.html`) or sub-route builds (`pages/checkout/index.html`) that reference shared project assets ([tools.md](tools.md)):

```bash
# Visual, geometry, contrast, typography, WebGL & copy-stress audit
node <skill>/scripts/inspect_page.mjs .forma-ui/<task-slug>/explore/dir-01.html \
  --root . \
  --size desktop,mobile \
  --out .forma-ui/<task-slug>/shots \
  --stress-probe

# 12-check runtime motion accident audit + 13-frame reversible scroll-film
node <motion-skill>/scripts/motion_check.mjs .forma-ui/<task-slug>/explore/dir-01.html \
  --root . \
  --audit \
  --scroll-film "#one-take-stage" \
  --out .forma-ui/<task-slug>/motion
```

When `--root` is omitted, both scripts preserve default behavior (nearest project root / target directory). Explicit `--root` prevents broken `/assets/...` or `../fonts/...` 404s when testing nested HTML files.

---

## 3. Pre-Delivery `git diff` Cleanliness Checklist

Run a quick hygiene sweep before closing any task inside a Git repository:

| Check | Command / Verification | Pass Criteria |
| :--- | :--- | :--- |
| **No leaked captures in source tree** | `git status --short` | Zero untracked `*.png`, `report.json`, `motion-report.json`, `compare.html`, or `.curate-cache.json` inside `src/`, `public/`, `pages/`, or repo root. |
| **Root `.gitignore` untouched** | `git diff -- .gitignore` | Empty diff (unless user explicitly requested root `.gitignore` changes). |
| **No `.forma-ui/` imports in shipped code** | `git diff \| grep -n "\.forma-ui/"` | Zero matches inside production source files. |
| **Scoped diffs only** | `git diff --stat` | Only files belonging to the active task and approved asset promotions were touched. |
| **Clean disposal of ad-hoc `/tmp` runs** | Remove temporary scratch directories created under `/tmp/` once verification finishes (keep `.forma-ui/<task-slug>/` only when the user may inspect screenshots or `compare.html`). | Zero leftover temporary artifacts. |
