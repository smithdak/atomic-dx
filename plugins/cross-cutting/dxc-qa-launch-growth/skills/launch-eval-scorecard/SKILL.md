---
name: launch-eval-scorecard
description: "Capture regression evaluation suites, detect SkillShift baseline-to-current pass@1 drift, and publish interactive Scorecard reporting in benchmarks/scorecard.html and benchmarks/scorecard.json."
---

# Regression Eval Capture & Interactive Scorecard Workflow

Operationalize continuous quality measurement across `atomic-dx` plugins so every prompt edit, schema update, or model upgrade is backed by reproducible Trigger F1, deterministic task pass rates, and SkillShift drift flags.

## Scorecard & Regression Workflow

1. **Regression Eval Capture**
   - When fixing a production bug or hallucination cliff, capture a deterministic verifier script (`scripts/*.mjs`) plus a `shouldTrigger` / `shouldNotTrigger` pair in `evals/triggers.json` and a runnable task in `evals/tasks.json`.
   - Maintain a healthy uplift margin (`deltaPassAt1 >= 2.0`); skills whose uplift drops below `+2%` are automatically flagged `candidate-for-deprecation` by the SkillShift evaluator.

2. **Interactive Scorecard Artifact (`benchmarks/scorecard.html`)**
   - `pnpm eval:all` aggregates all plugins into `benchmarks/scorecard.json` and refreshes the summary table in `README.md`.
   - `benchmarks/scorecard.html` is a zero-build standalone viewer that fetches `./scorecard.json` (with an inline fallback dataset when opened directly via `file://`) to display:
     - Aggregate Trigger F1, tasks passed, collision count, and drift flags.
     - Plugin matrix with **Baseline vs. With-Skill pass@1** uplift bars.
     - Modern / Legacy / Universal generation separation badges and Hallucination Cliff comparisons.

## Deterministic Readiness Check

Verify that `benchmarks/scorecard.json` and `benchmarks/scorecard.html` are present and structurally valid:
```bash
node ./plugins/cross-cutting/dxc-qa-launch-growth/skills/launch-eval-scorecard/scripts/check-scorecard-readiness.mjs
```
