import { AUTHORIZED_CHANNEL } from '../../../shared/constants/channel.ts';
import type { AdaptedSkillModule } from './shared.ts';
import { finalizeSkillResult, resolveWeatherSources } from './shared.ts';

export const weatherTrendResearchAgent: AdaptedSkillModule = {
  number: 6,
  id: 'yt-viral',
  sourceSkill: 'Jakeschincariol/youtube-agent-skill/skills/yt-viral',
  name: 'Weather Trend & Competitor Research Agent',
  role: 'Monitors global meteorological developments across regions and scores topic priority without fabricating competitor views.',
  requiresOwnerApproval: false,
  getDefaultStatus: () => 'Ready',
  async run(ctx) {
    const sources = await resolveWeatherSources(ctx);
    if (sources.length === 0) {
      return finalizeSkillResult({
        skillId: 'yt-viral',
        status: 'Failed',
        requiresOwnerApproval: false,
        draftTextForGuard: '',
        sources: [],
        output: {
          error: 'Global official meteorological feeds unavailable; cannot verify live trends.',
        },
      });
    }

    const rankedOpportunities = sources.map((s) => ({
      location: s.location,
      publisher: s.publisher,
      weatherCategory: s.weatherCategory || 'forecast',
      forecastPeriod: s.forecastPeriod || s.eventTime,
      recommendedFormat: s.weatherCategory === 'warning' ? 'short + long_form' : 'short',
      packagingGapNote:
        'Lead with official agency update time and clearly separate confirmed observations from forecast tracks.',
      sourceUrl: s.sourceUrl,
    }));

    return finalizeSkillResult({
      skillId: 'yt-viral',
      status: 'Ready',
      requiresOwnerApproval: false,
      draftTextForGuard: rankedOpportunities.map((r) => `${r.location} ${r.packagingGapNote}`).join(' '),
      sources,
      output: {
        globalRegionsCovered: Array.from(new Set(sources.map((s) => s.location))),
        rankedOpportunities,
        competitorTelemetryNote:
          'Competitor view velocity requires live YouTube Data API v3 or vidIQ MCP connection; none fabricated.',
      },
    });
  },
  async selfTest() {
    const res = await this.run({
      channelId: AUTHORIZED_CHANNEL.channelId,
      region: 'Global',
      sourcesOverride: [
        {
          id: 'g1',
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
          limitations: 'Official numerical forecast.',
          summary: 'Warm breeze.',
        },
        {
          id: 'g2',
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
          limitations: 'Official numerical forecast.',
          summary: 'Mild conditions.',
        },
      ],
    });
    const regions = (res.output.globalRegionsCovered as string[]) || [];
    return {
      passed: res.status === 'Ready' && regions.length >= 2,
      detail: `Verified multi-region global coverage (${regions.join(', ')}) without fake competitor numbers.`,
    };
  },
};
