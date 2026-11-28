# Sitecore XP Legacy & Migration Rules (`dxc-sitecore-legacy`)

1. **Strict Legacy Isolation**: Keep `net48`, `Sitecore.Mvc`, `Glass.Mapper`, `Unicorn`/`TDS`, and `@sitecore-jss/*` confined to existing Sitecore XP 9.x–10.4.1 solutions. Never recommend legacy XP MVC or `@sitecore-jss` as target-state patterns for greenfield or modern SitecoreAI builds.
2. **Helix Dependency Discipline**: Enforce unidirectional Helix dependencies (`Project` -> `Feature` -> `Foundation`). Never let `Foundation` modules reference `Feature` or `Project` assemblies, and never reference one `Feature` directly from another `Feature`.
3. **Evidence-Backed EOL Triage**: Run `audit-xp-solution.mjs` against `*.csproj`, `packages.config`, and `package.json` before advising on XP 10.0/10.1 (EOL Dec 31 2026), paid extended support (introduced June 2026), or XP 10.4.1 upgrades.
4. **Target-State Migration Hygiene**: When executing `sitecore-xp-to-sitecoreai-bridge`, map legacy renderings, Unicorn/TDS items, and `@sitecore-jss` components exclusively toward `@sitecore-content-sdk/nextjs` 1.x+, Experience Edge, and Sitecore CLI Serialization (SCS).
