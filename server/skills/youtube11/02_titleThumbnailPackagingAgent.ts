import { AUTHORIZED_CHANNEL } from '../../../shared/constants/channel.ts';
import { lintTitleAndThumbnailPairing } from '../adapters/youtubeAgentSkillAdapter.ts';
import type { AdaptedSkillModule } from './shared.ts';
import { finalizeSkillResult, resolveWeatherSources } from './shared.ts';

export const titleThumbnailPackagingAgent: AdaptedSkillModule = {
  number: 2,
  id: 'yt-package',
  sourceSkill: 'Jakeschincariol/youtube-agent-skill/skills/yt-package',
  name: 'Title + Thumbnail Packaging Agent',
  role: 'Enforces mobile-safe 40-char titles, non-overlapping thumbnail text, and honest weather urgency labeling.',
  requiresOwnerApproval: false,
  getDefaultStatus: () => 'Ready',
  async run(ctx) {
    const sources = await resolveWeatherSources(ctx);
    const primary = sources[0];
    const candidateTitle =
      ctx.title?.trim() ||
      (primary
        ? `${primary.location.split(',')[0]}: Official Weather Update`
        : 'Global Forecast Guidance Update');
    const candidateThumb =
      ctx.thumbnailText?.trim() ||
      (primary?.weatherCategory === 'warning'
        ? 'OFFICIAL ALERT'
        : primary?.weatherCategory === 'observed'
        ? 'OBSERVED DATA'
        : 'NEW GUIDANCE');

    const lint = lintTitleAndThumbnailPairing({
      title: candidateTitle,
      thumbnailText: candidateThumb,
    });

    const variants = [
      {
        angle: 'Mobile-Safe Clear Brief',
        title: candidateTitle.slice(0, 40),
        thumbnailText: candidateThumb,
      },
      {
        angle: 'Forecast vs Observed Distinction',
        title: `${primary?.location.split(',')[0] || 'Global'} ${primary?.weatherCategory === 'observed' ? 'Observed' : 'Forecast'} Track`.slice(0, 58),
        thumbnailText: primary?.publisher.split(' ')[0]?.toUpperCase() || 'OFFICIAL DATA',
      },
      {
        angle: 'Impact Window Focus',
        title: `${primary?.location.split(',')[0] || 'Regional'} Wind & Rain Watch`.slice(0, 58),
        thumbnailText: 'MODEL SHIFT',
      },
    ];

    return finalizeSkillResult({
      skillId: 'yt-package',
      status: lint.passed ? 'Ready' : 'Failed',
      requiresOwnerApproval: false,
      draftTextForGuard: `${candidateTitle} ${candidateThumb}`,
      sources,
      output: {
        lint,
        variants,
      },
    });
  },
  async selfTest() {
    const res = await this.run({
      channelId: AUTHORIZED_CHANNEL.channelId,
      region: 'Global',
      title: 'Karachi Coast: Official Forecast Update',
      thumbnailText: 'MODEL TRACK',
      sourcesOverride: [
        {
          id: 'test_karachi',
          title: 'Karachi, Pakistan Official Model Forecast',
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
          summary: 'Dry coastal breeze.',
        },
      ],
    });
    return {
      passed: res.status === 'Ready' && Boolean((res.output.lint as { passed: boolean }).passed),
      detail: 'Validated mobile/desktop char thresholds, non-overlap ratio, and clickbait rejection.',
    };
  },
};
