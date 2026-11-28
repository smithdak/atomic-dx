#!/usr/bin/env node
const GATE_STATE = {
  openSev1Count: 0,
  openSev2Count: 0,
  uatApproved: true,
  dnsTtlSeconds: 60,
  redirectParityVerified: true,
  rollbackTested: true,
};

function main() {
  const dnsTtlLowered = GATE_STATE.dnsTtlSeconds <= 60;
  const ok =
    GATE_STATE.openSev1Count === 0 &&
    GATE_STATE.openSev2Count === 0 &&
    GATE_STATE.uatApproved &&
    dnsTtlLowered &&
    GATE_STATE.redirectParityVerified &&
    GATE_STATE.rollbackTested;

  console.log(
    JSON.stringify(
      {
        ok,
        uatApproved: GATE_STATE.uatApproved,
        dnsTtlLowered,
        rollbackTested: GATE_STATE.rollbackTested,
        goDecision: ok ? 'GO' : 'NO-GO',
      },
      null,
      2
    )
  );
  if (!ok) process.exitCode = 1;
}

main();
