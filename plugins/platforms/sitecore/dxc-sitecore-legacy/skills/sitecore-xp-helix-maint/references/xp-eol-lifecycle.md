# Sitecore XP / XM Lifecycle & EOL Reference (2026)

## Support & End-of-Life Matrix

| Sitecore Version | Mainstream / Extended Status (as of late 2026) | Key Runtime Dependencies | Action Guidance |
| --- | --- | --- | --- |
| **Sitecore XP 9.x** | Mainstream EOL expired; extended/sustained support expired or paid legacy exception only | `.NET Framework 4.7.x / 4.8`, older Solr 7/8, Identity Server 4 | High EOL risk: prioritize Content SDK / SitecoreAI migration or emergency 10.4.1 step-up |
| **Sitecore XP 10.0 – 10.1** | **Mainstream EOL: December 31, 2026** | `.NET Framework 4.8`, Identity Server (.NET Core 3.1 EOL), Solr 8.4/8.8 | Urgent: migrate to SitecoreAI or upgrade to 10.4.1 before Dec 31, 2026; otherwise requires paid extended support |
| **Sitecore XP 10.2 – 10.3** | Active / approaching extended window | `.NET Framework 4.8`, Identity Server (.NET 6 EOL), Solr 8.11 | Plan upgrade to XP 10.4.1 (.NET 8 Identity) or direct Content SDK migration |
| **Sitecore XP 10.4 / 10.4.1** | Latest XP 10.4 maintenance release (10.4.1) | `.NET Framework 4.8` (CM/CD), **.NET 8** Identity Server, **Solr 9.8.1** | Supported landing zone for workloads requiring temporary XP retention |
| **Sitecore JSS Legacy (`@sitecore-jss/*`)** | Legacy headless SDK for XP 10.x / early XM Cloud | Node 18/20, Next.js Pages Router | Maintain security patches only; target `@sitecore-content-sdk/nextjs` 1.x+ for modernization |

## Paid Extended Support Model (June 2026+)

- Starting **June 2026**, Sitecore formalized a **paid extended support** model for customers remaining on aging XP 9.x / 10.0–10.1 versions past standard support windows.
- Paid extended support covers critical security advisories only and does **not** backport modern `.NET 8` Identity Server, `Solr 9.8.1`, or SitecoreAI SaaS capabilities.
- Always pair any paid extended support recommendation with an explicit sunset date and target-state `sitecore-xp-to-sitecoreai-bridge` wave plan.
