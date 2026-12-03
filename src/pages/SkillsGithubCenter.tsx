import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Cpu,
  FileCode2,
  GitBranch,
  KeyRound,
  Lock,
  Play,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Wrench,
  XCircle,
} from 'lucide-react';
import { AUTHORIZED_CHANNEL } from '../../shared/constants/channel.ts';
import type {
  AdaptedSkillRunResult,
  AdaptedSkillStatus,
  SkillImportEvaluation,
  SkillPackageDefinition,
} from '../../shared/types/index.ts';
import {
  useNewsroom,
  type DeadAirScanResult,
  type SecretScanResult,
  type TitleThumbLintResult,
} from '../context/NewsroomContext.tsx';

type ControlTab = 'github' | 'skills' | 'import' | 'orchestrator';
type SkillFilter = 'all' | 'installed' | 'pending_review' | 'disabled';

const DEFAULT_PIPELINE_SKILLS = [
  'global-weather-research',
  'weather-fact-verification',
  'youtube-seo-packaging',
  'youtube-thumbnail-production',
  'copyright-and-policy-checking',
  'youtube-video-upload',
];

const SAMPLE_SRT = `1
00:00:00,000 --> 00:00:02,200
Tropical moisture is surging across the northern Gulf coast tonight.

2
00:00:03,450 --> 00:00:04,300
um

3
00:00:04,400 --> 00:00:06,100
Official radar confirms heavy rain bands moving inland.

4
00:00:06,200 --> 00:00:08,400
Official radar confirms forty to sixty millimeter totals through dawn.`;

export function SkillsGithubCenter() {
  const {
    isAuthorizedOwner,
    githubStatus,
    skills,
    importEvaluation,
    skillPipelines,
    upgradeProposals,
    adaptedYouTubeSkills,
    refreshSkillsAndGitHub,
    connectGitHubOAuth,
    disconnectGitHub,
    verifyGitHubBackup,
    inspectCandidateRepo,
    reviewSkillDecision,
    toggleSkill,
    testSkill,
    runSkillPipelineFlow,
    runTitleThumbLint,
    runDeadAirScan,
    decideUpgrade,
    runAdaptedSkill,
    testAdaptedSkill,
  } = useNewsroom();

  const [activeTab, setActiveTab] = useState<ControlTab>('github');
  const [scopeMode, setScopeMode] = useState<'read_only' | 'read_write'>('read_only');
  const [secretScanResult, setSecretScanResult] = useState<SecretScanResult | null>(null);
  const [scanningBackup, setScanningBackup] = useState(false);

  const [skillFilter, setSkillFilter] = useState<SkillFilter>('all');
  const [skillQuery, setSkillQuery] = useState('');
  const [expandedSkillId, setExpandedSkillId] = useState<string | null>(null);
  const [skillTestOutput, setSkillTestOutput] = useState<Record<string, string>>({});

  const [candidateUrl, setCandidateUrl] = useState('https://github.com/Jakeschincariol/youtube-agent-skill');
  const [candidateResult, setCandidateResult] = useState<{
    ok: boolean;
    evaluation?: SkillImportEvaluation;
    error?: string;
  } | null>(null);
  const [inspectingRepo, setInspectingRepo] = useState(false);

  const [lintTitle, setLintTitle] = useState('Gulf Moisture Surge: 48-Hour Official Track Update');
  const [lintThumbText, setLintThumbText] = useState('HEAVY RAIN');
  const [lintResult, setLintResult] = useState<TitleThumbLintResult | null>(null);

  const [transcriptText, setTranscriptText] = useState(SAMPLE_SRT);
  const [floorSeconds, setFloorSeconds] = useState(0.35);
  const [deadAirResult, setDeadAirResult] = useState<DeadAirScanResult | null>(null);

  const [pipelineTopic, setPipelineTopic] = useState('North Pacific Storm Track & Coastal Wind Bulletin');
  const [simulateFailSkill, setSimulateFailSkill] = useState('');
  const [runningPipeline, setRunningPipeline] = useState(false);

  const [adaptedRegion, setAdaptedRegion] = useState('Global');
  const [adaptedOwnerApproved, setAdaptedOwnerApproved] = useState(false);
  const [adaptedRunOutputs, setAdaptedRunOutputs] = useState<Record<string, AdaptedSkillRunResult>>({});
  const [adaptedTestNotes, setAdaptedTestNotes] = useState<Record<string, { passed: boolean; detail: string }>>({});

  const skillStats = useMemo(() => {
    const installed = skills.filter((s) => s.installStatus === 'installed').length;
    const enabled = skills.filter((s) => s.enabled).length;
    const pendingReview = skills.filter((s) => s.reviewStatus !== 'approved').length;
    const passedTests = skills.filter((s) => s.testStatus === 'passed').length;
    return { total: skills.length, installed, enabled, pendingReview, passedTests };
  }, [skills]);

  const filteredSkills = useMemo(() => {
    const q = skillQuery.trim().toLowerCase();
    return skills.filter((s) => {
      if (skillFilter === 'installed' && s.installStatus !== 'installed') return false;
      if (skillFilter === 'pending_review' && s.reviewStatus === 'approved') return false;
      if (skillFilter === 'disabled' && s.enabled) return false;
      if (!q) return true;
      return (
        s.id.toLowerCase().includes(q) ||
        s.name.toLowerCase().includes(q) ||
        s.description.toLowerCase().includes(q)
      );
    });
  }, [skills, skillFilter, skillQuery]);

  const handleBackupVerify = async () => {
    setScanningBackup(true);
    try {
      const res = await verifyGitHubBackup();
      if (res) setSecretScanResult(res);
    } finally {
      setScanningBackup(false);
    }
  };

  const handleInspectCandidate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!candidateUrl.trim()) return;
    setInspectingRepo(true);
    try {
      const res = await inspectCandidateRepo(candidateUrl.trim());
      setCandidateResult(res);
    } finally {
      setInspectingRepo(false);
    }
  };

  const handleRunLint = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await runTitleThumbLint(lintTitle, lintThumbText);
    if (res) setLintResult(res);
  };

  const handleRunDeadAir = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await runDeadAirScan(transcriptText, floorSeconds);
    if (res) setDeadAirResult(res);
  };

  const handleRunPipeline = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pipelineTopic.trim()) return;
    setRunningPipeline(true);
    try {
      await runSkillPipelineFlow({
        pipelineName: 'WeatherScope 24 Production Chain',
        topic: pipelineTopic.trim(),
        skillIds: DEFAULT_PIPELINE_SKILLS,
        ...(simulateFailSkill ? { simulateFailureAtSkillId: simulateFailSkill } : {}),
      });
    } finally {
      setRunningPipeline(false);
    }
  };

  const handleTestSkill = async (skill: SkillPackageDefinition) => {
    const summary = await testSkill(skill.id);
    if (summary) {
      setSkillTestOutput((prev) => ({ ...prev, [skill.id]: summary }));
    }
  };

  return (
    <div className="space-y-6">
      {/* Control Center Header & Summary */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div className="space-y-1">
            <h1 className="font-display text-xl sm:text-2xl font-bold tracking-tight">
              Skills & GitHub Control Center
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300">
              Private version-controlled backups, least-privilege modular AI skill packs, sandboxed external skill adapters, and owner-gated branch upgrades for {AUTHORIZED_CHANNEL.channelHandle}.
            </p>
          </div>
          <button
            type="button"
            onClick={() => void refreshSkillsAndGitHub()}
            className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-medium flex items-center gap-2 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer shrink-0"
          >
            <RefreshCw className="w-4 h-4" />
            <span>Refresh Status</span>
          </button>
        </div>

        {/* 4 Summary Metrics */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 pt-1">
          <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 space-y-1">
            <div className="text-xs text-slate-500 dark:text-slate-400">GitHub API Auth</div>
            <div className="text-sm font-semibold tabular-nums">
              {githubStatus?.connected ? `Connected (@${githubStatus.ownerLogin})` : 'Not Connected'}
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
              {githubStatus?.repoFullName || 'unconfigured/weatherscope24-ai-ceo'}
            </div>
          </div>

          <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 space-y-1">
            <div className="text-xs text-slate-500 dark:text-slate-400">Installed / Enabled</div>
            <div className="text-sm font-semibold tabular-nums">
              {skillStats.enabled} active / {skillStats.total} packs
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
              {skillStats.pendingReview} pending security review
            </div>
          </div>

          <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 space-y-1">
            <div className="text-xs text-slate-500 dark:text-slate-400">Skill Self-Tests</div>
            <div className="text-sm font-semibold tabular-nums">
              {skillStats.passedTests} / {skillStats.total} verified
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400">
              Isolated permissions enforced
            </div>
          </div>

          <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 space-y-1">
            <div className="text-xs text-slate-500 dark:text-slate-400">Pending Branch PRs</div>
            <div className="text-sm font-semibold tabular-nums">
              {upgradeProposals.filter((p) => p.approvalStatus === 'pending').length} awaiting owner
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400">
              Auto-merge permanently blocked
            </div>
          </div>
        </div>

        {/* Segmented Control Tabs */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
          {(
            [
              { id: 'github', label: 'GitHub & Backups', icon: GitBranch },
              { id: 'skills', label: `Skills Registry (${skills.length})`, icon: Wrench },
              { id: 'import', label: `YouTube 11 & Import (${adaptedYouTubeSkills.length})`, icon: FileCode2 },
              { id: 'orchestrator', label: 'Orchestrator & Upgrades', icon: Cpu },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`min-h-[44px] px-3 py-2 rounded-xl text-xs sm:text-sm font-medium flex items-center justify-center gap-2 cursor-pointer transition-colors ${
                  active
                    ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{tab.label}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* TAB 1: GITHUB INTEGRATION & BACKUPS */}
      {activeTab === 'github' && (
        <div className="space-y-6">
          <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-1">
                <h2 className="font-display text-lg font-semibold flex items-center gap-2">
                  <Lock className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                  <span>GitHub OAuth & Repository Status</span>
                </h2>
                <p className="text-xs text-slate-600 dark:text-slate-400">
                  GitHub tokens stay encrypted in server memory (AES-256-GCM) and never enter browser storage or frontend code.
                </p>
              </div>
              <div className="text-xs font-medium tabular-nums">
                {githubStatus?.connected ? (
                  <span className="text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4" />
                    Authenticated via api.github.com
                  </span>
                ) : (
                  <span className="text-amber-700 dark:text-amber-400 flex items-center gap-1.5">
                    <AlertTriangle className="w-4 h-4" />
                    Not connected to GitHub API
                  </span>
                )}
              </div>
            </div>

            {/* Required Status Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
              <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 space-y-1">
                <div className="text-slate-500 dark:text-slate-400">Repository Name</div>
                <div className="font-mono font-medium truncate">{githubStatus?.repoFullName || 'loading...'}</div>
                <div className="text-slate-500 dark:text-slate-400">Visibility: Private</div>
              </div>
              <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 space-y-1">
                <div className="text-slate-500 dark:text-slate-400">Current Branch</div>
                <div className="font-mono font-medium">{githubStatus?.currentBranch || 'main'}</div>
                <div className="text-slate-500 dark:text-slate-400">Scope: {githubStatus?.scopeMode || 'read_only'}</div>
              </div>
              <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 space-y-1">
                <div className="text-slate-500 dark:text-slate-400">Latest Commit</div>
                <div className="font-mono font-medium truncate">
                  {githubStatus?.latestCommit ? githubStatus.latestCommit.sha : 'No local commits'}
                </div>
                <div className="text-slate-500 dark:text-slate-400 truncate">
                  {githubStatus?.latestCommit?.message || 'Initialize git repo when backing up'}
                </div>
              </div>
              <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 space-y-1">
                <div className="text-slate-500 dark:text-slate-400">Backup & CI State</div>
                <div className="font-medium tabular-nums">
                  Backup: {githubStatus?.backupStatus || 'local_only'} · CI: {githubStatus?.ciWorkflowPresent ? 'Ready' : 'Missing'}
                </div>
                <div className="text-slate-500 dark:text-slate-400 tabular-nums">
                  Pending: {githubStatus?.pendingChangesCount ?? 0} · Failed Tests: {githubStatus?.failedTestsCount ?? 0} · Open Issues: {githubStatus?.openIssuesCount ?? 'N/A'}
                </div>
              </div>
            </div>

            {githubStatus?.lastError && (
              <div className="p-3 rounded-xl border border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-950/30 text-xs text-red-800 dark:text-red-200">
                Last GitHub check error: {githubStatus.lastError}
              </div>
            )}

            {/* OAuth Controls */}
            <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/50 space-y-4">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="text-sm font-semibold flex items-center gap-2">
                    <KeyRound className="w-4 h-4" />
                    <span>Official GitHub OAuth Connection</span>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-400">
                    Defaults to minimum read-only access (<code className="font-mono">read:user</code>). Request write/repo scope only when backing up or creating branch PRs.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <select
                    aria-label="GitHub OAuth Scope Mode"
                    value={scopeMode}
                    onChange={(e) => setScopeMode(e.target.value as 'read_only' | 'read_write')}
                    className="min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-medium"
                  >
                    <option value="read_only">Read-Only (Default)</option>
                    <option value="read_write">Private Repo Read/Write (Owner Approved)</option>
                  </select>

                  {githubStatus?.connected ? (
                    <button
                      type="button"
                      disabled={!isAuthorizedOwner}
                      onClick={() => void disconnectGitHub()}
                      className="min-h-[44px] px-4 py-2 rounded-xl border border-red-300 dark:border-red-800 text-red-700 dark:text-red-300 text-xs font-medium cursor-pointer disabled:opacity-50"
                    >
                      Disconnect GitHub
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={!isAuthorizedOwner}
                      onClick={() => void connectGitHubOAuth(scopeMode)}
                      className="min-h-[44px] px-4 py-2 rounded-xl bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-xs font-medium cursor-pointer disabled:opacity-50"
                    >
                      Connect GitHub OAuth
                    </button>
                  )}
                </div>
              </div>

              <div className="text-xs text-slate-600 dark:text-slate-400 space-y-1 pt-2 border-t border-slate-200 dark:border-slate-800">
                <div>
                  Server Secrets Status:{' '}
                  <span className="font-medium text-slate-900 dark:text-slate-100">
                    {githubStatus?.oauthConfigured
                      ? 'GITHUB_CLIENT_ID & GITHUB_CLIENT_SECRET detected on server'
                      : 'Configure GITHUB_CLIENT_ID & GITHUB_CLIENT_SECRET in AI Studio Settings > Secrets'}
                  </span>
                </div>
                <div className="font-mono text-[11px] break-all">
                  Dev Callback URL: {githubStatus?.callbackUrlDev || 'https://ais-dev-qptpcvwg4bh3quacz2yspl-1013944638926.asia-east1.run.app/api/github/callback'}
                </div>
                <div className="font-mono text-[11px] break-all">
                  Shared Callback URL: {githubStatus?.callbackUrlShared || 'https://ais-pre-qptpcvwg4bh3quacz2yspl-1013944638926.asia-east1.run.app/api/github/callback'}
                </div>
              </div>
            </div>

            {/* Backup Verification & Secret Leak Scanner */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2">
              <div className="space-y-1">
                <h3 className="text-sm font-semibold">Secret-Safe Backup Verification</h3>
                <p className="text-xs text-slate-600 dark:text-slate-400">
                  Verifies .gitignore rules ({githubStatus?.secretExclusionVerified ? 'verified' : 'check needed'}) and scans workspace files for accidental .env, token, or raw video leaks before backup.
                </p>
              </div>
              <button
                type="button"
                disabled={!isAuthorizedOwner || scanningBackup}
                onClick={() => void handleBackupVerify()}
                className="min-h-[44px] px-4 py-2 rounded-xl bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-xs font-medium cursor-pointer disabled:opacity-50 shrink-0"
              >
                {scanningBackup ? 'Scanning Workspace...' : 'Run Secret Scan & Verify Backup'}
              </button>
            </div>

            {secretScanResult && (
              <div
                className={`p-4 rounded-xl border text-xs space-y-2 ${
                  secretScanResult.clean
                    ? 'border-emerald-300 dark:border-emerald-800 bg-emerald-50/60 dark:bg-emerald-950/30'
                    : 'border-red-300 dark:border-red-800 bg-red-50/60 dark:bg-red-950/30'
                }`}
              >
                <div className="font-semibold tabular-nums">
                  {secretScanResult.clean
                    ? `Clean scan across ${secretScanResult.checkedFiles} files (${secretScanResult.branch})`
                    : `Found ${secretScanResult.findings.length} potential leak(s)`}
                </div>
                {secretScanResult.findings.length > 0 && (
                  <ul className="list-disc pl-5 space-y-1">
                    {secretScanResult.findings.map((f, i) => (
                      <li key={i} className="font-mono">
                        {f}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </section>

          {/* Rollback & Recovery Procedures */}
          <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 space-y-3">
            <h2 className="font-display text-base font-semibold">Rollback & Recovery Procedures</h2>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              Main branch overwrites and repository deletions are blocked. Follow this non-destructive recovery runbook if a branch update causes regressions:
            </p>
            <ol className="space-y-2 text-xs text-slate-700 dark:text-slate-300 font-mono bg-slate-50 dark:bg-slate-950 p-4 rounded-xl border border-slate-200 dark:border-slate-800">
              {(githubStatus?.rollbackSteps || []).map((step) => (
                <li key={step}>{step}</li>
              ))}
            </ol>
          </section>
        </div>
      )}

      {/* TAB 2: MODULAR SKILLS REGISTRY (20 PACKS) */}
      {activeTab === 'skills' && (
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <h2 className="font-display text-lg font-semibold">WeatherScope 24 Modular Skill Registry</h2>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                Every skill is isolated with explicit allowed tools and denied access to YouTube OAuth tokens, GitHub credentials, other agents' private data, and unapproved publishing.
              </p>
            </div>
            <div className="relative w-full sm:w-64">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={skillQuery}
                onChange={(e) => setSkillQuery(e.target.value)}
                placeholder="Filter 20 skills..."
                className="w-full min-h-[44px] pl-9 pr-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {(
              [
                { id: 'all', label: `All (${skills.length})` },
                { id: 'installed', label: `Installed (${skillStats.installed})` },
                { id: 'pending_review', label: `Needs Review (${skillStats.pendingReview})` },
                { id: 'disabled', label: `Disabled (${skills.length - skillStats.enabled})` },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setSkillFilter(f.id)}
                className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer ${
                  skillFilter === f.id
                    ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                    : 'border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          <div className="space-y-3">
            {filteredSkills.map((skill) => {
              const isExpanded = expandedSkillId === skill.id;
              return (
                <article
                  key={skill.id}
                  className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-3"
                >
                  <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-3">
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
                          {skill.name}
                        </span>
                        <span className="font-mono text-slate-500 dark:text-slate-400">
                          {skill.id} · v{skill.version}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 dark:text-slate-300">{skill.description}</p>
                      <div className="flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-slate-500 dark:text-slate-400 pt-1">
                        <span>Install: {skill.installStatus}</span>
                        <span>Review: {skill.reviewStatus}</span>
                        <span>Test: {skill.testStatus}</span>
                        <span>Risk: {skill.securityRiskLevel}</span>
                        <span>Runtime: {skill.compatibility.runtime}</span>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      {skill.reviewStatus !== 'approved' && (
                        <button
                          type="button"
                          disabled={!isAuthorizedOwner}
                          onClick={() => void reviewSkillDecision(skill.id, 'approved')}
                          className="min-h-[40px] px-3 py-1.5 rounded-lg bg-emerald-700 text-white text-xs font-medium cursor-pointer disabled:opacity-50"
                        >
                          Approve Review
                        </button>
                      )}
                      {skill.reviewStatus !== 'rejected' && (
                        <button
                          type="button"
                          disabled={!isAuthorizedOwner}
                          onClick={() => void reviewSkillDecision(skill.id, 'rejected')}
                          className="min-h-[40px] px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium cursor-pointer disabled:opacity-50"
                        >
                          Reject
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={!isAuthorizedOwner}
                        onClick={() => void handleTestSkill(skill)}
                        className="min-h-[40px] px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium cursor-pointer disabled:opacity-50"
                      >
                        Run Self-Test
                      </button>
                      <button
                        type="button"
                        disabled={!isAuthorizedOwner || (skill.reviewStatus !== 'approved' && !skill.enabled)}
                        onClick={() => void toggleSkill(skill.id, !skill.enabled)}
                        className={`min-h-[40px] px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer disabled:opacity-40 ${
                          skill.enabled
                            ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900'
                            : 'border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                        }`}
                      >
                        {skill.enabled ? 'Enabled (Disable)' : 'Enable'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setExpandedSkillId(isExpanded ? null : skill.id)}
                        className="min-h-[40px] px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 text-xs flex items-center gap-1 cursor-pointer"
                      >
                        <span>Manifest</span>
                        {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                      </button>
                    </div>
                  </div>

                  {skillTestOutput[skill.id] && (
                    <div className="text-xs text-emerald-700 dark:text-emerald-400 bg-emerald-50/60 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900 rounded-lg px-3 py-2">
                      {skillTestOutput[skill.id]}
                    </div>
                  )}

                  {isExpanded && (
                    <div className="pt-3 border-t border-slate-200 dark:border-slate-800 grid grid-cols-1 lg:grid-cols-2 gap-4 text-xs">
                      <div className="space-y-2">
                        <div>
                          <div className="font-semibold">Author & Source</div>
                          <div className="text-slate-600 dark:text-slate-400">
                            {skill.author} · {skill.source}
                          </div>
                        </div>
                        <div>
                          <div className="font-semibold">Required Permissions & Allowed Tools</div>
                          <div className="font-mono text-[11px] text-slate-600 dark:text-slate-400">
                            Permissions: {skill.requiredPermissions.join(', ')}
                          </div>
                          <div className="font-mono text-[11px] text-slate-600 dark:text-slate-400">
                            Tools: {skill.allowedTools.join(', ')}
                          </div>
                        </div>
                        <div>
                          <div className="font-semibold">Schemas</div>
                          <div className="text-slate-600 dark:text-slate-400">In: {skill.inputSchemaSummary}</div>
                          <div className="text-slate-600 dark:text-slate-400">Out: {skill.outputSchemaSummary}</div>
                        </div>
                        <div>
                          <div className="font-semibold text-red-700 dark:text-red-400">Explicitly Denied Access</div>
                          <ul className="list-disc pl-4 text-[11px] text-slate-600 dark:text-slate-400">
                            {skill.restrictedAccessDenied.map((d) => (
                              <li key={d}>{d}</li>
                            ))}
                          </ul>
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <div className="font-semibold font-mono text-[11px]">{skill.manifestPath}</div>
                        <pre className="p-3 rounded-xl bg-slate-950 text-slate-100 text-[11px] overflow-x-auto max-h-64 whitespace-pre-wrap">
                          {skill.manifestMarkdown}
                        </pre>
                      </div>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        </section>
      )}

      {/* TAB 3: YOUTUBE AGENT SKILL IMPORT & SANDBOXED ADAPTERS */}
      {activeTab === 'import' && (
        <div className="space-y-6">
          {/* 11 Adapted WeatherScope YouTube Agent Skills */}
          <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 space-y-5">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="space-y-1">
                <h2 className="font-display text-lg font-semibold">
                  11 Adapted YouTube Agent Skills (WeatherScope 24 TypeScript Modules)
                </h2>
                <p className="text-xs text-slate-600 dark:text-slate-400">
                  Native TypeScript ports of <code className="font-mono">Jakeschincariol/youtube-agent-skill</code> with global official meteorological grounding, observed-vs-forecast separation, zero-fabrication guard, and mandatory owner approval on scheduling and replies.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3 shrink-0">
                <select
                  aria-label="Global meteorological target region"
                  value={adaptedRegion}
                  onChange={(e) => setAdaptedRegion(e.target.value)}
                  className="min-h-[42px] px-3 py-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs font-medium"
                >
                  <option value="Global">Global Feeds (MET Norway + NHC + NWS)</option>
                  <option value="Karachi">Karachi, Pakistan (MET Norway)</option>
                  <option value="Tokyo">Tokyo, Japan (MET Norway)</option>
                  <option value="London">London, UK (MET Norway)</option>
                  <option value="Sydney">Sydney, Australia (MET Norway)</option>
                  <option value="United States">United States (NOAA / NWS)</option>
                </select>

                <label className="min-h-[42px] px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 flex items-center gap-2 text-xs cursor-pointer">
                  <input
                    type="checkbox"
                    checked={adaptedOwnerApproved}
                    onChange={(e) => setAdaptedOwnerApproved(e.target.checked)}
                    className="w-4 h-4"
                  />
                  <span>Owner Approve Scheduling/Replies</span>
                </label>
              </div>
            </div>

            <div className="space-y-3">
              {adaptedYouTubeSkills.map((sk) => {
                const runRes = adaptedRunOutputs[sk.id];
                const testNote = adaptedTestNotes[sk.id];
                const statusColor = (st: AdaptedSkillStatus) => {
                  switch (st) {
                    case 'Ready':
                      return 'text-emerald-700 dark:text-emerald-400';
                    case 'Running':
                      return 'text-sky-700 dark:text-sky-400';
                    case 'Needs approval':
                      return 'text-amber-700 dark:text-amber-400';
                    case 'Failed':
                      return 'text-red-700 dark:text-red-400';
                    case 'Not configured':
                      return 'text-slate-600 dark:text-slate-400';
                  }
                };

                return (
                  <article
                    key={sk.id}
                    className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-3 text-xs"
                  >
                    <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-3">
                      <div className="space-y-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                            {String(sk.number).padStart(2, '0')}
                          </span>
                          <span className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
                            {sk.name}
                          </span>
                          <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                            ({sk.id})
                          </span>
                          <span className={`font-semibold ${statusColor(sk.status)}`}>
                            Status: {sk.status}
                          </span>
                        </div>
                        <p className="text-slate-600 dark:text-slate-300">{sk.role}</p>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">
                          Source: <span className="font-mono">{sk.sourceSkill}</span>
                          {sk.requiresOwnerApproval ? ' · Owner approval required before scheduling/posting' : ''}
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <button
                          type="button"
                          disabled={!isAuthorizedOwner || sk.status === 'Running'}
                          onClick={() => {
                            void runAdaptedSkill({
                              skillId: sk.id,
                              region: adaptedRegion,
                              title: lintTitle,
                              thumbnailText: lintThumbText,
                              transcriptText,
                              ownerApproved: adaptedOwnerApproved,
                            }).then((res) => {
                              if (res) {
                                setAdaptedRunOutputs((prev) => ({ ...prev, [sk.id]: res }));
                              }
                            });
                          }}
                          className="min-h-[40px] px-3.5 py-1.5 rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-xs font-medium cursor-pointer disabled:opacity-50"
                        >
                          Run Skill
                        </button>
                        <button
                          type="button"
                          disabled={!isAuthorizedOwner || sk.status === 'Running'}
                          onClick={() => {
                            void testAdaptedSkill(sk.id).then((res) => {
                              if (res) {
                                setAdaptedTestNotes((prev) => ({ ...prev, [sk.id]: res }));
                              }
                            });
                          }}
                          className="min-h-[40px] px-3.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium cursor-pointer disabled:opacity-50"
                        >
                          Run Unit Test
                        </button>
                      </div>
                    </div>

                    {testNote && (
                      <div
                        className={`p-2.5 rounded-lg border ${
                          testNote.passed
                            ? 'border-emerald-200 dark:border-emerald-900 bg-emerald-50/60 dark:bg-emerald-950/30 text-emerald-800 dark:text-emerald-300'
                            : 'border-red-200 dark:border-red-900 bg-red-50/60 dark:bg-red-950/30 text-red-800 dark:text-red-300'
                        }`}
                      >
                        Unit Test {testNote.passed ? 'Passed' : 'Failed'}: {testNote.detail}
                      </div>
                    )}

                    {runRes && (
                      <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2 font-semibold">
                          <span>
                            Weather Guard: {runRes.weatherGuard.passed ? 'Verified (Zero Fabrication)' : 'Flagged'} · Channel: {runRes.channelId}
                          </span>
                          <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                            {runRes.executedAt}
                          </span>
                        </div>
                        {runRes.citations.length > 0 && (
                          <div className="space-y-1 text-[11px] text-slate-600 dark:text-slate-400">
                            {runRes.citations.slice(0, 2).map((c, idx) => (
                              <div key={idx} className="break-all">
                                [{c.weatherCategory.toUpperCase()}] {c.publisher} · {c.location} · Period: {c.forecastPeriod} · Updated: {c.publishedTime} · {c.sourceUrl}
                              </div>
                            ))}
                          </div>
                        )}
                        <pre className="p-2.5 rounded-lg bg-slate-900 text-slate-100 text-[11px] overflow-x-auto max-h-48 whitespace-pre-wrap">
                          {JSON.stringify(runRes.output, null, 2)}
                        </pre>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          </section>

          {/* Evaluated Repository Card */}
          <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-1">
                <h2 className="font-display text-lg font-semibold">
                  Evaluated External Repository: Jakeschincariol/youtube-agent-skill
                </h2>
                <p className="text-xs text-slate-600 dark:text-slate-400">
                  Original MIT repository preserved externally; zero arbitrary Python scripts executed. Safe capabilities are adapted into deterministic TypeScript modules.
                </p>
              </div>
              <span className="text-xs font-semibold text-amber-700 dark:text-amber-400 shrink-0">
                Verdict: {importEvaluation?.compatibilityVerdict || 'adapter_required'} · License: {importEvaluation?.license || 'MIT'}
              </span>
            </div>

            {importEvaluation && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-2">
                  <div className="font-semibold">Inspected Files & Dependencies</div>
                  <div className="font-mono text-[11px] text-slate-600 dark:text-slate-400">
                    {importEvaluation.filesInspected.join(', ')}
                  </div>
                  <ul className="list-disc pl-4 text-slate-600 dark:text-slate-300 space-y-1 pt-1">
                    {importEvaluation.dependenciesDetected.map((d) => (
                      <li key={d}>{d}</li>
                    ))}
                  </ul>
                </div>
                <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-2">
                  <div className="font-semibold">Security Review & Adapted Skills</div>
                  <ul className="list-disc pl-4 text-slate-600 dark:text-slate-300 space-y-1">
                    {importEvaluation.securityFindings.map((f) => (
                      <li key={f}>{f}</li>
                    ))}
                  </ul>
                  <div className="pt-1 font-mono text-[11px] text-emerald-700 dark:text-emerald-400">
                    Adapted into: {importEvaluation.adaptedSkills.join(', ')}
                  </div>
                </div>
              </div>
            )}
          </section>

          {/* Interactive Adapters Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Title/Thumb Linter */}
            <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 space-y-4">
              <div className="space-y-1">
                <h3 className="font-display text-base font-semibold">Adapter 1: Title & Thumbnail Pairing Linter</h3>
                <p className="text-xs text-slate-600 dark:text-slate-400">
                  Sandboxed TypeScript port of <code className="font-mono">yt-package/title.py</code> enforcing 40-char mobile safe targets, title/thumbnail non-overlap, and no hype clickbait.
                </p>
              </div>
              <form onSubmit={handleRunLint} className="space-y-3">
                <div className="space-y-1">
                  <label htmlFor="lint-title" className="block text-xs font-medium">
                    Candidate YouTube Title
                  </label>
                  <input
                    id="lint-title"
                    value={lintTitle}
                    onChange={(e) => setLintTitle(e.target.value)}
                    className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
                  />
                </div>
                <div className="space-y-1">
                  <label htmlFor="lint-thumb" className="block text-xs font-medium">
                    Thumbnail Text Overlay
                  </label>
                  <input
                    id="lint-thumb"
                    value={lintThumbText}
                    onChange={(e) => setLintThumbText(e.target.value)}
                    className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
                  />
                </div>
                <button
                  type="submit"
                  disabled={!isAuthorizedOwner}
                  className="min-h-[44px] px-4 py-2 rounded-xl bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-xs font-medium cursor-pointer disabled:opacity-50"
                >
                  Run Title/Thumb Lint
                </button>
              </form>
              {lintResult && (
                <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-xs space-y-1.5">
                  <div className="font-semibold tabular-nums">
                    {lintResult.passed ? 'Passed' : 'Warnings Detected'} · {lintResult.titleLength} chars · Overlap {Math.round(lintResult.overlapRatio * 100)}%
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">
                    Mobile (&lt;=40): {lintResult.mobileSafe ? 'Yes' : 'No'} · Desktop (&lt;=60): {lintResult.desktopSafe ? 'Yes' : 'No'}
                  </div>
                  {lintResult.warnings.map((w) => (
                    <div key={w} className="text-amber-700 dark:text-amber-400">
                      • {w}
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* Dead-Air EDL Analyzer */}
            <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 space-y-4">
              <div className="space-y-1">
                <h3 className="font-display text-base font-semibold">Adapter 2: Transcript Dead-Air EDL Analyzer</h3>
                <p className="text-xs text-slate-600 dark:text-slate-400">
                  Sandboxed TypeScript port of <code className="font-mono">yt-edit/deadair.py</code> generating non-destructive cut lists from SRT/VTT captions.
                </p>
              </div>
              <form onSubmit={handleRunDeadAir} className="space-y-3">
                <div className="space-y-1">
                  <label htmlFor="deadair-srt" className="block text-xs font-medium">
                    SRT / VTT Transcript
                  </label>
                  <textarea
                    id="deadair-srt"
                    rows={5}
                    value={transcriptText}
                    onChange={(e) => setTranscriptText(e.target.value)}
                    className="w-full p-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono text-[11px]"
                  />
                </div>
                <div className="flex items-center gap-3">
                  <label htmlFor="deadair-floor" className="text-xs font-medium">
                    Silence Floor (sec)
                  </label>
                  <input
                    id="deadair-floor"
                    type="number"
                    step="0.05"
                    min="0.1"
                    max="5"
                    value={floorSeconds}
                    onChange={(e) => setFloorSeconds(Number(e.target.value))}
                    className="w-24 min-h-[40px] px-2.5 py-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs tabular-nums"
                  />
                  <button
                    type="submit"
                    disabled={!isAuthorizedOwner}
                    className="min-h-[44px] px-4 py-2 rounded-xl bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-xs font-medium cursor-pointer disabled:opacity-50"
                  >
                    Scan Dead Air
                  </button>
                </div>
              </form>
              {deadAirResult && (
                <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-xs space-y-1.5">
                  <div className="font-semibold tabular-nums">
                    Cues Parsed: {deadAirResult.cuesParsed} · Removable: {deadAirResult.totalRemovableSec}s ({deadAirResult.cuts.length} cut suggestions)
                  </div>
                  {deadAirResult.cuts.map((c, idx) => (
                    <div key={idx} className="font-mono text-[11px] text-slate-600 dark:text-slate-300">
                      [{c.type}] {c.startSec}s–{c.endSec}s ({c.durationSec}s) · {c.detail}
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>

          {/* Candidate Repo Read-Only Security Inspector */}
          <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 space-y-4">
            <div className="space-y-1">
              <h3 className="font-display text-base font-semibold">Read-Only Candidate GitHub Skill Inspector</h3>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                Inspects public GitHub repositories via <code className="font-mono">api.github.com</code> before import. Enforces strict HTTPS GitHub SSRF allowlist and never executes repo scripts.
              </p>
            </div>
            <form onSubmit={handleInspectCandidate} className="flex flex-col sm:flex-row gap-3">
              <input
                type="url"
                value={candidateUrl}
                onChange={(e) => setCandidateUrl(e.target.value)}
                placeholder="https://github.com/owner/repo"
                className="flex-1 min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs font-mono"
              />
              <button
                type="submit"
                disabled={!isAuthorizedOwner || inspectingRepo}
                className="min-h-[44px] px-5 py-2 rounded-xl bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-xs font-medium cursor-pointer disabled:opacity-50 shrink-0"
              >
                {inspectingRepo ? 'Inspecting...' : 'Inspect Repository Read-Only'}
              </button>
            </form>
            {candidateResult && (
              <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-xs space-y-2">
                {candidateResult.ok && candidateResult.evaluation ? (
                  <>
                    <div className="font-semibold">
                      {candidateResult.evaluation.repoFullName} · License: {candidateResult.evaluation.license} · Verdict: {candidateResult.evaluation.compatibilityVerdict}
                    </div>
                    <p className="text-slate-600 dark:text-slate-300">{candidateResult.evaluation.summary}</p>
                    <div className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                      Files sampled ({candidateResult.evaluation.filesInspected.length}): {candidateResult.evaluation.filesInspected.slice(0, 12).join(', ')}
                    </div>
                    <ul className="list-disc pl-4 text-slate-600 dark:text-slate-300">
                      {candidateResult.evaluation.securityFindings.map((f) => (
                        <li key={f}>{f}</li>
                      ))}
                    </ul>
                  </>
                ) : (
                  <div className="text-red-700 dark:text-red-400">{candidateResult.error}</div>
                )}
              </div>
            )}
          </section>
        </div>
      )}

      {/* TAB 4: SKILL ORCHESTRATOR & SELF-UPGRADING PROPOSALS */}
      {activeTab === 'orchestrator' && (
        <div className="space-y-6">
          {/* Multi-Skill Pipeline Runner */}
          <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 space-y-4">
            <div className="space-y-1">
              <h2 className="font-display text-lg font-semibold flex items-center gap-2">
                <Play className="w-4 h-4" />
                <span>Skill Orchestrator (Fail-Safe Pipeline)</span>
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                Assigns modular skills sequentially with least-privilege verification. Any failed skill immediately halts the pipeline and NEVER marks the video completed; publishing always stops at Owner Approval.
              </p>
            </div>

            <div className="text-xs font-mono p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 overflow-x-auto whitespace-nowrap">
              {DEFAULT_PIPELINE_SKILLS.join('  ->  ')}
            </div>

            <form onSubmit={handleRunPipeline} className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div className="md:col-span-2 space-y-1">
                <label htmlFor="pipe-topic" className="block text-xs font-medium">
                  Weather Assignment Topic
                </label>
                <input
                  id="pipe-topic"
                  value={pipelineTopic}
                  onChange={(e) => setPipelineTopic(e.target.value)}
                  className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="pipe-fail" className="block text-xs font-medium">
                  Failure-Halt Test (Optional)
                </label>
                <select
                  id="pipe-fail"
                  value={simulateFailSkill}
                  onChange={(e) => setSimulateFailSkill(e.target.value)}
                  className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
                >
                  <option value="">Normal run (stop at Owner Approval)</option>
                  <option value="weather-fact-verification">Simulate fail at Fact Verification</option>
                  <option value="copyright-and-policy-checking">Simulate fail at Copyright Check</option>
                </select>
              </div>
              <div className="md:col-span-3">
                <button
                  type="submit"
                  disabled={!isAuthorizedOwner || runningPipeline}
                  className="min-h-[44px] px-5 py-2 rounded-xl bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-xs font-medium cursor-pointer disabled:opacity-50"
                >
                  {runningPipeline ? 'Running Skill Pipeline...' : 'Execute Multi-Skill Pipeline'}
                </button>
              </div>
            </form>

            {/* Pipeline Execution History */}
            <div className="space-y-3 pt-2">
              {skillPipelines.length === 0 ? (
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  {isAuthorizedOwner
                    ? 'No multi-skill pipelines executed yet in this session.'
                    : 'Sign in as the authorized owner to execute and inspect skill pipelines.'}
                </div>
              ) : (
                skillPipelines.map((exec) => (
                  <div
                    key={exec.id}
                    className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-2.5 text-xs"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="font-semibold">
                        {exec.pipelineName} · <span className="font-mono text-[11px]">{exec.id}</span>
                      </div>
                      <span
                        className={`font-semibold ${
                          exec.status === 'failed'
                            ? 'text-red-700 dark:text-red-400'
                            : exec.status === 'awaiting_approval'
                            ? 'text-amber-700 dark:text-amber-400'
                            : 'text-emerald-700 dark:text-emerald-400'
                        }`}
                      >
                        Status: {exec.status}
                      </span>
                    </div>
                    <div className="text-slate-600 dark:text-slate-400">{exec.topic}</div>
                    <div className="space-y-1.5">
                      {exec.steps.map((st, idx) => (
                        <div
                          key={`${st.skillId}-${idx}`}
                          className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-1"
                        >
                          <div className="space-y-0.5">
                            <div className="font-medium">
                              {idx + 1}. {st.skillName} ({st.status})
                            </div>
                            <div className="text-[11px] text-slate-600 dark:text-slate-400">
                              {st.errorMessage || st.outputSummary}
                            </div>
                          </div>
                          <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400 tabular-nums shrink-0">
                            {st.durationMs}ms · retries: {st.retries}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ))
              )}
            </div>
          </section>

          {/* Self-Upgrading Rules & Proposals */}
          <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 space-y-4">
            <div className="space-y-1">
              <h2 className="font-display text-lg font-semibold flex items-center gap-2">
                <Sparkles className="w-4 h-4" />
                <span>Self-Upgrading Proposals (Owner Approval Required)</span>
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                Discovers missing capabilities, outdated dependencies, and skill adapter upgrades on separate branches. Never auto-merges, disables security, or alters OAuth permissions without owner sign-off.
              </p>
            </div>

            {upgradeProposals.length === 0 ? (
              <div className="text-xs text-slate-500 dark:text-slate-400">
                {isAuthorizedOwner
                  ? 'No pending upgrade proposals.'
                  : 'Sign in as the authorized owner to review branch upgrade proposals.'}
              </div>
            ) : (
              <div className="space-y-3">
                {upgradeProposals.map((prop) => (
                  <div
                    key={prop.id}
                    className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-2.5 text-xs"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                      <div className="space-y-1">
                        <div className="font-semibold text-sm">{prop.title}</div>
                        <div className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                          Branch: {prop.targetBranch} · Category: {prop.category} · Branch Tests: {prop.testStatus}
                        </div>
                      </div>
                      <div className="text-xs font-semibold shrink-0">
                        {prop.approvalStatus === 'approved' && (
                          <span className="text-emerald-700 dark:text-emerald-400 flex items-center gap-1">
                            <ShieldCheck className="w-4 h-4" /> Approved for PR
                          </span>
                        )}
                        {prop.approvalStatus === 'rejected' && (
                          <span className="text-red-700 dark:text-red-400 flex items-center gap-1">
                            <XCircle className="w-4 h-4" /> Rejected
                          </span>
                        )}
                        {prop.approvalStatus === 'pending' && (
                          <span className="text-amber-700 dark:text-amber-400 flex items-center gap-1">
                            <ShieldAlert className="w-4 h-4" /> Pending Owner Approval
                          </span>
                        )}
                      </div>
                    </div>

                    <p className="text-slate-600 dark:text-slate-300">{prop.rationale}</p>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      Security Impact: {prop.securityImpact}
                    </div>

                    {prop.approvalStatus === 'pending' && (
                      <div className="flex flex-wrap gap-2 pt-1">
                        <button
                          type="button"
                          disabled={!isAuthorizedOwner}
                          onClick={() => void decideUpgrade(prop.id, 'approved')}
                          className="min-h-[40px] px-4 py-1.5 rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-xs font-medium cursor-pointer disabled:opacity-50"
                        >
                          Approve Feature Branch PR
                        </button>
                        <button
                          type="button"
                          disabled={!isAuthorizedOwner}
                          onClick={() => void decideUpgrade(prop.id, 'rejected')}
                          className="min-h-[40px] px-4 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium cursor-pointer disabled:opacity-50"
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
      )}
    </div>
  );
}
