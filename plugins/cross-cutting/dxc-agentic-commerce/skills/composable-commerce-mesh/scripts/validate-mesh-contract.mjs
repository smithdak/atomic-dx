#!/usr/bin/env node
import { readFile } from 'node:fs/promises';
import path from 'node:path';

const SAMPLE_MESH = {
  meshName: 'mach-b2b2c-mesh',
  domains: {
    commerceCore: {
      provider: 'sitecore-ordercloud',
      timeoutMs: 800,
      fallbackStrategy: 'cached-catalog-read-only',
      idempotency: true,
      idempotentOutbox: true,
    },
    erp: {
      provider: 'sap-s4hana',
      timeoutMs: 2500,
      fallbackStrategy: 'async-outbox-dlq-replay',
      idempotency: true,
      idempotentOutbox: true,
      dlqEnabled: true,
    },
    pim: {
      provider: 'akeneo',
      timeoutMs: 1500,
      fallbackStrategy: 'last-known-good-snapshot',
      idempotency: true,
      deltaSync: true,
    },
    oms: {
      provider: 'fluent-commerce',
      timeoutMs: 1200,
      fallbackStrategy: 'soft-allocation-backorder-queue',
      idempotency: true,
      reservationTtlSeconds: 900,
    },
    tax: {
      provider: 'avalara-avatax',
      timeoutMs: 400,
      fallbackStrategy: 'deterministic-regional-tax-table',
      idempotency: true,
      fallbackTableEnabled: true,
    },
    psp: {
      provider: 'adyen-stripe-dual',
      timeoutMs: 3000,
      fallbackStrategy: 'failover-secondary-psp-tokenized',
      idempotency: true,
      tokenizedOnly: true,
      hmacVerified: true,
    },
  },
};

function printHelp() {
  console.log(`Usage: validate-mesh-contract.mjs [--file <path>] [--sample] [--help]

Validate composable commerce mesh contract JSON.
Verifies erp, pim, oms, tax, and payment/psp integrations each define
positive timeoutMs, non-empty fallbackStrategy, and idempotency.`);
}

function getFlagValue(args, flag) {
  const eq = args.find((a) => a.startsWith(`${flag}=`));
  if (eq) return { present: true, value: eq.slice(flag.length + 1) };
  const idx = args.indexOf(flag);
  if (idx === -1) return { present: false, value: null };
  const next = args[idx + 1];
  if (!next || next.startsWith('-')) return { present: true, value: '' };
  return { present: true, value: next };
}

function isNonEmptyString(val) {
  return typeof val === 'string' && val.trim().length > 0;
}

function hasFallbackStrategy(node) {
  if (!node || typeof node !== 'object') return false;
  if (isNonEmptyString(node.fallbackStrategy)) return true;
  if (node.fallbackStrategy && typeof node.fallbackStrategy === 'object' && Object.keys(node.fallbackStrategy).length > 0) {
    return true;
  }
  return node.fallbackTableEnabled === true;
}

function hasIdempotency(node) {
  if (!node || typeof node !== 'object') return false;
  if (node.idempotency === true || isNonEmptyString(node.idempotency)) return true;
  if (node.idempotency && typeof node.idempotency === 'object' && node.idempotency.enabled !== false) return true;
  return node.idempotentOutbox === true;
}

async function main() {
  const args = process.argv.slice(2);
  if (args.includes('--help') || args.includes('-h')) {
    printHelp();
    return;
  }

  const fileFlag = getFlagValue(args, '--file');
  if (fileFlag.present && !fileFlag.value) {
    console.error(JSON.stringify({ ok: false, error: '--file requires a path argument' }, null, 2));
    process.exitCode = 1;
    return;
  }

  let mesh = SAMPLE_MESH;
  if (fileFlag.present && !args.includes('--sample')) {
    mesh = JSON.parse(await readFile(path.resolve(process.cwd(), fileFlag.value), 'utf8'));
  }

  if (!mesh || typeof mesh !== 'object' || Array.isArray(mesh)) {
    console.log(
      JSON.stringify(
        {
          ok: false,
          domainsCovered: [],
          idempotentEvents: false,
          pspTokenized: false,
          errors: ['Commerce mesh JSON must be an object'],
        },
        null,
        2
      )
    );
    process.exitCode = 1;
    return;
  }

  const map = mesh.integrations ?? mesh.domains ?? {};
  const requiredIntegrations = ['erp', 'pim', 'oms', 'tax', 'payment'];
  const errors = [];
  const domainsCovered = [];

  if (map.commerceCore) domainsCovered.push('commerceCore');

  for (const name of requiredIntegrations) {
    const node = name === 'payment' ? map.payment ?? map.psp : map[name];
    if (!node || typeof node !== 'object' || Array.isArray(node)) {
      errors.push(`Missing integration '${name}'`);
      continue;
    }
    domainsCovered.push(name === 'payment' && !map.payment && map.psp ? 'psp' : name);

    const timeoutMs = Number(node.timeoutMs);
    if (!Number.isFinite(timeoutMs) || timeoutMs <= 0) {
      errors.push(`Integration '${name}' must define positive numeric timeoutMs`);
    }
    if (!hasFallbackStrategy(node)) {
      errors.push(`Integration '${name}' lacks fallbackStrategy`);
    }
    if (!hasIdempotency(node)) {
      errors.push(`Integration '${name}' lacks idempotency`);
    }
  }

  const paymentNode = map.payment ?? map.psp;
  const pspTokenized = Boolean(
    paymentNode && paymentNode.tokenizedOnly !== false && paymentNode.hmacVerified !== false
  );
  if (paymentNode && !pspTokenized) {
    errors.push('Payment/PSP integration must enforce tokenizedOnly and hmacVerified');
  }

  const idempotentEvents =
    requiredIntegrations.every((name) => {
      const node = name === 'payment' ? map.payment ?? map.psp : map[name];
      return hasIdempotency(node);
    }) && (!map.commerceCore || hasIdempotency(map.commerceCore));

  const taxNode = map.tax;
  const taxFallbackReady = Boolean(
    taxNode &&
      Number.isFinite(Number(taxNode.timeoutMs)) &&
      Number(taxNode.timeoutMs) <= 500 &&
      hasFallbackStrategy(taxNode)
  );

  const ok = errors.length === 0;
  console.log(
    JSON.stringify(
      {
        ok,
        domainsCovered,
        idempotentEvents,
        pspTokenized,
        taxFallbackReady,
        errors,
      },
      null,
      2
    )
  );
  if (!ok) process.exitCode = 1;
}

main().catch((err) => {
  console.error(JSON.stringify({ ok: false, error: err.message }, null, 2));
  process.exitCode = 1;
});
