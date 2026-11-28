import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { runAudit } from './scanner.js';

export {
  estimateTokens,
  parseSkillFrontmatter,
  validateSkillTokenBudget,
  validateAgentsRulesBudget,
  type AuditSeverity,
  type AuditFinding,
  type ParsedSkillFrontmatter,
} from './token-budget.js';
export {
  evaluateToxicFlow,
  type PluginCapabilities,
  type ToxicFlowInput,
} from './toxic-flow.js';
export {
  runAudit,
  type AuditReport,
  type PluginAuditSummary,
} from './scanner.js';

async function main(): Promise<void> {
  const targetDir = path.resolve(process.argv[2] ?? process.cwd());
  const report = await runAudit(targetDir);

  for (const w of report.warnings) {
    console.warn(`[WARN] [${w.code}] ${w.plugin}${w.file ? ` (${w.file})` : ''}: ${w.message}`);
  }
  for (const e of report.errors) {
    console.error(`[ERROR] [${e.code}] ${e.plugin}${e.file ? ` (${e.file})` : ''}: ${e.message}`);
  }

  console.log(
    `Security & SkillsBench audit: scanned ${report.summary.length} plugin(s), ${report.errors.length} error(s), ${report.warnings.length} warning(s).`
  );

  if (!report.ok) {
    process.exitCode = 1;
  }
}

const isDirectRun =
  process.argv[1] !== undefined &&
  import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;

if (isDirectRun) {
  await main();
}
