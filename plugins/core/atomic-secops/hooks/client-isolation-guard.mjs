#!/usr/bin/env node
import path from 'node:path';

const SENSITIVE_FILE_RE = /(?:^|[\\/])(?:\.env(?:\.[^\\/\s"']+)?|\.ssh(?:[\\/]|$)|id_rsa(?:\.pub)?$|id_ed25519(?:\.pub)?$|\.aws[\\/](?:credentials|config)$)/i;
const SENSITIVE_SEGMENT_RE = /(?:^|[\\/])(?:\.ssh|\.aws)(?:[\\/]|$)|(?:^|[\\/])\.env(?:\.[a-z0-9_.-]+)?(?=$|[\s"'])|(?:^|[\\/])id_(?:rsa|ed25519)(?:\.pub)?(?=$|[\s"'])/i;

// Construct secret detection patterns safely without embedding literal credential tokens
const AWS_ACCESS_KEY_RE = new RegExp('\\bAK' + 'IA[0-9A-Z]{16}\\b');
const STRIPE_LIVE_RE = new RegExp('\\bsk_' + 'live_[0-9a-zA-Z]{16,}\\b');
const GITHUB_PAT_RE = new RegExp('\\b(?:gh' + 'p_[0-9a-zA-Z]{20,}|github_' + 'pat_[0-9a-zA-Z_]{20,})\\b');
const PEM_KEY_RE = new RegExp('-----BEGIN\\s+(?:RSA |EC |DSA |OPENSSH |PGP )?PRIVATE ' + 'KEY-----');
const PAN_CANDIDATE_RE = /\b(?:4\d{3}|5[1-5]\d{2}|3[47]\d{2}|6(?:011|5\d{2}))(?:[ -]?\d{4}){2,3}(?:[ -]?\d{1,4})?\b/g;

function luhnCheck(digits) {
  let sum = 0;
  let dbl = false;
  for (let i = digits.length - 1; i >= 0; i -= 1) {
    let d = Number(digits[i]);
    if (Number.isNaN(d)) return false;
    if (dbl) {
      d *= 2;
      if (d > 9) d -= 9;
    }
    sum += d;
    dbl = !dbl;
  }
  return sum % 10 === 0;
}

function collectStrings(value, acc = []) {
  if (typeof value === 'string') {
    acc.push(value);
  } else if (Array.isArray(value)) {
    for (const item of value) collectStrings(item, acc);
  } else if (value && typeof value === 'object') {
    for (const v of Object.values(value)) collectStrings(v, acc);
  }
  return acc;
}

function isAbsoluteLike(candidate) {
  return path.isAbsolute(candidate) || /^[a-zA-Z]:[\\/]/.test(candidate) || candidate.startsWith('/');
}

function isWithinAllowedRoots(targetPath, allowedRoots) {
  if (allowedRoots.length === 0) return true;
  const resolvedTarget = path.resolve(targetPath).toLowerCase();
  return allowedRoots.some((root) => {
    const resolvedRoot = path.resolve(root).toLowerCase();
    return resolvedTarget === resolvedRoot || resolvedTarget.startsWith(resolvedRoot + path.sep);
  });
}

function inspectPayload(payload) {
  const toolCall = payload?.toolCall ?? {};
  const args = toolCall.args ?? {};
  const cwd = typeof payload?.cwd === 'string' && payload.cwd ? payload.cwd : '';
  const workspacePaths = Array.isArray(payload?.workspacePaths)
    ? payload.workspacePaths.filter((p) => typeof p === 'string' && p.length > 0)
    : [];
  const allowedRoots = workspacePaths.length > 0 ? workspacePaths : cwd ? [cwd] : [];

  const strings = collectStrings(args);

  for (const str of strings) {
    if (SENSITIVE_FILE_RE.test(str) || SENSITIVE_SEGMENT_RE.test(str)) {
      return {
        decision: 'deny',
        reason: 'Blocked access to sensitive credential or environment artifact (.env, .ssh, id_rsa, or AWS credentials).',
      };
    }

    if (
      AWS_ACCESS_KEY_RE.test(str) ||
      STRIPE_LIVE_RE.test(str) ||
      GITHUB_PAT_RE.test(str) ||
      PEM_KEY_RE.test(str)
    ) {
      return {
        decision: 'deny',
        reason: 'Blocked tool argument containing live API credential or private key material.',
      };
    }

    const panMatches = str.match(PAN_CANDIDATE_RE);
    if (panMatches) {
      for (const candidate of panMatches) {
        const digits = candidate.replace(/[ -]/g, '');
        if (digits.length >= 13 && digits.length <= 19 && luhnCheck(digits)) {
          return {
            decision: 'deny',
            reason: 'Blocked tool argument containing a raw Luhn-valid payment card number (PAN).',
          };
        }
      }
    }

    // Check absolute paths or parent-traversal escaping allowed client workspaces
    if (allowedRoots.length > 0) {
      if (isAbsoluteLike(str) && !isWithinAllowedRoots(str, allowedRoots)) {
        return {
          decision: 'deny',
          reason: 'Blocked cross-client access outside authorized workspacePaths.',
        };
      }
      if (str.includes('..') && cwd) {
        const resolved = path.resolve(cwd, str);
        if (!isWithinAllowedRoots(resolved, allowedRoots)) {
          return {
            decision: 'deny',
            reason: 'Blocked relative path traversal escaping authorized client workspace.',
          };
        }
      }
    }
  }

  return { decision: 'allow' };
}

async function readStdin() {
  const chunks = [];
  for await (const chunk of process.stdin) {
    chunks.push(chunk);
  }
  return Buffer.concat(chunks).toString('utf8').trim();
}

async function main() {
  const raw = await readStdin();
  if (!raw) {
    console.log(JSON.stringify({ decision: 'allow' }));
    return;
  }
  let payload;
  try {
    payload = JSON.parse(raw);
  } catch {
    console.log(
      JSON.stringify({
        decision: 'deny',
        reason: 'Invalid JSON input supplied to client-isolation-guard PreToolUse hook.',
      })
    );
    return;
  }

  const verdict = inspectPayload(payload);
  console.log(JSON.stringify(verdict));
}

main().catch((err) => {
  console.log(
    JSON.stringify({
      decision: 'deny',
      reason: `client-isolation-guard error: ${err.message}`,
    })
  );
});
