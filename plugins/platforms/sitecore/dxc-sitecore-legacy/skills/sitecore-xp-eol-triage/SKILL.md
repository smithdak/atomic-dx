---
name: sitecore-xp-eol-triage
description: "Evidence-backed EOL risk and security posture audit for Sitecore XP 9.x and 10.x solutions: net48 csproj, packages.config, Dec 31 2026 EOL, and legacy JSS."
---

# Sitecore XP EOL Triage (`sitecore-xp-eol-triage`)

Produce an evidence-backed **End-of-Life (EOL) risk** and **security posture audit** for existing **Sitecore XP 9.x and 10.x** codebases before committing to maintenance, extended support, or platform modernization.

## When to Use

- Assessing a legacy Sitecore XP 9.x, 10.0–10.1, 10.2–10.3, or 10.4.1 repository for supportability and security exposure.
- Checking `*.csproj`, `packages.config`, and `package.json` for `net48`, `Sitecore.Kernel`, `Sitecore.Mvc`, `Sitecore.LayoutService`, and `@sitecore-jss/*` versions.
- Evaluating **December 31, 2026** EOL impact on XP 10.0/10.1 and determining whether paid extended support, a 10.4.1 step-up, or SitecoreAI transition is warranted.

## Evidence-Backed Triage Workflow

1. **Run Deterministic Solution Audit**:
   - Execute `node plugins/platforms/sitecore/dxc-sitecore-legacy/skills/sitecore-xp-eol-triage/scripts/audit-xp-solution.mjs --fixture <dir>` against the target repository.
   - Inspect the emitted JSON fields: `targetFramework`, `detectedPackages`, `eolRisk`, `eolFindings`, and `recommendedPath`.
2. **Classify EOL & Runtime Posture**:
   - **High Risk**: Sitecore XP 9.x or XP 10.0–10.1 (hitting **Dec 31, 2026** EOL) or EOL Identity Server runtimes (`.NET Core 3.1` / `.NET 6`).
   - **Medium Risk**: Sitecore XP 10.2–10.3 on `net48` or `@sitecore-jss/sitecore-jss-nextjs` legacy headless SDK without 10.4.1 Identity Server (.NET 8) and Solr 9.8.1 alignment.
   - **Managed Legacy**: Sitecore XP 10.4.1 with `.NET 8` Identity Server, `Solr 9.8.1`, and documented sunset roadmap.
3. **Security Posture Checklist**:
   - Verify `Sitecore.Kernel` and `Telerik` / `Newtonsoft.Json` / `SPE` cumulative security patches are applied.
   - Confirm CD (Content Delivery) instances disable CM authoring, `/sitecore/admin/*`, and SPE remoting endpoints.
   - Document concrete `recommendedPath` options with cost/risk trade-offs (paid extended support vs. 10.4.1 vs. SitecoreAI Content SDK).

## Guardrails

- Never fabricate package versions or support dates; cite exact files (`*.csproj`, `packages.config`, `package.json`) inspected by `audit-xp-solution.mjs`.
