#!/usr/bin/env node
const SAMPLE_RAID = [
  { id: 'R-01', type: 'Risk', severity: 'High', owner: 'Client ERP Lead', dueDate: '2026-12-10', mitigation: 'Complete sandbox webhook load test before UAT entry' },
  { id: 'A-01', type: 'Assumption', severity: 'Medium', owner: 'DXC Migration Lead', dueDate: '2026-12-05', mitigation: 'Confirm final 301 redirect CSV freeze window' },
  { id: 'D-01', type: 'Dependency', severity: 'High', owner: 'Client Security', dueDate: '2026-12-12', mitigation: 'Issue production PSP delegated token keys via vault' },
];

function main() {
  const unownedCount = SAMPLE_RAID.filter((x) => !x.owner || !x.dueDate || !x.mitigation).length;
  const highSeverityCount = SAMPLE_RAID.filter((x) => x.severity === 'High').length;
  const overallRag = unownedCount > 0 ? 'Red' : highSeverityCount > 0 ? 'Amber' : 'Green';
  const ok = unownedCount === 0;

  console.log(
    JSON.stringify(
      {
        ok,
        itemCount: SAMPLE_RAID.length,
        highSeverityCount,
        unownedCount,
        overallRag,
      },
      null,
      2
    )
  );
  if (!ok) process.exitCode = 1;
}

main();
