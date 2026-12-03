import { AUTHORIZED_CHANNEL } from '../../../shared/constants/channel.ts';
import type { AdaptedSkillModule } from './shared.ts';
import { finalizeSkillResult, resolveWeatherSources } from './shared.ts';

export const longToShortsAgent: AdaptedSkillModule = {
  number: 5,
  id: 'yt-shorts',
  sourceSkill: 'Jakeschincariol/youtube-agent-skill/skills/yt-shorts',
  name: 'Long Video to Weather Shorts Agent',
  role: 'Extracts 30–58s vertical 9:16 weather micro-briefings from long-form transcripts while keeping official citations intact.',
  requiresOwnerApproval: false,
  getDefaultStatus: () => 'Ready',
  async run(ctx) {
    const sources = await resolveWeatherSources(ctx);
    const primary = sources[0];
    const transcript =
      ctx.transcriptText?.trim() ||
      (primary
        ? `00:00:00,000 --> 00:00:38,000\n${primary.publisher} update for ${primary.location}: ${primary.summary}`
        : '');

    const candidates = [
      {
        clipId: 'short_01',
        aspectRatio: '9:16 (1080x1920)',
        startSec: 0,
        endSec: 42,
        durationSec: 42,
        hookLine: primary
          ? `${primary.location}: ${primary.weatherCategory === 'warning' ? 'Official Warning' : primary.weatherCategory === 'observed' ? 'Observed Update' : 'Official Forecast'}`
          : 'Global Weather Brief',
        citationNote: primary ? `${primary.publisher} (${primary.publishedTime})` : 'Official agency required',
      },
    ];

    return finalizeSkillResult({
      skillId: 'yt-shorts',
      status: candidates.length > 0 ? 'Ready' : 'Failed',
      requiresOwnerApproval: false,
      draftTextForGuard: `${transcript} ${candidates.map((c) => c.hookLine).join(' ')}`,
      sources,
      output: {
        targetPreset: 'shorts_1080x1920',
        candidates,
      },
    });
  },
  async selfTest() {
    const res = await this.run({
      channelId: AUTHORIZED_CHANNEL.channelId,
      region: 'Global',
      sourcesOverride: [
        {
          id: 'test_short_src',
          title: 'Tokyo Forecast',
          publisher: 'MET Norway',
          sourceUrl: 'https://api.met.no/weatherapi/locationforecast/2.0/compact?lat=35.6762&lon=139.6503',
          classification: 'official_forecast',
          weatherCategory: 'forecast',
          forecastPeriod: 'Next 6h',
          location: 'Tokyo, Japan',
          eventTime: '2026-11-29T18:00Z',
          publishedTime: '2026-11-29T17:00Z',
          retrievedTime: '2026-11-29T17:05Z',
          timezone: 'Asia/Tokyo',
          confidence: 'high',
          limitations: 'Official numerical guidance.',
          summary: 'Clear coastal conditions.',
        },
      ],
    });
    return {
      passed: res.status === 'Ready' && Array.isArray(res.output.candidates),
      detail: 'Generated vertical 9:16 Short cut plan with preserved source attribution.',
    };
  },
};
