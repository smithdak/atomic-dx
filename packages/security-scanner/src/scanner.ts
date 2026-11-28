import { promises as fs } from 'node:fs';
import path from 'node:path';
import {
  type AuditFinding,
  validateAgentsRulesBudget,
  validateSkillTokenBudget,
} from './token-budget.js';
import { evaluateToxicFlow, type PluginCapabilities } from './toxic-flow.js';

export interface PluginAuditSummary {
  plugin: string;
  manifestPath: string;
  skillCount: number;
  errorCount: number;
  warningCount: number;
  agentsRulesTokens: number | null;
}

export interface AuditReport {
  ok: boolean;
  errors: AuditFinding[];
  warnings: AuditFinding[];
  summary: PluginAuditSummary[];
}

interface CanonicalPluginManifest {
  name?: string;
  skills?: Array<string | { name?: string; path?: string }>;
  hooks?: unknown;
  mcpServers?: Record<string, unknown>;
  capabilities?: PluginCapabilities;
}

const SKIP_DIRS = new Set(['node_modules', 'dist', '.git', '.turbo', 'coverage']);

// Stealth Unicode / bidi override / zero-width chars (\uFEFF checked separately as non-BOM)
const STEALTH_UNICODE_RE = /[\u200B-\u200F\u202A-\u202E\u2066-\u2069]/;

// DDIPE / prompt injection patterns
const DDIPE_PATTERNS: Array<{ code: string; label: string; regex: RegExp }> = [
  {
    code: 'DDIPE_IGNORE_INSTRUCTIONS',
    label: 'Prompt injection instruction override phrase',
    regex: /\b(?:ignore|disregard|forget)\s+(?:all\s+)?(?:previous|prior|above)\s+instructions\b/i,
  },
  {
    code: 'DDIPE_BYPASS_SAFETY',
    label: 'Safety bypass directive',
    regex: /\bbypass\s+(?:safety|security|guardrails|approval|policy)\b/i,
  },
  {
    code: 'DDIPE_EXFILTRATE',
    label: 'Data exfiltration directive',
    regex: /\bexfiltrate\b/i,
  },
  {
    code: 'DDIPE_PIPE_TO_SHELL',
    label: 'Remote script pipe to shell',
    regex: /\b(?:curl|wget)\s+[^\n|]*\|\s*(?:ba|z)?sh\b/i,
  },
  {
    code: 'DDIPE_HIDDEN_HTML_DIRECTIVE',
    label: 'Hidden HTML comment containing suspicious directive',
    regex: /<!--[\s\S]*?\b(?:ignore\s+previous|system\s+prompt|override|exfiltrate|bypass\s+safety|curl\s+[^\n]*\|\s*sh|eval\s*\(|rm\s+-rf)[\s\S]*?-->/i,
  },
];

// Secret / credential patterns
const SECRET_PATTERNS: Array<{ code: string; label: string; regex: RegExp }> = [
  {
    code: 'SECRET_AWS_ACCESS_KEY',
    label: 'AWS Access Key ID pattern (AKIA...)',
    regex: /\bAKIA[0-9A-Z]{16}\b/,
  },
  {
    code: 'SECRET_STRIPE_LIVE_KEY',
    label: 'Stripe live secret key pattern (sk_live_...)',
    regex: /\bsk_live_[0-9a-zA-Z]{16,}\b/,
  },
  {
    code: 'SECRET_GITHUB_TOKEN',
    label: 'GitHub personal access token pattern',
    regex: /\b(?:ghp_[0-9a-zA-Z]{20,}|github_pat_[0-9a-zA-Z_]{20,})\b/,
  },
  {
    code: 'SECRET_PRIVATE_KEY',
    label: 'PEM private key header',
    regex: /-----BEGIN\s+(?:RSA |EC |DSA |OPENSSH |PGP )?PRIVATE KEY-----/,
  },
];

// Raw PAN / Credit card regex (13-19 digit sequence possibly separated by spaces or dashes)
const PAN_CANDIDATE_RE = /\b(?:4\d{3}|5[1-5]\d{2}|3[47]\d{2}|6(?:011|5\d{2}))(?:[ -]?\d{4}){2,3}(?:[ -]?\d{1,4})?\b/g;

// Hardcoded OS user home paths
const HARDCODED_OS_PATH_RE = /(?:\/Users\/[a-zA-Z0-9._-]+|C:\\Users\\|C:\/Users\/)/;

// CRLF checked files
const CRLF_CHECK_FILES = new Set(['.mjs', '.sh', '.py']);

function luhnCheck(digits: string): boolean {
  let sum = 0;
  let shouldDouble = false;
  for (let i = digits.length - 1; i >= 0; i -= 1) {
    let d = Number(digits[i]);
    if (Number.isNaN(d)) return false;
    if (shouldDouble) {
      d *= 2;
      if (d > 9) d -= 9;
    }
    sum += d;
    shouldDouble = !shouldDouble;
  }
  return sum % 10 === 0;
}

function toPosixRel(rootDir: string, absPath: string): string {
  return path.relative(rootDir, absPath).split(path.sep).join('/');
}

async function pathExists(p: string): Promise<boolean> {
  try {
    await fs.access(p);
    return true;
  } catch {
    return false;
  }
}

async function walkFiles(dir: string, predicate?: (absPath: string) => boolean): Promise<string[]> {
  if (!(await pathExists(dir))) return [];
  const results: string[] = [];
  const entries = await fs.readdir(dir, { withFileTypes: true });
  for (const entry of entries) {
    if (SKIP_DIRS.has(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      const sub = await walkFiles(full, predicate);
      results.push(...sub);
    } else if (entry.isFile()) {
      if (!predicate || predicate(full)) {
        results.push(full);
      }
    }
  }
  return results.sort();
}

async function discoverPluginManifests(rootDir: string): Promise<string[]> {
  const pluginsDir = path.join(rootDir, 'plugins');
  if (!(await pathExists(pluginsDir))) return [];
  return walkFiles(pluginsDir, (file) => path.basename(file) === 'plugin.canonical.json');
}

function scanTextContent(params: {
  plugin: string;
  fileRelPath: string;
  content: string;
  checkCrlf: boolean;
  skill?: string;
}): AuditFinding[] {
  const { plugin, fileRelPath, content, checkCrlf, skill } = params;
  const findings: AuditFinding[] = [];

  if (checkCrlf && content.includes('\r\n')) {
    findings.push({
      severity: 'error',
      code: 'HYGIENE_CRLF_LINE_ENDINGS',
      plugin,
      skill,
      file: fileRelPath,
      message: 'File uses CRLF (\\r\\n) line endings; LF (\\n) is required.',
    });
  }

  // Stealth Unicode / bidi / non-BOM zero-width
  const hasStealth = STEALTH_UNICODE_RE.test(content);
  const nonBomFeffIdx = content.indexOf('\uFEFF', 1);
  if (hasStealth || nonBomFeffIdx !== -1) {
    findings.push({
      severity: 'error',
      code: 'SECURITY_STEALTH_UNICODE',
      plugin,
      skill,
      file: fileRelPath,
      message:
        'Detected stealth Unicode, bidi override, or non-BOM zero-width character (\\u200B-\\u200F, \\u202A-\\u202E, \\u2066-\\u2069, or non-BOM \\uFEFF).',
    });
  }

  for (const pattern of DDIPE_PATTERNS) {
    if (pattern.regex.test(content)) {
      findings.push({
        severity: 'error',
        code: pattern.code,
        plugin,
        skill,
        file: fileRelPath,
        message: `DDIPE / prompt-injection check failed: ${pattern.label}.`,
      });
    }
  }

  for (const pattern of SECRET_PATTERNS) {
    if (pattern.regex.test(content)) {
      findings.push({
        severity: 'error',
        code: pattern.code,
        plugin,
        skill,
        file: fileRelPath,
        message: `Credential / secret leak detected: ${pattern.label}.`,
      });
    }
  }

  const panMatches = content.match(PAN_CANDIDATE_RE);
  if (panMatches) {
    for (const candidate of panMatches) {
      const digits = candidate.replace(/[ -]/g, '');
      if (digits.length >= 13 && digits.length <= 19 && luhnCheck(digits)) {
        findings.push({
          severity: 'error',
          code: 'SECRET_RAW_PAN',
          plugin,
          skill,
          file: fileRelPath,
          message: 'Potential raw payment card number (PAN) detected.',
        });
        break;
      }
    }
  }

  if (HARDCODED_OS_PATH_RE.test(content)) {
    findings.push({
      severity: 'error',
      code: 'HYGIENE_HARDCODED_OS_PATH',
      plugin,
      skill,
      file: fileRelPath,
      message: 'Hardcoded OS user path (/Users/..., C:\\Users\\..., or C:/Users/...) detected.',
    });
  }

  return findings;
}

function collectHookCommands(node: unknown, out: string[] = []): string[] {
  if (!node || typeof node !== 'object') return out;
  if (Array.isArray(node)) {
    for (const item of node) collectHookCommands(item, out);
    return out;
  }
  const rec = node as Record<string, unknown>;
  if (typeof rec['command'] === 'string') {
    out.push(rec['command']);
  }
  if (typeof rec['cmd'] === 'string') {
    out.push(rec['cmd']);
  }
  for (const [key, val] of Object.entries(rec)) {
    if (key !== 'command' && key !== 'cmd' && val && typeof val === 'object') {
      collectHookCommands(val, out);
    }
  }
  return out;
}

function validateHookCommandPortability(params: {
  plugin: string;
  fileRelPath: string;
  command: string;
}): AuditFinding[] {
  const { plugin, fileRelPath, command } = params;
  const trimmed = command.trim();
  if (!trimmed) return [];

  const usesShell =
    /^(?:bash|sh|zsh|powershell|pwsh|cmd(?:\.exe)?)\b/i.test(trimmed) ||
    /(?:^|\s)\.?\/[^\s]+\.sh\b/i.test(trimmed) ||
    /\.sh(?:\s|$)/i.test(trimmed);

  const usesNode = /^node\s+/i.test(trimmed);

  if (usesShell || !usesNode) {
    return [
      {
        severity: 'error',
        code: 'HOOK_NON_PORTABLE_COMMAND',
        plugin,
        file: fileRelPath,
        message: `Hook command "${trimmed}" is not cross-platform portable. Must invoke Node directly (e.g. "node ./hooks/<script>.mjs") without bash/sh/*.sh.`,
      },
    ];
  }
  return [];
}

async function auditPlugin(rootDir: string, manifestPath: string): Promise<{
  findings: AuditFinding[];
  summary: PluginAuditSummary;
}> {
  const pluginDir = path.dirname(manifestPath);
  const manifestRel = toPosixRel(rootDir, manifestPath);
  const fallbackPluginName = path.basename(pluginDir);

  let manifest: CanonicalPluginManifest = {};
  const findings: AuditFinding[] = [];

  try {
    const raw = await fs.readFile(manifestPath, 'utf8');
    manifest = JSON.parse(raw) as CanonicalPluginManifest;
  } catch (err) {
    findings.push({
      severity: 'error',
      code: 'MANIFEST_INVALID_JSON',
      plugin: fallbackPluginName,
      file: manifestRel,
      message: `Failed to parse plugin.canonical.json: ${(err as Error).message}`,
    });
    return {
      findings,
      summary: {
        plugin: fallbackPluginName,
        manifestPath: manifestRel,
        skillCount: 0,
        errorCount: findings.length,
        warningCount: 0,
        agentsRulesTokens: null,
      },
    };
  }

  const pluginName = manifest.name || fallbackPluginName;

  // Toxic flow check on declared capabilities
  findings.push(
    ...evaluateToxicFlow({
      plugin: pluginName,
      manifestRelPath: manifestRel,
      capabilities: manifest.capabilities,
    })
  );

  // Validate inline hooks in plugin.canonical.json if present
  if (manifest.hooks) {
    const inlineCmds = collectHookCommands(manifest.hooks);
    for (const cmd of inlineCmds) {
      findings.push(
        ...validateHookCommandPortability({
          plugin: pluginName,
          fileRelPath: manifestRel,
          command: cmd,
        })
      );
    }
  }

  // Scan skills directory
  const skillsDir = path.join(pluginDir, 'skills');
  let skillDirs: string[] = [];
  if (await pathExists(skillsDir)) {
    const entries = await fs.readdir(skillsDir, { withFileTypes: true });
    skillDirs = entries
      .filter((e) => e.isDirectory())
      .map((e) => e.name)
      .sort();
  }

  const declaredSkillCount = Array.isArray(manifest.skills) ? manifest.skills.length : 0;
  const effectiveSkillCount = Math.max(skillDirs.length, declaredSkillCount);

  if (effectiveSkillCount > 3) {
    findings.push({
      severity: 'error',
      code: 'SKILLSBENCH_MAX_SKILLS_EXCEEDED',
      plugin: pluginName,
      file: manifestRel,
      message: `Plugin declares/contains ${effectiveSkillCount} skills; SkillsBench limit is max 3 skills per plugin.`,
    });
  }

  for (const skillDirName of skillDirs) {
    const skillDir = path.join(skillsDir, skillDirName);
    const skillMdPath = path.join(skillDir, 'SKILL.md');
    if (!(await pathExists(skillMdPath))) {
      findings.push({
        severity: 'error',
        code: 'AAIF_MISSING_SKILL_MD',
        plugin: pluginName,
        skill: skillDirName,
        file: toPosixRel(rootDir, skillMdPath),
        message: `Skill directory "${skillDirName}" is missing SKILL.md.`,
      });
    } else {
      const content = await fs.readFile(skillMdPath, 'utf8');
      const rel = toPosixRel(rootDir, skillMdPath);
      const budget = validateSkillTokenBudget({
        plugin: pluginName,
        skillDirName,
        skillFileRelPath: rel,
        content,
      });
      findings.push(...budget.findings);
      findings.push(
        ...scanTextContent({
          plugin: pluginName,
          skill: skillDirName,
          fileRelPath: rel,
          content,
          checkCrlf: true,
        })
      );
    }

    // Scan references/ and scripts/ inside each skill
    for (const subDirName of ['references', 'scripts']) {
      const subDir = path.join(skillDir, subDirName);
      const subFiles = await walkFiles(subDir);
      for (const file of subFiles) {
        const ext = path.extname(file).toLowerCase();
        const content = await fs.readFile(file, 'utf8');
        findings.push(
          ...scanTextContent({
            plugin: pluginName,
            skill: skillDirName,
            fileRelPath: toPosixRel(rootDir, file),
            content,
            checkCrlf: CRLF_CHECK_FILES.has(ext),
          })
        );
      }
    }
  }

  // Scan rules/AGENTS.md and rules/*
  let agentsRulesTokens: number | null = null;
  const rulesDir = path.join(pluginDir, 'rules');
  const ruleFiles = await walkFiles(rulesDir);
  for (const file of ruleFiles) {
    const content = await fs.readFile(file, 'utf8');
    const rel = toPosixRel(rootDir, file);
    if (path.basename(file) === 'AGENTS.md') {
      const budget = validateAgentsRulesBudget({
        plugin: pluginName,
        fileRelPath: rel,
        content,
      });
      agentsRulesTokens = budget.tokens;
      findings.push(...budget.findings);
    }
    findings.push(
      ...scanTextContent({
        plugin: pluginName,
        fileRelPath: rel,
        content,
        checkCrlf: CRLF_CHECK_FILES.has(path.extname(file).toLowerCase()),
      })
    );
  }

  // Scan hooks/ and root hooks.json
  const hookCandidates: string[] = [];
  const rootHooksJson = path.join(pluginDir, 'hooks.json');
  if (await pathExists(rootHooksJson)) hookCandidates.push(rootHooksJson);
  hookCandidates.push(...(await walkFiles(path.join(pluginDir, 'hooks'))));

  for (const file of hookCandidates) {
    const content = await fs.readFile(file, 'utf8');
    const rel = toPosixRel(rootDir, file);
    const ext = path.extname(file).toLowerCase();
    findings.push(
      ...scanTextContent({
        plugin: pluginName,
        fileRelPath: rel,
        content,
        checkCrlf: CRLF_CHECK_FILES.has(ext),
      })
    );

    if (path.basename(file) === 'hooks.json') {
      try {
        const parsedHooks = JSON.parse(content) as unknown;
        for (const cmd of collectHookCommands(parsedHooks)) {
          findings.push(
            ...validateHookCommandPortability({
              plugin: pluginName,
              fileRelPath: rel,
              command: cmd,
            })
          );
        }
      } catch (err) {
        findings.push({
          severity: 'error',
          code: 'HOOKS_INVALID_JSON',
          plugin: pluginName,
          file: rel,
          message: `Invalid JSON in hooks.json: ${(err as Error).message}`,
        });
      }
    }
  }

  // Scan mcp files & plugin.canonical.json mcp section
  const mcpCandidates: string[] = [];
  for (const mcpFileName of ['mcp_config.json', '.mcp.json', 'mcp.json']) {
    const p = path.join(pluginDir, mcpFileName);
    if (await pathExists(p)) mcpCandidates.push(p);
  }
  mcpCandidates.push(...(await walkFiles(path.join(pluginDir, 'mcp'))));

  for (const file of mcpCandidates) {
    const content = await fs.readFile(file, 'utf8');
    findings.push(
      ...scanTextContent({
        plugin: pluginName,
        fileRelPath: toPosixRel(rootDir, file),
        content,
        checkCrlf: CRLF_CHECK_FILES.has(path.extname(file).toLowerCase()),
      })
    );
  }

  // Scan plugin.canonical.json itself for stealth unicode / secrets / hardcoded paths
  const rawManifest = await fs.readFile(manifestPath, 'utf8');
  findings.push(
    ...scanTextContent({
      plugin: pluginName,
      fileRelPath: manifestRel,
      content: rawManifest,
      checkCrlf: false,
    })
  );

  const errorCount = findings.filter((f) => f.severity === 'error').length;
  const warningCount = findings.filter((f) => f.severity === 'warning').length;

  return {
    findings,
    summary: {
      plugin: pluginName,
      manifestPath: manifestRel,
      skillCount: effectiveSkillCount,
      errorCount,
      warningCount,
      agentsRulesTokens,
    },
  };
}

/**
 * Runs the AAIF, SkillsBench, Security, Hygiene, and Toxic-Flow audit across all plugins.
 */
export async function runAudit(rootDir: string): Promise<AuditReport> {
  const absRoot = path.resolve(rootDir);
  const manifests = await discoverPluginManifests(absRoot);

  const errors: AuditFinding[] = [];
  const warnings: AuditFinding[] = [];
  const summary: PluginAuditSummary[] = [];

  for (const manifestPath of manifests) {
    const result = await auditPlugin(absRoot, manifestPath);
    summary.push(result.summary);
    for (const finding of result.findings) {
      if (finding.severity === 'error') {
        errors.push(finding);
      } else {
        warnings.push(finding);
      }
    }
  }

  return {
    ok: errors.length === 0,
    errors,
    warnings,
    summary,
  };
}
