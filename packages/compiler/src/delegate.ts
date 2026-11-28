import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { PACK_TEMPLATES, resolvePacks } from "./packs.js";
import type { Generation, PackDefinition, Platform, Role } from "./types.js";
import { discoverPlugins } from "./validate.js";

export type IsolationBoundary =
  | "main-loop"
  | "context-quarantine"
  | "adversarial-security"
  | "independent-review";

export interface PlaybookPhase {
  step: number;
  id: string;
  title: string;
  ownerAgent: string;
  isolationBoundary: IsolationBoundary;
  skills: string[];
  parallelWith: string[];
  inputs: string[];
  outputs: string[];
  verifierCommand?: string;
  humanApprovalGate: boolean;
  gatePrompt?: string;
}

export interface PlaybookDefinition {
  id: string;
  title: string;
  summary: string;
  clientOutcomes: string[];
  triggerKeywords: string[];
  recommendedPacks: string[];
  estimatedHumanCheckpoints: number;
  phases: PlaybookPhase[];
}

export interface TeamSpecialist {
  agent: string;
  plugin: string;
  displayName: string;
  description: string;
  isolationBoundary: IsolationBoundary;
  platform: Platform;
  generation: Generation;
  roles: Role[];
  packs: string[];
  capabilities: {
    humanApprovalRequired: boolean;
    externalNetworkEgress: boolean;
    readOnly: boolean;
  };
  skills: string[];
}

export interface PlanDelegationOptions {
  rootDir: string;
  objective?: string;
  playbookId?: string;
  clientSlug?: string;
  platform?: Platform;
  generation?: Generation;
}

export interface DelegationPlan {
  ok: true;
  objective: string;
  playbookId: string;
  playbookTitle: string;
  summary: string;
  matchReason: string;
  clientSlug?: string;
  platform: Platform;
  generation: Generation;
  recommendedPacks: string[];
  excludedConflictingPlugins: string[];
  humanCheckpoints: number;
  specialistsAssigned: Array<{
    agent: string;
    plugin: string;
    isolationBoundary: IsolationBoundary;
    roles: Role[];
    stepIds: string[];
  }>;
  phases: PlaybookPhase[];
  clientOutcomes: string[];
  nextCommands: string[];
}

const AGENT_ISOLATION_BOUNDARIES: Record<string, IsolationBoundary> = {
  "principal-fde": "main-loop",
  "estate-scout": "context-quarantine",
  "secops-auditor": "adversarial-security",
  "independent-reviewer": "independent-review"
};

const AGENT_SORT_ORDER: Record<string, number> = {
  "principal-fde": 0,
  "estate-scout": 1,
  "secops-auditor": 2,
  "independent-reviewer": 3
};

const PLATFORM_SKILLS: Record<
  Exclude<Platform, "universal">,
  { modern: string[]; legacy: string[]; bridge: string[]; commerce: string }
> = {
  sitecore: {
    modern: ["sitecore-content-sdk-arch", "sitecore-mcp-orchestrator"],
    legacy: ["sitecore-xp-eol-triage", "sitecore-xp-helix-maint"],
    bridge: ["sitecore-xp-to-sitecoreai-bridge"],
    commerce: "sitecore-ordercloud-b2b"
  },
  optimizely: {
    modern: ["optimizely-cms13-graph-arch", "optimizely-mark-experimentation-geo"],
    legacy: ["optimizely-cms11-12-maint", "optimizely-find-to-graph-migrator"],
    bridge: ["optimizely-12-to-13-bridge"],
    commerce: "optimizely-commerce-15-configured"
  },
  umbraco: {
    modern: ["umbraco-17-lts-compose", "umbraco-mcp-chaining-ops"],
    legacy: ["umbraco-8-10-13-eol-maint", "umbraco-angularjs-inventory"],
    bridge: ["umbraco-13-to-17-bridge"],
    commerce: "umbraco-bellissima-commerce"
  }
};

function allSkillsForPlatform(platform: Exclude<Platform, "universal">): Set<string> {
  const entry = PLATFORM_SKILLS[platform];
  return new Set([...entry.modern, ...entry.legacy, ...entry.bridge, entry.commerce]);
}

function tokenize(input: string): string[] {
  return input
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((t) => t.length >= 2);
}

async function readAgentDescription(pluginDir: string, agentName: string): Promise<string | undefined> {
  const mdPath = path.join(pluginDir, "agents", `${agentName}.md`);
  try {
    const raw = await readFile(mdPath, "utf8");
    const fmMatch = raw.match(/^---\r?\n([\s\S]*?)\r?\n---/);
    if (!fmMatch) return undefined;
    const descMatch = fmMatch[1].match(/^description:\s*(.+)$/m);
    if (!descMatch) return undefined;
    return descMatch[1].trim().replace(/^["']|["']$/g, "");
  } catch {
    return undefined;
  }
}

export async function loadPlaybooks(rootDir: string): Promise<PlaybookDefinition[]> {
  const playbooksDir = path.join(rootDir, "playbooks");
  let entries;
  try {
    entries = await readdir(playbooksDir, { withFileTypes: true });
  } catch {
    return [];
  }

  const files = entries
    .filter((e) => e.isFile() && e.name.endsWith(".json"))
    .map((e) => e.name)
    .sort((a, b) => a.localeCompare(b));

  const playbooks: PlaybookDefinition[] = [];
  for (const file of files) {
    const raw = await readFile(path.join(playbooksDir, file), "utf8");
    playbooks.push(JSON.parse(raw) as PlaybookDefinition);
  }
  return playbooks;
}

async function loadPacksAndPlugins(rootDir: string): Promise<{
  packs: PackDefinition[];
  plugins: Array<{
    name: string;
    displayName: string;
    description: string;
    platform: Platform;
    generation: Generation;
    roles: Role[];
    skills: string[];
    agents: string[];
    capabilities: {
      humanApprovalRequired: boolean;
      externalNetworkEgress: boolean;
      readOnly: boolean;
    };
    source: string;
    agentDescriptions: Record<string, string>;
  }>;
}> {
  const discovered = await discoverPlugins(rootDir);
  const discoveredByName = new Map(discovered.map((d) => [d.manifest.name, d]));

  let packs: PackDefinition[] | undefined;
  try {
    const rawPacks = await readFile(path.join(rootDir, "packs.json"), "utf8");
    const parsed = JSON.parse(rawPacks) as { packs?: PackDefinition[] };
    if (Array.isArray(parsed.packs) && parsed.packs.length === PACK_TEMPLATES.length) {
      packs = parsed.packs;
    }
  } catch {
    // Fallback to live resolution
  }
  if (!packs) {
    packs = resolvePacks(discovered).packs;
  }

  let registryPlugins:
    | Array<{
        name: string;
        displayName: string;
        description: string;
        platform: Platform;
        generation: Generation;
        roles: Role[];
        skills: string[];
        agents: string[];
        capabilities: {
          humanApprovalRequired: boolean;
          externalNetworkEgress: boolean;
          readOnly: boolean;
        };
        source: string;
      }>
    | undefined;

  try {
    const rawReg = await readFile(path.join(rootDir, "registry.json"), "utf8");
    const parsed = JSON.parse(rawReg) as { plugins?: typeof registryPlugins };
    if (Array.isArray(parsed.plugins) && parsed.plugins.length === discovered.length) {
      registryPlugins = parsed.plugins;
    }
  } catch {
    // Fallback to live discovery
  }

  if (!registryPlugins) {
    registryPlugins = discovered.map((d) => ({
      name: d.manifest.name,
      displayName: d.manifest.displayName,
      description: d.manifest.description,
      platform: d.manifest.platform,
      generation: d.manifest.generation,
      roles: d.manifest.roles,
      skills: d.manifest.skills.map((s) => s.name),
      agents: (d.manifest.agents ?? []).map((a) => a.name),
      capabilities: {
        humanApprovalRequired: d.manifest.capabilities.humanApprovalRequired,
        externalNetworkEgress: d.manifest.capabilities.externalNetworkEgress,
        readOnly: d.manifest.capabilities.readOnly ?? false
      },
      source: d.relativePluginDir
    }));
  }

  const enriched = await Promise.all(
    registryPlugins.map(async (p) => {
      const disc = discoveredByName.get(p.name);
      const agentDescriptions: Record<string, string> = {};
      for (const a of disc?.manifest.agents ?? []) {
        if (a.name && a.description) {
          agentDescriptions[a.name] = a.description;
        }
      }
      if (disc) {
        for (const agentName of p.agents) {
          if (!agentDescriptions[agentName]) {
            const fmDesc = await readAgentDescription(disc.pluginDir, agentName);
            if (fmDesc) agentDescriptions[agentName] = fmDesc;
          }
        }
      }
      return { ...p, agentDescriptions };
    })
  );

  return { packs, plugins: enriched };
}

export async function listTeam(
  rootDir: string,
  filters: { role?: string; platform?: string } = {}
): Promise<{
  teamCount: number;
  totalPlugins: number;
  totalSkills: number;
  specialists: TeamSpecialist[];
}> {
  const { packs, plugins } = await loadPacksAndPlugins(rootDir);

  const packsByPlugin = new Map<string, string[]>();
  for (const pack of packs) {
    for (const pluginName of pack.plugins) {
      const arr = packsByPlugin.get(pluginName) ?? [];
      arr.push(pack.id);
      packsByPlugin.set(pluginName, arr);
    }
  }

  const totalPlugins = plugins.length;
  const totalSkills = plugins.reduce((sum, p) => sum + p.skills.length, 0);

  const specialists: TeamSpecialist[] = [];
  for (const plugin of plugins) {
    if (!Array.isArray(plugin.agents) || plugin.agents.length === 0) {
      continue;
    }
    for (const agentName of plugin.agents) {
      specialists.push({
        agent: agentName,
        plugin: plugin.name,
        displayName: plugin.displayName,
        description: plugin.agentDescriptions[agentName] ?? plugin.description,
        isolationBoundary: AGENT_ISOLATION_BOUNDARIES[agentName] ?? "main-loop",
        platform: plugin.platform,
        generation: plugin.generation,
        roles: plugin.roles,
        packs: (packsByPlugin.get(plugin.name) ?? []).sort(),
        capabilities: plugin.capabilities,
        skills: plugin.skills
      });
    }
  }

  const roleFilter = filters.role?.trim().toLowerCase();
  const platformFilter = filters.platform?.trim().toLowerCase();

  const filtered = specialists.filter((s) => {
    if (roleFilter && !s.roles.some((r) => r.toLowerCase() === roleFilter)) {
      return false;
    }
    if (platformFilter && s.platform.toLowerCase() !== platformFilter) {
      return false;
    }
    return true;
  });

  filtered.sort(
    (a, b) =>
      (AGENT_SORT_ORDER[a.agent] ?? 99) - (AGENT_SORT_ORDER[b.agent] ?? 99) ||
      a.agent.localeCompare(b.agent)
  );

  return {
    teamCount: filtered.length,
    totalPlugins,
    totalSkills,
    specialists: filtered
  };
}

function inferPlatformFromText(text: string): Platform {
  const lower = text.toLowerCase();
  if (lower.includes("sitecore") || lower.includes("xm cloud") || lower.includes("ordercloud")) return "sitecore";
  if (lower.includes("optimizely") || lower.includes("episerver")) return "optimizely";
  if (lower.includes("umbraco") || lower.includes("bellissima")) return "umbraco";
  return "universal";
}

function inferGenerationFromText(text: string, playbookId: string): Generation {
  const lower = text.toLowerCase();
  if (
    lower.includes("legacy") ||
    lower.includes("eol") ||
    lower.includes("xp ") ||
    lower.includes("cms 12") ||
    lower.includes("umbraco 13") ||
    lower.includes("angularjs") ||
    lower.includes("episerver.find")
  ) {
    return "legacy";
  }
  if (playbookId === "legacy-eol-modernization") return "legacy";
  return "modern";
}

function scorePlaybook(playbook: PlaybookDefinition, objective: string): number {
  const objLower = objective.toLowerCase().trim();
  if (!objLower) return 0;
  if (objLower === playbook.id.toLowerCase()) return 1000;

  const objTokens = new Set(tokenize(objective));
  let score = 0;

  for (const kw of playbook.triggerKeywords) {
    const kwLower = kw.toLowerCase();
    if (objLower.includes(kwLower)) {
      score += 5;
      continue;
    }
    const kwTokens = tokenize(kw);
    for (const t of kwTokens) {
      if (objTokens.has(t)) score += 2;
    }
  }

  for (const t of tokenize(`${playbook.id} ${playbook.title} ${playbook.summary}`)) {
    if (objTokens.has(t)) score += 1;
  }
  return score;
}

function resolvePlatformPack(platform: Platform, generation: Generation, playbookId: string): string | undefined {
  if (platform === "universal") return undefined;
  if (playbookId === "legacy-eol-modernization") {
    return `${platform}-migrate`;
  }
  return generation === "legacy" ? `${platform}-legacy` : platform;
}

function augmentPhaseSkills(
  phase: PlaybookPhase,
  platform: Platform,
  generation: Generation,
  playbookId: string
): string[] {
  const baseSkills = Array.isArray(phase.skills) ? [...phase.skills] : [];
  if (platform === "universal" || phase.isolationBoundary === "adversarial-security") {
    return baseSkills;
  }

  const otherPlatforms = (["sitecore", "optimizely", "umbraco"] as const).filter((p) => p !== platform);
  const otherPlatformSkills = new Set<string>();
  for (const other of otherPlatforms) {
    for (const sk of allSkillsForPlatform(other)) {
      otherPlatformSkills.add(sk);
    }
  }

  const cleaned = baseSkills.filter((sk) => !otherPlatformSkills.has(sk));
  const platformSkillPool = PLATFORM_SKILLS[platform];
  const additions: string[] = [];

  if (phase.isolationBoundary === "context-quarantine") {
    if (generation === "legacy" || playbookId === "legacy-eol-modernization") {
      if (phase.id.includes("inventory")) {
        additions.push(...platformSkillPool.bridge, platformSkillPool.legacy[1]);
      } else {
        additions.push(platformSkillPool.legacy[0]);
      }
    } else if (phase.id.includes("rfp")) {
      additions.push(platformSkillPool.modern[0]);
    }
  } else if (phase.isolationBoundary === "main-loop") {
    if (generation === "legacy" && playbookId !== "legacy-eol-modernization") {
      additions.push(platformSkillPool.legacy[0]);
    } else if (phase.id.includes("commerce") || phase.id.includes("b2b")) {
      additions.push(platformSkillPool.commerce);
    } else if (
      phase.id.includes("schema") ||
      phase.id.includes("foundation") ||
      phase.id.includes("build") ||
      phase.id.includes("arch") ||
      phase.id.includes("storefront")
    ) {
      additions.push(platformSkillPool.modern[0]);
    }
  } else if (phase.isolationBoundary === "independent-review") {
    if (generation === "legacy" && playbookId !== "legacy-eol-modernization") {
      additions.push(platformSkillPool.legacy[0]);
    } else {
      additions.push(platformSkillPool.modern[0]);
    }
  }

  const merged = [...new Set([...cleaned, ...additions])];
  return merged.length > 0 ? merged : baseSkills;
}

export async function planDelegation(options: PlanDelegationOptions): Promise<DelegationPlan>;
export async function planDelegation(
  rootDir: string,
  options?: Omit<PlanDelegationOptions, "rootDir">
): Promise<DelegationPlan>;
export async function planDelegation(
  rootDirOrOptions: string | PlanDelegationOptions,
  maybeOptions: Omit<PlanDelegationOptions, "rootDir"> = {}
): Promise<DelegationPlan> {
  const options: PlanDelegationOptions =
    typeof rootDirOrOptions === "string"
      ? { rootDir: rootDirOrOptions, ...maybeOptions }
      : rootDirOrOptions;
  const playbooks = await loadPlaybooks(options.rootDir);
  if (playbooks.length === 0) {
    throw new Error(`No playbooks found in ${path.join(options.rootDir, "playbooks")}`);
  }

  const objective = (options.objective ?? options.playbookId ?? "rfp-to-proposal").trim();
  let selected: PlaybookDefinition | undefined;
  let matchReason = "";

  if (options.playbookId) {
    selected = playbooks.find((p) => p.id === options.playbookId);
    if (!selected) {
      throw new Error(
        `Unknown playbook '${options.playbookId}'. Available: ${playbooks.map((p) => p.id).join(", ")}`
      );
    }
    matchReason = `explicit playbookId '${options.playbookId}'`;
  } else {
    const exactIdMatch = playbooks.find((p) => p.id.toLowerCase() === objective.toLowerCase());
    if (exactIdMatch) {
      selected = exactIdMatch;
      matchReason = `exact playbook id match '${exactIdMatch.id}'`;
    } else {
      const scored = playbooks
        .map((pb) => ({ pb, score: scorePlaybook(pb, objective) }))
        .sort((a, b) => b.score - a.score || a.pb.id.localeCompare(b.pb.id));
      selected = scored[0].pb;
      matchReason =
        scored[0].score > 0
          ? `keyword/intent match (score=${scored[0].score})`
          : `default command playbook fallback ('${selected.id}')`;
    }
  }

  const platform: Platform = options.platform ?? inferPlatformFromText(objective);
  const generation: Generation =
    options.generation ?? (platform === "universal" ? "universal" : inferGenerationFromText(objective, selected.id));

  const recommendedPacks = [...selected.recommendedPacks];
  const platformPack = resolvePlatformPack(platform, generation, selected.id);
  if (platformPack && !recommendedPacks.includes(platformPack)) {
    recommendedPacks.push(platformPack);
  }
  if (!recommendedPacks.includes("agency-operator")) {
    recommendedPacks.unshift("agency-operator");
  }

  const excludedConflictingPlugins: string[] = [];
  if (platform !== "universal") {
    if (generation === "legacy" && selected.id !== "legacy-eol-modernization") {
      excludedConflictingPlugins.push(`dxc-${platform}`);
    } else {
      excludedConflictingPlugins.push(`dxc-${platform}-legacy`);
    }
  }

  const phases: PlaybookPhase[] = selected.phases.map((phase) => ({
    ...phase,
    isolationBoundary:
      phase.isolationBoundary ?? AGENT_ISOLATION_BOUNDARIES[phase.ownerAgent] ?? "main-loop",
    skills: augmentPhaseSkills(phase, platform, generation, selected.id)
  }));

  const { specialists } = await listTeam(options.rootDir);
  const teamByAgent = new Map(specialists.map((s) => [s.agent, s]));

  const assignmentMap = new Map<
    string,
    {
      agent: string;
      plugin: string;
      isolationBoundary: IsolationBoundary;
      roles: Role[];
      stepIds: string[];
    }
  >();
  for (const phase of phases) {
    const existing = assignmentMap.get(phase.ownerAgent);
    if (existing) {
      existing.stepIds.push(phase.id);
    } else {
      const spec = teamByAgent.get(phase.ownerAgent);
      assignmentMap.set(phase.ownerAgent, {
        agent: phase.ownerAgent,
        plugin: spec?.plugin ?? "atomic-core",
        isolationBoundary:
          spec?.isolationBoundary ??
          phase.isolationBoundary ??
          AGENT_ISOLATION_BOUNDARIES[phase.ownerAgent] ??
          "main-loop",
        roles: spec?.roles ?? ["architect"],
        stepIds: [phase.id]
      });
    }
  }

  const primaryPack = platformPack ?? recommendedPacks[0] ?? "agency-operator";
  const nextCommands: string[] = [];
  if (options.clientSlug) {
    nextCommands.push(`atomic-dx init-client ${options.clientSlug} --pack ${primaryPack}`);
  }
  nextCommands.push(`atomic-dx install-cmd --pack ${primaryPack}`);
  for (const phase of phases) {
    if (phase.verifierCommand) {
      nextCommands.push(phase.verifierCommand);
    }
  }

  const humanCheckpoints = phases.filter((p) => p.humanApprovalGate).length || selected.estimatedHumanCheckpoints;

  return {
    ok: true,
    objective,
    playbookId: selected.id,
    playbookTitle: selected.title,
    summary: selected.summary,
    matchReason,
    ...(options.clientSlug ? { clientSlug: options.clientSlug } : {}),
    platform,
    generation,
    recommendedPacks,
    excludedConflictingPlugins,
    humanCheckpoints,
    specialistsAssigned: [...assignmentMap.values()],
    phases,
    clientOutcomes: selected.clientOutcomes,
    nextCommands: [...new Set(nextCommands)]
  };
}

export const buildDelegationPlan = planDelegation;
