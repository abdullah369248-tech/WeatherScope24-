import { ExternalLink, RefreshCw } from 'lucide-react';
import { AUTHORIZED_CHANNEL, type NavSectionId } from '../../shared/constants/channel.ts';
import { useNewsroom } from '../context/NewsroomContext.tsx';

export function IntelligenceViews({ section }: { section: NavSectionId }) {
  const { weatherFeed, refreshWeatherFeed, dispatchAgentTask, isAuthorizedOwner, systemStatus, setActiveSection } =
    useNewsroom();

  if (section === 'weather-research') {
    return (
      <div className="space-y-6">
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h1 className="font-display text-xl sm:text-2xl font-bold">Global Weather Intelligence</h1>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300">
                Official agency bulletins with retrieval timestamps, classification, and stated limitations. Never fabricates forecasts or warnings.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => void refreshWeatherFeed()}
                className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium inline-flex items-center gap-2 cursor-pointer"
              >
                <RefreshCw className="w-4 h-4" />
                <span>Fetch Official Bulletins</span>
              </button>
              <button
                type="button"
                disabled={!isAuthorizedOwner}
                onClick={() =>
                  void dispatchAgentTask({
                    agentId: 'global-weather-intelligence',
                    jobType: 'verify_and_synthesize',
                    topic: 'Global Severe Weather Briefing',
                    format: 'short',
                  })
                }
                className="min-h-[44px] px-4 py-2 rounded-xl bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-xs font-medium disabled:opacity-50 cursor-pointer"
              >
                Dispatch Agent 1 Synthesis
              </button>
            </div>
          </div>

          {weatherFeed.retrievedAt && (
            <div className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
              Last retrieved: {weatherFeed.retrievedAt} · Source: NOAA National Weather Service (api.weather.gov)
            </div>
          )}

          {weatherFeed.sourceStatus === 'loading' && (
            <div className="text-sm text-slate-500 dark:text-slate-400 py-4">
              Querying official meteorological bulletin feed...
            </div>
          )}

          {weatherFeed.sourceStatus === 'unavailable' && (
            <div className="p-4 rounded-xl border border-amber-300 dark:border-amber-800 bg-amber-50/70 dark:bg-amber-950/30 text-sm text-amber-900 dark:text-amber-200">
              Official weather feed temporarily unavailable: {weatherFeed.errorMessage || 'Upstream timeout'}. No synthetic alerts are shown.
            </div>
          )}

          {weatherFeed.sourceStatus === 'live' && weatherFeed.items.length === 0 && (
            <div className="text-sm text-slate-500 dark:text-slate-400 py-4">
              No active severe alerts returned in the current feed window.
            </div>
          )}

          <div className="space-y-3">
            {weatherFeed.items.map((item) => (
              <article
                key={item.id}
                className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/30 space-y-2"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                  <span>
                    {item.classification.replace('_', ' ')} · confidence: {item.confidence} · {item.timezone}
                  </span>
                  <span>Event: {item.eventTime}</span>
                </div>
                <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">{item.title}</h2>
                <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed">{item.summary}</p>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  Location: {item.location} · Publisher: {item.publisher}
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs text-slate-500 dark:text-slate-400">
                  <span>Limitations: {item.limitations}</span>
                  <a
                    href={item.sourceUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 font-medium text-slate-800 dark:text-slate-200 underline"
                  >
                    <span>Source</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              </article>
            ))}
          </div>
        </section>
      </div>
    );
  }

  if (section === 'viewer-psychology' || section === 'analytics') {
    const youtubeConnected = Boolean(
      systemStatus?.integrations.find((i) => i.id === 'youtube_oauth')?.connected
    );
    const metricLabels = [
      'Views',
      'Impressions',
      'Click-Through Rate (CTR)',
      'Watch Time',
      'Average View Duration',
      'Average Percentage Viewed',
      'Subscriber Change',
      'Returning Viewers',
    ];

    return (
      <div className="space-y-6">
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h1 className="font-display text-xl sm:text-2xl font-bold">
                {section === 'viewer-psychology'
                  ? 'Viewer Psychology & Channel Learning'
                  : 'Channel Analytics — Shorts vs Long-Form'}
              </h1>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300">
                Channel: {AUTHORIZED_CHANNEL.channelTitle} ({AUTHORIZED_CHANNEL.channelId}) · Data Source: YouTube Analytics API · Date Window: Not yet retrieved
              </p>
            </div>
            <button
              type="button"
              onClick={() => setActiveSection('youtube-connection')}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-xs font-medium cursor-pointer whitespace-nowrap"
            >
              Configure YouTube OAuth
            </button>
          </div>

          {!youtubeConnected && (
            <div className="p-4 rounded-xl border border-amber-300 dark:border-amber-800 bg-amber-50/70 dark:bg-amber-950/30 text-sm text-amber-900 dark:text-amber-200">
              Private channel analytics are unavailable until YouTube Analytics OAuth 2.0 is connected in Phase 7/8. Metrics below are explicitly marked Unavailable and are never fabricated as zero.
            </div>
          )}

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            {metricLabels.map((label) => (
              <div
                key={label}
                className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/30 space-y-1"
              >
                <div className="text-xs text-slate-500 dark:text-slate-400">{label}</div>
                <div className="text-base font-semibold text-slate-700 dark:text-slate-200">Unavailable</div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400">Requires OAuth 2.0</div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 pt-2">
            <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-1.5">
              <h2 className="text-sm font-semibold">Shorts (9:16) Cohort Comparison</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                First 3-second hook hold, swipe-away rate, and publication-age cohort comparisons activate after OAuth ingestion.
              </p>
            </div>
            <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-1.5">
              <h2 className="text-sm font-semibold">Long-Form (16:9) Retention & Geography</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                30-second intro retention, audience geography, and measured facts vs hypotheses separate automatically once analytics sync.
              </p>
            </div>
          </div>
        </section>
      </div>
    );
  }

  const stagedInfo: Record<string, { title: string; phase: string; body: string }> = {
    'competitor-intelligence': {
      title: 'Competitor Intelligence',
      phase: 'Phase 6 Integration',
      body: 'Analyzes global weather publishers for original topic gaps, Shorts vs Long-form cadence, and engagement patterns without copying scripts, footage, or thumbnails.',
    },
    'seo-packaging': {
      title: 'YouTube SEO & Packaging',
      phase: 'Phase 6 Integration',
      body: 'Prepares truthful titles, search-aware descriptions, chapters, pinned comments, and explicitly separates measured keyword evidence from AI estimates.',
    },
    'self-improvement': {
      title: 'Self-Improvement & Weekly Strategy',
      phase: 'Phase 8 Continuous Learning',
      body: 'Evaluates post-publication outcomes, logs controlled weekly experiments, and updates strategy recommendations without modifying application code or bypassing owner approval.',
    },
    'learning-history': {
      title: 'Persistent Learning History',
      phase: 'Phase 8 Firestore Memory',
      body: 'Stores structured records of what worked, what failed, likely causes with confidence levels, and recommended adjustments in Firestore.',
    },
  };

  const info = stagedInfo[section] || stagedInfo['competitor-intelligence'];

  return (
    <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 space-y-3">
      <div className="text-xs font-medium text-amber-700 dark:text-amber-400">{info.phase}</div>
      <h1 className="font-display text-xl sm:text-2xl font-bold">{info.title}</h1>
      <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">{info.body}</p>
    </section>
  );
}
