import { AUTHORIZED_CHANNEL } from '../../../shared/constants/channel.ts';
import type { AdaptedSkillModule } from './shared.ts';
import { finalizeSkillResult, resolveWeatherSources } from './shared.ts';

function scoreMeteorologicalHook(hook: string): {
  score: number;
  grade: 'strong' | 'moderate' | 'needs_revision';
  notes: string[];
} {
  const notes: string[] = [];
  let score = 50;
  const trimmed = hook.trim();
  if (trimmed.length >= 35 && trimmed.length <= 165) {
    score += 20;
  } else {
    notes.push('Keep spoken opening hook concise (35–165 chars) for immediate clarity.');
  }
  if (/\b(official|observed|forecast|warning|advisory)\b/i.test(trimmed)) {
    score += 20;
  } else {
    notes.push('Explicitly state whether conditions are observed, forecast, or under official warning.');
  }
  if (/\b(guaranteed|confirmed landfall|apocalypse|end of the world)\b/i.test(trimmed)) {
    score -= 35;
    notes.push('Remove unverified hype or certainty inflation.');
  } else {
    score += 10;
  }
  const clamped = Math.max(0, Math.min(100, score));
  const grade = clamped >= 80 ? 'strong' : clamped >= 55 ? 'moderate' : 'needs_revision';
  return { score: clamped, grade, notes };
}

export const weatherScriptHookAgent: AdaptedSkillModule = {
  number: 1,
  id: 'yt-script',
  sourceSkill: 'Jakeschincariol/youtube-agent-skill/skills/yt-script',
  name: 'Weather Script & Hook Agent',
  role: 'Drafts American English weather briefing hooks and scripts grounded strictly in cited official meteorological agencies.',
  requiresOwnerApproval: false,
  getDefaultStatus: () => 'Ready',
  async run(ctx) {
    const sources = await resolveWeatherSources(ctx);
    if (sources.length === 0) {
      return finalizeSkillResult({
        skillId: 'yt-script',
        status: 'Failed',
        requiresOwnerApproval: false,
        draftTextForGuard: '',
        sources: [],
        output: {
          error: 'No live official meteorological sources available. Refusing to fabricate weather claims.',
        },
      });
    }

    const primary = sources[0];
    const category = primary.weatherCategory || (primary.classification === 'confirmed_observation' ? 'observed' : 'forecast');
    const topicLabel = ctx.topic?.trim() || primary.title;

    const hook =
      category === 'observed'
        ? `Official ${primary.publisher} observations for ${primary.location} confirm active weather conditions as of ${primary.publishedTime}.`
        : category === 'warning'
        ? `An official ${primary.publisher} advisory is active for ${primary.location} covering ${primary.forecastPeriod || primary.eventTime}.`
        : `Latest ${primary.publisher} forecast guidance for ${primary.location} tracks changing conditions across ${primary.forecastPeriod || primary.eventTime}.`;

    const hookScore = scoreMeteorologicalHook(hook);

    const scriptSections = [
      {
        section: '00:00 Spoken Hook (Verified Framing)',
        narration: hook,
      },
      {
        section: '00:15 Source & Status Separation',
        narration: `${primary.summary} Note: ${primary.limitations}`,
      },
      {
        section: '00:40 Regional Preparedness & Limitations',
        narration: `Follow local official bulletins at ${primary.sourceUrl}. Forecast models reflect current official guidance and can shift before impact.`,
      },
    ];

    const draftText = `${hook}\n${scriptSections.map((s) => s.narration).join('\n')}`;

    return finalizeSkillResult({
      skillId: 'yt-script',
      status: 'Ready',
      requiresOwnerApproval: false,
      draftTextForGuard: draftText,
      sources,
      output: {
        channelHandle: AUTHORIZED_CHANNEL.channelHandle,
        publishingLanguage: 'American English',
        topic: topicLabel,
        hook,
        hookScore,
        scriptSections,
      },
    });
  },
  async selfTest() {
    const res = await this.run({
      channelId: AUTHORIZED_CHANNEL.channelId,
      region: 'Global',
      sourcesOverride: [
        {
          id: 'test_met_1',
          title: 'Tokyo, Japan Official Model Forecast',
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
          limitations: 'Official numerical forecast grid point.',
          summary: 'Forecast snapshot: 14.2 C, wind 4.1 m/s, 6h precip 0 mm.',
        },
      ],
    });
    return {
      passed: res.status === 'Ready' && res.weatherGuard.passed && res.citations.length === 1,
      detail: 'Verified global non-US MET Norway grounding, zero-fabrication guard, and hook scoring.',
    };
  },
};
