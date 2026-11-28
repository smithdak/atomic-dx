# Optimizely Legacy & Upgrade Bridge Rules (`dxc-optimizely-legacy`)

- **Scope & Separation**: Use this plugin ONLY for Optimizely CMS 11 (`net48`), CMS 12 (`net8.0`), Commerce 14 (`14.x`), `EPiServer.Find`, and upgrade bridges to CMS 13 / Commerce Connect 15 (`.NET 10`). Never mix with `dxc-optimizely`.
- **2026 EOL Urgency**: Flag CMS 11 (`.NET Framework`, EOL April 10, 2026) and CMS 12 (`.NET 8`, EOL November 2026) in every stabilization or upgrade assessment.
- **Commerce 14 Remediation**: Before bridging Commerce 14 to `.NET 10` / Commerce Connect 15, require upgrading to **`EPiServer.Commerce.Core` `14.46.0+`** to remove `BinaryFormatter` dependencies and migrate serialized order/cart metadata to JSON (`System.Text.Json`).
- **EPiServer.Find Discipline**: In maintenance-only tasks, keep existing `EPiServer.Find` (`16.x` / `13.x`) queries stable without introducing new `EPiServer.Find` dependencies in net-new features; map all net-new search and migration plans to **Optimizely Graph**.
- **Read-Only Audit Posture**: Run deterministic local `.mjs` scanners against `.csproj`, `packages.config`, and `.cs` sources before proposing code rewrites.
