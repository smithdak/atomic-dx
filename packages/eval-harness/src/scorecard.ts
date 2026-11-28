import { promises as fs } from 'node:fs';
import path from 'node:path';
import type { DriftFlag } from './drift.js';
import type { TriggerCollision } from './trigger-eval.js';

export interface PluginEvalSummary {
  plugin: string;
  skillsEvaluated: number;
  triggerRecall: number;
  triggerPrecision: number;
  triggerF1: number;
  tasksPassed: number;
  tasksTotal: number;
  avgBaselinePassAt1: number;
  avgCurrentPassAt1: number;
  deltaPassAt1: number;
  driftStatus: 'healthy' | 'candidate-for-deprecation';
}

export interface EvalReport {
  ok: boolean;
  generatedAt: string;
  mode: 'deterministic' | 'live';
  aggregate: {
    pluginsEvaluated: number;
    skillsEvaluated: number;
    triggerRecall: number;
    triggerPrecision: number;
    triggerF1: number;
    collisionCount: number;
    tasksPassed: number;
    tasksTotal: number;
    driftFlagCount: number;
  };
  plugins: PluginEvalSummary[];
  collisions: TriggerCollision[];
  driftFlags: DriftFlag[];
}

const START_MARKER = '<!-- SCORECARD:START -->';
const END_MARKER = '<!-- SCORECARD:END -->';
const HTML_START_MARKER = '/* SCORECARD_DATA:START */';
const HTML_END_MARKER = '/* SCORECARD_DATA:END */';
const HTML_PACKS_START_MARKER = '/* PACKS_DATA:START */';
const HTML_PACKS_END_MARKER = '/* PACKS_DATA:END */';
const HTML_TEAM_START_MARKER = '/* TEAM_DATA:START */';
const HTML_TEAM_END_MARKER = '/* TEAM_DATA:END */';
const HTML_PLAYBOOKS_START_MARKER = '/* PLAYBOOKS_DATA:START */';
const HTML_PLAYBOOKS_END_MARKER = '/* PLAYBOOKS_DATA:END */';

type IsolationBoundary =
  | 'main-loop'
  | 'context-quarantine'
  | 'adversarial-security'
  | 'independent-review';

interface RegistryPluginRecord {
  name: string;
  skills?: string[];
  agents?: string[];
  [key: string]: unknown;
}

interface RegistryFileShape {
  schemaVersion?: string;
  generatedAt?: string;
  pluginCount?: number;
  plugins?: RegistryPluginRecord[];
}

const AGENT_ISOLATION_BOUNDARIES: Record<string, IsolationBoundary> = {
  'principal-fde': 'main-loop',
  'estate-scout': 'context-quarantine',
  'secops-auditor': 'adversarial-security',
  'independent-reviewer': 'independent-review',
};

const PLUGIN_FALLBACK_BOUNDARIES: Record<string, IsolationBoundary> = {
  'atomic-core': 'main-loop',
  'dxc-migration-data': 'context-quarantine',
  'atomic-secops': 'adversarial-security',
  'dxc-qa-launch-growth': 'independent-review',
};

const BOUNDARY_SORT_ORDER: Record<IsolationBoundary, number> = {
  'main-loop': 0,
  'context-quarantine': 1,
  'adversarial-security': 2,
  'independent-review': 3,
};

function resolveIsolationBoundary(plugin: RegistryPluginRecord): IsolationBoundary {
  const primaryAgent = Array.isArray(plugin.agents) ? plugin.agents[0] : undefined;
  if (primaryAgent && AGENT_ISOLATION_BOUNDARIES[primaryAgent]) {
    return AGENT_ISOLATION_BOUNDARIES[primaryAgent];
  }
  return PLUGIN_FALLBACK_BOUNDARIES[plugin.name] ?? 'main-loop';
}

function buildTeamDataPayload(registryJson: RegistryFileShape, fallbackGeneratedAt: string) {
  const allPlugins = Array.isArray(registryJson.plugins) ? registryJson.plugins : [];
  const totalPlugins = allPlugins.length;
  const totalSkills = allPlugins.reduce(
    (sum, p) => sum + (Array.isArray(p.skills) ? p.skills.length : 0),
    0
  );

  const agentPlugins = allPlugins
    .filter((p) => Array.isArray(p.agents) && p.agents.length > 0)
    .map((p) => ({
      ...p,
      isolationBoundary: resolveIsolationBoundary(p),
    }))
    .sort(
      (a, b) =>
        BOUNDARY_SORT_ORDER[a.isolationBoundary] - BOUNDARY_SORT_ORDER[b.isolationBoundary] ||
        a.name.localeCompare(b.name)
    );

  return {
    schemaVersion: registryJson.schemaVersion ?? '1.0.0',
    generatedAt: registryJson.generatedAt ?? fallbackGeneratedAt,
    pluginCount: agentPlugins.length,
    summary: {
      architecture: '1 Principal FDE + 3 Isolation Boundaries',
      totalPlugins,
      totalSkills,
    },
    plugins: agentPlugins,
  };
}

function replaceHtmlMarkerBlock(
  content: string,
  startMarker: string,
  endMarker: string,
  payload: unknown
): string {
  const startIdx = content.indexOf(startMarker);
  const endIdx = content.indexOf(endMarker);
  if (startIdx === -1 || endIdx === -1 || endIdx < startIdx) {
    return content;
  }
  const before = content.slice(0, startIdx + startMarker.length);
  const after = content.slice(endIdx);
  const jsonBlob = JSON.stringify(payload, null, 2).replace(/<\//g, '<\\/');
  return `${before}\n${jsonBlob}\n    ${after}`;
}

function formatPercent(val: number): string {
  return `${(val * 100).toFixed(1)}%`;
}

function buildScorecardMarkdown(report: EvalReport): string {
  const lines: string[] = [];
  lines.push(
    `**Last evaluated:** ${report.generatedAt} | **Mode:** \`${report.mode}\` | **Trigger F1:** ${formatPercent(report.aggregate.triggerF1)} | **Tasks:** ${report.aggregate.tasksPassed}/${report.aggregate.tasksTotal} | **Collisions:** ${report.aggregate.collisionCount} | **Drift Flags:** ${report.aggregate.driftFlagCount}`
  );
  lines.push('');

  if (report.plugins.length === 0) {
    lines.push('_No plugins evaluated yet._');
    return lines.join('\n');
  }

  lines.push('| Plugin | Skills | Trigger Recall | Precision | F1 | Tasks | Baseline -> Current (Delta) | Drift |');
  lines.push('| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |');
  for (const p of report.plugins) {
    const deltaSign = p.deltaPassAt1 >= 0 ? '+' : '';
    const driftLabel = p.driftStatus === 'healthy' ? 'healthy' : 'candidate-for-deprecation';
    lines.push(
      `| \`${p.plugin}\` | ${p.skillsEvaluated} | ${formatPercent(p.triggerRecall)} | ${formatPercent(p.triggerPrecision)} | ${formatPercent(p.triggerF1)} | ${p.tasksPassed}/${p.tasksTotal} | ${p.avgBaselinePassAt1.toFixed(1)}% -> ${p.avgCurrentPassAt1.toFixed(1)}% (${deltaSign}${p.deltaPassAt1.toFixed(1)}%) | ${driftLabel} |`
    );
  }

  return lines.join('\n');
}

/**
 * Writes benchmarks/scorecard.json, updates README.md between
 * <!-- SCORECARD:START --> and <!-- SCORECARD:END -->, and syncs
 * benchmarks/scorecard.html between SCORECARD_DATA, PACKS_DATA,
 * TEAM_DATA, and PLAYBOOKS_DATA markers.
 */
export async function writeScorecard(
  rootDir: string,
  report: EvalReport,
  options?: { updateReadme?: boolean; updateHtml?: boolean }
): Promise<void> {
  const benchmarksDir = path.join(rootDir, 'benchmarks');
  await fs.mkdir(benchmarksDir, { recursive: true });

  const scorecardPath = path.join(benchmarksDir, 'scorecard.json');
  await fs.writeFile(scorecardPath, `${JSON.stringify(report, null, 2)}\n`, 'utf8');

  if (options?.updateReadme !== false) {
    const readmePath = path.join(rootDir, 'README.md');
    try {
      const readmeContent = await fs.readFile(readmePath, 'utf8');
      const startIdx = readmeContent.indexOf(START_MARKER);
      const endIdx = readmeContent.indexOf(END_MARKER);
      if (startIdx !== -1 && endIdx !== -1 && endIdx >= startIdx) {
        const before = readmeContent.slice(0, startIdx + START_MARKER.length);
        const after = readmeContent.slice(endIdx);
        const table = buildScorecardMarkdown(report);
        const updated = `${before}\n${table}\n${after}`.replace(/\r\n/g, '\n');
        await fs.writeFile(readmePath, updated, 'utf8');
      }
    } catch {
      // README.md absent or unreadable
    }
  }

  if (options?.updateHtml !== false) {
    const htmlPath = path.join(benchmarksDir, 'scorecard.html');
    try {
      let updatedHtml = await fs.readFile(htmlPath, 'utf8');
      const originalHtml = updatedHtml;

      updatedHtml = replaceHtmlMarkerBlock(
        updatedHtml,
        HTML_START_MARKER,
        HTML_END_MARKER,
        report
      );

      try {
        const packsRaw = await fs.readFile(path.join(rootDir, 'packs.json'), 'utf8');
        const packsJson = JSON.parse(packsRaw) as unknown;
        updatedHtml = replaceHtmlMarkerBlock(
          updatedHtml,
          HTML_PACKS_START_MARKER,
          HTML_PACKS_END_MARKER,
          packsJson
        );
      } catch {
        // packs.json absent or invalid JSON; preserve existing PACKS_DATA block
      }

      try {
        const registryRaw = await fs.readFile(path.join(rootDir, 'registry.json'), 'utf8');
        const registryJson = JSON.parse(registryRaw) as RegistryFileShape;
        if (Array.isArray(registryJson.plugins) && registryJson.plugins.length > 0) {
          const teamPayload = buildTeamDataPayload(registryJson, report.generatedAt);
          if (teamPayload.plugins.length > 0) {
            updatedHtml = replaceHtmlMarkerBlock(
              updatedHtml,
              HTML_TEAM_START_MARKER,
              HTML_TEAM_END_MARKER,
              teamPayload
            );
          }
        }
      } catch {
        // registry.json absent or invalid JSON; preserve existing TEAM_DATA block
      }

      try {
        const playbooksDir = path.join(rootDir, 'playbooks');
        const entries = await fs.readdir(playbooksDir);
        const jsonFiles = entries.filter((f) => f.endsWith('.json')).sort();
        const playbooks: unknown[] = [];
        for (const file of jsonFiles) {
          const raw = await fs.readFile(path.join(playbooksDir, file), 'utf8');
          playbooks.push(JSON.parse(raw) as unknown);
        }
        if (playbooks.length > 0) {
          updatedHtml = replaceHtmlMarkerBlock(
            updatedHtml,
            HTML_PLAYBOOKS_START_MARKER,
            HTML_PLAYBOOKS_END_MARKER,
            {
              playbookCount: playbooks.length,
              playbooks,
            }
          );
        }
      } catch {
        // playbooks/ absent or unreadable; preserve existing PLAYBOOKS_DATA block
      }

      const normalized = updatedHtml.replace(/\r\n/g, '\n');
      if (normalized !== originalHtml) {
        await fs.writeFile(htmlPath, normalized, 'utf8');
      }
    } catch {
      // scorecard.html absent or unreadable
    }
  }
}
