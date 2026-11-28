export type Platform = "sitecore" | "optimizely" | "umbraco" | "universal";
export type Generation = "modern" | "legacy" | "universal";

export type Role =
  | "strategy"
  | "ux"
  | "ba"
  | "architect"
  | "dev"
  | "qa"
  | "commerce"
  | "frontend"
  | "migration"
  | "growth"
  | "cloud"
  | "data-ai"
  | "ops";

export type HookEvent =
  | "SessionStart"
  | "UserPromptSubmit"
  | "PreToolUse"
  | "PostToolUse"
  | "Stop"
  | "SubagentStop";

export interface SkillEntry {
  name: string;
  path: string;
  description?: string;
}

export interface HookEntry {
  event: HookEvent;
  matcher?: string;
  command: string;
  timeoutMs?: number;
  description?: string;
}

export interface McpServerConfig {
  command?: string;
  args?: string[];
  env?: Record<string, string>;
  url?: string;
  transport?: "stdio" | "http" | "sse";
  description?: string;
}

export interface PluginCapabilities {
  untrustedExternalInput: boolean;
  externalNetworkEgress: boolean;
  broadFilesystemRead: boolean;
  secrets: string[];
  humanApprovalRequired: boolean;
  readOnly?: boolean;
  tags?: string[];
}

export interface AgentEntry {
  name: string;
  path: string;
  description?: string;
}

export interface RuleEntry {
  name: string;
  path: string;
  globs?: string[];
  alwaysApply?: boolean;
  description?: string;
}

export type AuthorInfo =
  | string
  | {
      name: string;
      email?: string;
      url?: string;
    };

export type RepositoryInfo =
  | string
  | {
      type?: string;
      url: string;
    };

export interface CanonicalPluginManifest {
  $schema?: string;
  name: string;
  displayName: string;
  version: string;
  description: string;
  platform: Platform;
  generation: Generation;
  supportedVersions: string[];
  conflictsWith: string[];
  roles: Role[];
  packs?: string[];
  skills: SkillEntry[];
  hooks: HookEntry[];
  mcpServers: Record<string, McpServerConfig>;
  capabilities: PluginCapabilities;
  agents?: AgentEntry[];
  rules?: RuleEntry[];
  suggestedPrompts?: string[];
  logo?: string;
  disabled?: boolean;
  author?: AuthorInfo;
  homepage?: string;
  repository?: RepositoryInfo;
}

export interface DiscoveredPlugin {
  manifest: CanonicalPluginManifest;
  manifestPath: string;
  pluginDir: string;
  relativePluginDir: string;
  category: string;
}

export interface ValidationIssue {
  severity: "error" | "warning";
  plugin: string;
  field?: string;
  message: string;
}

export interface PackDefinition {
  id: string;
  displayName: string;
  description: string;
  platform: Platform | "multi";
  generation: Generation | "bridge";
  roles: Role[];
  plugins: string[];
}

export interface CompileResult {
  ok: boolean;
  pluginsCompiled: number;
  targets: string[];
  errors: ValidationIssue[];
  warnings: ValidationIssue[];
  packs: PackDefinition[];
  registryPath: string;
  packsPath: string;
}
