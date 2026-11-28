# Umbraco 8/10/13 LTS & Upgrade Bridge Rules

- **Scope & Separation**: Use this plugin ONLY for legacy **Umbraco 8** (`.NET Framework`, EOL Feb 2025), **Umbraco 10** (EOL Jun 2025), and **Umbraco 13 LTS** (`.NET 8` EOL Nov 10 2026 / Umbraco 13 EOL Dec 14 2026 / XLTS) maintenance and migration planning. Never mix with `dxc-umbraco`.
- **Target-State Discipline**: Keep AngularJS (`angular.module("umbraco")`, `App_Plugins/*/package.manifest`) strictly contained to legacy maintenance and inventory. **Never** recommend AngularJS, `net48`, or `net8.0` as target-state architecture; all upgrades target **Umbraco 17 LTS (`.NET 10`)** and **Bellissima Lit Web Components (`umbraco-package.json`)**.
- **Security & EOL Triage**: Prioritize cumulative Umbraco 13.x security patches, verify XLTS coverage for unmigrated estates past Dec 14 2026, and isolate internet-facing legacy backoffice endpoints.
- **Migration Verification**: Always run `audit-umbraco-legacy.mjs` before drafting a cutover plan so every `package.manifest` and C# service is accounted for.
