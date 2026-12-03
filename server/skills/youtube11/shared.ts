import { AUTHORIZED_CHANNEL } from '../../../shared/constants/channel.ts';
import type {
  AdaptedSkillRunResult,
  AdaptedSkillStatus,
  WeatherIntelligenceItem,
} from '../../../shared/types/index.ts';
import {
  fetchLiveOfficialWeatherAlerts,
  verifyWeatherClaimIntegrity,
} from '../../integrations/weather/adapter.ts';
import { getYouTubeIntegrationStatus } from '../../integrations/youtube/adapter.ts';

export interface AdaptedSkillRunContext {
  channelId: string;
  region: string;
  topic?: string;
  title?: string;
  thumbnailText?: string;
  transcriptText?: string;
  commentsText?: string;
  retentionPoints?: Array<{ second: number; retentionPct: number }>;
  ownerApproved?: boolean;
  sourcesOverride?: WeatherIntelligenceItem[];
}

export interface AdaptedSkillModule {
  number: number;
  id:
    | 'yt-script'
    | 'yt-package'
    | 'yt-edit'
    | 'yt-retention'
    | 'yt-shorts'
    | 'yt-viral'
    | 'yt-plan'
    | 'yt-seo'
    | 'yt-comment'
    | 'yt-chapters'
    | 'yt-audit';
  sourceSkill: string;
  name: string;
  role: string;
  requiresOwnerApproval: boolean;
  getDefaultStatus: () => AdaptedSkillStatus;
  run: (ctx: AdaptedSkillRunContext) => Promise<AdaptedSkillRunResult>;
  selfTest: () => Promise<{ passed: boolean; detail: string }>;
}

export async function resolveWeatherSources(ctx: AdaptedSkillRunContext): Promise<WeatherIntelligenceItem[]> {
  if (ctx.sourcesOverride && ctx.sourcesOverride.length > 0) {
    return ctx.sourcesOverride;
  }
  const feed = await fetchLiveOfficialWeatherAlerts(6);
  if (feed.sourceStatus === 'live' && feed.items.length > 0) {
    if (ctx.region && ctx.region.toLowerCase() !== 'global') {
      const matched = feed.items.filter(
        (i) =>
          i.location.toLowerCase().includes(ctx.region.toLowerCase()) ||
          i.title.toLowerCase().includes(ctx.region.toLowerCase())
      );
      if (matched.length > 0) return matched;
    }
    return feed.items;
  }
  return [];
}

export function buildCitations(sources: WeatherIntelligenceItem[]) {
  return sources.map((s) => ({
    publisher: s.publisher,
    sourceUrl: s.sourceUrl,
    publishedTime: s.publishedTime,
    location: s.location,
    forecastPeriod: s.forecastPeriod || s.eventTime,
    weatherCategory:
      s.weatherCategory || (s.classification === 'confirmed_observation' ? 'observed' : 'forecast'),
  }));
}

export function finalizeSkillResult(params: {
  skillId: string;
  status: AdaptedSkillStatus;
  requiresOwnerApproval: boolean;
  draftTextForGuard: string;
  sources: WeatherIntelligenceItem[];
  output: Record<string, unknown>;
}): AdaptedSkillRunResult {
  const weatherGuard = verifyWeatherClaimIntegrity({
    draftText: params.draftTextForGuard,
    sources: params.sources,
  });

  const finalStatus: AdaptedSkillStatus =
    !weatherGuard.passed && params.sources.length > 0
      ? 'Failed'
      : params.status;

  return {
    skillId: params.skillId,
    status: finalStatus,
    requiresOwnerApproval: params.requiresOwnerApproval,
    channelId: AUTHORIZED_CHANNEL.channelId,
    weatherGuard,
    citations: buildCitations(params.sources),
    output: params.output,
    executedAt: new Date().toISOString(),
  };
}

export function isYouTubeLiveConnected(): boolean {
  return getYouTubeIntegrationStatus().connected;
}
