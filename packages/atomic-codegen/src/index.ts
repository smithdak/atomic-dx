import { readFile } from "node:fs/promises";
import path from "node:path";
import { generateGherkinTarget } from "./generators/gherkin.js";
import { generateOptimizelyTarget } from "./generators/optimizely.js";
import { generateSitecoreTarget } from "./generators/sitecore.js";
import { generateUmbracoTarget } from "./generators/umbraco.js";
import type { AtomicContentModel, CodegenTarget, GenerateOptions, GenerateResult } from "./types.js";

export * from "./types.js";
export { generateSitecoreTarget } from "./generators/sitecore.js";
export { generateOptimizelyTarget } from "./generators/optimizely.js";
export { generateUmbracoTarget } from "./generators/umbraco.js";
export { generateGherkinTarget } from "./generators/gherkin.js";

const ALL_TARGETS: CodegenTarget[] = ["sitecore", "optimizely", "umbraco", "gherkin"];
const VALID_PLATFORMS = new Set(["sitecore", "optimizely", "umbraco", "multi-dxp", "headless-agnostic"]);
const VALID_LEVELS = new Set(["atom", "molecule", "organism", "template", "page"]);
const ENTITY_ID_RE = /^[a-z][a-zA-Z0-9_-]*$/;
const FIELD_KEY_RE = /^[a-z][a-zA-Z0-9_]*$/;

function validateAtomicModel(raw: unknown, modelPath: string): AtomicContentModel {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    throw new Error(`Invalid atomic model at ${modelPath}: expected a JSON object.`);
  }
  const obj = raw as Record<string, unknown>;
  if (obj.schemaVersion !== "1.0.0") {
    throw new Error(`Invalid schemaVersion in ${modelPath}: expected "1.0.0".`);
  }
  const project = obj.project as Record<string, unknown> | undefined;
  if (
    !project ||
    typeof project !== "object" ||
    typeof project.name !== "string" ||
    project.name.trim().length === 0 ||
    typeof project.targetPlatform !== "string" ||
    !VALID_PLATFORMS.has(project.targetPlatform) ||
    typeof project.defaultLocale !== "string" ||
    project.defaultLocale.trim().length < 2
  ) {
    throw new Error(`Invalid project metadata in ${modelPath}: name, targetPlatform, and defaultLocale are required.`);
  }

  if (!Array.isArray(obj.entities) || obj.entities.length === 0) {
    throw new Error(`Invalid entities in ${modelPath}: expected non-empty array.`);
  }

  for (const entity of obj.entities) {
    if (!entity || typeof entity !== "object") {
      throw new Error(`Invalid entity entry in ${modelPath}.`);
    }
    const e = entity as Record<string, unknown>;
    if (typeof e.id !== "string" || !ENTITY_ID_RE.test(e.id)) {
      throw new Error(`Invalid entity id '${String(e.id)}' in ${modelPath}.`);
    }
    if (typeof e.name !== "string" || e.name.trim().length === 0) {
      throw new Error(`Missing name for entity '${e.id}' in ${modelPath}.`);
    }
    if (typeof e.atomicLevel !== "string" || !VALID_LEVELS.has(e.atomicLevel)) {
      throw new Error(`Invalid atomicLevel '${String(e.atomicLevel)}' for entity '${e.id}'.`);
    }
    if (!Array.isArray(e.fields)) {
      throw new Error(`Missing fields array for entity '${e.id}'.`);
    }
    for (const field of e.fields) {
      if (!field || typeof field !== "object") {
        throw new Error(`Invalid field entry in entity '${e.id}'.`);
      }
      const f = field as Record<string, unknown>;
      if (typeof f.key !== "string" || !FIELD_KEY_RE.test(f.key)) {
        throw new Error(`Invalid field key '${String(f.key)}' in entity '${e.id}'.`);
      }
      if (typeof f.label !== "string" || typeof f.type !== "string" || typeof f.required !== "boolean") {
        throw new Error(`Field '${f.key}' in entity '${e.id}' must define label, type, and required.`);
      }
    }
  }

  return obj as unknown as AtomicContentModel;
}

/**
 * Generates platform-idiomatic Sitecore, Optimizely, Umbraco, and Gherkin artifacts
 * from a canonical atomic-content-model JSON file.
 */
export async function generateFromAtomicModel(options: GenerateOptions): Promise<GenerateResult> {
  const absModelPath = path.resolve(options.modelPath);
  const absOutDir = path.resolve(options.outDir);
  const requestedTarget = options.target ?? "all";

  if (requestedTarget !== "all" && !ALL_TARGETS.includes(requestedTarget)) {
    throw new Error(`Invalid target '${requestedTarget}'. Expected one of: all, ${ALL_TARGETS.join(", ")}.`);
  }

  const rawJson = JSON.parse(await readFile(absModelPath, "utf8")) as unknown;
  const model = validateAtomicModel(rawJson, absModelPath);
  const targetsToRun: CodegenTarget[] = requestedTarget === "all" ? [...ALL_TARGETS] : [requestedTarget];

  const filesWritten: string[] = [];
  for (const target of targetsToRun) {
    const targetRoot = path.join(absOutDir, target);
    if (target === "sitecore") {
      filesWritten.push(...(await generateSitecoreTarget(model, targetRoot)));
    } else if (target === "optimizely") {
      filesWritten.push(...(await generateOptimizelyTarget(model, targetRoot)));
    } else if (target === "umbraco") {
      filesWritten.push(...(await generateUmbracoTarget(model, targetRoot)));
    } else if (target === "gherkin") {
      filesWritten.push(...(await generateGherkinTarget(model, targetRoot)));
    }
  }

  return {
    ok: true,
    modelName: model.project.name,
    outDir: absOutDir,
    targetsGenerated: targetsToRun,
    filesWritten: filesWritten.map((f) => path.relative(absOutDir, f).replace(/\\/g, "/"))
  };
}
