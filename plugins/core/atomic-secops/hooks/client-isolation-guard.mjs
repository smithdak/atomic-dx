#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';

const SENSITIVE_FILE_RE = /(?:^|[\\/])(?:\.env(?:\.[^\\/\s"']+)?|\.ssh(?:[\\/]|$)|id_rsa(?:\.pub)?$|id_ed25519(?:\.pub)?$|\.aws[\\/](?:credentials|config)$)/i;
const SENSITIVE_SEGMENT_RE = /(?:^|[\\/])(?:\.ssh|\.aws)(?:[\\/]|$)|(?:^|[\\/])\.env(?:\.[a-z0-9_.-]+)?(?=$|[\s"'])|(?:^|[\\/])id_(?:rsa|ed25519)(?:\.pub)?(?=$|[\s"'])/i;
const TRAVERSAL_SEGMENT_RE = /(?:^|[\\/])\.\.(?:[\\/]|$)/;

// Construct secret detection patterns safely without embedding literal credential tokens
const AWS_ACCESS_KEY_RE = new RegExp('\\bAK' + 'IA[0-9A-Z]{16}\\b');
const STRIPE_LIVE_RE = new RegExp('\\bsk_' + 'live_[0-9a-zA-Z]{16,}\\b');
const GITHUB_PAT_RE = new RegExp('\\b(?:gh' + 'p_[0-9a-zA-Z]{20,}|github_' + 'pat_[0-9a-zA-Z_]{20,})\\b');
const PEM_KEY_RE = new RegExp('-----BEGIN\\s+(?:RSA |EC |DSA |OPENSSH |PGP )?PRIVATE ' + 'KEY-----');
const PAN_CANDIDATE_RE = /\b(?:4\d{3}|5[1-5]\d{2}|3[47]\d{2}|6(?:011|5\d{2}))(?:[ -]?\d{4}){2,3}(?:[ -]?\d{1,4})?\b/g;

const EXPLAIN_MODE = process.argv.includes('--explain');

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

function loadClientBoundaryConfig(cwd) {
  if (!cwd) return null;
  const configPath = path.join(cwd, '.atomic-dx.json');
  try {
    if (!fs.existsSync(configPath)) return null;
    const raw = fs.readFileSync(configPath, 'utf8');
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : null;
  } catch {
    return null;
  }
}

function formatDenyReason(finding) {
  const altPack = finding.remediation.alternativePack ?? 'none';
  return `[${finding.code}] ${finding.message} Remediation: ${finding.remediation.action} (Docs: ${finding.remediation.docs} | Alt Pack: ${altPack})`;
}

function emitResult(finding) {
  if (!finding) {
    if (EXPLAIN_MODE) {
      process.stdout.write(
        `${JSON.stringify({
          decision: 'allow',
          code: 'OK',
          severity: 'info',
          message: 'Tool call passed atomic-secops client isolation, credential, and PCI checks.',
          remediation: null,
        })}\n`
      );
      return;
    }
    process.stdout.write(`${JSON.stringify({ decision: 'allow' })}\n`);
    return;
  }

  if (EXPLAIN_MODE) {
    process.stdout.write(
      `${JSON.stringify({
        decision: 'deny',
        code: finding.code,
        severity: finding.severity,
        message: finding.message,
        remediation: finding.remediation,
      })}\n`
    );
    return;
  }

  process.stdout.write(
    `${JSON.stringify({
      decision: 'deny',
      reason: formatDenyReason(finding),
    })}\n`
  );
}

function inspectPayload(payload) {
  const toolCall = payload?.toolCall ?? {};
  const args = toolCall.args ?? payload?.tool_input ?? payload?.args ?? {};
  const cwd = typeof payload?.cwd === 'string' && payload.cwd ? payload.cwd : '';
  const workspacePaths = Array.isArray(payload?.workspacePaths)
    ? payload.workspacePaths.filter((p) => typeof p === 'string' && p.length > 0)
    : [];

  const clientConfig = loadClientBoundaryConfig(cwd);
  const strictIsolationFromConfig =
    clientConfig !== null && clientConfig.strictClientIsolation !== false;

  let allowedRoots = [];
  if (strictIsolationFromConfig && cwd) {
    const relRoot =
      typeof clientConfig.allowedWorkspaceRoot === 'string' && clientConfig.allowedWorkspaceRoot.trim()
        ? clientConfig.allowedWorkspaceRoot.trim()
        : '.';
    allowedRoots = [path.resolve(cwd, relRoot)];
  } else if (workspacePaths.length > 0) {
    allowedRoots = workspacePaths;
  } else if (cwd && !(clientConfig && clientConfig.strictClientIsolation === false)) {
    allowedRoots = [cwd];
  }

  const strings = collectStrings(args);

  for (const str of strings) {
    if (SENSITIVE_FILE_RE.test(str) || SENSITIVE_SEGMENT_RE.test(str)) {
      return {
        code: 'SECOPS_SENSITIVE_FILE',
        severity: 'critical',
        message:
          'Blocked access to sensitive credential or environment artifact (.env, .ssh, id_rsa, or AWS credentials).',
        remediation: {
          action:
            'Reference runtime environment variables or secret-manager bindings without reading credential files directly.',
          from: 'Sensitive credential/env file path',
          to: 'Environment variable or secret vault reference',
          docs: 'plugins/core/atomic-secops/skills/client-isolation-guard/SKILL.md',
          alternativePack: null,
        },
      };
    }

    if (
      AWS_ACCESS_KEY_RE.test(str) ||
      STRIPE_LIVE_RE.test(str) ||
      GITHUB_PAT_RE.test(str) ||
      PEM_KEY_RE.test(str)
    ) {
      return {
        code: 'SECOPS_LIVE_CREDENTIAL',
        severity: 'critical',
        message: 'Blocked tool argument containing live API credential or private key material.',
        remediation: {
          action: 'Remove live keys or PEM blocks and substitute redacted placeholders or secret-manager references.',
          from: 'Embedded live API key or private key',
          to: 'Redacted placeholder or runtime secret reference',
          docs: 'plugins/core/atomic-secops/skills/pci-pii-egress-check/SKILL.md',
          alternativePack: null,
        },
      };
    }

    const panMatches = str.match(PAN_CANDIDATE_RE);
    if (panMatches) {
      for (const candidate of panMatches) {
        const digits = candidate.replace(/[ -]/g, '');
        if (digits.length >= 13 && digits.length <= 19 && luhnCheck(digits)) {
          return {
            code: 'SECOPS_RAW_PAN',
            severity: 'critical',
            message: 'Blocked tool argument containing a raw Luhn-valid payment card number (PAN).',
            remediation: {
              action: 'Replace raw payment card PANs with delegated PSP payment tokens or non-Luhn test fixtures.',
              from: 'Raw Luhn-valid PAN',
              to: 'Delegated PSP payment token (e.g., spt_test_token)',
              docs: 'plugins/core/atomic-secops/skills/pci-pii-egress-check/SKILL.md',
              alternativePack: null,
            },
          };
        }
      }
    }

    // Enforce workspace boundary confinement for absolute paths and ../ traversals
    if (allowedRoots.length > 0) {
      if (isAbsoluteLike(str) && !isWithinAllowedRoots(str, allowedRoots)) {
        return {
          code: 'SECOPS_WORKSPACE_ESCAPE',
          severity: 'critical',
          message: 'Blocked cross-client access outside authorized workspacePaths.',
          remediation: {
            action: 'Use atomic-dx init-client or switch workspace before accessing another client repository.',
            from: str,
            to: 'Path inside authorized client workspace root',
            docs: 'plugins/core/atomic-secops/skills/client-isolation-guard/SKILL.md',
            alternativePack: null,
          },
        };
      }
      if (TRAVERSAL_SEGMENT_RE.test(str) && cwd) {
        const resolved = path.resolve(cwd, str);
        if (!isWithinAllowedRoots(resolved, allowedRoots)) {
          return {
            code: 'SECOPS_WORKSPACE_ESCAPE',
            severity: 'critical',
            message: 'Blocked relative path traversal escaping authorized client workspace.',
            remediation: {
              action: 'Use atomic-dx init-client or switch workspace instead of traversing outside payload.cwd.',
              from: str,
              to: 'Path inside authorized client workspace root',
              docs: 'plugins/core/atomic-secops/skills/client-isolation-guard/SKILL.md',
              alternativePack: null,
            },
          };
        }
      }
    }
  }

  return null;
}

async function readStdin() {
  if (process.stdin.isTTY) {
    return '';
  }
  const chunks = [];
  for await (const chunk of process.stdin) {
    chunks.push(chunk);
  }
  return Buffer.concat(chunks).toString('utf8').trim();
}

async function main() {
  const raw = await readStdin();
  if (!raw) {
    emitResult(null);
    return;
  }
  let payload;
  try {
    payload = JSON.parse(raw);
  } catch {
    emitResult({
      code: 'SECOPS_INVALID_PAYLOAD',
      severity: 'error',
      message: 'Invalid JSON input supplied to client-isolation-guard PreToolUse hook.',
      remediation: {
        action: 'Pass a valid JSON hook payload containing toolCall, cwd, and workspacePaths on stdin.',
        from: 'Malformed stdin JSON',
        to: '{"toolCall":{"name":"...","args":{}},"cwd":"..."}',
        docs: 'plugins/core/atomic-secops/skills/client-isolation-guard/SKILL.md',
        alternativePack: null,
      },
    });
    return;
  }

  const finding = inspectPayload(payload);
  emitResult(finding);
}

main().catch((err) => {
  emitResult({
    code: 'SECOPS_HOOK_ERROR',
    severity: 'error',
    message: `client-isolation-guard error: ${err.message}`,
    remediation: {
      action: 'Verify hook payload structure and file permissions, then re-run client-isolation-guard.',
      from: 'Hook execution error',
      to: 'Valid PreToolUse payload',
      docs: 'plugins/core/atomic-secops/skills/client-isolation-guard/SKILL.md',
      alternativePack: null,
    },
  });
});
