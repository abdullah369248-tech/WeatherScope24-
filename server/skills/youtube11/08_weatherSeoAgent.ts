import { AUTHORIZED_CHANNEL } from '../../../shared/constants/channel.ts';
import type { AdaptedSkillModule } from './shared.ts';
import { finalizeSkillResult, resolveWeatherSources } from './shared.ts';

export const weatherSeoAgent: AdaptedSkillModule = {
  number: 8,
  id: 'yt-seo',
  sourceSkill: 'Jakeschincariol/youtube-agent-skill/skills/yt-seo',
  name: 'Weather YouTube SEO Agent',
  role: 'Packages YouTube descriptions, tags, and explicit meteorological citation blocks without keyword stuffing or fake search volume.',
  requiresOwnerApproval: false,
  getDefaultStatus: () => 'Ready',
  async run(ctx) {
    const sources = await resolveWeatherSources(ctx);
    const primary = sources[0];
    const title =
      ctx.title?.trim() ||
      (primary ? `${primary.location}: Official ${primary.weatherCategory === 'observed' ? 'Observed' : 'Forecast'} Update` : 'Global WeatherScope 24 Briefing');

    const citationBlock = sources
      .slice(0, 3)
      .map(
        (s) =>
          `- [${(s.weatherCategory || 'forecast').toUpperCase()}] ${s.publisher} | Location: ${s.location} | Period: ${s.forecastPeriod || s.eventTime} | Updated: ${s.publishedTime} | Source: ${s.sourceUrl}`
      )
      .join('\n');

    const description = [
      `${title} — WeatherScope 24 (${AUTHORIZED_CHANNEL.channelHandle})`,
      '',
      'Editorial Standard: WeatherScope 24 separates confirmed observations from official forecasts and active warnings.',
      '',
      'Official Meteorological Sources:',
      citationBlock || '- No live official source resolved at runtime.',
    ].join('\n');

    const tags = [
      'WeatherScope 24',
      primary?.location.split(',')[0] || 'Global Weather',
      primary?.weatherCategory === 'warning' ? 'Official Weather Advisory' : 'Official Forecast Update',
      'Meteorology Briefing',
    ];

    return finalizeSkillResult({
      skillId: 'yt-seo',
      status: sources.length > 0 ? 'Ready' : 'Failed',
      requiresOwnerApproval: false,
      draftTextForGuard: description,
      sources,
      output: {
        optimizedTitle: title.slice(0, 100),
        description,
        tags,
        searchVolumeDisclaimer: 'Real search volume metrics require connected vidIQ MCP or YouTube Data API.',
      },
    });
  },
  async selfTest() {
    const res = await this.run({
      channelId: AUTHORIZED_CHANNEL.channelId,
      region: 'Global',
      sourcesOverride: [
        {
          id: 'seo_src',
          title: 'Tokyo, Japan Forecast',
          publisher: 'MET Norway',
          sourceUrl: 'https://api.met.no/weatherapi/locationforecast/2.0/compact?lat=35.6762&lon=139.6503',
          classification: 'official_forecast',
          weatherCategory: 'forecast',
          forecastPeriod: '2026-11-29T18:00Z to 2026-11-30T00:00Z',
          location: 'Tokyo, Japan',
          eventTime: '2026-11-29T18:00Z',
          publishedTime: '2026-11-29T17:00Z',
          retrievedTime: '2026-11-29T17:05Z',
          timezone: 'Asia/Tokyo',
          confidence: 'high',
          limitations: 'Official numerical guidance.',
          summary: 'Dry coastal winds.',
        },
      ],
    });
    const desc = String(res.output.description || '');
    return {
      passed: res.status === 'Ready' && desc.includes('https://api.met.no') && desc.includes('Tokyo, Japan'),
      detail: 'Generated SEO description with mandatory official URL, timestamp, location, and forecast period.',
    };
  },
};
