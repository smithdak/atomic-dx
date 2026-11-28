import type { AuditFinding } from './token-budget.js';

export interface PluginCapabilities {
  untrustedExternalInput?: boolean;
  externalInput?: boolean;
  inputs?: string[];
  secrets?: string[];
  broadFilesystemRead?: boolean;
  filesystemRead?: string;
  filesystem?: {
    read?: string;
    write?: string;
  };
  sensitiveAssets?: boolean;
  externalNetworkEgress?: boolean;
  networkEgress?: boolean | string[];
  egress?: boolean;
  humanApprovalRequired?: boolean;
}

export interface ToxicFlowInput {
  plugin: string;
  manifestRelPath: string;
  capabilities?: PluginCapabilities;
}

function hasUntrustedExternalInput(cap: PluginCapabilities): boolean {
  if (cap.untrustedExternalInput === true || cap.externalInput === true) {
    return true;
  }
  if (Array.isArray(cap.inputs)) {
    return cap.inputs.some((input) =>
      /untrusted|external|webhook|remote|user-input|web/i.test(input)
    );
  }
  return false;
}

function hasSensitiveAssets(cap: PluginCapabilities): boolean {
  if (cap.sensitiveAssets === true || cap.broadFilesystemRead === true) {
    return true;
  }
  if (Array.isArray(cap.secrets) && cap.secrets.length > 0) {
    return true;
  }
  if (cap.filesystemRead && /broad|all|root|repo|home/i.test(cap.filesystemRead)) {
    return true;
  }
  if (cap.filesystem?.read && /broad|all|root|repo|home/i.test(cap.filesystem.read)) {
    return true;
  }
  return false;
}

function hasExternalNetworkEgress(cap: PluginCapabilities): boolean {
  if (cap.externalNetworkEgress === true || cap.egress === true) {
    return true;
  }
  if (cap.networkEgress === true) {
    return true;
  }
  if (Array.isArray(cap.networkEgress) && cap.networkEgress.length > 0) {
    return true;
  }
  return false;
}

/**
 * Detects the Toxic Flow trifecta:
 * untrusted external input + sensitive assets + external network egress
 * without humanApprovalRequired: true in plugin capabilities.
 */
export function evaluateToxicFlow(input: ToxicFlowInput): AuditFinding[] {
  const cap = input.capabilities;
  if (!cap) return [];

  const untrusted = hasUntrustedExternalInput(cap);
  const sensitive = hasSensitiveAssets(cap);
  const egress = hasExternalNetworkEgress(cap);

  if (untrusted && sensitive && egress && cap.humanApprovalRequired !== true) {
    return [
      {
        severity: 'error',
        code: 'TOXIC_FLOW_UNAPPROVED',
        plugin: input.plugin,
        file: input.manifestRelPath,
        message:
          'Toxic-Flow violation: plugin declares untrusted external input, sensitive assets (secrets or broad filesystem read), and external network egress without capabilities.humanApprovalRequired=true.',
      },
    ];
  }

  return [];
}
