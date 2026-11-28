import { createHash } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

/** Normalize any line endings to LF and guarantee a trailing newline. */
export function toLf(input: string): string {
  const normalized = input.replace(/\r\n/g, "\n").replace(/\r/g, "\n");
  return normalized.endsWith("\n") ? normalized : `${normalized}\n`;
}

/** Write a UTF-8 text file with LF line endings, creating parent directories if needed. */
export async function writeTextLf(filePath: string, content: string): Promise<void> {
  await mkdir(path.dirname(filePath), { recursive: true });
  await writeFile(filePath, toLf(content), "utf8");
}

function splitIdentifierWords(input: string): string[] {
  return input
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/[^a-zA-Z0-9]+/g, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
}

/** Convert an identifier or label into PascalCase (e.g. ctaButton -> CtaButton). */
export function toPascalCase(input: string): string {
  const words = splitIdentifierWords(input);
  if (words.length === 0) return "AtomicEntity";
  return words.map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join("");
}

/** Convert an identifier or label into camelCase. */
export function toCamelCase(input: string): string {
  const pascal = toPascalCase(input);
  return pascal.charAt(0).toLowerCase() + pascal.slice(1);
}

/** Convert an identifier or label into kebab-case (e.g. ctaButton -> cta-button). */
export function toKebabCase(input: string): string {
  const words = splitIdentifierWords(input);
  return words.map((w) => w.toLowerCase()).join("-") || "atomic-entity";
}

/** Generate a deterministic UUIDv5-formatted GUID from an arbitrary seed string. */
export function deterministicUuid(seed: string): string {
  const hash = createHash("sha256").update(`atomic-dx:${seed}`).digest();
  const bytes = Uint8Array.from(hash.subarray(0, 16));
  bytes[6] = (bytes[6] & 0x0f) | 0x50; // version 5
  bytes[8] = (bytes[8] & 0x3f) | 0x80; // RFC 4122 variant
  const hex = Buffer.from(bytes).toString("hex");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20, 32)}`;
}

/** Escape XML text and attribute special characters. */
export function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

/** Escape C# string literal characters. */
export function escapeCSharp(value: string): string {
  return value.replace(/\\/g, "\\\\").replace(/"/g, '\\"').replace(/\r?\n/g, " ");
}
