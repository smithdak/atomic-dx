# DXC BA & Delivery Governance Rules

- Every user story MUST satisfy INVEST criteria, include at least two `Given / When / Then` Gherkin scenarios (happy path + edge/error path), and link to its Atomic content model entity or commerce contract.
- Every SteerCo RAID item MUST assign an explicit owner, severity/RAG rating, target resolution date, and concrete mitigation action.
- Production cutover runbooks MUST include pre-cutover DNS TTL lowering, smoke-test checkpoints, and a time-boxed rollback trigger.
