---
name: skill-author-eval
description: "Author modular AAIF skills with SkillsBench 400-1000 token budgets, distinct BM25 trigger descriptions, and deterministic Node eval verifiers in triggers.json and tasks.json."
---

# Skill Authoring & Evaluation Workflow

Use this skill when creating or refactoring an `atomic-dx` skill so it satisfies AAIF structure, SkillsBench modularity limits, Trigger F1 precision, and deterministic task verification.

## 1. Modularity & Token Budget Discipline

1. **One Cohesive Capability per Skill**: Limit each plugin to 1–3 focused skills (`plugin.canonical.json` -> `skills`). Split oversized playbooks into separate skills or move bulky matrices into `references/`.
2. **Frontmatter Contract**:
   - `name`: lowercase kebab-case (`^[a-z0-9-]+$`), `<= 64` chars, strictly matching the parent folder name.
   - `description`: single-line string, `<= 100` tokens (`Math.ceil(chars / 4)`), packed with high-signal domain terms that disambiguate the skill across a 42+ skill catalog.
3. **Body Sizing**: Keep the `SKILL.md` body between **400 and 1,000 tokens** (1,600–4,000 chars; hard CI failure above 2,000 tokens). Use numbered steps, crisp decision tables, and explicit input/output contracts.
4. **Cross-Platform Hygiene**: Enforce LF (`\n`) line endings on all files, use `node ./scripts/<script>.mjs` for deterministic checks, and never embed OS user paths or credential-like literals.

## 2. Authoring `evals/triggers.json` and `evals/tasks.json`

Every skill MUST ship both evaluation contracts:

- **`evals/triggers.json`**:
  - `shouldTrigger`: 3–5 realistic user prompts matching the skill's exact intent and terminology (avoid generic filler words; include distinguishing technical nouns).
  - `shouldNotTrigger`: 3–5 near-miss prompts targeting adjacent skills or opposite platform generations so false positives are caught early.
- **`evals/tasks.json`**:
  - Define at least one task with `id`, `title`, `prompt`, `baselinePassAt1`, `targetPassAt1`, and `verifier`.
  - `verifier.command` MUST invoke a real cross-platform `node ...` script from the repository root, exit `0`, and emit valid JSON on stdout containing every field listed in `expectedJsonFields`.
  - Include `drift` metadata (`baselinePassAt1`, `currentPassAt1`, `deltaPassAt1`, `lastEvaluated`, `modelMatrix`) so SkillShift telemetry tracks real uplift.

## 3. Deterministic Scaffold Verification

Run the bundled scaffold checker against any skill directory to confirm AAIF frontmatter, token budgets, LF endings, and eval contract completeness before committing:

```sh
node ./plugins/core/atomic-core/skills/skill-author-eval/scripts/check-skill-scaffold.mjs --skill-dir ./plugins/core/atomic-core/skills/skill-author-eval
```

The script emits JSON `{ ok, skillName, descriptionTokens, bodyTokens, hasTriggers, hasTasks, lfClean }` and exits non-zero if any required contract fails.

## 4. Pre-Commit Checklist

- Confirm `name` matches directory name and `plugin.canonical.json` entry.
- Verify `description` is single-line YAML and <= 100 tokens.
- Verify `body` is 400–1,000 tokens and references any deep guides via relative paths.
- Run `check-skill-scaffold.mjs` and confirm `ok: true` with zero CRLF warnings.
