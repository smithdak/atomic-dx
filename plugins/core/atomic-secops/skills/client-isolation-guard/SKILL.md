---
name: client-isolation-guard
description: "Enforce multi-tenant client workspace isolation via the Antigravity PreToolUse hook blocking .env, .ssh, id_rsa, AWS credentials, cross-client sibling paths, and raw payment card numbers."
---

# Client Workspace Isolation Guard

Use this skill when configuring, verifying, or debugging multi-tenant client isolation across DXC delivery engagements. Because `atomic-secops` is included in all 16 Role+Generation packs, this guard runs as a mandatory safety floor on every tool invocation.

## 1. Hook Execution Contract

The `PreToolUse` hook at `hooks/client-isolation-guard.mjs` (`matcher: "*"`) reads JSON from stdin:

```json
{
  "toolCall": { "name": "read_file", "args": { "Path": "..." } },
  "cwd": "/workspace/client-alpha",
  "workspacePaths": ["/workspace/client-alpha"]
}
```

It evaluates every string inside `toolCall.args` against four mandatory isolation policies and outputs `{"decision":"allow"}` or `{"decision":"deny","reason":"..."}`.

## 2. Blocked Isolation Violations

| Violation Class | Detection Scope | Hook Action |
| --- | --- | --- |
| Secret Artifacts | `.env`, `.env.*`, `.ssh/`, `id_rsa`, `id_ed25519`, `.aws/credentials`, `.aws/config` | Deny immediately |
| Cross-Client Sibling Paths | Absolute paths or `..` traversals resolving outside `workspacePaths` / `cwd` | Deny immediately |
| Raw Payment Card PANs | 13–19 digit Visa/Mastercard/Amex/Discover numbers passing Luhn checksum | Deny immediately |
| Live API Credentials | Live payment keys, cloud access keys, personal access tokens, PEM private keys | Deny immediately |

## 3. Multi-Client Engagement Rules

1. Never mount two client repositories in the same `workspacePaths` list during discovery, migration, or code generation.
2. When referencing fixture data or cross-environment configs, use sanitized workspace-relative paths inside the active engagement root.
3. If a legitimate workflow requires inspecting an environment template, store keys in `.env.example` with placeholder values rather than reading `.env`.

## 4. Deterministic Hook Verification

Run the bundled hook verification harness to test both safe workspace calls and blocked isolation scenarios:

```sh
node ./plugins/core/atomic-secops/skills/client-isolation-guard/scripts/test-isolation-hook.mjs
```

The verifier spawns `hooks/client-isolation-guard.mjs` over stdin/stdout and emits JSON `{ ok, allowPassed, denyChecksPassed, totalChecks }`.
