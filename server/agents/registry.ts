import { SPECIALIZED_AGENTS, type AgentMetadata } from '../../shared/constants/channel.ts';
import { getGeminiConfigSummary } from '../integrations/gemini/client.ts';
import { getYouTubeIntegrationStatus } from '../integrations/youtube/adapter.ts';
import { getVidIQIntegrationStatus } from '../integrations/vidiq/adapter.ts';

export interface AgentRuntimeState extends AgentMetadata {
  readiness: 'ready' | 'needs_credentials' | 'staged';
  readinessReason: string;
}

export function getAgentRuntimeCatalog(): AgentRuntimeState[] {
  const gemini = getGeminiConfigSummary();
  const youtube = getYouTubeIntegrationStatus();
  const vidiq = getVidIQIntegrationStatus();

  return SPECIALIZED_AGENTS.map((agent) => {
    if (agent.id === 'global-weather-intelligence') {
      return {
        ...agent,
        readiness: 'ready',
        readinessReason: gemini.geminiApiKeyConfigured
          ? 'NOAA/NWS live feed + Gemini verification ready.'
          : 'NOAA/NWS live feed ready; Gemini synthesis awaits GEMINI_API_KEY.',
      };
    }
    if (agent.id === 'youtube-upload-publishing' || agent.id === 'youtube-analytics-retention') {
      return {
        ...agent,
        readiness: youtube.connected ? 'ready' : 'needs_credentials',
        readinessReason: youtube.detail,
      };
    }
    if (agent.id === 'competitor-intelligence' || agent.id === 'youtube-seo-packaging') {
      return {
        ...agent,
        readiness: vidiq.connected ? 'ready' : 'staged',
        readinessReason: `Phase ${agent.phase} module · ${vidiq.connected ? 'vidIQ connected' : 'vidIQ optional credential not set; evidence-only mode.'}`,
      };
    }
    if (agent.id === 'fact-copyright-policy-safety') {
      return {
        ...agent,
        readiness: 'ready',
        readinessReason: 'Deterministic One-Channel Lock & pre-publication gate active.',
      };
    }
    return {
      ...agent,
      readiness: 'staged',
      readinessReason: `Scheduled for Phase ${agent.phase} production pipeline; contract registered with Orchestrator.`,
    };
  });
}
