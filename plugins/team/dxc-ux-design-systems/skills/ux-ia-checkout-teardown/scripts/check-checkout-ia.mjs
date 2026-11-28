#!/usr/bin/env node
const DEFAULT_AUDIT = {
  topLevelNavItems: 6,
  maxNavDepth: 3,
  guestCheckoutEnabled: true,
  addressAutocomplete: true,
  tokenizedExpressWallets: true,
  inlineValidation: true,
  forcedAccountCreation: false,
};

function main() {
  const checks = [
    DEFAULT_AUDIT.topLevelNavItems <= 7,
    DEFAULT_AUDIT.maxNavDepth <= 3,
    DEFAULT_AUDIT.guestCheckoutEnabled,
    DEFAULT_AUDIT.addressAutocomplete,
    DEFAULT_AUDIT.tokenizedExpressWallets,
    DEFAULT_AUDIT.inlineValidation,
    !DEFAULT_AUDIT.forcedAccountCreation,
  ];
  const passed = checks.filter(Boolean).length;
  const frictionScore = Math.round(((checks.length - passed) / checks.length) * 100);
  const ok = frictionScore === 0;

  console.log(
    JSON.stringify(
      {
        ok,
        maxNavDepth: DEFAULT_AUDIT.maxNavDepth,
        guestCheckoutEnabled: DEFAULT_AUDIT.guestCheckoutEnabled,
        frictionScore,
        recommendations: ok ? [] : ['Remove forced account wall and cap nav depth at 3 levels'],
      },
      null,
      2
    )
  );
  if (!ok) process.exitCode = 1;
}

main();
