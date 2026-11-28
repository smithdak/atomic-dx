#!/usr/bin/env node
import { readFile } from "node:fs/promises";
import path from "node:path";

const SAMPLE_HANDOFF = {
  clientSlug: "meridian-industrial",
  governance: {
    sharedRaciPublished: true,
    adrCount: 8,
    prReviewSlaHours: 24
  },
  engineeringHandoff: {
    cleanRepoBuildVerified: true,
    ciCdOwnershipTransferred: true,
    secretVaultRbacVerified: true,
    observabilityAccessGranted: true,
    shadowedReleasesCount: 2,
    incidentGameDaysCompleted: 2
  },
  editorialEnablement: {
    workshopsCompleted: 3,
    recordedWalkthroughsPublished: true,
    editorialLeadSignOff: true
  },
  zeroLockIn: {
    proprietaryWrappersCount: 0,
    clientOwnedGitAndIac: true,
    engineeringLeadSignOff: true
  }
};

function validateHandoff(cfg) {
  const findings = [];

  const governancePass =
    Boolean(cfg?.governance?.sharedRaciPublished) &&
    Number(cfg?.governance?.adrCount ?? 0) >= 3 &&
    Number(cfg?.governance?.prReviewSlaHours ?? 999) <= 24;

  if (!governancePass) {
    findings.push("CODELIVERY_RACI_UNDEFINED: Require sharedRaciPublished, >=3 ADRs, and PR review SLA <= 24h.");
  }

  const engPass =
    Boolean(cfg?.engineeringHandoff?.cleanRepoBuildVerified) &&
    Boolean(cfg?.engineeringHandoff?.ciCdOwnershipTransferred) &&
    Boolean(cfg?.engineeringHandoff?.secretVaultRbacVerified) &&
    Boolean(cfg?.engineeringHandoff?.observabilityAccessGranted) &&
    Number(cfg?.engineeringHandoff?.shadowedReleasesCount ?? 0) >= 2 &&
    Number(cfg?.engineeringHandoff?.incidentGameDaysCompleted ?? 0) >= 1;

  if (!engPass) {
    findings.push("HANDOFF_SHADOWING_INCOMPLETE: Require clean build, CI/CD & secret/observability ownership, >=2 shadowed releases, and >=1 game-day.");
  }

  const editorialPass =
    Number(cfg?.editorialEnablement?.workshopsCompleted ?? 0) >= 1 &&
    Boolean(cfg?.editorialEnablement?.recordedWalkthroughsPublished) &&
    Boolean(cfg?.editorialEnablement?.editorialLeadSignOff);

  if (!editorialPass) {
    findings.push("EDITORIAL_ENABLEMENT_INCOMPLETE: Require editorial workshops, recorded walkthroughs, and editorialLeadSignOff.");
  }

  const zeroLockInPass =
    Number(cfg?.zeroLockIn?.proprietaryWrappersCount ?? 1) === 0 &&
    Boolean(cfg?.zeroLockIn?.clientOwnedGitAndIac) &&
    Boolean(cfg?.zeroLockIn?.engineeringLeadSignOff);

  if (!zeroLockInPass) {
    findings.push("VENDOR_LOCKIN_DEPENDENCY: Require zero proprietary wrappers, client-owned Git/IaC, and engineeringLeadSignOff.");
  }

  const ok = governancePass && engPass && editorialPass && zeroLockInPass;
  return {
    ok,
    governancePass,
    engPass,
    editorialPass,
    zeroLockInPass,
    findings
  };
}

async function main() {
  const args = process.argv.slice(2);
  const fileIdx = args.indexOf("--file");
  let cfg = SAMPLE_HANDOFF;
  if (fileIdx !== -1) {
    if (!args[fileIdx + 1]) {
      throw new Error("Missing path after --file");
    }
    cfg = JSON.parse(await readFile(path.resolve(process.cwd(), args[fileIdx + 1]), "utf8"));
  }

  const result = validateHandoff(cfg);
  console.log(JSON.stringify(result, null, 2));
  if (!result.ok) {
    process.exitCode = 1;
  }
}

main().catch((err) => {
  console.error(JSON.stringify({ ok: false, error: err.message }));
  process.exitCode = 1;
});
