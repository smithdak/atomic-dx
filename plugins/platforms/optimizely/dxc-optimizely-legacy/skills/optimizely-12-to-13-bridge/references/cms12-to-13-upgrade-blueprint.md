# CMS 12 / Commerce 14 -> CMS 13 / Commerce Connect 15 Blueprint

## Phase Gate Summary

| Phase | Environment | Entry Gate | Exit Gate |
| :--- | :--- | :--- | :--- |
| 1. Pre-Upgrade Remediation | CMS 12 (`net8.0`) | Inventory `.csproj` + Find usages | Commerce `14.46.0+` applied, zero `BinaryFormatter`, Graph schema synced |
| 2. Runtime & Package Bump | CMS 13 (`net10.0`) | Phase 1 green in staging | Compiles on `net10.0`, `EPiServer.CMS` `13.x`, `Commerce.Core` `15.x` |
| 3. Opti ID & Visual Builder | CMS 13 (`net10.0`) | Healthy CMS 13 startup | Opti ID SSO active; Visual Builder Experience/Elements registered |
| 4. Production Cutover | Optimizely DXP | Full QA & Graph parity | Zero 5xx errors, blue/green slot swap verified |

## Key Breaking Changes to Verify
- `IPaymentPlugin` / `IShippingPlugin` -> `IPaymentProcessor` / `IShipmentProcessor` in Commerce Connect 15.
- `EPiServer.Find` `SearchClient` -> `Optimizely.Graph.Client` GraphQL queries.
- Custom `ApplicationUser` tables -> **Opti ID** claims mapping.
