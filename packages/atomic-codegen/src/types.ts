export type AtomicPlatform = "sitecore" | "optimizely" | "umbraco" | "multi-dxp" | "headless-agnostic";
export type AtomicGeneration = "modern" | "legacy" | "hybrid";
export type AtomicLevel = "atom" | "molecule" | "organism" | "template" | "page";
export type AtomicCategory = "content" | "layout" | "navigation" | "commerce" | "media" | "settings" | "seo";

export type AtomicFieldType =
  | "text"
  | "richText"
  | "number"
  | "boolean"
  | "media"
  | "link"
  | "reference"
  | "contentList"
  | "enum"
  | "date"
  | "datetime"
  | "json";

export interface AtomicFieldValidation {
  minLength?: number;
  maxLength?: number;
  minItems?: number;
  maxItems?: number;
  pattern?: string;
}

export interface AtomicField {
  key: string;
  label: string;
  type: AtomicFieldType;
  required: boolean;
  localized?: boolean;
  allowedTargets?: string[];
  enumValues?: string[];
  validation?: AtomicFieldValidation;
  uxHint?: string;
}

export interface AtomicAccessibility {
  wcagLevel?: "A" | "AA" | "AAA";
  ariaRequirements?: string[];
}

export interface AtomicPlatformHints {
  sitecore?: string;
  optimizely?: string;
  umbraco?: string;
}

export interface AtomicEntity {
  id: string;
  name: string;
  atomicLevel: AtomicLevel;
  category?: AtomicCategory;
  description?: string;
  reusable?: boolean;
  fields: AtomicField[];
  compositionRefs?: string[];
  variants?: string[];
  accessibility?: AtomicAccessibility;
  qaAcceptanceCriteria?: string[];
  platformHints?: AtomicPlatformHints;
}

export interface AtomicProject {
  name: string;
  targetPlatform: AtomicPlatform;
  targetGeneration?: AtomicGeneration;
  defaultLocale: string;
  supportedLocales?: string[];
}

export interface AtomicContentModel {
  $schema?: string;
  schemaVersion: "1.0.0";
  project: AtomicProject;
  entities: AtomicEntity[];
}

export type CodegenTarget = "sitecore" | "optimizely" | "umbraco" | "gherkin";
export type GenerateTargetOption = "all" | CodegenTarget;

export interface GenerateOptions {
  modelPath: string;
  outDir: string;
  target?: GenerateTargetOption;
}

export interface GenerateResult {
  ok: boolean;
  modelName: string;
  outDir: string;
  targetsGenerated: CodegenTarget[];
  filesWritten: string[];
}
