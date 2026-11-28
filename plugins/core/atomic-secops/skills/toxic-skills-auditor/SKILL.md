---
name: toxic-skills-auditor
description: "Audit plugin manifests and skill bundles for the Toxic-Flow trifecta, instruction-override injection vectors, stealth Unicode characters, hardcoded OS home paths, and non-portable shell hooks."
---

# Toxic Skills & Capability Auditor

Use this skill when reviewing new or third-party skills, auditing `plugin.canonical.json` capability declarations, or remediating findings from `packages/security-scanner`.

## 1. The Toxic-Flow Trifecta Rule

A plugin creates an unmitigated **Toxic-Flow** risk when all three capability axes are active simultaneously without a human approval gate:

1. **Untrusted External Input**: `untrustedExternalInput: true` (webhooks, scraped HTML, third-party feeds, or user-submitted prompts).
2. **Sensitive Assets**: `broadFilesystemRead: true` OR non-empty `secrets` array.
3. **External Network Egress**: `externalNetworkEgress: true`.

When all three conditions hold, `capabilities.humanApprovalRequired` MUST be `true`. Otherwise `packages/security-scanner` and `packages/compiler` fail the build with `TOXIC_FLOW_UNAPPROVED`.

## 2. Static Content & Portability Hygiene

Every `SKILL.md`, `references/*`, `scripts/*`, `hooks/*`, and `plugin.canonical.json` file is scanned for five failure classes:

1. **Instruction-Override Vectors**: Hidden HTML comments, role-hijacking directives, or remote script-to-shell pipes. Describe defensive controls abstractly without copying raw exploit strings into documentation.
2. **Stealth Unicode**: Zero-width spaces, directional bidi overrides (`U+202A`–`U+202E`, `U+2066`–`U+2069`), or non-BOM `U+FEFF`.
3. **Hardcoded User Home Paths**: OS-specific user directories; always use workspace-relative paths.
4. **Non-Portable Hooks**: Shell scripts (`bash`, `sh`, `pwsh`, `*.sh`) instead of `node ./hooks/<file>.mjs`.
5. **Line Endings**: CRLF (`\r\n`) inside `.mjs`, `.sh`, `.py`, or `SKILL.md` files; enforce LF (`\n`).

## 3. Deterministic Toxic-Flow Check

Validate any plugin manifest's capability posture and hook portability with the bundled auditor:

```sh
node ./plugins/core/atomic-secops/skills/toxic-skills-auditor/scripts/check-toxic-flow.mjs --manifest ./plugins/core/atomic-secops/plugin.canonical.json
```

The script emits JSON `{ ok, plugin, toxicFlowTriad, humanApprovalRequired, portableHooks }` and exits non-zero on any unapproved triad or non-Node hook.
