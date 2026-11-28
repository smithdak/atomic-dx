#!/usr/bin/env node
import { readFile, access } from 'node:fs/promises';
import path from 'node:path';

function parseArgs(argv) {
  const idx = argv.indexOf('--skill-dir');
  return idx !== -1 && argv[idx + 1]
    ? argv[idx + 1]
    : './plugins/core/atomic-core/skills/skill-author-eval';
}

function estimateTokens(text) {
  const trimmed = text.trim();
  return trimmed ? Math.ceil(trimmed.length / 4) : 0;
}

async function exists(p) {
  try {
    await access(p);
    return true;
  } catch {
    return false;
  }
}

async function main() {
  const skillDirRel = parseArgs(process.argv.slice(2));
  const skillDir = path.resolve(process.cwd(), skillDirRel);
  const skillFolder = path.basename(skillDir);
  const skillMdPath = path.join(skillDir, 'SKILL.md');
  const triggersPath = path.join(skillDir, 'evals', 'triggers.json');
  const tasksPath = path.join(skillDir, 'evals', 'tasks.json');

  const errors = [];
  let skillName = '';
  let descriptionTokens = 0;
  let bodyTokens = 0;
  let lfClean = true;

  if (!(await exists(skillMdPath))) {
    errors.push('Missing SKILL.md');
  } else {
    const raw = await readFile(skillMdPath, 'utf8');
    if (raw.includes('\r\n')) {
      lfClean = false;
      errors.push('SKILL.md contains CRLF line endings');
    }
    if (!raw.startsWith('---\n')) {
      errors.push('Missing YAML frontmatter');
    } else {
      const endIdx = raw.indexOf('\n---\n', 4);
      if (endIdx === -1) {
        errors.push('Unclosed YAML frontmatter');
      } else {
        const yaml = raw.slice(4, endIdx);
        const body = raw.slice(endIdx + 5);
        const nameMatch = /^name:\s*["']?([^\n"']+)["']?/m.exec(yaml);
        const descMatch = /^description:\s*["']?([^\n"']+)["']?/m.exec(yaml);
        skillName = nameMatch?.[1]?.trim() ?? '';
        const desc = descMatch?.[1]?.trim() ?? '';
        descriptionTokens = estimateTokens(desc);
        bodyTokens = estimateTokens(body);

        if (skillName !== skillFolder) {
          errors.push(`Frontmatter name '${skillName}' !== folder '${skillFolder}'`);
        }
        if (descriptionTokens === 0 || descriptionTokens > 120) {
          errors.push(`Description tokens ${descriptionTokens} out of range (1..120)`);
        }
        if (bodyTokens < 200 || bodyTokens > 2000) {
          errors.push(`Body tokens ${bodyTokens} out of range (200..2000)`);
        }
      }
    }
  }

  const hasTriggers = await exists(triggersPath);
  const hasTasks = await exists(tasksPath);
  if (!hasTriggers) errors.push('Missing evals/triggers.json');
  if (!hasTasks) errors.push('Missing evals/tasks.json');

  if (hasTriggers) {
    const t = JSON.parse(await readFile(triggersPath, 'utf8'));
    if (!Array.isArray(t.shouldTrigger) || t.shouldTrigger.length < 2) {
      errors.push('evals/triggers.json needs >= 2 shouldTrigger prompts');
    }
    if (!Array.isArray(t.shouldNotTrigger) || t.shouldNotTrigger.length < 2) {
      errors.push('evals/triggers.json needs >= 2 shouldNotTrigger prompts');
    }
  }

  if (hasTasks) {
    const tk = JSON.parse(await readFile(tasksPath, 'utf8'));
    if (!Array.isArray(tk.tasks) || tk.tasks.length < 1) {
      errors.push('evals/tasks.json needs >= 1 task');
    }
  }

  const result = {
    ok: errors.length === 0,
    skillName,
    descriptionTokens,
    bodyTokens,
    hasTriggers,
    hasTasks,
    lfClean,
    errors,
  };

  console.log(JSON.stringify(result, null, 2));
  if (!result.ok) {
    process.exitCode = 1;
  }
}

main().catch((err) => {
  console.error(JSON.stringify({ ok: false, error: err.message }));
  process.exitCode = 1;
});
