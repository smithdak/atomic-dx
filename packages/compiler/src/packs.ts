import type { DiscoveredPlugin, PackDefinition, ValidationIssue } from "./types.js";

export const PACK_TEMPLATES: Omit<PackDefinition, "plugins">[] = [
  {
    id: "strategy",
    displayName: "Strategy & Discovery",
    description: "Product discovery, domain architecture, content strategy, and governance.",
    platform: "universal",
    generation: "universal",
    roles: ["strategy", "architect"]
  },
  {
    id: "design",
    displayName: "Atomic Design & UX",
    description: "Vendor-neutral Atomic Design systems, Figma contracts, and UX accessibility specs.",
    platform: "universal",
    generation: "universal",
    roles: ["ux", "frontend"]
  },
  {
    id: "delivery",
    displayName: "BA & QA Delivery",
    description: "Business analysis acceptance criteria, content-model verification, and QA gates.",
    platform: "universal",
    generation: "universal",
    roles: ["ba", "qa"]
  },
  {
    id: "sitecore",
    displayName: "SitecoreAI / XM Cloud (Modern)",
    description: "Modern SitecoreAI / XM Cloud headless delivery using @sitecore-content-sdk/nextjs.",
    platform: "sitecore",
    generation: "modern",
    roles: ["architect", "dev", "frontend", "qa"]
  },
  {
    id: "sitecore-legacy",
    displayName: "Sitecore Legacy (XP / XM 9–10.4)",
    description: "Legacy Sitecore XP / XM 9–10.4 (net48, MVC, Helix, JSS) maintenance and hardening.",
    platform: "sitecore",
    generation: "legacy",
    roles: ["architect", "dev", "qa"]
  },
  {
    id: "sitecore-migrate",
    displayName: "Sitecore XP -> SitecoreAI Migrate",
    description: "Upgrade bridge from Sitecore XP / JSS to SitecoreAI Content SDK and XM Cloud.",
    platform: "sitecore",
    generation: "bridge",
    roles: ["migration", "architect", "dev"]
  },
  {
    id: "optimizely",
    displayName: "Optimizely CMS 13 + Graph (Modern)",
    description: "Modern Optimizely CMS 13 (net10.0) with Optimizely Graph and SaaS Core.",
    platform: "optimizely",
    generation: "modern",
    roles: ["architect", "dev", "frontend", "qa"]
  },
  {
    id: "optimizely-legacy",
    displayName: "Optimizely CMS 12 + Find (Legacy)",
    description: "Legacy Optimizely CMS 12 (net8.0) with EPiServer.Find and Commerce 14.",
    platform: "optimizely",
    generation: "legacy",
    roles: ["architect", "dev", "qa"]
  },
  {
    id: "optimizely-migrate",
    displayName: "Optimizely CMS 12 -> CMS 13 Migrate",
    description: "Upgrade bridge from Optimizely CMS 12 / Find to CMS 13 / Optimizely Graph.",
    platform: "optimizely",
    generation: "bridge",
    roles: ["migration", "architect", "dev"]
  },
  {
    id: "umbraco",
    displayName: "Umbraco 17 Bellissima (Modern)",
    description: "Modern Umbraco 17 (net10.0) with Bellissima Lit backoffice and Delivery API.",
    platform: "umbraco",
    generation: "modern",
    roles: ["architect", "dev", "frontend", "qa"]
  },
  {
    id: "umbraco-legacy",
    displayName: "Umbraco 13 LTS (Legacy)",
    description: "Legacy Umbraco 13 LTS (net8.0) with AngularJS App_Plugins backoffice extensions.",
    platform: "umbraco",
    generation: "legacy",
    roles: ["architect", "dev", "qa"]
  },
  {
    id: "umbraco-migrate",
    displayName: "Umbraco 13 -> Umbraco 17 Migrate",
    description: "Upgrade bridge from Umbraco 13 AngularJS App_Plugins to Umbraco 17 Lit Bellissima.",
    platform: "umbraco",
    generation: "bridge",
    roles: ["migration", "architect", "dev"]
  },
  {
    id: "commerce",
    displayName: "Agentic Commerce (UCP / ACP / MCP)",
    description: "B2B/B2C commerce contracts, UCP discovery, ACP delegated checkout, and MCP tools.",
    platform: "multi",
    generation: "modern",
    roles: ["commerce", "architect", "dev"]
  },
  {
    id: "frontend",
    displayName: "Composable Frontend",
    description: "Next.js, React, Lit Web Components, Core Web Vitals, and WCAG accessibility.",
    platform: "universal",
    generation: "modern",
    roles: ["frontend", "ux", "qa"]
  },
  {
    id: "migration",
    displayName: "Cross-DXP Migration",
    description: "Cross-platform content-model parity, URL redirect mapping, and cutover verification.",
    platform: "multi",
    generation: "bridge",
    roles: ["migration", "ba", "qa"]
  },
  {
    id: "launch-growth",
    displayName: "Launch & Growth",
    description: "Technical SEO, structured data, experimentation, telemetry, and production readiness.",
    platform: "universal",
    generation: "universal",
    roles: ["growth", "qa", "strategy"]
  },
  {
    id: "cloud-data-ai",
    displayName: "Cloud, Data & Enterprise AI",
    description: "Azure Cloud, Databricks/Fabric, Coveo AI Search & Context Architecture.",
    platform: "universal",
    generation: "modern",
    roles: ["cloud", "data-ai", "architect"]
  },
  {
    id: "managed-ops",
    displayName: "Managed Operations & Value Realization",
    description: "24x7 Managed SRE Support, Value Realization QBRs & Co-Delivery.",
    platform: "universal",
    generation: "universal",
    roles: ["ops", "qa", "growth"]
  },
  {
    id: "agency-operator",
    displayName: "1-Human-Operator Full Agency Command",
    description: "Default delegation command center combining core skillshift, SecOps guardrails, strategy/presales, and BA delivery governance.",
    platform: "universal",
    generation: "universal",
    roles: ["strategy", "ba", "architect"]
  }
];

function pluginMatchesPackByRule(plugin: DiscoveredPlugin, pack: Omit<PackDefinition, "plugins">): boolean {
  const m = plugin.manifest;

  if (Array.isArray(m.packs) && m.packs.length > 0) {
    return m.packs.includes(pack.id);
  }

  const sharesRole = m.roles.some((r) => pack.roles.includes(r));
  if (!sharesRole) return false;

  if (pack.id === "sitecore") return m.platform === "sitecore" && m.generation === "modern";
  if (pack.id === "sitecore-legacy") return m.platform === "sitecore" && m.generation === "legacy";
  if (pack.id === "sitecore-migrate") {
    return m.platform === "sitecore" && m.roles.includes("migration");
  }
  if (pack.id === "optimizely") return m.platform === "optimizely" && m.generation === "modern";
  if (pack.id === "optimizely-legacy") return m.platform === "optimizely" && m.generation === "legacy";
  if (pack.id === "optimizely-migrate") {
    return m.platform === "optimizely" && m.roles.includes("migration");
  }
  if (pack.id === "umbraco") return m.platform === "umbraco" && m.generation === "modern";
  if (pack.id === "umbraco-legacy") return m.platform === "umbraco" && m.generation === "legacy";
  if (pack.id === "umbraco-migrate") {
    return m.platform === "umbraco" && m.roles.includes("migration");
  }
  if (pack.id === "commerce") return m.roles.includes("commerce");
  if (pack.id === "frontend") return m.roles.includes("frontend") && m.generation !== "legacy";
  if (pack.id === "migration") return m.roles.includes("migration");
  if (pack.id === "launch-growth") return m.roles.includes("growth");
  if (pack.id === "cloud-data-ai") return m.roles.includes("cloud") || m.roles.includes("data-ai");
  if (pack.id === "managed-ops") return m.roles.includes("ops");
  if (pack.id === "agency-operator") {
    return (
      m.platform === "universal" &&
      m.generation !== "legacy" &&
      (m.roles.includes("strategy") || m.roles.includes("ba") || m.name === "atomic-core" || m.name === "atomic-secops")
    );
  }

  // Universal role packs: strategy, design, delivery
  return m.platform === "universal" && m.generation !== "legacy";
}

export function resolvePacks(plugins: DiscoveredPlugin[]): {
  packs: PackDefinition[];
  issues: ValidationIssue[];
} {
  const issues: ValidationIssue[] = [];
  const byName = new Map(plugins.map((p) => [p.manifest.name, p]));

  const packs: PackDefinition[] = PACK_TEMPLATES.map((template) => {
    const members = plugins
      .filter((p) => pluginMatchesPackByRule(p, template))
      .map((p) => p.manifest.name)
      .sort((a, b) => a.localeCompare(b));

    // Validate no conflictsWith pairs inside the same pack
    for (let i = 0; i < members.length; i++) {
      const a = byName.get(members[i]);
      if (!a) continue;
      for (let j = i + 1; j < members.length; j++) {
        const b = byName.get(members[j]);
        if (!b) continue;
        if (
          a.manifest.conflictsWith.includes(b.manifest.name) ||
          b.manifest.conflictsWith.includes(a.manifest.name)
        ) {
          issues.push({
            severity: "error",
            plugin: a.manifest.name,
            field: "packs",
            message: `Pack '${template.id}' contains conflicting plugins '${a.manifest.name}' and '${b.manifest.name}'.`
          });
        }
      }
    }

    return {
      ...template,
      plugins: members
    };
  });

  // Ensure any explicit pack IDs on plugins refer to known packs
  const knownPackIds = new Set(PACK_TEMPLATES.map((p) => p.id));
  for (const p of plugins) {
    for (const packId of p.manifest.packs ?? []) {
      if (!knownPackIds.has(packId)) {
        issues.push({
          severity: "error",
          plugin: p.manifest.name,
          field: "packs",
          message: `Unknown pack ID '${packId}' declared in plugin manifest.`
        });
      }
    }
  }

  return { packs, issues };
}
