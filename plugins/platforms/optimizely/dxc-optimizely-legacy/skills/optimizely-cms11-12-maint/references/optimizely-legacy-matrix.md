# Optimizely Legacy Support & EOL Matrix

| Platform Component | Target Framework | Key Packages | EOL / Milestone | Required Action |
| :--- | :--- | :--- | :--- | :--- |
| Optimizely CMS 11 | `.NET Framework 4.8` (`net48`) | `EPiServer.CMS` `11.x` | **EOL April 10, 2026** | Security freeze; plan migration to CMS 13 or SaaS CMS |
| Optimizely CMS 12 | `.NET 8` (`net8.0`) | `EPiServer.CMS` `12.x` | **EOL November 2026** | Bridge to CMS 13 (`net10.0`) + Opti ID + Visual Builder |
| Optimizely Commerce 14 (<14.46) | `.NET 8` (`net8.0`) | `EPiServer.Commerce.Core` `< 14.46.0` | **Blocked for .NET 10** | Upgrade to `14.46.0+` to remove `BinaryFormatter` |
| Optimizely Commerce 14 (14.46+) | `.NET 8` (`net8.0`) | `EPiServer.Commerce.Core` `>= 14.46.0` | **.NET 10 Bridge Ready** | Convert custom binary payloads to `System.Text.Json` |
| EPiServer.Find | `net48` / `net8.0` | `EPiServer.Find` `13.x` / `16.x` | **Legacy Search** | Maintain only; migrate queries to Optimizely Graph |

## Commerce 14.46.0+ Remediation Checklist
1. Bump `EPiServer.Commerce.Core` to `14.46.0` or higher while still on CMS 12 (`net8.0`).
2. Run database/cart serialization migration jobs so legacy `BinaryFormatter` blobs are converted to JSON.
3. Remove custom `[Serializable]` attributes paired with `BinaryFormatter` in payment/shipment plugins.
4. Validate checkout regression tests before advancing to Commerce Connect 15 (`net10.0`).
