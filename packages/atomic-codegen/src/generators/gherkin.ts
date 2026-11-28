import path from "node:path";
import type { AtomicContentModel, AtomicEntity } from "../types.js";
import { toKebabCase, writeTextLf } from "../utils.js";

function renderEntityFeature(entity: AtomicEntity, model: AtomicContentModel): string {
  const locales =
    model.project.supportedLocales && model.project.supportedLocales.length > 0
      ? model.project.supportedLocales
      : [model.project.defaultLocale];
  const requiredFields = entity.fields.filter((f) => f.required);
  const localizedFields = entity.fields.filter((f) => f.localized);
  const ariaReqs = entity.accessibility?.ariaRequirements ?? [];
  const wcagLevel = entity.accessibility?.wcagLevel ?? "AA";
  const qaCriteria = entity.qaAcceptanceCriteria ?? [];

  const lines: string[] = [
    `@atomic-level:${entity.atomicLevel} @entity:${entity.id}`,
    `Feature: ${entity.name}`,
    `  As a ${model.project.name} user`,
    `  I want the "${entity.name}" ${entity.atomicLevel} to render reliably across ${model.project.targetPlatform}`,
    "  So that content authoring, accessibility, and localization contracts hold",
    "",
    "  Background:",
    `    Given the "${model.project.name}" canonical content model is active`,
    `    And the default locale is "${model.project.defaultLocale}"`,
    ""
  ];

  // Required fields validation scenario
  if (requiredFields.length > 0) {
    lines.push(`  @validation @required-fields`);
    lines.push(`  Scenario: Enforce required fields on ${entity.name}`);
    lines.push(`    When an author creates a "${entity.id}" entry`);
    for (const field of requiredFields) {
      const lengthConstraint = field.validation?.maxLength
        ? ` within max length ${field.validation.maxLength}`
        : "";
      lines.push(`    Then required field "${field.key}" (${field.type}) must be populated${lengthConstraint}`);
    }
    lines.push("");
  }

  // Accessibility & ARIA requirements scenario
  lines.push(`  @accessibility @wcag-${wcagLevel.toLowerCase()}`);
  lines.push(`  Scenario: ${entity.name} satisfies WCAG ${wcagLevel} accessibility requirements`);
  lines.push(`    When "${entity.id}" is rendered in the storefront`);
  lines.push(`    Then it complies with WCAG ${wcagLevel}`);
  for (const req of ariaReqs) {
    lines.push(`    And it satisfies ARIA requirement "${req}"`);
  }
  lines.push("");

  // QA acceptance criteria scenarios
  qaCriteria.forEach((criterion, idx) => {
    lines.push(`  @qa @acceptance-${idx + 1}`);
    lines.push(`  Scenario: ${criterion}`);
    lines.push(`    Given valid "${entity.id}" content is published`);
    lines.push(`    When the user interacts with "${entity.name}"`);
    lines.push(`    Then "${criterion}" holds true`);
    lines.push("");
  });

  // Variants scenario
  if (entity.variants && entity.variants.length > 0) {
    lines.push(`  @variants`);
    lines.push(`  Scenario Outline: Render supported ${entity.name} visual variants`);
    lines.push(`    Given "${entity.id}" is configured with variant "<variant>"`);
    lines.push(`    When the component renders`);
    lines.push(`    Then the layout reflects the "<variant>" variant contract`);
    lines.push("");
    lines.push("    Examples:");
    lines.push("      | variant |");
    for (const variant of entity.variants) {
      lines.push(`      | ${variant} |`);
    }
    lines.push("");
  }

  // Localization scenario outline across supportedLocales
  lines.push(`  @localization`);
  lines.push(`  Scenario Outline: Render ${entity.name} across supported locales`);
  lines.push(`    Given "${entity.id}" has published content for locale "<locale>"`);
  lines.push(`    When the page is requested in "<locale>"`);
  if (localizedFields.length > 0) {
    lines.push(
      `    Then localized fields (${localizedFields.map((f) => f.key).join(", ")}) render in "<locale>"`
    );
  } else {
    lines.push(`    Then "${entity.id}" renders with locale context "<locale>"`);
  }
  lines.push("");
  lines.push("    Examples:");
  lines.push("      | locale |");
  for (const locale of locales) {
    lines.push(`      | ${locale} |`);
  }

  return lines.join("\n");
}

/** Generate executable Gherkin feature files from canonical model QA, ARIA, required, and locale specs. */
export async function generateGherkinTarget(model: AtomicContentModel, targetRoot: string): Promise<string[]> {
  const written: string[] = [];

  for (const entity of model.entities) {
    const kebab = toKebabCase(entity.id);
    const featurePath = path.join(targetRoot, "features", `${kebab}.feature`);
    await writeTextLf(featurePath, renderEntityFeature(entity, model));
    written.push(featurePath);
  }

  return written;
}
