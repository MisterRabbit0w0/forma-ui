# Benchmarks (historical)

These folders were produced with Forma UI v2–v3 and are kept for transparency and as regression fixtures for the scripts. **They are not evidence that Forma beats anything.** Each was run once by the project author, and the scores were produced with Forma's own rubric and tools. A reproducible, neutral comparison is defined in [`../evals/`](../evals/README.md) and has not been run yet.

| Folder | What it is | Caveat |
| --- | --- | --- |
| `02-saas-workspace/` | A dense SaaS operations console built with the tool/workspace guidance | Single build, no comparison |
| `03-ablation-study/` | Same model, same two prompts, with and without Forma v3; blind-packed and scored by an isolated reviewer agent | n = 1 per arm, author-run, scored with Forma's own v3 rubric; the reported 9.40 vs 5.50 is not a benchmark result |
| `05-motion-ablation/` | Runtime motion audit counts for a page built with and without `forma-motion` | Counts come from Forma's own `motion_check.mjs`, so the comparison is partly circular |

Removed in v4: the v3 art-landing showcase pages and their material presets (`01-*`, `04-*`, `06-*`). They followed a single visual formula and were too close to showcase work published by other projects. The current reference build is the project landing page in [`../site/`](../site/).
