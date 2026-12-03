import { AUTHORIZED_CHANNEL } from '../../../shared/constants/channel.ts';
import { analyzeTranscriptDeadAir } from '../adapters/youtubeAgentSkillAdapter.ts';
import type { AdaptedSkillModule } from './shared.ts';
import { finalizeSkillResult, resolveWeatherSources } from './shared.ts';

const DEFAULT_SAMPLE_SRT = `1
00:00:00,000 --> 00:00:02,100
Official MET Norway guidance indicates steady coastal winds.

2
00:00:03,400 --> 00:00:04,100
um

3
00:00:04,200 --> 00:00:06,500
Check local agency advisories before traveling.`;

export const transcriptEditAgent: AdaptedSkillModule = {
  number: 3,
  id: 'yt-edit',
  sourceSkill: 'Jakeschincariol/youtube-agent-skill/skills/yt-edit',
  name: 'Transcript-Based Editing Decision Agent',
  role: 'Generates non-destructive Edit Decision Lists (EDL) for dead-air gaps, filler words, and restarted takes.',
  requiresOwnerApproval: false,
  getDefaultStatus: () => 'Ready',
  async run(ctx) {
    const sources = await resolveWeatherSources(ctx);
    const srt = ctx.transcriptText?.trim() || DEFAULT_SAMPLE_SRT;
    const scan = analyzeTranscriptDeadAir({ transcriptText: srt, floorSeconds: 0.35 });

    return finalizeSkillResult({
      skillId: 'yt-edit',
      status: scan.cuesParsed > 0 ? 'Ready' : 'Failed',
      requiresOwnerApproval: false,
      draftTextForGuard: srt,
      sources,
      output: {
        nonDestructiveCopyOnly: true,
        ...scan,
      },
    });
  },
  async selfTest() {
    const res = await this.run({
      channelId: AUTHORIZED_CHANNEL.channelId,
      region: 'Global',
      transcriptText: DEFAULT_SAMPLE_SRT,
      sourcesOverride: [
        {
          id: 'test_edit_src',
          title: 'London Forecast',
          publisher: 'MET Norway',
          sourceUrl: 'https://api.met.no/weatherapi/locationforecast/2.0/compact?lat=51.5072&lon=-0.1276',
          classification: 'official_forecast',
          weatherCategory: 'forecast',
          forecastPeriod: 'Next 6h',
          location: 'London, United Kingdom',
          eventTime: '2026-11-29T18:00Z',
          publishedTime: '2026-11-29T17:00Z',
          retrievedTime: '2026-11-29T17:05Z',
          timezone: 'Europe/London',
          confidence: 'high',
          limitations: 'Official numerical guidance.',
          summary: 'Steady coastal winds.',
        },
      ],
    });
    const cuts = (res.output.cuts as unknown[]) || [];
    return {
      passed: res.status === 'Ready' && cuts.length === 2,
      detail: `Non-destructive EDL parsed 3 cues and flagged ${cuts.length} removable segments.`,
    };
  },
};
