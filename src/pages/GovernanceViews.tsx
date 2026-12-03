import React, { useState } from 'react';
import { CheckCircle2, Download, Lock, Moon, RefreshCw, ShieldCheck, Sun, XCircle } from 'lucide-react';
import { AUTHORIZED_CHANNEL, type NavSectionId } from '../../shared/constants/channel.ts';
import type { VideoFormat } from '../../shared/types/index.ts';
import { useNewsroom } from '../context/NewsroomContext.tsx';

export function GovernanceViews({ section }: { section: NavSectionId }) {
  const {
    isAuthorizedOwner,
    projects,
    approvals,
    agents,
    jobs,
    auditEvents,
    systemStatus,
    uiLanguage,
    setUiLanguage,
    themeMode,
    setThemeMode,
    requestApproval,
    decideApproval,
    dispatchAgentTask,
    retryJob,
    verifyChannelLock,
    exportWorkspaceBackup,
  } = useNewsroom();

  // Publishing Queue form
  const [selectedProjectId, setSelectedProjectId] = useState('');
  const [approvalTitle, setApprovalTitle] = useState('');
  const [privacyStatus, setPrivacyStatus] = useState<'private' | 'unlisted' | 'public' | 'scheduled'>('private');
  const [aiDisclosure, setAiDisclosure] = useState(false);

  // Agent Activity dispatch form
  const [dispatchAgentId, setDispatchAgentId] = useState('global-weather-intelligence');
  const [dispatchTopic, setDispatchTopic] = useState('Global Severe Storm Monitoring');
  const [dispatchFormat, setDispatchFormat] = useState<VideoFormat>('short');

  // Channel Lock tester
  const [testChannelInput, setTestChannelInput] = useState<string>(AUTHORIZED_CHANNEL.channelId);
  const [channelTestResult, setChannelTestResult] = useState<{ allowed: boolean; message: string } | null>(null);

  const handleRequestApproval = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProjectId || !approvalTitle.trim()) return;
    await requestApproval({
      projectId: selectedProjectId,
      title: approvalTitle,
      privacyStatus,
      aiDisclosure,
    });
    setApprovalTitle('');
  };

  const handleDispatch = async (e: React.FormEvent) => {
    e.preventDefault();
    await dispatchAgentTask({
      agentId: dispatchAgentId,
      jobType: 'owner_manual_dispatch',
      topic: dispatchTopic,
      format: dispatchFormat,
    });
  };

  const handleChannelVerifyTest = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await verifyChannelLock(testChannelInput.trim());
    setChannelTestResult(res);
  };

  if (section === 'publishing-queue') {
    return (
      <div className="space-y-6">
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 space-y-5">
          <div className="space-y-1">
            <h1 className="font-display text-xl sm:text-2xl font-bold">Publishing Queue — Mandatory Owner Approval</h1>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300">
              Every approval is cryptographically bound to the exact project, version hash, privacy setting, AI disclosure, and target channel ({AUTHORIZED_CHANNEL.channelId}). Any edit invalidates prior approval.
            </p>
          </div>

          <form onSubmit={handleRequestApproval} className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
            <div className="space-y-1.5">
              <label htmlFor="appr-proj" className="block text-xs font-medium">
                Select Project
              </label>
              <select
                id="appr-proj"
                required
                value={selectedProjectId}
                onChange={(e) => setSelectedProjectId(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
              >
                <option value="">Choose a saved project...</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title} ({p.format})
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="appr-privacy" className="block text-xs font-medium">
                Target Privacy Status
              </label>
              <select
                id="appr-privacy"
                value={privacyStatus}
                onChange={(e) => setPrivacyStatus(e.target.value as 'private' | 'unlisted' | 'public' | 'scheduled')}
                className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
              >
                <option value="private">Private (Safe Test)</option>
                <option value="unlisted">Unlisted</option>
                <option value="scheduled">Scheduled (Owner Timezone Conversion)</option>
                <option value="public">Public</option>
              </select>
            </div>

            <div className="space-y-1.5 sm:col-span-2">
              <label htmlFor="appr-title" className="block text-xs font-medium">
                Exact Final YouTube Title (max 100 chars)
              </label>
              <input
                id="appr-title"
                type="text"
                required
                maxLength={100}
                value={approvalTitle}
                onChange={(e) => setApprovalTitle(e.target.value)}
                placeholder="Exact title to bind to this approval"
                className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
              />
            </div>

            <label className="sm:col-span-2 flex items-center gap-2.5 text-sm cursor-pointer">
              <input
                type="checkbox"
                checked={aiDisclosure}
                onChange={(e) => setAiDisclosure(e.target.checked)}
                className="w-4 h-4 rounded"
              />
              <span>Disclose altered or synthetic weather scenes to YouTube viewers</span>
            </label>

            <div className="sm:col-span-2">
              <button
                type="submit"
                disabled={!isAuthorizedOwner || projects.length === 0}
                className="min-h-[44px] px-5 py-2.5 rounded-xl bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-sm font-medium disabled:opacity-50 cursor-pointer"
              >
                Create Approval Gate Entry
              </button>
            </div>
          </form>
        </section>

        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 space-y-4">
          <h2 className="font-display text-lg font-semibold">Approval Ledger</h2>
          {approvals.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-slate-400">No publication approval requests recorded yet.</p>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {approvals.map((a) => (
                <div key={a.id} className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-1 min-w-0">
                    <div className="text-sm font-semibold truncate">{a.title}</div>
                    <div className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
                      Channel: {a.channelId} · Version: {a.versionHash} · Privacy: {a.privacyStatus} · AI Disclosure:{' '}
                      {a.aiDisclosure ? 'Yes' : 'No'} · Status: {a.status}
                    </div>
                  </div>
                  {a.status === 'pending' && (
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => void decideApproval(a.id, 'approved')}
                        className="min-h-[40px] px-3.5 py-1.5 rounded-xl bg-emerald-700 text-white text-xs font-medium cursor-pointer"
                      >
                        Approve
                      </button>
                      <button
                        type="button"
                        onClick={() => void decideApproval(a.id, 'rejected')}
                        className="min-h-[40px] px-3.5 py-1.5 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-medium cursor-pointer"
                      >
                        Reject
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    );
  }

  if (section === 'agent-activity') {
    return (
      <div className="space-y-6">
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 space-y-4">
          <div>
            <h1 className="font-display text-xl sm:text-2xl font-bold">Master AI CEO Orchestrator</h1>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300">
              Assign controlled jobs with duplicate prevention, dependency validation, channel locking, and approval enforcement.
            </p>
          </div>

          <form onSubmit={handleDispatch} className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <select
              value={dispatchAgentId}
              onChange={(e) => setDispatchAgentId(e.target.value)}
              className="min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
            >
              {agents.map((a) => (
                <option key={a.id} value={a.id}>
                  {String(a.number).padStart(2, '0')}. {a.name}
                </option>
              ))}
            </select>
            <input
              type="text"
              required
              maxLength={240}
              value={dispatchTopic}
              onChange={(e) => setDispatchTopic(e.target.value)}
              placeholder="Weather topic or task brief"
              className="sm:col-span-2 min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
            />
            <div className="flex gap-2">
              <select
                value={dispatchFormat}
                onChange={(e) => setDispatchFormat(e.target.value as VideoFormat)}
                className="min-h-[44px] px-2.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
              >
                <option value="short">9:16</option>
                <option value="long_form">16:9</option>
              </select>
              <button
                type="submit"
                disabled={!isAuthorizedOwner}
                className="flex-1 min-h-[44px] px-4 py-2 rounded-xl bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-xs font-medium disabled:opacity-50 cursor-pointer whitespace-nowrap"
              >
                Dispatch
              </button>
            </div>
          </form>
        </section>

        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 space-y-3">
          <h2 className="font-display text-lg font-semibold">Orchestrator Job Queue</h2>
          {jobs.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-slate-400">No orchestrator tasks dispatched in this session.</p>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {jobs.map((job) => (
                <div key={job.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="space-y-1 min-w-0">
                    <div className="text-sm font-medium">
                      {job.agentName} · <span className="font-mono text-xs">{job.status}</span>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-300">{job.summary}</p>
                    <div className="text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
                      {job.id} · idempotency: {job.idempotencyKey} · retries: {job.retries}/{job.maxRetries}
                    </div>
                  </div>
                  {job.status === 'failed' && job.retries < job.maxRetries && (
                    <button
                      type="button"
                      onClick={() => void retryJob(job.id)}
                      className="min-h-[40px] px-3 py-1.5 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-medium inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      <span>Retry</span>
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 space-y-3">
          <h2 className="font-display text-lg font-semibold">All 18 Specialized Agents</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {agents.map((a) => (
              <div key={a.id} className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 space-y-1">
                <div className="flex items-center justify-between text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
                  <span>Agent {String(a.number).padStart(2, '0')} · Phase {a.phase}</span>
                  <span>{a.autonomy === 'approval_required' ? 'Approval Gate' : 'Autonomous'}</span>
                </div>
                <div className="text-sm font-semibold">{a.name}</div>
                <p className="text-xs text-slate-600 dark:text-slate-300">{a.summary}</p>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 pt-0.5">{a.readinessReason}</div>
              </div>
            ))}
          </div>
        </section>
      </div>
    );
  }

  if (section === 'youtube-connection') {
    const yt = systemStatus?.integrations.find((i) => i.id === 'youtube_oauth');
    return (
      <div className="space-y-6">
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 space-y-4">
          <div className="flex items-start justify-between gap-4">
            <div className="space-y-1">
              <h1 className="font-display text-xl sm:text-2xl font-bold">YouTube Connection & One-Channel Lock</h1>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300">
                Permanently locked to {AUTHORIZED_CHANNEL.channelTitle} ({AUTHORIZED_CHANNEL.channelHandle} ·{' '}
                <span className="font-mono">{AUTHORIZED_CHANNEL.channelId}</span>). No channel switcher exists.
              </p>
            </div>
            <Lock className="w-5 h-5 text-amber-600 shrink-0" />
          </div>

          <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 space-y-2">
            <div className="text-sm font-semibold">OAuth 2.0 Integration Status: {yt?.connected ? 'Connected' : 'Not Connected'}</div>
            <p className="text-xs text-slate-600 dark:text-slate-300">{yt?.detail}</p>
            {yt && yt.missingRequirements.length > 0 && (
              <ul className="list-disc list-inside text-xs text-slate-600 dark:text-slate-400 space-y-1 pt-1">
                {yt.missingRequirements.map((req) => (
                  <li key={req}>{req}</li>
                ))}
              </ul>
            )}
          </div>

          {/* Interactive Backend One-Channel Lock Verifier */}
          <form onSubmit={handleChannelVerifyTest} className="space-y-3 pt-2 border-t border-slate-200 dark:border-slate-800">
            <div className="text-sm font-semibold">Test Backend One-Channel Lock Enforcement</div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Try verifying {AUTHORIZED_CHANNEL.channelId} versus any unauthorized channel ID to confirm server-side HTTP 403 blocking and security audit logging.
            </p>
            <div className="flex flex-col sm:flex-row gap-2.5">
              <input
                type="text"
                value={testChannelInput}
                onChange={(e) => setTestChannelInput(e.target.value)}
                className="flex-1 min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono text-sm"
              />
              <button
                type="submit"
                disabled={!isAuthorizedOwner}
                className="min-h-[44px] px-4 py-2 rounded-xl bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-xs font-medium disabled:opacity-50 cursor-pointer whitespace-nowrap"
              >
                Verify Channel ID
              </button>
              <button
                type="button"
                disabled={!isAuthorizedOwner}
                onClick={async () => {
                  const rogueId = 'UC_UNAUTHORIZED_TEST_999';
                  setTestChannelInput(rogueId);
                  setChannelTestResult(await verifyChannelLock(rogueId));
                }}
                className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-medium disabled:opacity-50 cursor-pointer whitespace-nowrap"
              >
                Test Rejection
              </button>
            </div>
            {channelTestResult && (
              <div
                className={`p-3.5 rounded-xl border text-xs flex items-start gap-2 ${
                  channelTestResult.allowed
                    ? 'border-emerald-300 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/30 text-emerald-900 dark:text-emerald-200'
                    : 'border-red-300 dark:border-red-800 bg-red-50/70 dark:bg-red-950/30 text-red-900 dark:text-red-200'
                }`}
              >
                {channelTestResult.allowed ? (
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                ) : (
                  <XCircle className="w-4 h-4 shrink-0 mt-0.5" />
                )}
                <span>{channelTestResult.message}</span>
              </div>
            )}
          </form>
        </section>
      </div>
    );
  }

  if (section === 'vidiq-connection') {
    const vidiq = systemStatus?.integrations.find((i) => i.id === 'vidiq_mcp');
    return (
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 space-y-4">
        <h1 className="font-display text-xl sm:text-2xl font-bold">vidIQ Remote MCP Connection</h1>
        <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300">
          Endpoint: <span className="font-mono">https://mcp.vidiq.com/mcp</span> · Kept strictly separate from YouTube Data API v3 publishing.
        </p>
        <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 space-y-2">
          <div className="text-sm font-semibold">Status: {vidiq?.connected ? 'Connected' : 'Not Connected'}</div>
          <p className="text-xs text-slate-600 dark:text-slate-300">{vidiq?.detail}</p>
          <div className="text-xs text-slate-500 dark:text-slate-400 pt-1">
            Security note: A vidIQ API key grants read-only access only and stays in server environment variables (`VIDIQ_API_KEY`), never in browser code. OAuth sign-in is required for any modification capability.
          </div>
        </div>
      </section>
    );
  }

  if (section === 'cost-usage') {
    const q = systemStatus?.quotas;
    return (
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 space-y-5">
        <div>
          <h1 className="font-display text-xl sm:text-2xl font-bold">Cost & Service Limit Management</h1>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300">
            Zero-cost-first architecture. Paid models, cloud workers, and billable APIs remain blocked without explicit owner approval.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-1">
            <div className="text-xs text-slate-500 dark:text-slate-400">Gemini Text Intelligence</div>
            <div className="text-sm font-semibold font-mono">{q?.geminiDefaultTextModel || 'gemini-4-hydrogen'}</div>
            <div className="text-xs text-slate-600 dark:text-slate-300">
              {q?.geminiApiKeyConfigured ? 'Server secret configured (free-tier-first)' : 'GEMINI_API_KEY not configured'}
            </div>
          </div>

          <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-1">
            <div className="text-xs text-slate-500 dark:text-slate-400">Gemini TTS Voice Studio</div>
            <div className="text-sm font-semibold font-mono">{q?.geminiTtsModel || 'gemini-3.8-flash-lite-tts'}</div>
            <div className="text-xs text-slate-600 dark:text-slate-300">
              Subject to Gemini API free-tier rate limits; owner-uploaded audio fallback supported.
            </div>
          </div>

          <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-1">
            <div className="text-xs text-slate-500 dark:text-slate-400">Paid Tier Guard</div>
            <div className="text-sm font-semibold">Blocked by Default</div>
            <div className="text-xs text-slate-600 dark:text-slate-300">
              Estimated costs must be displayed and explicitly approved before any chargeable call.
            </div>
          </div>
        </div>
      </section>
    );
  }

  // Settings & Security (section === 'settings-security')
  return (
    <div className="space-y-6">
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 space-y-5">
        <div className="flex items-center gap-2.5">
          <ShieldCheck className="w-5 h-5 text-slate-700 dark:text-slate-300" />
          <h1 className="font-display text-xl sm:text-2xl font-bold">Settings, Localization & Security</h1>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-3">
            <div className="text-sm font-semibold">Interface Language (EN / UR)</div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Switches dashboard navigation and notices only. Video scripts and voiceover remain Natural American English.
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => void setUiLanguage('en')}
                className={`min-h-[44px] px-4 py-2 rounded-xl text-xs font-medium cursor-pointer ${
                  uiLanguage === 'en'
                    ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                    : 'border border-slate-300 dark:border-slate-700'
                }`}
              >
                English
              </button>
              <button
                type="button"
                onClick={() => void setUiLanguage('ur')}
                className={`min-h-[44px] px-4 py-2 rounded-xl text-xs font-medium cursor-pointer ${
                  uiLanguage === 'ur'
                    ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                    : 'border border-slate-300 dark:border-slate-700'
                }`}
              >
                اردو (Urdu)
              </button>
            </div>
          </div>

          <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-3">
            <div className="text-sm font-semibold">Appearance & Workspace Backup</div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Export your persistent Firestore projects, approvals, pronunciation rules, and audit logs.
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => void setThemeMode(themeMode === 'light' ? 'dark' : 'light')}
                className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-medium inline-flex items-center gap-2 cursor-pointer"
              >
                {themeMode === 'light' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
                <span>{themeMode === 'light' ? 'Dark Mode' : 'Light Mode'}</span>
              </button>
              <button
                type="button"
                onClick={exportWorkspaceBackup}
                className="min-h-[44px] px-4 py-2 rounded-xl bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-xs font-medium inline-flex items-center gap-2 cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span>Export Backup JSON</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 space-y-3">
        <h2 className="font-display text-lg font-semibold">Security & One-Channel Lock Audit Log</h2>
        {auditEvents.length === 0 ? (
          <p className="text-sm text-slate-500 dark:text-slate-400">
            No audit events recorded in this server session yet. Run a Channel ID verification check to test auditing.
          </p>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {auditEvents.map((ev) => (
              <div key={ev.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                <div className="space-y-0.5">
                  <div className="font-medium">
                    {ev.action} ·{' '}
                    <span className={ev.outcome === 'allowed' ? 'text-emerald-700 dark:text-emerald-400' : 'text-red-700 dark:text-red-400'}>
                      {ev.outcome.toUpperCase()}
                    </span>
                  </div>
                  <div className="text-slate-500 dark:text-slate-400">{ev.reason}</div>
                </div>
                <div className="font-mono tabular-nums text-slate-500 dark:text-slate-400 shrink-0">
                  {ev.channelId} · {ev.createdAt}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
