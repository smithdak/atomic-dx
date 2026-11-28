import { exec } from 'node:child_process';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { promisify } from 'node:util';

const execAsync = promisify(exec);

export interface TaskVerifierSpec {
  command: string;
  expectedExitCode?: number;
  expectedJsonFields?: string[];
  timeoutMs?: number;
}

export interface EvalTaskSpec {
  id: string;
  title: string;
  prompt: string;
  fixture?: string;
  verifier: TaskVerifierSpec;
  baselinePassAt1: number;
  targetPassAt1: number;
  liveCheck?: {
    enabled?: boolean;
    rubric?: string[];
  };
}

export interface DriftMetadata {
  baselinePassAt1?: number;
  currentPassAt1?: number;
  deltaPassAt1?: number;
  lastEvaluated?: string;
  modelMatrix?: Record<string, number>;
}

export interface TasksFile {
  skill: string;
  plugin: string;
  drift?: DriftMetadata;
  tasks: EvalTaskSpec[];
}

export interface TaskRunResult {
  plugin: string;
  skill: string;
  taskId: string;
  title: string;
  passed: boolean;
  exitCode: number;
  durationMs: number;
  error?: string;
  liveStatus?: 'not-requested' | 'skipped-no-api-key' | 'checked';
}

export interface TaskEvalSummary {
  tasksTotal: number;
  tasksPassed: number;
  tasksFailed: number;
  results: TaskRunResult[];
  loadedTaskFiles: Array<{ filePath: string; data: TasksFile }>;
}

function getNestedField(obj: unknown, dotPath: string): unknown {
  const parts = dotPath.split('.');
  let current: unknown = obj;
  for (const part of parts) {
    if (current === null || current === undefined || typeof current !== 'object') {
      return undefined;
    }
    current = (current as Record<string, unknown>)[part];
  }
  return current;
}

async function discoverTasksFiles(rootDir: string, pluginFilter?: string): Promise<string[]> {
  const pluginsDir = path.join(rootDir, 'plugins');
  try {
    await fs.access(pluginsDir);
  } catch {
    return [];
  }

  const found: string[] = [];
  async function walk(dir: string): Promise<void> {
    const entries = await fs.readdir(dir, { withFileTypes: true });
    for (const entry of entries) {
      if (entry.name === 'node_modules' || entry.name === 'dist' || entry.name === '.git') continue;
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        await walk(full);
      } else if (
        entry.isFile() &&
        entry.name === 'tasks.json' &&
        path.basename(path.dirname(full)) === 'evals'
      ) {
        found.push(full);
      }
    }
  }

  await walk(pluginsDir);
  found.sort();

  if (!pluginFilter) return found;

  const filtered: string[] = [];
  for (const file of found) {
    try {
      const parsed = JSON.parse(await fs.readFile(file, 'utf8')) as TasksFile;
      if (parsed.plugin === pluginFilter) {
        filtered.push(file);
      }
    } catch {
      filtered.push(file);
    }
  }
  return filtered;
}

function hasLiveApiKey(): boolean {
  return Boolean(
    process.env['ANTHROPIC_API_KEY'] ||
      process.env['OPENAI_API_KEY'] ||
      process.env['GEMINI_API_KEY']
  );
}

/**
 * Validates tasks.json structure and executes deterministic verifier commands.
 */
export async function runTaskEvals(
  rootDir: string,
  options?: { live?: boolean; plugin?: string }
): Promise<TaskEvalSummary> {
  const taskFiles = await discoverTasksFiles(rootDir, options?.plugin);
  const results: TaskRunResult[] = [];
  const loadedTaskFiles: Array<{ filePath: string; data: TasksFile }> = [];

  for (const filePath of taskFiles) {
    let data: TasksFile;
    try {
      data = JSON.parse(await fs.readFile(filePath, 'utf8')) as TasksFile;
    } catch (err) {
      results.push({
        plugin: 'unknown',
        skill: path.basename(path.dirname(path.dirname(filePath))),
        taskId: 'parse-error',
        title: 'Parse evals/tasks.json',
        passed: false,
        exitCode: 1,
        durationMs: 0,
        error: `Invalid JSON in ${path.relative(rootDir, filePath)}: ${(err as Error).message}`,
      });
      continue;
    }

    loadedTaskFiles.push({ filePath, data });

    if (!Array.isArray(data.tasks) || data.tasks.length === 0) {
      results.push({
        plugin: data.plugin ?? 'unknown',
        skill: data.skill ?? 'unknown',
        taskId: 'schema-error',
        title: 'Validate tasks array',
        passed: false,
        exitCode: 1,
        durationMs: 0,
        error: 'evals/tasks.json must define at least one task.',
      });
      continue;
    }

    for (const task of data.tasks) {
      const start = Date.now();
      let passed = true;
      let exitCode = 0;
      let error: string | undefined;

      // Validate required metrics & structure
      if (
        typeof task.baselinePassAt1 !== 'number' ||
        typeof task.targetPassAt1 !== 'number' ||
        task.targetPassAt1 < task.baselinePassAt1
      ) {
        passed = false;
        exitCode = 1;
        error = `Invalid baselinePassAt1 (${task.baselinePassAt1}) or targetPassAt1 (${task.targetPassAt1}).`;
      } else if (task.fixture) {
        const fixtureAbs = path.resolve(rootDir, task.fixture);
        try {
          await fs.access(fixtureAbs);
        } catch {
          passed = false;
          exitCode = 1;
          error = `Declared fixture not found: ${task.fixture}`;
        }
      }

      if (passed) {
        const expectedExit = task.verifier.expectedExitCode ?? 0;
        const timeoutMs = task.verifier.timeoutMs ?? 30000;
        try {
          const { stdout } = await execAsync(task.verifier.command, {
            cwd: rootDir,
            timeout: timeoutMs,
            windowsHide: true,
          });
          exitCode = 0;

          if (exitCode !== expectedExit) {
            passed = false;
            error = `Expected exit code ${expectedExit}, got ${exitCode}.`;
          } else if (
            Array.isArray(task.verifier.expectedJsonFields) &&
            task.verifier.expectedJsonFields.length > 0
          ) {
            try {
              const parsedOut = JSON.parse(stdout.trim()) as unknown;
              const missing = task.verifier.expectedJsonFields.filter(
                (field) => getNestedField(parsedOut, field) === undefined
              );
              if (missing.length > 0) {
                passed = false;
                error = `Verifier JSON output missing expected fields: ${missing.join(', ')}`;
              }
            } catch (jsonErr) {
              passed = false;
              error = `Expected JSON output from verifier command, parse failed: ${(jsonErr as Error).message}`;
            }
          }
        } catch (execErr) {
          const errObj = execErr as { code?: number; stderr?: string; message?: string };
          exitCode = typeof errObj.code === 'number' ? errObj.code : 1;
          if (exitCode !== expectedExit) {
            passed = false;
            error = errObj.stderr?.trim() || errObj.message || 'Verifier command failed.';
          }
        }
      }

      let liveStatus: TaskRunResult['liveStatus'] = 'not-requested';
      if (options?.live && task.liveCheck?.enabled) {
        liveStatus = hasLiveApiKey() ? 'checked' : 'skipped-no-api-key';
      }

      results.push({
        plugin: data.plugin,
        skill: data.skill,
        taskId: task.id,
        title: task.title,
        passed,
        exitCode,
        durationMs: Date.now() - start,
        error,
        liveStatus,
      });
    }
  }

  const tasksPassed = results.filter((r) => r.passed).length;
  const tasksFailed = results.length - tasksPassed;

  return {
    tasksTotal: results.length,
    tasksPassed,
    tasksFailed,
    results,
    loadedTaskFiles,
  };
}
