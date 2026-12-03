import { AUTHORIZED_CHANNEL } from '../../../shared/constants/channel.ts';
import type { AdaptedSkillModule } from './shared.ts';
import { finalizeSkillResult, isYouTubeLiveConnected, resolveWeatherSources } from './shared.ts';

export function analyzeRetentionCurvePoints(
  points: Array<{ second: number; retentionPct: number }>
): {
  hookRetention3sPct: number | null;
  retention30sPct: number | null;
  cliffs: Array<{ second: number; dropPct: number }>;
  recommendations: string[];
} {
  if (points.length === 0) {
    return {
      hookRetention3sPct: null,
      retention30sPct: null,
      cliffs: [],
      recommendations: ['Provide exported YouTube Studio retention curve points or connect YouTube Analytics OAuth.'],
    };
  }
  const sorted = [...points].sort((a, b) => a.second - b.second);
  const at3 = sorted.find((p) => p.second >= 3) || sorted[0];
  const at30 = sorted.find((p) => p.second >= 30) || null;
  const cliffs: Array<{ second: number; dropPct: number }> = [];
  for (let i = 1; i < sorted.length; i += 1) {
    const drop = Number((sorted[i - 1].retentionPct - sorted[i].retentionPct).toFixed(1));
    if (drop >= 5) {
      cliffs.push({ second: sorted[i].second, dropPct: drop });
    }
  }
  const recommendations: string[] = [];
  if (at3.retentionPct < 70) {
    recommendations.push('3s intro drop >30%: lead immediately with affected location + observed/forecast map visual.');
  }
  if (cliffs.length > 0) {
    recommendations.push(
      `Detected ${cliffs.length} sharp retention cliff(s) (first at ${cliffs[0].second}s, -${cliffs[0].dropPct}%): tighten technical jargon or insert forecast visual cut.`
    );
  } else {
    recommendations.push('Retention curve is smooth with no >=5% cliff drops.');
  }

  return {
    hookRetention3sPct: at3.retentionPct,
    retention30sPct: at30 ? at30.retentionPct : null,
    cliffs,
    recommendations,
  };
}

export const audienceRetentionAgent: AdaptedSkillModule = {
  number: 4,
  id: 'yt-retention',
  sourceSkill: 'Jakeschincariol/youtube-agent-skill/skills/yt-retention',
  name: 'Audience Retention Analysis Agent',
  role: 'Analyzes 3s/30s hook leaks and >=5% drop cliffs from YouTube Studio curves without inventing missing metrics.',
  requiresOwnerApproval: false,
  getDefaultStatus: () => (isYouTubeLiveConnected() ? 'Ready' : 'Not configured'),
  async run(ctx) {
    const sources = await resolveWeatherSources(ctx);
    const hasPoints = Boolean(ctx.retentionPoints && ctx.retentionPoints.length > 0);
    if (!hasPoints && !isYouTubeLiveConnected()) {
      return finalizeSkillResult({
        skillId: 'yt-retention',
        status: 'Not configured',
        requiresOwnerApproval: false,
        draftTextForGuard: '',
        sources,
        output: {
          mode: 'live_api_unconfigured',
          message:
            'YouTube Analytics OAuth is not connected yet. Connect OAuth or supply exported retention CSV/points to analyze without fabricating numbers.',
        },
      });
    }

    const analysis = analyzeRetentionCurvePoints(ctx.retentionPoints || []);
    return finalizeSkillResult({
      skillId: 'yt-retention',
      status: 'Ready',
      requiresOwnerApproval: false,
      draftTextForGuard: analysis.recommendations.join(' '),
      sources,
      output: analysis,
    });
  },
  async selfTest() {
    const res = await this.run({
      channelId: AUTHORIZED_CHANNEL.channelId,
      region: 'Global',
      retentionPoints: [
        { second: 0, retentionPct: 100 },
        { second: 3, retentionPct: 78 },
        { second: 15, retentionPct: 68 },
        { second: 30, retentionPct: 60 },
      ],
      sourcesOverride: [
        {
          id: 'test_ret_src',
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
          limitations: 'Official numerical forecast.',
          summary: 'Coastal breeze.',
        },
      ],
    });
    return {
      passed:
        res.status === 'Ready' &&
        (res.output.cliffs as Array<{ second: number }>).length === 3,
      detail: 'Detected 3s/15s/30s drop cliffs deterministically without fabricating live OAuth metrics.',
    };
  },
};
