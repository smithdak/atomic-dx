import fs from "node:fs";

function readStdin() {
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
    return "Legacy EPiServer.Find is forbidden in modern Optimizely (dxc-optimizely). Use Optimizely Graph (Optimizely.Graph.Client) or switch to dxc-optimizely-legacy.";
  }

  if (/\bBinaryFormatter\b/.test(payloadText)) {
    return "BinaryFormatter is forbidden on .NET 10 / Commerce Connect 15. Migrate serialization to System.Text.Json.";
  }

  const hasNewtonsoft = /\bNewtonsoft\.Json\b/i.test(payloadText);
  const hasCommerceWorkflow =
    /\b(OrderGroup|PurchaseOrder|Cart|LineItem|OrderForm|Payment|IPaymentProcessor|OrderWorkflow|SerializeOrder)\b/i.test(
      payloadText
    );
  if (hasNewtonsoft && hasCommerceWorkflow) {
    return "Newtonsoft.Json is disallowed in modern Optimizely Commerce Connect 15 order workflows. Use System.Text.Json instead.";
  }

  const hasDirectCardStorage =
    /\b(CreditCardNumber|CardNumber|PrimaryAccountNumber|StoreCreditCard|SaveCardNumber|Cvv2|CardVerificationValue|TrackData)\b/i.test(
      payloadText
    ) &&
    /\b(Sql|DbContext|Save|Insert|Persist|Column|Entity|Property|Store|Write|Serialize|CreditCard)\b/i.test(
      payloadText
    );
  if (hasDirectCardStorage) {
    return "Direct payment card storage APIs violate PCI compliance in Commerce Connect 15. Use tokenized PSP references via IPaymentProcessor.";
  }

  return null;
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
const reason = detectViolation(targetBlob);

if (reason) {
  process.stdout.write(`${JSON.stringify({ decision: "deny", reason })}\n`);
} else {
  process.stdout.write(`${JSON.stringify({ decision: "allow" })}\n`);
}
