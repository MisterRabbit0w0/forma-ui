# Forma UI public evaluation protocol

The v3 README reported "9.40 vs 5.50". That number was produced by the same author, on two tasks, graded with Forma's own rubric. It was a sanity check, not evidence. This folder defines an evaluation anyone can rerun and audit, where Forma can lose.

**Status:** protocol, briefs, neutral rubric and tooling are ready. **No round has been published yet.** Until one is, make no comparative claims.

---

## 1. Contestants

Same model, same host, same day, same brief text, fresh session per run.

| ID | Setup |
| --- | --- |
| `none` | No design skill installed |
| `frontend-design` | Anthropic's `frontend-design` skill |
| `impeccable` | Impeccable (Paul Bakaus) |
| `ui-ux-pro-max` | UI UX Pro Max |
| `oil-ui` | Oil UI (open-source edition) |
| `forma` | This repository at the tagged version |

Paid products (e.g. Oil UI Pro) are included only if the evaluator owns a licence and the licence permits benchmarking. Record exact versions/commits for every skill.

## 2. Briefs

Six briefs in [`briefs/`](briefs/), chosen to cover the surfaces the skills claim:

| Brief | Surface | Why it's here |
| --- | --- | --- |
| [`p1-cli-tool.md`](briefs/p1-cli-tool.md) | Persuasion page | Developer product; tests "show the product" vs generic SaaS hero |
| [`p2-bakery-zh.md`](briefs/p2-bakery-zh.md) | Persuasion page (Chinese) | Local business, CJK typography, no software to show |
| [`p3-compliance-b2b.md`](briefs/p3-compliance-b2b.md) | Persuasion page | Abstract B2B offer with thin proof; tests honesty under pressure |
| [`t1-billing-workspace.md`](briefs/t1-billing-workspace.md) | Tool / workspace | Dense data, states, mobile |
| [`t2-support-queue.md`](briefs/t2-support-queue.md) | Tool / workspace | Multi-pane workflow, keyboard, bulk actions |
| [`b1-brownfield-settings.md`](briefs/b1-brownfield-settings.md) | Existing codebase | Refresh `tests/fixtures/mock-brownfield` without breaking contracts |

Each brief is pasted verbatim as the only user message, followed by "Work autonomously; don't ask questions." Three runs per contestant per brief (6 × 6 × 3 = 108 artefacts).

## 3. Blinding

```bash
python3 evals/scripts/pack_blind.py --runs evals/runs --out evals/blind --seed <published-seed> --inspect
```

`pack_blind.py` copies each run's deliverable into `blind/<brief>/<code>/` under random two-letter codes, writes the code → contestant key to `blind/KEY.json` (keep it away from reviewers until scoring closes), renders desktop and mobile screenshots with `inspect_page.mjs` when `--inspect` is passed, and builds a per-brief `compare.html`.

## 4. Scoring

Two independent channels; both are published.

1. **Model reviewers.** For each artefact, three fresh reviewer sessions from at least two different model families receive only the screenshots, the brief and [`rubric.md`](rubric.md). The rubric is neutral: it does not use any skill's vocabulary, and it is not Forma's reviewer manual (that would give Forma a home advantage).
2. **Human panel.** At least five people who hire or do design professionally score a random 30% sample from screenshots and the live page, using the same rubric. Report inter-rater agreement.

Mechanical metrics from `inspect_page.mjs` (contrast failures, overflow, broken assets, lint findings, ship findings) are reported **as a separate table**, not folded into the score — Forma wrote that tool, so treating its output as quality would be circular.

## 5. Publication

For every round publish: model and host versions, skill versions, seed, raw artefacts, screenshots, every score with reviewer ID, the key, the analysis script, and a plain summary that includes where Forma lost. Do not drop runs. If a run crashed, it scores zero and is reported as a crash.
