#!/usr/bin/env node
import { readFile } from "node:fs/promises";
import path from "node:path";

const SAMPLE_RELEASE = {
  releaseId: "rc-2026-11-peak",
  e2eCheckout: {
    guestPass: true,
    b2bPoPass: true,
    acpTokenPass: true,
    rawPanLeaks: 0
  },
  accessibility: {
    wcagLevel: "2.2-AA",
    criticalViolations: 0,
    seriousViolations: 0
  },
  performance: {
    lcpMs: 960,
    inpMs: 112,
    cls: 0.02,
    loadMultiplierHeadroom: 3.5,
    errorRatePercent: 0.02
  },
  security: {
    pciTokenized: true,
    gdprConsentGated: true,
    owaspHeaders: [
      "strict-transport-security",
      "content-security-policy",
      "x-content-type-options",
      "referrer-policy"
    ]
  }
};

async function main() {
  const args = process.argv.slice(2);
  const fileIdx = args.indexOf("--file");
  let report = SAMPLE_RELEASE;
  if (fileIdx !== -1 && args[fileIdx + 1]) {
    report = JSON.parse(await readFile(path.resolve(process.cwd(), args[fileIdx + 1]), "utf8"));
  }

  const checkoutReady =
    Boolean(report?.e2eCheckout?.guestPass) &&
    Boolean(report?.e2eCheckout?.b2bPoPass) &&
    Boolean(report?.e2eCheckout?.acpTokenPass) &&
    Number(report?.e2eCheckout?.rawPanLeaks ?? 1) === 0;

  const wcagAaPass =
    Number(report?.accessibility?.criticalViolations ?? 1) === 0 &&
    Number(report?.accessibility?.seriousViolations ?? 1) === 0;

  const lcpMs = Number(report?.performance?.lcpMs ?? 9999);
  const loadOk =
    lcpMs <= 1800 &&
    Number(report?.performance?.inpMs ?? 9999) <= 200 &&
    Number(report?.performance?.cls ?? 1) <= 0.1 &&
    Number(report?.performance?.loadMultiplierHeadroom ?? 0) >= 3.0 &&
    Number(report?.performance?.errorRatePercent ?? 100) < 0.1;

  const requiredHeaders = [
    "strict-transport-security",
    "content-security-policy",
    "x-content-type-options",
    "referrer-policy"
  ];
  const presentHeaders = new Set(
    (report?.security?.owaspHeaders ?? []).map((h) => String(h).toLowerCase())
  );
  const securityHeadersPass =
    Boolean(report?.security?.pciTokenized) &&
    Boolean(report?.security?.gdprConsentGated) &&
    requiredHeaders.every((h) => presentHeaders.has(h));

  const ok = checkoutReady && wcagAaPass && loadOk && securityHeadersPass;

  console.log(
    JSON.stringify(
      {
        ok,
        checkoutReady,
        wcagAaPass,
        lcpMs,
        loadHeadroomX: report?.performance?.loadMultiplierHeadroom,
        securityHeadersPass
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
