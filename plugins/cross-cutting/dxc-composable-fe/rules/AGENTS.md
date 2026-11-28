# Composable Frontend Rules

- Platform: `universal` | Generation: `modern`
- Default to React Server Components + Partial Prerendering (PPR); isolate interactive cart/checkout islands cleanly.
- Never disable image optimization or ship unsplit client-side CMS/commerce SDKs above the 140 KB gzipped first-load JS budget.
- Enforce semantic CSS custom properties (`--color-surface-*`, `--color-text-*`, `--space-*`) and WCAG 2.2 AA focus/contrast standards.
