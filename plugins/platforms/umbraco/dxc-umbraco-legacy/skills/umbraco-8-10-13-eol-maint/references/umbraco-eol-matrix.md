# Umbraco 8 / 10 / 13 LTS EOL & XLTS Reference Matrix

| Umbraco Version | Underlying Runtime | Runtime EOL | Umbraco Standard EOL | XLTS / Extended Status | Recommended Action |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Umbraco 8.x** | `.NET Framework 4.7.2 / 4.8` | Vendor OS lifecycle | **Feb 24, 2025** | Ended (custom advisory only) | Isolate `/umbraco`, freeze features, migrate schema & content to Umbraco 17 LTS. |
| **Umbraco 10.x** | `.NET 6` (`net6.0`) | **Nov 12, 2024** | **Jun 16, 2025** | Ended | Immediate runtime/CMS risk; upgrade via v13 schema hop to Umbraco 17 LTS. |
| **Umbraco 13 LTS** | `.NET 8` (`net8.0`) | **Nov 10, 2026** | **Dec 14, 2026** | **Umbraco XLTS** available | **Double-whammy window**: verify cumulative 13.x security patches, contract XLTS if cutover slips past Dec 2026, execute v13 -> v17 bridge. |

## XLTS Triage Checklist

1. Confirm `Umbraco.Cms` is pinned to the latest cumulative `13.x` security patch.
2. Audit third-party NuGet add-ons for `.NET 8` and `Umbraco 13` security advisories.
3. Lock `/umbraco` backoffice behind WAF / VPN / Entra ID conditional access for any estate still on `net8.0` after Nov 10, 2026.
4. Track AngularJS `App_Plugins` blast radius before scheduling the v17 Bellissima rewrite.
