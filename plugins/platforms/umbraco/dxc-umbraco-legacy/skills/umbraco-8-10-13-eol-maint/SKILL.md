---
name: umbraco-8-10-13-eol-maint
description: Umbraco 8/10/13 LTS legacy maintenance, .NET 8 Nov 10 2026 + Umbraco 13 Dec 14 2026 EOL double-whammy, XLTS triage, cumulative security patch verification, and AngularJS App_Plugins maintenance.
---

# Umbraco 8 / 10 / 13 LTS Legacy Maintenance & EOL Triage

Use this skill when maintaining legacy **Umbraco 8** (`.NET Framework`, EOL Feb 2025), **Umbraco 10** (EOL Jun 2025), or **Umbraco 13 LTS** (`.NET 8` + AngularJS backoffice) estates, triaging the **Nov 10 2026 (.NET 8) + Dec 14 2026 (Umbraco 13)** EOL double-whammy, evaluating **XLTS** extended support, or applying cumulative security patches.

## EOL Double-Whammy & XLTS Triage

1. **Critical Lifecycle Deadlines**
   - **Umbraco 8** (`.NET Framework 4.7.2/4.8`): End-of-Life **February 24, 2025** — no upstream security fixes; isolate backoffice behind VPN/WAF and prioritize immediate migration.
   - **Umbraco 10** (`.NET 6`): End-of-Life **June 16, 2025** — unsupported runtime and CMS; upgrade to Umbraco 13 XLTS only as a short hop, or directly to Umbraco 17 LTS.
   - **Umbraco 13 LTS + .NET 8 Double-Whammy**: Microsoft **.NET 8** reaches EOL **November 10, 2026** and **Umbraco 13 LTS** reaches standard EOL **December 14, 2026**. Both the OS/CLR runtime and CMS lose public security patches within 34 days of each other.
   - Consult [references/umbraco-eol-matrix.md](references/umbraco-eol-matrix.md) for patch baselines and XLTS escalation rules.

2. **Cumulative Security Patch Verification**
   - Verify NuGet package pins (`Umbraco.Cms`, `Umbraco.Forms`, `Umbraco.Commerce`) match the latest cumulative security release on `13.x` (`>= 13.5.2` / latest 13.x patch) and confirm CVE mitigations for backoffice auth, Razor/Media upload, and XML/SVG sanitization.
   - Confirm backoffice `/umbraco` routes are restricted by IP allowlist or Zero-Trust proxy when operating past standard EOL under **XLTS**.

3. **AngularJS `App_Plugins` Containment**
   - When patching existing `App_Plugins/*/package.manifest` AngularJS editors (`$scope`, `angular.module("umbraco")`), keep changes minimal and strictly scoped to bug fixes or security hardening (DOM sanitization, `$sce` discipline).
   - Never introduce new AngularJS property editors intended for long-term reuse; flag every `App_Plugins` folder for Bellissima Lit replacement via `umbraco-13-to-17-bridge`.

## Deterministic Verification

Run the EOL triage script against the Umbraco 13 fixture:

```bash
node ./scripts/check-umbraco-eol.mjs --fixture benchmarks/fixtures/umbraco-13-eol
```
