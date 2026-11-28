#!/usr/bin/env node
import fs from "node:fs";

const EXPLAIN_MODE = process.argv.includes("--explain");

function readStdin() {
  if (process.stdin.isTTY) {
    return "";
  }
  try {
    return fs.readFileSync(0, "utf8");
  } catch {
    return "";
  }
}

function collectStrings(value, acc = []) {
  if (typeof value === "string") {
    acc.push(value);
  } else if (Array.isArray(value)) {
    for (const item of value) collectStrings(item, acc);
  } else if (value && typeof value === "object") {
    for (const val of Object.values(value)) collectStrings(val, acc);
  }
  return acc;
}

function detectViolation(payloadText) {
  if (!payloadText) return null;

  if (/\bEPiServer\.Find\b/i.test(payloadText)) {
    return {
      code: "OPTIMIZELY_LEGACY_FIND_BLOCKED",
      severity: "error",
      message: "Legacy EPiServer.Find is forbidden in modern Optimizely (dxc-optimizely).",
      remediation: {
        action: "Migrate search queries to Optimizely Graph (Optimizely.Graph.Client) or switch to the optimizely-legacy pack for CMS 11/12.",
        from: "EPiServer.Find",
        to: "Optimizely.Graph.Client (Optimizely Graph)",
        docs: "plugins/platforms/optimizely/dxc-optimizely/skills/optimizely-cms13-graph-arch/SKILL.md",
        alternativePack: "optimizely-legacy (dxc-optimizely-legacy)"
      }
    };
  }

  if (/\bBinaryFormatter\b/.test(payloadText)) {
    return {
      code: "OPTIMIZELY_UNSAFE_BINARYFORMATTER",
      severity: "critical",
      message: "BinaryFormatter is forbidden on .NET 10 and Commerce Connect 15.",
      remediation: {
        action: "Replace BinaryFormatter with System.Text.Json source-generated serialization.",
        from: "BinaryFormatter",
        to: "System.Text.Json.JsonSerializer",
        docs: "plugins/platforms/optimizely/dxc-optimizely/skills/optimizely-commerce-15-configured/SKILL.md",
        alternativePack: "optimizely-legacy (dxc-optimizely-legacy)"
      }
    };
  }

  const hasNewtonsoft = /\bNewtonsoft\.Json\b/i.test(payloadText);
  const hasCommerceWorkflow =
    /\b(OrderGroup|PurchaseOrder|Cart|LineItem|OrderForm|Payment|IPaymentProcessor|OrderWorkflow|SerializeOrder)\b/i.test(
      payloadText
    );
  if (hasNewtonsoft && hasCommerceWorkflow) {
    return {
      code: "OPTIMIZELY_NEWTONSOFT_COMMERCE_BLOCKED",
      severity: "error",
      message: "Newtonsoft.Json is disallowed in modern Optimizely Commerce Connect 15 order workflows.",
      remediation: {
        action: "Use System.Text.Json for Commerce Connect 15 order, cart, and payment serialization.",
        from: "Newtonsoft.Json",
        to: "System.Text.Json",
        docs: "plugins/platforms/optimizely/dxc-optimizely/skills/optimizely-commerce-15-configured/SKILL.md",
        alternativePack: "optimizely-legacy (dxc-optimizely-legacy)"
      }
    };
  }

  const hasDirectCardStorage =
    /\b(CreditCardNumber|CardNumber|PrimaryAccountNumber|StoreCreditCard|SaveCardNumber|Cvv2|CardVerificationValue|TrackData)\b/i.test(
      payloadText
    ) &&
    /\b(Sql|DbContext|Save|Insert|Persist|Column|Entity|Property|Store|Write|Serialize|CreditCard)\b/i.test(
      payloadText
    );
  if (hasDirectCardStorage) {
    return {
      code: "OPTIMIZELY_PCI_CARD_STORAGE_BLOCKED",
      severity: "critical",
      message: "Direct payment card storage APIs violate PCI compliance in Commerce Connect 15.",
      remediation: {
        action: "Remove direct card/CVV persistence and store tokenized PSP references via IPaymentProcessor.",
        from: "Direct card/CVV storage API",
        to: "Tokenized PSP reference via IPaymentProcessor",
        docs: "plugins/platforms/optimizely/dxc-optimizely/skills/optimizely-commerce-15-configured/SKILL.md",
        alternativePack: null
      }
    };
  }

  return null;
}

function emit(finding) {
  if (!finding) {
    if (EXPLAIN_MODE) {
      process.stdout.write(
        `${JSON.stringify({
          decision: "allow",
          code: "OK",
          severity: "info",
          message: "Tool call complies with modern Optimizely CMS 13 (.NET 10) and Commerce Connect 15 guardrails.",
          remediation: null
        })}\n`
      );
      return;
    }
    process.stdout.write(`${JSON.stringify({ decision: "allow" })}\n`);
    return;
  }

  if (EXPLAIN_MODE) {
    process.stdout.write(
      `${JSON.stringify({
        decision: "deny",
        code: finding.code,
        severity: finding.severity,
        message: finding.message,
        remediation: finding.remediation
      })}\n`
    );
    return;
  }

  const altPack = finding.remediation.alternativePack ?? "none";
  const reason = `[${finding.code}] ${finding.message} Remediation: ${finding.remediation.action} (Docs: ${finding.remediation.docs} | Alt Pack: ${altPack})`;
  process.stdout.write(`${JSON.stringify({ decision: "deny", reason })}\n`);
}

const raw = readStdin().trim();
let parsed = {};
if (raw) {
  try {
    parsed = JSON.parse(raw);
  } catch {
    parsed = { raw };
  }
}

const toolCall = parsed.toolCall ?? parsed;
const targetBlob = collectStrings(toolCall).join("\n");
const finding = detectViolation(targetBlob);
emit(finding);
