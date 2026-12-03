import { AlertTriangle, CheckCircle2, Clock, Lock, RefreshCw, ShieldAlert } from 'lucide-react';
import { AUTHORIZED_CHANNEL } from '../../shared/constants/channel.ts';
import { getCopy } from '../../shared/i18n/translations.ts';
import { useNewsroom } from '../context/NewsroomContext.tsx';

export function DashboardOverview() {
  const {
    uiLanguage,
    systemStatus,
    agents,
    projects,
    approvals,
    jobs,
    firestoreOnline,
    firestoreStatusMessage,
    isAuthorizedOwner,
    setActiveSection,
    refreshSystemData,
    dispatchAgentTask,
  } = useNewsroom();
  const copy = getCopy(uiLanguage);

  const pendingApprovals = approvals.filter((a) => a.status === 'pending');
  const activeJobs = jobs.filter((j) => j.status === 'running' || j.status === 'queued' || j.status === 'awaiting_approval');

  return (
    <div className="space-y-6">
      {/* Primary Focal Anchor: Authorized Channel Identity & One-Channel Lock */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div className="space-y-1.5">
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {copy.channelIdentity} · {copy.channelLockedLabel}
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-balance">
              {AUTHORIZED_CHANNEL.channelTitle}
            </h1>
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs sm:text-sm text-slate-600 dark:text-slate-300 font-mono tabular-nums">
              <span>{AUTHORIZED_CHANNEL.channelHandle}</span>
              <span aria-hidden="true">·</span>
              <span>{AUTHORIZED_CHANNEL.channelId}</span>
              <span aria-hidden="true">·</span>
              <span>{AUTHORIZED_CHANNEL.ownerTimezone}</span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setActiveSection('youtube-connection')}
              className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs sm:text-sm font-medium hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap"
            >
              Verify Channel Lock
            </button>
            <button
              type="button"
              onClick={() => refreshSystemData()}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-xs sm:text-sm font-medium inline-flex items-center gap-2 cursor-pointer whitespace-nowrap"
            >
              <RefreshCw className="w-4 h-4" />
              <span>Refresh Status</span>
            </button>
          </div>
        </div>

        {/* 4-Column Operational Summary Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 pt-4 border-t border-slate-200 dark:border-slate-800">
          <div className="space-y-1">
            <div className="text-xs text-slate-500 dark:text-slate-400">{copy.pendingApprovals}</div>
            <div className="text-2xl font-bold font-mono tabular-nums">{pendingApprovals.length}</div>
            <div className="text-xs text-slate-500 dark:text-slate-400">Owner signature required</div>
          </div>

          <div className="space-y-1">
            <div className="text-xs text-slate-500 dark:text-slate-400">{copy.activeJobs}</div>
            <div className="text-2xl font-bold font-mono tabular-nums">{projects.length}</div>
            <div className="text-xs text-slate-500 dark:text-slate-400">
              {activeJobs.length} orchestrator task(s)
            </div>
          </div>

          <div className="space-y-1">
            <div className="text-xs text-slate-500 dark:text-slate-400">{copy.recentUploads}</div>
            <div className="text-2xl font-bold font-mono tabular-nums">0</div>
            <div className="text-xs text-slate-500 dark:text-slate-400">YouTube OAuth pending</div>
          </div>

          <div className="space-y-1">
            <div className="text-xs text-slate-500 dark:text-slate-400">{copy.latestAnalytics}</div>
            <div className="text-lg sm:text-xl font-semibold text-slate-700 dark:text-slate-200">Unavailable</div>
            <div className="text-xs text-slate-500 dark:text-slate-400">Awaiting YouTube Analytics OAuth</div>
          </div>
        </div>
      </section>

      {/* Two-Column Split: Connection Status & Strategy + Warnings */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Connection Status */}
        <section className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 flex flex-col justify-between space-y-4">
          <div className="flex items-center justify-between gap-4">
            <h2 className="font-display text-lg font-semibold">{copy.connectionStatus}</h2>
            <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
              {systemStatus?.serverTimeKarachi || 'Checking server...'} PKT
            </span>
          </div>

          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            <div className="py-3 flex items-start justify-between gap-3">
              <div className="space-y-0.5">
                <div className="text-sm font-medium">Firestore Persistent Memory</div>
                <div className="text-xs text-slate-500 dark:text-slate-400">{firestoreStatusMessage}</div>
              </div>
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-400 shrink-0">
                <CheckCircle2 className="w-4 h-4" />
                <span>{firestoreOnline ? 'Reachable' : 'Offline'}</span>
              </span>
            </div>

            {(systemStatus?.integrations || []).map((item) => (
              <div key={item.id} className="py-3 flex items-start justify-between gap-3">
                <div className="space-y-0.5 min-w-0">
                  <div className="text-sm font-medium">{item.name}</div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">{item.detail}</div>
                </div>
                <span
                  className={`inline-flex items-center gap-1.5 text-xs font-medium shrink-0 whitespace-nowrap ${
                    item.connected
                      ? 'text-emerald-700 dark:text-emerald-400'
                      : 'text-amber-700 dark:text-amber-400'
                  }`}
                >
                  {item.connected ? <CheckCircle2 className="w-4 h-4" /> : <Clock className="w-4 h-4" />}
                  <span>{item.connected ? 'Ready' : 'Setup Needed'}</span>
                </span>
              </div>
            ))}
          </div>
        </section>

        {/* Editorial Strategy & Safety Warnings */}
        <section className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 flex flex-col justify-between space-y-5">
          <div className="space-y-3">
            <h2 className="font-display text-lg font-semibold">{copy.strategyTargets}</h2>
            <div className="text-xs text-slate-500 dark:text-slate-400">{copy.noAutoPublish}</div>
            <div className="grid grid-cols-2 gap-3 pt-1">
              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                <div className="text-xs text-slate-500 dark:text-slate-400">Shorts (9:16)</div>
                <div className="text-lg font-bold font-mono tabular-nums mt-0.5">
                  Up to {AUTHORIZED_CHANNEL.shortsDailyTarget}/day
                </div>
              </div>
              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                <div className="text-xs text-slate-500 dark:text-slate-400">Long-form (16:9)</div>
                <div className="text-lg font-bold font-mono tabular-nums mt-0.5">
                  Up to {AUTHORIZED_CHANNEL.longFormWeeklyTarget}/week
                </div>
              </div>
            </div>
          </div>

          <div className="space-y-2.5 pt-3 border-t border-slate-200 dark:border-slate-800">
            <div className="flex items-center gap-2 text-sm font-semibold text-amber-800 dark:text-amber-300">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{copy.importantWarnings}</span>
            </div>
            <ul className="space-y-2 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              <li className="flex items-start gap-2">
                <Lock className="w-3.5 h-3.5 mt-0.5 shrink-0 text-slate-500" />
                <span>{copy.ownerApprovalNotice}</span>
              </li>
              <li className="flex items-start gap-2">
                <ShieldAlert className="w-3.5 h-3.5 mt-0.5 shrink-0 text-slate-500" />
                <span>
                  Never invent forecasts, casualty figures, or warnings. Separate confirmed observations from forecasts and AI illustrations.
                </span>
              </li>
            </ul>
          </div>
        </section>
      </div>

      {/* Specialized Agents Readiness & Quick Actions */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-semibold">Master AI CEO & 18 Specialized Agents</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Phase 1 foundation active · {agents.filter((a) => a.readiness === 'ready').length} core modules ready ·{' '}
              {agents.filter((a) => a.autonomy === 'approval_required').length} approval-locked
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={!isAuthorizedOwner}
              onClick={() =>
                void dispatchAgentTask({
                  agentId: 'global-weather-intelligence',
                  jobType: 'live_nws_briefing',
                  topic: 'Global & Severe Storm Bulletin Check',
                  format: 'short',
                })
              }
              className="min-h-[44px] px-4 py-2 rounded-xl bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-xs font-medium disabled:opacity-50 cursor-pointer whitespace-nowrap"
            >
              Run Agent 1 Weather Check
            </button>
            <button
              type="button"
              onClick={() => setActiveSection('agent-activity')}
              className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap"
            >
              Open Agent Activity
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {agents.slice(0, 6).map((agent) => (
            <div
              key={agent.id}
              className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/30 space-y-1.5"
            >
              <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                <span>Agent {String(agent.number).padStart(2, '0')}</span>
                <span>Phase {agent.phase}</span>
              </div>
              <div className="text-sm font-semibold">{agent.name}</div>
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">{agent.readinessReason}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
