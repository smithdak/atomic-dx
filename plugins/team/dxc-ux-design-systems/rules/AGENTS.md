# DXC UX & Atomic Design Systems Rules

- Express all component contracts in vendor-neutral `schemas/atomic-content-model.schema.json` before mapping to Sitecore, Optimizely, or Umbraco templates.
- Enforce strict Atomic Design composition direction: `page` -> `template` -> `organism` -> `molecule` -> `atom` (never invert dependencies).
- Require WCAG 2.2 AA accessibility annotations (`wcagLevel: "AA"` and `ariaRequirements`) on every interactive organism and checkout component.
