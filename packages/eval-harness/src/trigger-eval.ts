import { promises as fs } from 'node:fs';
import path from 'node:path';

export interface TriggerPromptEntry {
  prompt: string;
  expectedPlatform?: string;
  expectedGeneration?: string;
  reason?: string;
}

export interface TriggersFile {
  skill: string;
  plugin: string;
  shouldTrigger: Array<string | TriggerPromptEntry>;
  shouldNotTrigger: Array<string | TriggerPromptEntry>;
}

export interface CatalogSkillDoc {
  plugin: string;
  skill: string;
  platform: string;
  generation: string;
  supportedVersions: string[];
  roles: string[];
  description: string;
  skillBodySummary: string;
  triggers?: TriggersFile;
  terms: Map<string, number>;
  docLength: number;
}

export interface TriggerCollision {
  sourcePlugin: string;
  sourceSkill: string;
  collidedWithPlugin: string;
  collidedWithSkill: string;
  prompt: string;
  kind: 'cross-skill' | 'cross-generation' | 'false-positive';
  sourceScore: number;
  winnerScore: number;
}

export interface SkillTriggerMetrics {
  plugin: string;
  skill: string;
  shouldTriggerCount: number;
  shouldNotTriggerCount: number;
  tp: number;
  fp: number;
  fn: number;
  recall: number;
  precision: number;
  f1: number;
  collisions: TriggerCollision[];
}

export interface TriggerEvalSummary {
  skillsEvaluated: number;
  recall: number;
  precision: number;
  f1: number;
  collisions: TriggerCollision[];
  perSkill: SkillTriggerMetrics[];
}

const STOP_WORDS = new Set([
  'a', 'an', 'and', 'are', 'as', 'at', 'be', 'by', 'for', 'from', 'how',
  'i', 'in', 'into', 'is', 'it', 'of', 'on', 'or', 'that', 'the', 'this',
  'to', 'use', 'using', 'with', 'when', 'what', 'which', 'will', 'you', 'your',
]);

const LEGACY_SIGNALS = /\b(net48|xp\s*10|sitecore\s*xp|helix|jss|cms\s*12|episerver\.find|episerver|umbraco\s*13|angularjs|app_plugins|package\.manifest|mvc|legacy|eol)\b/i;
const MODERN_SIGNALS = /\b(net10|net10\.0|sitecoreai|xm\s*cloud|content-sdk|content\s*sdk|cms\s*13|optimizely\s*graph|umbraco\s*17|bellissima|umbraco-package\.json|lit\s*element|lit|modern)\b/i;
const MIGRATION_SIGNALS = /\b(migrat|upgrade|bridge|transition|convert|port(?:ing)?)\b/i;

const PLATFORM_PATTERNS: Array<{ platform: string; regex: RegExp }> = [
  { platform: 'sitecore', regex: /\b(sitecore|xm\s*cloud|sitecoreai|jss|content-sdk|helix)\b/i },
  { platform: 'optimizely', regex: /\b(optimizely|episerver|cms\s*1[23]|optimizely\s*graph)\b/i },
  { platform: 'umbraco', regex: /\b(umbraco|bellissima|app_plugins|umbraco-package)\b/i },
];

export function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9.+#-]+/g, ' ')
    .split(/\s+/)
    .map((t) => t.replace(/^[.+-]+|[.+-]+$/g, ''))
    .filter((t) => t.length >= 2 && !STOP_WORDS.has(t));
}

function addWeightedTerms(target: Map<string, number>, text: string, weight: number): void {
  for (const token of tokenize(text)) {
    target.set(token, (target.get(token) ?? 0) + weight);
  }
}

function parseFrontmatterQuick(content: string): { name?: string; description?: string; body: string } {
  const normalized = content.replace(/\r\n/g, '\n');
  if (!normalized.startsWith('---\n')) {
    return { body: normalized };
  }
  const endIdx = normalized.indexOf('\n---\n', 4);
  if (endIdx === -1) return { body: normalized };
  const yaml = normalized.slice(4, endIdx);
  const body = normalized.slice(endIdx + 5);

  const nameMatch = /^name:\s*["']?([^\n"']+)["']?/m.exec(yaml);
  const descMatch = /^description:\s*["']?([^\n"']+)["']?/m.exec(yaml);
  return {
    name: nameMatch?.[1]?.trim(),
    description: descMatch?.[1]?.trim(),
    body,
  };
}

function normalizeTriggerPrompt(entry: string | TriggerPromptEntry): TriggerPromptEntry {
  return typeof entry === 'string' ? { prompt: entry } : entry;
}

function detectPromptSignals(prompt: string): {
  platform?: string;
  generation?: 'modern' | 'legacy' | 'migrate';
} {
  let platform: string | undefined;
  for (const p of PLATFORM_PATTERNS) {
    if (p.regex.test(prompt)) {
      platform = p.platform;
      break;
    }
  }

  let generation: 'modern' | 'legacy' | 'migrate' | undefined;
  if (MIGRATION_SIGNALS.test(prompt)) {
    generation = 'migrate';
  } else if (LEGACY_SIGNALS.test(prompt)) {
    generation = 'legacy';
  } else if (MODERN_SIGNALS.test(prompt)) {
    generation = 'modern';
  }

  return { platform, generation };
}

function scorePromptAgainstCatalog(
  prompt: string,
  catalog: CatalogSkillDoc[],
  idf: Map<string, number>,
  avgDocLength: number
): Array<{ doc: CatalogSkillDoc; score: number }> {
  const queryTerms = tokenize(prompt);
  const signals = detectPromptSignals(prompt);
  const k1 = 1.5;
  const b = 0.75;

  const scored = catalog.map((doc) => {
    let bm25 = 0;
    const seen = new Set<string>();
    for (const term of queryTerms) {
      if (seen.has(term)) continue;
      seen.add(term);
      const tf = doc.terms.get(term) ?? 0;
      if (tf === 0) continue;
      const termIdf = idf.get(term) ?? 0.5;
      const denom = tf + k1 * (1 - b + (b * doc.docLength) / Math.max(avgDocLength, 1));
      bm25 += termIdf * ((tf * (k1 + 1)) / denom);
    }

    // Platform & generation awareness multiplier
    let multiplier = 1.0;
    if (signals.platform) {
      if (doc.platform === signals.platform) {
        multiplier *= 1.35;
      } else if (doc.platform !== 'universal') {
        multiplier *= 0.45;
      }
    }

    const isMigrationSkill =
      doc.plugin.includes('migrate') ||
      doc.skill.includes('migrate') ||
      doc.roles.includes('migration');

    if (signals.generation === 'migrate') {
      if (isMigrationSkill) {
        multiplier *= 1.35;
      }
    } else if (signals.generation === 'legacy') {
      if (doc.generation === 'legacy') {
        multiplier *= 1.35;
      } else if (doc.generation === 'modern' && !isMigrationSkill) {
        multiplier *= 0.4;
      }
    } else if (signals.generation === 'modern') {
      if (doc.generation === 'modern') {
        multiplier *= 1.35;
      } else if (doc.generation === 'legacy') {
        multiplier *= 0.4;
      }
    }

    return { doc, score: bm25 * multiplier };
  });

  scored.sort((a, b) => b.score - a.score);
  return scored;
}

export async function buildCatalogIndex(rootDir: string): Promise<CatalogSkillDoc[]> {
  const pluginsDir = path.join(rootDir, 'plugins');
  const docs: CatalogSkillDoc[] = [];

  async function findManifests(dir: string): Promise<string[]> {
    try {
      await fs.access(dir);
    } catch {
      return [];
    }
    const entries = await fs.readdir(dir, { withFileTypes: true });
    const out: string[] = [];
    for (const entry of entries) {
      if (entry.name === 'node_modules' || entry.name === 'dist' || entry.name === '.git') continue;
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        out.push(...(await findManifests(full)));
      } else if (entry.isFile() && entry.name === 'plugin.canonical.json') {
        out.push(full);
      }
    }
    return out.sort();
  }

  const manifests = await findManifests(pluginsDir);

  for (const manifestPath of manifests) {
    const pluginDir = path.dirname(manifestPath);
    const manifest = JSON.parse(await fs.readFile(manifestPath, 'utf8')) as {
      name: string;
      platform: string;
      generation: string;
      supportedVersions?: string[];
      roles?: string[];
      description?: string;
      skills?: Array<{ name: string; path: string; description?: string }>;
    };

    const skills = manifest.skills ?? [];
    for (const skillRef of skills) {
      const skillDir = path.join(pluginDir, skillRef.path);
      const skillMdPath = path.join(skillDir, 'SKILL.md');
      const triggersPath = path.join(skillDir, 'evals', 'triggers.json');

      let description = skillRef.description ?? manifest.description ?? '';
      let bodySummary = '';
      try {
        const md = await fs.readFile(skillMdPath, 'utf8');
        const parsed = parseFrontmatterQuick(md);
        if (parsed.description) description = parsed.description;
        bodySummary = parsed.body.slice(0, 600);
      } catch {
        // SKILL.md optional here; security-scanner enforces its presence
      }

      let triggers: TriggersFile | undefined;
      try {
        triggers = JSON.parse(await fs.readFile(triggersPath, 'utf8')) as TriggersFile;
      } catch {
        triggers = undefined;
      }

      const terms = new Map<string, number>();
      addWeightedTerms(terms, skillRef.name.replace(/-/g, ' '), 3);
      addWeightedTerms(terms, manifest.name.replace(/-/g, ' '), 2);
      addWeightedTerms(terms, description, 2.5);
      addWeightedTerms(
        terms,
        [
          manifest.platform,
          manifest.generation,
          ...(manifest.supportedVersions ?? []),
          ...(manifest.roles ?? []),
        ].join(' '),
        2
      );
      addWeightedTerms(terms, bodySummary, 0.75);

      let docLength = 0;
      for (const w of terms.values()) docLength += w;

      docs.push({
        plugin: manifest.name,
        skill: skillRef.name,
        platform: manifest.platform,
        generation: manifest.generation,
        supportedVersions: manifest.supportedVersions ?? [],
        roles: manifest.roles ?? [],
        description,
        skillBodySummary: bodySummary,
        triggers,
        terms,
        docLength,
      });
    }
  }

  return docs;
}

/**
 * Evaluates Trigger F1 and cross-catalog / cross-generation collisions across all skills.
 */
export async function runTriggerEvals(
  rootDir: string,
  options?: { plugin?: string }
): Promise<TriggerEvalSummary> {
  const catalog = await buildCatalogIndex(rootDir);

  if (catalog.length === 0) {
    return {
      skillsEvaluated: 0,
      recall: 1,
      precision: 1,
      f1: 1,
      collisions: [],
      perSkill: [],
    };
  }

  // Compute corpus-wide IDF
  const docFreq = new Map<string, number>();
  let totalDocLen = 0;
  for (const doc of catalog) {
    totalDocLen += doc.docLength;
    for (const term of doc.terms.keys()) {
      docFreq.set(term, (docFreq.get(term) ?? 0) + 1);
    }
  }
  const avgDocLength = totalDocLen / catalog.length;
  const idf = new Map<string, number>();
  for (const [term, df] of docFreq.entries()) {
    idf.set(term, Math.log(1 + (catalog.length - df + 0.5) / (df + 0.5)));
  }

  const targetDocs = options?.plugin
    ? catalog.filter((d) => d.plugin === options.plugin)
    : catalog;

  const perSkill: SkillTriggerMetrics[] = [];
  const allCollisions: TriggerCollision[] = [];

  let totalTp = 0;
  let totalFp = 0;
  let totalFn = 0;

  for (const doc of targetDocs) {
    if (!doc.triggers) continue;

    let tp = 0;
    let fp = 0;
    let fn = 0;
    const skillCollisions: TriggerCollision[] = [];

    for (const rawPrompt of doc.triggers.shouldTrigger) {
      const entry = normalizeTriggerPrompt(rawPrompt);
      const ranked = scorePromptAgainstCatalog(entry.prompt, catalog, idf, avgDocLength);
      const winner = ranked[0];
      const selfEntry = ranked.find(
        (r) => r.doc.plugin === doc.plugin && r.doc.skill === doc.skill
      );
      const selfScore = selfEntry?.score ?? 0;

      if (
        winner &&
        winner.score > 0 &&
        winner.doc.plugin === doc.plugin &&
        winner.doc.skill === doc.skill
      ) {
        tp += 1;
      } else {
        fn += 1;
        if (winner && winner.score > 0) {
          const isCrossGen =
            winner.doc.platform === doc.platform &&
            winner.doc.generation !== doc.generation;
          const collision: TriggerCollision = {
            sourcePlugin: doc.plugin,
            sourceSkill: doc.skill,
            collidedWithPlugin: winner.doc.plugin,
            collidedWithSkill: winner.doc.skill,
            prompt: entry.prompt,
            kind: isCrossGen ? 'cross-generation' : 'cross-skill',
            sourceScore: Number(selfScore.toFixed(3)),
            winnerScore: Number(winner.score.toFixed(3)),
          };
          skillCollisions.push(collision);
          allCollisions.push(collision);
        }
      }
    }

    for (const rawPrompt of doc.triggers.shouldNotTrigger) {
      const entry = normalizeTriggerPrompt(rawPrompt);
      const ranked = scorePromptAgainstCatalog(entry.prompt, catalog, idf, avgDocLength);
      const winner = ranked[0];

      if (
        winner &&
        winner.score > 0 &&
        winner.doc.plugin === doc.plugin &&
        winner.doc.skill === doc.skill
      ) {
        fp += 1;
        const runnerUp = ranked[1];
        const collision: TriggerCollision = {
          sourcePlugin: doc.plugin,
          sourceSkill: doc.skill,
          collidedWithPlugin: runnerUp?.doc.plugin ?? doc.plugin,
          collidedWithSkill: runnerUp?.doc.skill ?? doc.skill,
          prompt: entry.prompt,
          kind: 'false-positive',
          sourceScore: Number(winner.score.toFixed(3)),
          winnerScore: Number((runnerUp?.score ?? 0).toFixed(3)),
        };
        skillCollisions.push(collision);
        allCollisions.push(collision);
      }
    }

    const recall = tp + fn > 0 ? tp / (tp + fn) : 1;
    const precision = tp + fp > 0 ? tp / (tp + fp) : 1;
    const f1 = precision + recall > 0 ? (2 * precision * recall) / (precision + recall) : 0;

    totalTp += tp;
    totalFp += fp;
    totalFn += fn;

    perSkill.push({
      plugin: doc.plugin,
      skill: doc.skill,
      shouldTriggerCount: doc.triggers.shouldTrigger.length,
      shouldNotTriggerCount: doc.triggers.shouldNotTrigger.length,
      tp,
      fp,
      fn,
      recall: Number(recall.toFixed(4)),
      precision: Number(precision.toFixed(4)),
      f1: Number(f1.toFixed(4)),
      collisions: skillCollisions,
    });
  }

  const aggRecall = totalTp + totalFn > 0 ? totalTp / (totalTp + totalFn) : 1;
  const aggPrecision = totalTp + totalFp > 0 ? totalTp / (totalTp + totalFp) : 1;
  const aggF1 =
    aggPrecision + aggRecall > 0
      ? (2 * aggPrecision * aggRecall) / (aggPrecision + aggRecall)
      : 0;

  return {
    skillsEvaluated: perSkill.length,
    recall: Number(aggRecall.toFixed(4)),
    precision: Number(aggPrecision.toFixed(4)),
    f1: Number(aggF1.toFixed(4)),
    collisions: allCollisions,
    perSkill,
  };
}
