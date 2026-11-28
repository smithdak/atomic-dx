# Atomic Core Rules

- Enforce SkillsBench modularity: 1 to 3 focused skills per plugin; never bundle sprawling manuals into one skill.
- Keep `SKILL.md` frontmatter `description` <= 100 tokens with crisp domain keywords so Trigger F1 resolves top-1 without collisions.
- Keep `SKILL.md` body between 400 and 1,000 tokens (hard cap 2,000); move deep schemas and checklists to `references/`.
- Author every plugin once in `plugin.canonical.json`; regenerate `dist/`, `registry.json`, and `packs.json` via `pnpm compile`.
- Require LF (`\n`) line endings, cross-platform `node ./hooks/<file>.mjs` commands, and zero hardcoded OS user paths.
