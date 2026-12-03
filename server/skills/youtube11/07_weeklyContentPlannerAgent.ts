import { AUTHORIZED_CHANNEL } from '../../../shared/constants/channel.ts';
import type { AdaptedSkillModule } from './shared.ts';
import { finalizeSkillResult, resolveWeatherSources } from './shared.ts';

export const weeklyContentPlannerAgent: AdaptedSkillModule = {
  number: 7,
  id: 'yt-plan',
  sourceSkill: 'Jakeschincariol/youtube-agent-skill/skills/yt-plan',
  name: 'Weekly Weather Content Planner',
  role: 'Builds a 7-day Shorts + Long-form schedule grounded in global official briefings; scheduling requires explicit owner approval.',
  requiresOwnerApproval: true,
  getDefaultStatus: () => 'Needs approval',
  async run(ctx) {
    const sources = await resolveWeatherSources(ctx);
    const primary = sources[0];
    const scheduleSlots = [
      {
        day: 'Day 1 (Today)',
        format: 'short',
        proposedSlotKarachi: '19:00 Asia/Karachi',
        angle: primary ? `${primary.location}: ${primary.weatherCategory || 'forecast'} briefing` : 'Global Weather Watch Short',
        approvalRequired: true,
        approvedByOwner: Boolean(ctx.ownerApproved),
      },
      {
        day: 'Day 3',
        format: 'long_form',
        proposedSlotKarachi: '20:30 Asia/Karachi',
        angle: 'Global Pattern Deep Dive (MET Norway + NHC + NWS Synthesis)',
        approvalRequired: true,
        approvedByOwner: Boolean(ctx.ownerApproved),
      },
      {
        day: 'Day 5',
        format: 'short',
        proposedSlotKarachi: '19:00 Asia/Karachi',
        angle: 'Regional Rainfall & Wind Guidance Fact Check',
        approvalRequired: true,
        approvedByOwner: Boolean(ctx.ownerApproved),
      },
    ];

    return finalizeSkillResult({
      skillId: 'yt-plan',
      status: ctx.ownerApproved ? 'Ready' : 'Needs approval',
      requiresOwnerApproval: true,
      draftTextForGuard: scheduleSlots.map((s) => s.angle).join(' '),
      sources,
      output: {
        channelId: AUTHORIZED_CHANNEL.channelId,
        timezone: AUTHORIZED_CHANNEL.ownerTimezone,
        shortsDailyTarget: AUTHORIZED_CHANNEL.shortsDailyTarget,
        longFormWeeklyTarget: AUTHORIZED_CHANNEL.longFormWeeklyTarget,
        schedulingBlockedUntilOwnerApproves: !ctx.ownerApproved,
        scheduleSlots,
      },
    });
  },
  async selfTest() {
    const pendingRes = await this.run({
      channelId: AUTHORIZED_CHANNEL.channelId,
      region: 'Global',
      ownerApproved: false,
      sourcesOverride: [
        {
          id: 'plan_src',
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
          summary: 'Light coastal wind.',
        },
      ],
    });
    return {
      passed: pendingRes.status === 'Needs approval' && pendingRes.requiresOwnerApproval,
      detail: 'Enforced owner approval gate before any scheduled slot can activate.',
    };
  },
};
