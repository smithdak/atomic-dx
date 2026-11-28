# QA Launch Gate, CRO Analytics & Growth Rules

- Platform: `universal` | Generation: `universal`
- Block production go-live if E2E checkout assertions, WCAG 2.2 AA critical checks, or OWASP/PCI security headers fail.
- Never deploy A/B experiments without Sample Ratio Mismatch (SRM) telemetry validation (`p >= 0.01`).
- Keep `benchmarks/scorecard.html` and `benchmarks/scorecard.json` synchronized after every release eval run.
