import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { PACK_TEMPLATES, resolvePacks } from "./packs.js";
import type { Generation, PackDefinition, Platform, Role } from "./types.js";
import { discoverPlugins } from "./validate.js";

export interface PlaybookPhase {
  step: number;
  id: string;
  title: string;
  ownerAgent: string;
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
    roles: Role[];
    stepIds: string[];
  }>;
  phases: PlaybookPhase[];
  clientOutcomes: string[];
  nextCommands: string[];
}

const PLATFORM_SPECIALISTS: Record<Exclude<Platform, "universal">, { modern: string; legacy: string }> = {
  sitecore: { modern: "sitecore-arch-reviewer", legacy: "sitecore-legacy-specialist" },
  optimizely: { modern: "optimizely-arch-reviewer", legacy: "optimizely-legacy-specialist" },
  umbraco: { modern: "umbraco-arch-reviewer", legacy: "umbraco-legacy-specialist" }
};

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
): Promise<{ teamCount: number; specialists: TeamSpecialist[] }> {
  const { packs, plugins } = await loadPacksAndPlugins(rootDir);

  const packsByPlugin = new Map<string, string[]>();
  for (const pack of packs) {
    for (const pluginName of pack.plugins) {
      const arr = packsByPlugin.get(pluginName) ?? [];
      arr.push(pack.id);
      packsByPlugin.set(pluginName, arr);
    }
  }

  const specialists: TeamSpecialist[] = [];
  for (const plugin of plugins) {
    const agentList = plugin.agents.length > 0 ? plugin.agents : [plugin.name];
    for (const agentName of agentList) {
      specialists.push({
        agent: agentName,
        plugin: plugin.name,
        displayName: plugin.displayName,
        description: plugin.agentDescriptions[agentName] ?? plugin.description,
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

  filtered.sort((a, b) => a.plugin.localeCompare(b.plugin) || a.agent.localeCompare(b.agent));
  return {
    teamCount: filtered.length,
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

function specializePhaseAgent(ownerAgent: string, platform: Platform, generation: Generation): string {
  if (platform === "universal") return ownerAgent;
  const targetSpec =
    generation === "legacy" ? PLATFORM_SPECIALISTS[platform].legacy : PLATFORM_SPECIALISTS[platform].modern;
  const allPlatformAgents = new Set(
    Object.values(PLATFORM_SPECIALISTS).flatMap((pair) => [pair.modern, pair.legacy])
  );
  if (
    ownerAgent === "platform-arch-reviewer" ||
    ownerAgent === "dxp-architect" ||
    allPlatformAgents.has(ownerAgent)
  ) {
    return targetSpec;
  }
  return ownerAgent;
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

  const phases = selected.phases.map((phase) => ({
    ...phase,
    ownerAgent: specializePhaseAgent(phase.ownerAgent, platform, generation)
  }));

  const { specialists } = await listTeam(options.rootDir);
  const teamByAgent = new Map(specialists.map((s) => [s.agent, s]));

  const assignmentMap = new Map<
    string,
    { agent: string; plugin: string; roles: Role[]; stepIds: string[] }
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
