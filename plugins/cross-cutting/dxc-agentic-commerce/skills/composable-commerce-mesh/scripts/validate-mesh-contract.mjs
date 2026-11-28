#!/usr/bin/env node
import { readFile } from "node:fs/promises";
import path from "node:path";

const SAMPLE_MESH = {
  meshName: "mach-b2b2c-mesh",
  domains: {
    commerceCore: { provider: "sitecore-ordercloud", idempotentOutbox: true },
    erp: { provider: "sap-s4hana", idempotentOutbox: true, dlqEnabled: true },
    pim: { provider: "akeneo", deltaSync: true },
    oms: { provider: "fluent-commerce", reservationTtlSeconds: 900 },
    tax: { provider: "avalara-avatax", timeoutMs: 400, fallbackTableEnabled: true },
    psp: { provider: "adyen-stripe-dual", tokenizedOnly: true, hmacVerified: true }
  }
};

async function main() {
  const args = process.argv.slice(2);
  const fileIdx = args.indexOf("--file");
  let mesh = SAMPLE_MESH;
  if (fileIdx !== -1 && args[fileIdx + 1]) {
    mesh = JSON.parse(await readFile(path.resolve(process.cwd(), args[fileIdx + 1]), "utf8"));
  }

  const requiredDomains = ["commerceCore", "erp", "pim", "oms", "tax", "psp"];
  const domainsCovered = requiredDomains.filter((d) => Boolean(mesh?.domains?.[d]));
  const idempotentEvents =
    Boolean(mesh?.domains?.commerceCore?.idempotentOutbox) &&
    Boolean(mesh?.domains?.erp?.idempotentOutbox) &&
    Boolean(mesh?.domains?.erp?.dlqEnabled);
  const pspTokenized =
    Boolean(mesh?.domains?.psp?.tokenizedOnly) &&
    Boolean(mesh?.domains?.psp?.hmacVerified);
  const taxFallbackReady =
    Number(mesh?.domains?.tax?.timeoutMs ?? 9999) <= 500 &&
    Boolean(mesh?.domains?.tax?.fallbackTableEnabled);

  const ok =
    domainsCovered.length === requiredDomains.length &&
    idempotentEvents &&
    pspTokenized &&
    taxFallbackReady;

  console.log(
    JSON.stringify(
      {
        ok,
        domainsCovered,
        idempotentEvents,
        pspTokenized,
        taxFallbackReady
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
