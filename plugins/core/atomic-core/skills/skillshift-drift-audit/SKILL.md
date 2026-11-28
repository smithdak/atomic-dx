---
name: skillshift-drift-audit
description: "Evaluate SkillShift pass@1 uplift deltas across frontier models, compute Trigger F1 and collision telemetry, and flag stagnant skills (< +2pp delta) for deprecation."
---

# SkillShift Drift & Uplift Audit

Use this skill to measure whether an `atomic-dx` skill still delivers measurable uplift over an unaided baseline model as frontier models evolve (the SkillShift rule).

## 1. Core SkillShift Evaluation Thresholds

1. **Uplift Delta Rule**: Compare `currentPassAt1` against `baselinePassAt1` in `evals/tasks.json` (`drift` block or task averages).
   - `deltaPassAt1 >= 2` percentage points: status is **`healthy`**.
   - `deltaPassAt1 < 2` percentage points: status is **`candidate-for-deprecation`** — the baseline model already handles the task without the skill, so the skill wastes context tokens and must be deepened or retired.
2. **Cross-Catalog Trigger F1**: Score every skill's `shouldTrigger` and `shouldNotTrigger` prompts against the full catalog index (`packages/eval-harness/src/trigger-eval.ts`) to surface:
   - `cross-skill` collisions (overlapping keywords across different skills),
   - `cross-generation` collisions (legacy vs. modern platform leakage),
   - `false-positive` triggers on `shouldNotTrigger` prompts.
3. **Model Matrix Tracking**: Record per-model pass@1 rates (`modelMatrix`) across active frontier models (`claude-sonnet-4`, `gpt-5`, `gemini-2.5-pro`) and stamp `lastEvaluated` (`YYYY-MM-DD`).

## 2. Interpreting Drift & Remediation Actions

| Condition | Status | Required Action |
| --- | --- | --- |
| `deltaPassAt1 >= 15pp` | `healthy` | Keep skill; monitor quarterly on new model releases |
| `2pp <= deltaPassAt1 < 15pp` | `healthy` (watch) | Tighten deterministic scripts and platform-specific edge cases |
| `deltaPassAt1 < 2pp` | `candidate-for-deprecation` | Prune redundant prose, extract high-value tool verifiers, or archive |
| `Trigger F1 < 0.90` | Collision warning | Sharpen frontmatter `description` keywords and `shouldNotTrigger` boundaries |

## 3. Running Deterministic Drift Inspection

Inspect any `evals/tasks.json` file with the bundled drift threshold checker:

```sh
node ./plugins/core/atomic-core/skills/skillshift-drift-audit/scripts/check-drift-thresholds.mjs --tasks ./plugins/core/atomic-core/skills/skillshift-drift-audit/evals/tasks.json
```

The checker outputs JSON `{ ok, plugin, skill, baselinePassAt1, currentPassAt1, deltaPassAt1, status }` and exits non-zero when a skill falls below the `+2pp` uplift floor.
