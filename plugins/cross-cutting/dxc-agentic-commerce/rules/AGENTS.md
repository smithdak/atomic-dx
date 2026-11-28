# Agentic Commerce (UCP / ACP / MCP) Rules

- Platform: `universal` | Generation: `modern`
- Never handle, log, or persist raw payment card numbers (PANs) or CVVs; enforce ACP delegated payment tokens or PSP-hosted tokenization.
- Require idempotency keys on every cart mutation, quote conversion, and checkout submit call.
- Mutating agent checkout actions above `maxAutonomousOrderAmount` or final order submission must require explicit human confirmation (`requireHumanConfirmationForSubmit: true`).
- Validate every commerce contract payload against `schemas/commerce-contract.schema.json`.
