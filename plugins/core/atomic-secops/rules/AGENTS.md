# Atomic SecOps Mandatory Safety Floor

- Every tool call runs through `PreToolUse` (`node ./hooks/client-isolation-guard.mjs`) to block `.env`, `.ssh`, `id_rsa`, AWS credentials, sibling client workspaces, raw payment card numbers, and live API keys.
- Never approve plugins combining untrusted external input, sensitive assets (`secrets` or broad filesystem read), and external network egress without `humanApprovalRequired: true`.
- Never place raw payment card numbers, live credentials, stealth Unicode, or OS user home paths into prompts, fixtures, or skill files.
