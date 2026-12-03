import { AUTHORIZED_CHANNEL } from '../../../shared/constants/channel.ts';
import type { AdaptedSkillModule } from './shared.ts';
import { finalizeSkillResult, resolveWeatherSources } from './shared.ts';

export interface YouTubeChapterEntry {
  timestamp: string;
  seconds: number;
  title: string;
}

export function validateYouTubeChapters(chapters: YouTubeChapterEntry[]): {
  valid: boolean;
  warnings: string[];
} {
  const warnings: string[] = [];
  if (chapters.length < 3) {
    warnings.push('YouTube requires at least 3 chapters for chapter markers to render.');
  }
  if (chapters[0]?.seconds !== 0 || chapters[0]?.timestamp !== '00:00') {
    warnings.push('First chapter must start at exactly 00:00.');
  }
  for (let i = 1; i < chapters.length; i += 1) {
    if (chapters[i].seconds - chapters[i - 1].seconds < 10) {
      warnings.push(`Chapter "${chapters[i].title}" is <10 seconds after previous chapter.`);
    }
    if (chapters[i].seconds <= chapters[i - 1].seconds) {
      warnings.push(`Chapter "${chapters[i].title}" is not strictly chronological.`);
    }
  }
  return { valid: warnings.length === 0, warnings };
}

export const youtubeChaptersAgent: AdaptedSkillModule = {
  number: 10,
  id: 'yt-chapters',
  sourceSkill: 'Jakeschincariol/youtube-agent-skill/skills/yt-chapters',
  name: 'YouTube Chapters Agent',
  role: 'Builds 00:00-anchored chronological YouTube chapters distinguishing observed conditions, official forecasts, and advisories.',
  requiresOwnerApproval: false,
  getDefaultStatus: () => 'Ready',
  async run(ctx) {
    const sources = await resolveWeatherSources(ctx);
    const primary = sources[0];
    const chapters: YouTubeChapterEntry[] = [
      {
        timestamp: '00:00',
        seconds: 0,
        title: `Confirmed vs Forecast Overview (${primary?.location.split(',')[0] || 'Global'})`,
      },
      {
        timestamp: '00:45',
        seconds: 45,
        title: `Official Source Data (${primary?.publisher || 'Meteorological Agency'})`,
      },
      {
        timestamp: '02:00',
        seconds: 120,
        title: 'Forecast Window, Limitations & Preparedness',
      },
    ];

    const validation = validateYouTubeChapters(chapters);

    return finalizeSkillResult({
      skillId: 'yt-chapters',
      status: validation.valid ? 'Ready' : 'Failed',
      requiresOwnerApproval: false,
      draftTextForGuard: chapters.map((c) => `${c.timestamp} ${c.title}`).join('\n'),
      sources,
      output: {
        chapters,
        validation,
        formattedBlock: chapters.map((c) => `${c.timestamp} ${c.title}`).join('\n'),
      },
    });
  },
  async selfTest() {
    const res = await this.run({
      channelId: AUTHORIZED_CHANNEL.channelId,
      region: 'Global',
      sourcesOverride: [
        {
          id: 'ch_src',
          title: 'Sydney Forecast',
          publisher: 'MET Norway',
          sourceUrl: 'https://api.met.no/weatherapi/locationforecast/2.0/compact?lat=-33.8688&lon=151.2093',
          classification: 'official_forecast',
          weatherCategory: 'forecast',
          forecastPeriod: 'Next 6h',
          location: 'Sydney, Australia',
          eventTime: '2026-11-29T18:00Z',
          publishedTime: '2026-11-29T17:00Z',
          retrievedTime: '2026-11-29T17:05Z',
          timezone: 'Australia/Sydney',
          confidence: 'high',
          limitations: 'Official numerical guidance.',
          summary: 'Moderate onshore breeze.',
        },
      ],
    });
    const val = res.output.validation as { valid: boolean };
    return {
      passed: res.status === 'Ready' && val.valid,
      detail: 'Verified 00:00 start, >=3 chapters, >=10s minimum spacing, and chronological order.',
    };
  },
};
