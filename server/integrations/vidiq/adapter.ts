import type { IntegrationReadiness } from '../../../shared/types/index.ts';

const DEFAULT_VIDIQ_ENDPOINT = 'https://mcp.vidiq.com/mcp';

export function getVidIQIntegrationStatus(): IntegrationReadiness {
  const endpoint = process.env.VIDIQ_MCP_ENDPOINT || DEFAULT_VIDIQ_ENDPOINT;
  const hasApiKey = Boolean(process.env.VIDIQ_API_KEY && process.env.VIDIQ_API_KEY.trim());

  const missing: string[] = [];
  if (!hasApiKey) {
    missing.push('VIDIQ_API_KEY (server-side read-only credential) or vidIQ OAuth session');
  }
  missing.push('Verified authenticated handshake against https://mcp.vidiq.com/mcp');

  return {
    id: 'vidiq_mcp',
    name: 'vidIQ Remote MCP',
    connected: false,
    mode: hasApiKey ? 'oauth_required' : 'missing_credentials',
    detail: hasApiKey
      ? `Endpoint ${endpoint} configured with server-side key. Read-only research handshake pending Phase 6 adapter activation.`
      : `Not connected. Endpoint ${endpoint} requires a server-side VIDIQ_API_KEY (read-only) or vidIQ OAuth sign-in. No fabricated vidIQ metrics will be displayed.`,
    missingRequirements: missing,
  };
}
