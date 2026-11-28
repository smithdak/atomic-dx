export type AuditSeverity = 'error' | 'warning';

export interface AuditFinding {
  severity: AuditSeverity;
  code: string;
  plugin: string;
  skill?: string;
  file?: string;
  message: string;
}

export interface ParsedSkillFrontmatter {
  hasFrontmatter: boolean;
  name?: string;
  description?: string;
  rawFields: Record<string, string>;
  body: string;
}

const SKILL_NAME_RE = /^[a-z0-9-]+$/;

/**
 * Estimates LLM token count using the standard 4-chars-per-token heuristic.
 */
export function estimateTokens(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return Math.ceil(trimmed.length / 4);
}

/**
 * Parses YAML frontmatter from a SKILL.md document without external YAML dependencies.
 */
export function parseSkillFrontmatter(content: string): ParsedSkillFrontmatter {
  const normalized = content.replace(/\r\n/g, '\n');
  if (!normalized.startsWith('---\n')) {
    return { hasFrontmatter: false, rawFields: {}, body: normalized };
  }

  const endIndex = normalized.indexOf('\n---\n', 4);
  const altEndIndex = normalized.endsWith('\n---') ? normalized.length - 4 : -1;
  const closePos = endIndex !== -1 ? endIndex : altEndIndex;

  if (closePos === -1) {
    return { hasFrontmatter: false, rawFields: {}, body: normalized };
  }

  const yamlBlock = normalized.slice(4, closePos);
  const body =
    endIndex !== -1 ? normalized.slice(endIndex + 5) : '';

  const rawFields: Record<string, string> = {};
  const lines = yamlBlock.split('\n');

  let currentKey: string | null = null;
  let blockLines: string[] = [];

  const flushBlock = (): void => {
    if (currentKey !== null) {
      rawFields[currentKey] = blockLines.join(' ').trim();
      currentKey = null;
      blockLines = [];
    }
  };

  for (const line of lines) {
    if (currentKey !== null) {
      if (/^\s+\S/.test(line) || line.trim() === '') {
        if (line.trim() !== '') {
          blockLines.push(line.trim());
        }
        continue;
      }
      flushBlock();
    }

    const match = /^([a-zA-Z0-9_-]+):\s*(.*)$/.exec(line);
    if (!match) continue;

    const key = match[1];
    let val = match[2].trim();

    if (val === '|' || val === '>' || val === '|-' || val === '>-' || val === '') {
      currentKey = key;
      blockLines = [];
      continue;
    }

    if (
      (val.startsWith('"') && val.endsWith('"') && val.length >= 2) ||
      (val.startsWith("'") && val.endsWith("'") && val.length >= 2)
    ) {
      val = val.slice(1, -1);
    }
    rawFields[key] = val;
  }

  flushBlock();

  return {
    hasFrontmatter: true,
    name: rawFields['name'],
    description: rawFields['description'],
    rawFields,
    body,
  };
}

/**
 * Validates AAIF SKILL.md frontmatter and SkillsBench token budgets for a skill.
 */
export function validateSkillTokenBudget(params: {
  plugin: string;
  skillDirName: string;
  skillFileRelPath: string;
  content: string;
}): {
  findings: AuditFinding[];
  descriptionTokens: number;
  bodyTokens: number;
  parsed: ParsedSkillFrontmatter;
} {
  const { plugin, skillDirName, skillFileRelPath, content } = params;
  const findings: AuditFinding[] = [];
  const parsed = parseSkillFrontmatter(content);

  if (!parsed.hasFrontmatter) {
    findings.push({
      severity: 'error',
      code: 'AAIF_MISSING_FRONTMATTER',
      plugin,
      skill: skillDirName,
      file: skillFileRelPath,
      message: 'SKILL.md is missing valid YAML frontmatter (--- ... ---).',
    });
    return {
      findings,
      descriptionTokens: 0,
      bodyTokens: estimateTokens(content),
      parsed,
    };
  }

  const name = parsed.name ?? '';
  if (!name) {
    findings.push({
      severity: 'error',
      code: 'AAIF_MISSING_NAME',
      plugin,
      skill: skillDirName,
      file: skillFileRelPath,
      message: 'SKILL.md frontmatter must define "name".',
    });
  } else {
    if (!SKILL_NAME_RE.test(name)) {
      findings.push({
        severity: 'error',
        code: 'AAIF_INVALID_NAME_FORMAT',
        plugin,
        skill: skillDirName,
        file: skillFileRelPath,
        message: `Skill name "${name}" must match ^[a-z0-9-]+$.`,
      });
    }
    if (name.length > 64) {
      findings.push({
        severity: 'error',
        code: 'AAIF_NAME_TOO_LONG',
        plugin,
        skill: skillDirName,
        file: skillFileRelPath,
        message: `Skill name "${name}" exceeds 64 chars (${name.length}).`,
      });
    }
    if (name !== skillDirName) {
      findings.push({
        severity: 'error',
        code: 'AAIF_NAME_DIR_MISMATCH',
        plugin,
        skill: skillDirName,
        file: skillFileRelPath,
        message: `Skill frontmatter name "${name}" must match parent directory "${skillDirName}".`,
      });
    }
  }

  const description = (parsed.description ?? '').trim();
  const descriptionTokens = estimateTokens(description);

  if (!description) {
    findings.push({
      severity: 'error',
      code: 'AAIF_MISSING_DESCRIPTION',
      plugin,
      skill: skillDirName,
      file: skillFileRelPath,
      message: 'SKILL.md frontmatter must define a non-empty "description".',
    });
  } else {
    if (description.length > 1024) {
      findings.push({
        severity: 'error',
        code: 'AAIF_DESCRIPTION_TOO_LONG',
        plugin,
        skill: skillDirName,
        file: skillFileRelPath,
        message: `Skill description exceeds 1024 chars (${description.length}).`,
      });
    }
    if (descriptionTokens > 150) {
      findings.push({
        severity: 'error',
        code: 'SKILLSBENCH_DESC_TOKENS_ERROR',
        plugin,
        skill: skillDirName,
        file: skillFileRelPath,
        message: `Skill description is ${descriptionTokens} estimated tokens (error limit: 150).`,
      });
    } else if (descriptionTokens > 120) {
      findings.push({
        severity: 'warning',
        code: 'SKILLSBENCH_DESC_TOKENS_WARN',
        plugin,
        skill: skillDirName,
        file: skillFileRelPath,
        message: `Skill description is ${descriptionTokens} estimated tokens (recommended <= 120).`,
      });
    }
  }

  const bodyTokens = estimateTokens(parsed.body);
  if (bodyTokens > 2000) {
    findings.push({
      severity: 'error',
      code: 'SKILLSBENCH_BODY_TOKENS_ERROR',
      plugin,
      skill: skillDirName,
      file: skillFileRelPath,
      message: `SKILL.md body is ${bodyTokens} estimated tokens (error limit: 2000).`,
    });
  } else if (bodyTokens > 1400) {
    findings.push({
      severity: 'warning',
      code: 'SKILLSBENCH_BODY_TOKENS_WARN',
      plugin,
      skill: skillDirName,
      file: skillFileRelPath,
      message: `SKILL.md body is ${bodyTokens} estimated tokens (recommended <= 1400).`,
    });
  }

  return { findings, descriptionTokens, bodyTokens, parsed };
}

/**
 * Validates SkillsBench token budget for a plugin's rules/AGENTS.md file.
 */
export function validateAgentsRulesBudget(params: {
  plugin: string;
  fileRelPath: string;
  content: string;
}): { findings: AuditFinding[]; tokens: number } {
  const { plugin, fileRelPath, content } = params;
  const tokens = estimateTokens(content);
  const findings: AuditFinding[] = [];

  if (tokens > 800) {
    findings.push({
      severity: 'error',
      code: 'SKILLSBENCH_AGENTS_TOKENS_ERROR',
      plugin,
      file: fileRelPath,
      message: `rules/AGENTS.md is ${tokens} estimated tokens (limit: 800).`,
    });
  }

  return { findings, tokens };
}
