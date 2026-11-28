#!/usr/bin/env node
import { readFile } from "node:fs/promises";
import path from "node:path";

const SAMPLE_QBR = {
  quarter: "2026-Q4",
  clientSlug: "meridian-industrial",
  kpis: {
    conversionRatePct: { baseline: 2.1, current: 2.75 },
    coreWebVitals: { lcpMs: 1480, inpMs: 128, cls: 0.03 },
    searchRelevance: { ctrPct: 38.4, zeroResultRatePct: 1.2 },
    editorialVelocity: { baselinePublishMinutes: 180, currentPublishMinutes: 22 }
  },
  roi: {
    incrementalRevenueUsd: 420000,
    operationalSavingsUsd: 85000,
    quarterlySpendUsd: 165000,
    attributionMethod: "ab-holdout-and-ga4"
  },
  nextQuarterRoadmap: [
    { rank: 1, title: "B2B PunchOut Cart Pre-Fill", targetKpi: "+12% B2B reorder rate", owner: "commerce-erp-architect" },
    { rank: 2, title: "Coveo Semantic Query Reranking", targetKpi: "zeroResultRatePct < 0.8%", owner: "cloud-data-ai-architect" },
    { rank: 3, title: "Edge PPR PDP Shell Rollout", targetKpi: "LCP <= 1100ms", owner: "composable-fe-lead" }
  ]
};

function validateQbr(cfg) {
  const findings = [];

  const convBase = Number(cfg?.kpis?.conversionRatePct?.baseline ?? 0);
  const convCurr = Number(cfg?.kpis?.conversionRatePct?.current ?? 0);
  const cwvPass =
    Number(cfg?.kpis?.coreWebVitals?.lcpMs ?? 9999) <= 2500 &&
    Number(cfg?.kpis?.coreWebVitals?.inpMs ?? 9999) <= 200 &&
    Number(cfg?.kpis?.coreWebVitals?.cls ?? 1) <= 0.1;
  const searchPass =
    Number(cfg?.kpis?.searchRelevance?.ctrPct ?? 0) > 0 &&
    Number(cfg?.kpis?.searchRelevance?.zeroResultRatePct ?? 100) <= 2.5;
  const edBase = Number(cfg?.kpis?.editorialVelocity?.baselinePublishMinutes ?? 0);
  const edCurr = Number(cfg?.kpis?.editorialVelocity?.currentPublishMinutes ?? 9999);
  const telemetryPass =
    convBase > 0 &&
    convCurr >= convBase &&
    cwvPass &&
    searchPass &&
    edBase > 0 &&
    edCurr <= edBase;

  if (!telemetryPass) {
    findings.push("QBR_BASELINE_MISSING: Require baseline+current conversion & editorial velocity, passing CWV, and search CTR/zero-result <= 2.5%.");
  }

  const spend = Number(cfg?.roi?.quarterlySpendUsd ?? 0);
  const value = Number(cfg?.roi?.incrementalRevenueUsd ?? 0) + Number(cfg?.roi?.operationalSavingsUsd ?? 0);
  const roiMultiple = spend > 0 ? Number((value / spend).toFixed(2)) : 0;
  const roiPass = spend > 0 && roiMultiple >= 1.0 && Boolean(cfg?.roi?.attributionMethod);

  if (!roiPass) {
    findings.push("QBR_ROI_UNSUBSTANTIATED: Require positive quarterlySpendUsd, attributionMethod, and ROI multiple >= 1.0x.");
  }

  const roadmap = Array.isArray(cfg?.nextQuarterRoadmap) ? cfg.nextQuarterRoadmap : [];
  const roadmapPass =
    roadmap.length >= 2 &&
    roadmap.every((item) => Boolean(item?.title) && Boolean(item?.targetKpi) && Boolean(item?.owner));

  if (!roadmapPass) {
    findings.push("QBR_ROADMAP_UNPRIORITIZED: Provide >=2 ranked nextQuarterRoadmap items with title, targetKpi, and owner.");
  }

  const ok = telemetryPass && roiPass && roadmapPass;
  return {
    ok,
    telemetryPass,
    roiPass,
    roadmapPass,
    roiMultiple,
    lcpMs: cfg?.kpis?.coreWebVitals?.lcpMs,
    findings
  };
}

async function main() {
  const args = process.argv.slice(2);
  const fileIdx = args.indexOf("--file");
  let cfg = SAMPLE_QBR;
  if (fileIdx !== -1) {
    if (!args[fileIdx + 1]) {
      throw new Error("Missing path after --file");
    }
    cfg = JSON.parse(await readFile(path.resolve(process.cwd(), args[fileIdx + 1]), "utf8"));
  }

  const result = validateQbr(cfg);
  console.log(JSON.stringify(result, null, 2));
  if (!result.ok) {
    process.exitCode = 1;
  }
}

main().catch((err) => {
  console.error(JSON.stringify({ ok: false, error: err.message }));
  process.exitCode = 1;
});
