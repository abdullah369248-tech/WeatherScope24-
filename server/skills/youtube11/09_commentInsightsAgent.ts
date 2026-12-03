import { AUTHORIZED_CHANNEL } from '../../../shared/constants/channel.ts';
import type { AdaptedSkillModule } from './shared.ts';
import { finalizeSkillResult, resolveWeatherSources } from './shared.ts';

const SAMPLE_COMMENTS = `Does this forecast confirm flooding in Karachi tonight?
Thank you for showing the official MET Norway update time.
Please cover coastal rainfall updates for Tokyo next!`;

export const commentInsightsAgent: AdaptedSkillModule = {
  number: 9,
  id: 'yt-comment',
  sourceSkill: 'Jakeschincariol/youtube-agent-skill/skills/yt-comment',
  name: 'Comment Insights & Reply Drafting Agent',
  role: 'Clusters viewer weather questions and drafts factual, source-cited replies; posting replies always requires owner approval.',
  requiresOwnerApproval: true,
  getDefaultStatus: () => 'Needs approval',
  async run(ctx) {
    const sources = await resolveWeatherSources(ctx);
    const primary = sources[0];
    const lines = (ctx.commentsText?.trim() || SAMPLE_COMMENTS)
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);

    const insights = lines.map((comment) => {
      const isQuestion = comment.includes('?') || /\b(does|will|when|where|how)\b/i.test(comment);
      const isRequest = /\b(cover|next|please|update)\b/i.test(comment);
      const category = isQuestion ? 'Question' : isRequest ? 'Regional Request' : 'Viewer Feedback';

      const draftReply = primary
        ? `Thanks for watching WeatherScope 24. Based on the latest official ${primary.publisher} guidance (${primary.publishedTime}) for ${primary.location} covering ${primary.forecastPeriod || primary.eventTime}, forecast guidance should not be treated as confirmed impact—please follow your local meteorological authority at ${primary.sourceUrl}.`
        : 'Thanks for watching WeatherScope 24. Please check your official national meteorological agency for real-time local updates.';

      return {
        comment,
        category,
        draftReply,
        postingBlockedUntilOwnerApproves: !ctx.ownerApproved,
      };
    });

    return finalizeSkillResult({
      skillId: 'yt-comment',
      status: ctx.ownerApproved ? 'Ready' : 'Needs approval',
      requiresOwnerApproval: true,
      draftTextForGuard: insights.map((i) => i.draftReply).join(' '),
      sources,
      output: {
        commentsAnalyzed: insights.length,
        insights,
        autoPostBlocked: true,
      },
    });
  },
  async selfTest() {
    const res = await this.run({
      channelId: AUTHORIZED_CHANNEL.channelId,
      region: 'Global',
      ownerApproved: false,
      sourcesOverride: [
        {
          id: 'cmt_src',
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
          summary: 'Dry coastal winds.',
        },
      ],
    });
    return {
      passed: res.status === 'Needs approval' && res.requiresOwnerApproval && res.weatherGuard.passed,
      detail: 'Categorized viewer questions and enforced owner-approval lock on reply drafts.',
    };
  },
};
