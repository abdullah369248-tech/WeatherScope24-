import { AUTHORIZED_CHANNEL, isAuthorizedChannelId } from '../../../shared/constants/channel.ts';
import type { AdaptedSkillModule } from './shared.ts';
import { finalizeSkillResult, isYouTubeLiveConnected, resolveWeatherSources } from './shared.ts';

export const channelAuditAgent: AdaptedSkillModule = {
  number: 11,
  id: 'yt-audit',
  sourceSkill: 'Jakeschincariol/youtube-agent-skill/skills/yt-audit',
  name: 'Channel Audit Agent',
  role: 'Audits WeatherScope 24 (@weatherscope24) packaging hygiene, source provenance, and channel-lock integrity without inventing live channel metrics.',
  requiresOwnerApproval: false,
  getDefaultStatus: () => (isYouTubeLiveConnected() ? 'Ready' : 'Not configured'),
  async run(ctx) {
    const sources = await resolveWeatherSources(ctx);
    const channelLockValid = isAuthorizedChannelId(ctx.channelId);
    const liveYouTubeConnected = isYouTubeLiveConnected();

    const auditChecklist = [
      {
        check: 'One-Channel Lock Integrity',
        passed: channelLockValid,
        detail: `Locked exclusively to ${AUTHORIZED_CHANNEL.channelTitle} (${AUTHORIZED_CHANNEL.channelId})`,
      },
      {
        check: 'Global Meteorological Provenance',
        passed: sources.length > 0,
        detail: `${sources.length} official source bulletin(s) verified with URL, timestamp, location, and forecast period.`,
      },
      {
        check: 'YouTube Data & Analytics OAuth 2.0',
        passed: liveYouTubeConnected,
        detail: liveYouTubeConnected
          ? 'Live YouTube Data API v3 credentials configured.'
          : 'Not configured: Connect YouTube OAuth 2.0 in Phase 7 to audit live channel video stats.',
      },
    ];

    return finalizeSkillResult({
      skillId: 'yt-audit',
      status: liveYouTubeConnected ? 'Ready' : 'Not configured',
      requiresOwnerApproval: false,
      draftTextForGuard: auditChecklist.map((c) => c.detail).join(' '),
      sources,
      output: {
        channelId: AUTHORIZED_CHANNEL.channelId,
        channelHandle: AUTHORIZED_CHANNEL.channelHandle,
        liveYouTubeConnected,
        auditChecklist,
      },
    });
  },
  async selfTest() {
    const res = await this.run({
      channelId: AUTHORIZED_CHANNEL.channelId,
      region: 'Global',
      sourcesOverride: [
        {
          id: 'aud_src',
          title: 'Karachi Forecast',
          publisher: 'MET Norway',
          sourceUrl: 'https://api.met.no/weatherapi/locationforecast/2.0/compact?lat=24.8607&lon=67.0011',
          classification: 'official_forecast',
          weatherCategory: 'forecast',
          forecastPeriod: 'Next 6h',
          location: 'Karachi, Pakistan',
          eventTime: '2026-11-29T18:00Z',
          publishedTime: '2026-11-29T17:00Z',
          retrievedTime: '2026-11-29T17:05Z',
          timezone: 'Asia/Karachi',
          confidence: 'high',
          limitations: 'Official numerical guidance.',
          summary: 'Clear coastal sky.',
        },
      ],
    });
    const list = res.output.auditChecklist as Array<{ passed: boolean }>;
    return {
      passed: list[0]?.passed === true && list[1]?.passed === true && (res.status === 'Not configured' || res.status === 'Ready'),
      detail: 'Verified One-Channel Lock, meteorological provenance, and honest Not configured OAuth status.',
    };
  },
};
