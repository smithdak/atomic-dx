#!/usr/bin/env node
import { access, readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, "../../../../../..");

async function exists(p) {
  try {
    await access(p);
    return true;
  } catch {
    return false;
  }
}

async function main() {
  const jsonPath = path.join(repoRoot, "benchmarks", "scorecard.json");
  const htmlPath = path.join(repoRoot, "benchmarks", "scorecard.html");

  const jsonPresent = await exists(jsonPath);
  const htmlPresent = await exists(htmlPath);

  let jsonValid = false;
  let driftHealthy = true;
  let regressionCount = 0;

  if (jsonPresent) {
    const data = JSON.parse(await readFile(jsonPath, "utf8"));
    jsonValid = typeof data.ok === "boolean" && Boolean(data.aggregate) && Array.isArray(data.plugins);
    regressionCount = Number(data?.aggregate?.tasksTotal ?? 0);
    driftHealthy = Number(data?.aggregate?.driftFlagCount ?? 0) === 0;
  }

  let htmlHasViewer = false;
  if (htmlPresent) {
    const html = await readFile(htmlPath, "utf8");
    htmlHasViewer = html.includes("scorecard.json") && html.includes("Hallucination Cliff");
  }

  const ok = jsonPresent && jsonValid && htmlPresent && htmlHasViewer && driftHealthy;

  console.log(
    JSON.stringify(
      {
        ok,
        htmlPresent,
        jsonPresent,
        jsonValid,
        htmlHasViewer,
        regressionCount,
        driftHealthy
      },
      null,
      2
    )
  );
  if (!ok) process.exitCode = 1;
}

main().catch((err) => {
  console.error(JSON.stringify({ ok: false, error: err.message }));
  process.exitCode = 1;
});
