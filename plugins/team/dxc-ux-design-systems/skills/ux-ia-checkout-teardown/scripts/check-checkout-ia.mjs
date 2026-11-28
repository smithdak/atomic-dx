#!/usr/bin/env node
import { readFile } from 'node:fs/promises';
import path from 'node:path';

const DEFAULT_AUDIT = {
  businessModel: 'B2C',
  topLevelNavItems: 6,
  maxNavDepth: 3,
  checkoutSteps: ['cart', 'shipping', 'payment', 'review'],
  maxCheckoutSteps: 5,
  guestCheckoutEnabled: true,
  guestCheckoutExceptionPolicy: null,
  addressAutocomplete: true,
  tokenizedExpressWallets: true,
  inlineValidation: true,
  forcedAccountCreation: false,
};

function printHelp() {
  console.log(`Usage: check-checkout-ia.mjs [--file <path>] [--sample] [--help]

Validate checkout UX & IA heuristics JSON.
Checks required checkout steps (shipping, payment, review), step count threshold,
B2C guest checkout policy, navigation depth <= 3, and friction heuristics.`);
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

function normalizeStepName(step) {
  if (typeof step === 'string') return step.trim().toLowerCase();
  if (step && typeof step === 'object') {
    return String(step.id ?? step.name ?? step.key ?? step.step ?? '').trim().toLowerCase();
  }
  return '';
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

  let audit = DEFAULT_AUDIT;
  if (fileFlag.present && !args.includes('--sample')) {
    audit = JSON.parse(await readFile(path.resolve(process.cwd(), fileFlag.value), 'utf8'));
  }

  if (!audit || typeof audit !== 'object' || Array.isArray(audit)) {
    console.log(
      JSON.stringify(
        {
          ok: false,
          maxNavDepth: null,
          guestCheckoutEnabled: false,
          frictionScore: 100,
          recommendations: ['Checkout IA payload must be a JSON object'],
          errors: ['Checkout IA payload must be a JSON object'],
        },
        null,
        2
      )
    );
    process.exitCode = 1;
    return;
  }

  const recommendations = [];
  const errors = [];
  let totalChecks = 0;
  let passedChecks = 0;

  function recordCheck(passed, message) {
    totalChecks += 1;
    if (passed) {
      passedChecks += 1;
    } else {
      recommendations.push(message);
      errors.push(message);
    }
  }

  const rawSteps = audit.checkoutSteps ?? audit.steps;
  const steps = Array.isArray(rawSteps) ? rawSteps.map(normalizeStepName).filter(Boolean) : [];
  const stepThreshold = Number(audit.maxCheckoutSteps ?? audit.stepThreshold ?? 5);

  recordCheck(steps.length > 0, 'Provide non-empty checkoutSteps array');
  if (steps.length > 0) {
    const hasShipping = steps.some((s) => /ship|deliver|address|fulfill/.test(s));
    const hasPayment = steps.some((s) => /pay|billing|tender|checkout/.test(s));
    const hasReview = steps.some((s) => /review|confirm|summary|place/.test(s));
    recordCheck(hasShipping, 'Include shipping/delivery step in checkoutSteps');
    recordCheck(hasPayment, 'Include payment/billing step in checkoutSteps');
    recordCheck(hasReview, 'Include review/confirmation step in checkoutSteps');
    recordCheck(
      Number.isFinite(stepThreshold) && steps.length <= stepThreshold,
      `Reduce checkout steps (${steps.length}) to <= ${stepThreshold}`
    );
  }

  const businessModel = String(audit.businessModel ?? audit.model ?? 'B2C').trim().toUpperCase();
  const guestCheckoutEnabled = audit.guestCheckoutEnabled === true;
  const hasGuestPolicy = Boolean(
    (typeof audit.guestCheckoutExceptionPolicy === 'string' && audit.guestCheckoutExceptionPolicy.trim()) ||
      (typeof audit.guestCheckoutPolicy === 'string' && audit.guestCheckoutPolicy.trim()) ||
      audit.guestCheckoutExceptionPolicy === true ||
      audit.guestCheckoutPolicy === true
  );
  const guestPolicyOk = businessModel !== 'B2C' || guestCheckoutEnabled || hasGuestPolicy;
  recordCheck(guestPolicyOk, 'Enable guestCheckoutEnabled for B2C or document guestCheckoutExceptionPolicy');

  const maxNavDepth = Number(audit.maxNavDepth);
  recordCheck(
    Number.isFinite(maxNavDepth) && maxNavDepth > 0 && maxNavDepth <= 3,
    'Cap navigation depth (maxNavDepth) at <= 3 levels'
  );

  if (audit.topLevelNavItems !== undefined) {
    const topItems = Number(audit.topLevelNavItems);
    recordCheck(Number.isFinite(topItems) && topItems <= 7, 'Cap topLevelNavItems at <= 7');
  }

  if (audit.forcedAccountCreation === true) {
    recordCheck(false, 'Remove forced account creation wall before checkout');
  } else {
    recordCheck(true, '');
  }

  if (audit.addressAutocomplete !== undefined) {
    recordCheck(audit.addressAutocomplete === true, 'Enable addressAutocomplete in shipping form');
  }
  if (audit.tokenizedExpressWallets !== undefined) {
    recordCheck(audit.tokenizedExpressWallets === true, 'Enable tokenizedExpressWallets (Apple Pay / Google Pay)');
  }
  if (audit.inlineValidation !== undefined) {
    recordCheck(audit.inlineValidation === true, 'Enable accessible inlineValidation');
  }

  const frictionScore = totalChecks > 0 ? Math.round(((totalChecks - passedChecks) / totalChecks) * 100) : 100;
  const ok = errors.length === 0 && frictionScore === 0;

  console.log(
    JSON.stringify(
      {
        ok,
        maxNavDepth: Number.isFinite(maxNavDepth) ? maxNavDepth : null,
        guestCheckoutEnabled,
        checkoutStepCount: steps.length,
        frictionScore,
        recommendations,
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
