# Cross-DXP Migration Data & SEO Parity Rules

- Platform: `universal` | Generation: `universal`
- Every ETL stage MUST be idempotent (deterministic external ID key) and resumable via durable watermarks/checkpoints.
- Never drop legacy internal media or page links silently; rewrite via resolved ID lookup maps and report unresolved targets.
- Require zero 301 redirect loops, zero multi-hop chains (>1 hop), and 100% canonical/hreflang parity before DNS cutover.
