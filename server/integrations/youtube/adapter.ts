import { AUTHORIZED_CHANNEL } from '../../../shared/constants/channel.ts';
import type { IntegrationReadiness } from '../../../shared/types/index.ts';

export function getYouTubeIntegrationStatus(): IntegrationReadiness {
  const hasClientId = Boolean(process.env.YOUTUBE_CLIENT_ID && process.env.YOUTUBE_CLIENT_ID.trim());
  const hasClientSecret = Boolean(process.env.YOUTUBE_CLIENT_SECRET && process.env.YOUTUBE_CLIENT_SECRET.trim());

  const missing: string[] = [];
  if (!hasClientId) missing.push('YOUTUBE_CLIENT_ID (server environment secret)');
  if (!hasClientSecret) missing.push('YOUTUBE_CLIENT_SECRET (server environment secret)');
  missing.push(`Owner OAuth 2.0 consent verifying channel ${AUTHORIZED_CHANNEL.channelId} (${AUTHORIZED_CHANNEL.channelHandle})`);

  return {
    id: 'youtube_oauth',
    name: 'YouTube Data API v3 & Analytics OAuth 2.0',
    connected: false,
    mode: hasClientId && hasClientSecret ? 'oauth_required' : 'missing_credentials',
    detail:
      hasClientId && hasClientSecret
        ? `OAuth client configured. Ready for owner consent in Phase 7 (locked strictly to ${AUTHORIZED_CHANNEL.channelId}).`
        : `Not connected. Requires server-side Google Cloud OAuth 2.0 credentials for YouTube Data API v3 & Analytics API before private analytics or channel-locked uploads can run.`,
    missingRequirements: missing,
  };
}
