# Scratch Files and Git Hygiene

Drafts, generated images, comparison pages and screenshots must not end up in tracked source folders or leave unrequested diffs in repo config. Follow these rules whenever Forma UI produces intermediate files.

---

## 1. Rules

1. **Use the repo's scratch folder if it has one.** If the project already uses `_work/`, `shots/`, `artifacts/` or a path the user named, write there.
2. **Don't create `.forma-ui/` unless you need it.** Small edits, read-only audits that write nothing, and single-file builds with no drafts or captures don't need it.
3. **Otherwise, scope scratch by task under `.forma-ui/<task-slug>/`:**
   ```text
   .forma-ui/
     .gitignore          # "*" and "!.gitignore"
     <task-slug>/
       explore/          # direction drafts, meta.json, compare.html
       plates/           # generated images, prep_occlusion.mjs output
       shots/            # inspect_page.mjs PNGs, sheet.png, report.json
       motion/           # motion_check.mjs scroll-film.png, motion-report.json
   ```
4. **Make `.forma-ui/` ignore itself; don't touch the root `.gitignore`.** As soon as you create the folder, write `.forma-ui/.gitignore` containing:
   ```gitignore
   *
   !.gitignore
   ```
   Only edit the repository's root `.gitignore` if the user asks.
5. **Production code never references `.forma-ui/`.** No image, font, stylesheet, script or JSON in shipped HTML/CSS/JS/TS/JSX/Vue/Svelte may load from it. Before shipping, move approved assets into the project's real asset folder (`public/`, `assets/`, `src/assets/`, `static/`) and confirm no `.forma-ui/` strings remain.
6. **Serve from the project root, write captures to scratch.** Pass `--root` and `--out` separately so nested drafts resolve shared assets the same way production does, and screenshots don't land in source folders.

---

## 2. Verification commands with `--root` and `--out`

Use `--root <project_root>` with `inspect_page.mjs` and `motion_check.mjs` whenever the page is nested (`.forma-ui/<task>/explore/dir-a.html`, `pages/checkout/index.html`) and loads shared assets. Full flag reference: [tools.md](tools.md).

```bash
# Screenshots, geometry, contrast, type and copy-stress checks
node <skill>/scripts/inspect_page.mjs .forma-ui/<task-slug>/explore/dir-01.html \
  --root . \
  --size desktop,mobile \
  --out .forma-ui/<task-slug>/shots \
  --stress-probe

# Runtime motion audit + reversible scroll film
node <motion-skill>/scripts/motion_check.mjs .forma-ui/<task-slug>/explore/dir-01.html \
  --root . \
  --audit \
  --scroll-film "#one-take-stage" \
  --out .forma-ui/<task-slug>/motion
```

Without `--root`, both scripts fall back to the nearest project root or the target's folder. Setting it explicitly avoids 404s on `/assets/...` or `../fonts/...` when testing nested files.

---

## 3. Before you hand off

| Check | How | Pass |
| :--- | :--- | :--- |
| No captures in the source tree | `git status --short` | No untracked `*.png`, `report.json`, `motion-report.json`, `compare.html` or `.curate-cache.json` in `src/`, `public/`, `pages/` or the repo root |
| Root `.gitignore` untouched | `git diff -- .gitignore` | Empty, unless the user asked |
| No `.forma-ui/` references in shipped code | `git diff \| grep -n "\.forma-ui/"` | No matches in production files |
| Diff is scoped | `git diff --stat` | Only task files and promoted assets changed |
| Temporary runs cleaned up | Remove scratch folders you made under `/tmp/` | Keep `.forma-ui/<task-slug>/` only if the user may want the screenshots or `compare.html` |
