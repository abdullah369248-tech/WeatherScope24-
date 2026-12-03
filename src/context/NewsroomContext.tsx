import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  AUTHORIZED_CHANNEL,
  BOOTSTRAPPED_OWNER_EMAIL,
  DEFAULT_VOICE_DIRECTION,
  type NavSectionId,
} from '../../shared/constants/channel.ts';
import type {
  AdaptedSkillRunResult,
  AdaptedYouTubeSkillSummary,
  GitHubStatusSummary,
  OrchestratorJob,
  PublicationApprovalRecord,
  SecurityAuditEntry,
  SkillImportEvaluation,
  SkillPackageDefinition,
  SkillPipelineExecution,
  SystemStatusResponse,
  ThemeMode,
  UILanguage,
  UpgradeProposalItem,
  VideoFormat,
  VideoProjectRecord,
  WeatherIntelligenceItem,
  WorkflowPath,
} from '../../shared/types/index.ts';
import {
  auth,
  db,
  handleFirestoreError,
  OperationType,
  signInOwnerWithGoogle,
  signOutOwner,
  testFirestoreConnection,
} from '../firebase.ts';

export interface PronunciationTerm {
  id: string;
  ownerUid: string;
  term: string;
  phonetic: string;
  region?: string;
}

export interface AgentCatalogItem {
  number: number;
  id: string;
  name: string;
  autonomy: 'autonomous' | 'approval_required';
  summary: string;
  phase: number;
  readiness: 'ready' | 'needs_credentials' | 'staged';
  readinessReason: string;
}

export interface SecretScanResult {
  clean: boolean;
  findings: string[];
  checkedFiles: number;
  githubConnected: boolean;
  repoFullName: string;
  branch: string;
  latestCommit: { sha: string; message: string; date: string } | null;
}

export interface TitleThumbLintResult {
  titleLength: number;
  mobileSafe: boolean;
  desktopSafe: boolean;
  withinHardLimit: boolean;
  overlapRatio: number;
  hypeWordsFound: string[];
  warnings: string[];
  passed: boolean;
  adapterSource: string;
}

export interface DeadAirScanResult {
  cuesParsed: number;
  cuts: Array<{
    type: 'DEAD_AIR' | 'FILLER' | 'REPEAT_START';
    startSec: number;
    endSec: number;
    durationSec: number;
    detail: string;
  }>;
  totalRemovableSec: number;
  adapterSource: string;
}

interface NewsroomContextValue {
  activeSection: NavSectionId;
  setActiveSection: (id: NavSectionId) => void;
  uiLanguage: UILanguage;
  setUiLanguage: (lang: UILanguage) => Promise<void>;
  themeMode: ThemeMode;
  setThemeMode: (mode: ThemeMode) => Promise<void>;
  authReady: boolean;
  user: User | null;
  isAuthorizedOwner: boolean;
  authError: string | null;
  firestoreOnline: boolean;
  firestoreStatusMessage: string;
  systemStatus: SystemStatusResponse | null;
  agents: AgentCatalogItem[];
  weatherFeed: {
    items: WeatherIntelligenceItem[];
    sourceStatus: 'live' | 'unavailable' | 'loading';
    errorMessage?: string;
    retrievedAt?: string;
  };
  projects: VideoProjectRecord[];
  approvals: PublicationApprovalRecord[];
  pronunciations: PronunciationTerm[];
  jobs: OrchestratorJob[];
  auditEvents: SecurityAuditEntry[];
  githubStatus: GitHubStatusSummary | null;
  skills: SkillPackageDefinition[];
  importEvaluation: SkillImportEvaluation | null;
  skillPipelines: SkillPipelineExecution[];
  upgradeProposals: UpgradeProposalItem[];
  adaptedYouTubeSkills: AdaptedYouTubeSkillSummary[];
  actionMessage: { type: 'success' | 'error'; text: string } | null;
  clearActionMessage: () => void;
  signIn: () => Promise<void>;
  signOut: () => Promise<void>;
  refreshSystemData: () => Promise<void>;
  refreshWeatherFeed: () => Promise<void>;
  refreshSkillsAndGitHub: () => Promise<void>;
  createProject: (input: {
    title: string;
    format: VideoFormat;
    workflowPath: WorkflowPath;
    topic: string;
    aiDisclosureRequired?: boolean;
  }) => Promise<string | null>;
  requestApproval: (input: {
    projectId: string;
    title: string;
    privacyStatus: 'private' | 'unlisted' | 'public' | 'scheduled';
    aiDisclosure: boolean;
    scheduledAt?: string;
  }) => Promise<void>;
  decideApproval: (approvalId: string, decision: 'approved' | 'rejected') => Promise<void>;
  addPronunciation: (term: string, phonetic: string, region: string) => Promise<void>;
  deletePronunciation: (termId: string) => Promise<void>;
  dispatchAgentTask: (input: {
    agentId: string;
    jobType: string;
    topic: string;
    format: VideoFormat;
  }) => Promise<void>;
  retryJob: (jobId: string) => Promise<void>;
  verifyChannelLock: (channelId: string) => Promise<{ allowed: boolean; message: string }>;
  validateUploadMetadata: (input: {
    fileName: string;
    mimeType: string;
    sizeBytes: number;
    durationSec?: number;
    format: VideoFormat;
  }) => Promise<{ valid: boolean; lowMemAndroidWarning: string | null; recommendedPreset?: string; error?: string }>;
  connectGitHubOAuth: (scopeMode: 'read_only' | 'read_write') => Promise<void>;
  disconnectGitHub: () => Promise<void>;
  verifyGitHubBackup: () => Promise<SecretScanResult | null>;
  inspectCandidateRepo: (repoUrl: string) => Promise<{ ok: boolean; evaluation?: SkillImportEvaluation; error?: string }>;
  reviewSkillDecision: (skillId: string, decision: 'approved' | 'rejected') => Promise<void>;
  toggleSkill: (skillId: string, enabled: boolean) => Promise<void>;
  testSkill: (skillId: string) => Promise<string | null>;
  runSkillPipelineFlow: (input: {
    pipelineName: string;
    topic: string;
    skillIds: string[];
    simulateFailureAtSkillId?: string;
  }) => Promise<SkillPipelineExecution | null>;
  runTitleThumbLint: (title: string, thumbnailText: string) => Promise<TitleThumbLintResult | null>;
  runDeadAirScan: (transcriptText: string, floorSeconds: number) => Promise<DeadAirScanResult | null>;
  decideUpgrade: (proposalId: string, decision: 'approved' | 'rejected') => Promise<void>;
  runAdaptedSkill: (input: {
    skillId: AdaptedYouTubeSkillSummary['id'];
    region: string;
    topic?: string;
    title?: string;
    thumbnailText?: string;
    transcriptText?: string;
    commentsText?: string;
    ownerApproved?: boolean;
  }) => Promise<AdaptedSkillRunResult | null>;
  testAdaptedSkill: (skillId: string) => Promise<{ passed: boolean; detail: string } | null>;
  exportWorkspaceBackup: () => void;
}

const NewsroomContext = createContext<NewsroomContextValue | null>(null);

export function useNewsroom() {
  const ctx = useContext(NewsroomContext);
  if (!ctx) throw new Error('useNewsroom must be used inside NewsroomProvider');
  return ctx;
}

function makeDocId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 10);
  return `${prefix}_${Date.now()}_${rand}`.replace(/[^a-zA-Z0-9_-]/g, '');
}

export function NewsroomProvider({ children }: { children: React.ReactNode }) {
  const [activeSection, setActiveSection] = useState<NavSectionId>('dashboard');
  const [uiLanguage, setUiLanguageState] = useState<UILanguage>('en');
  const [themeMode, setThemeModeState] = useState<ThemeMode>('light');

  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [idToken, setIdToken] = useState<string | null>(null);
  const [isAuthorizedOwner, setIsAuthorizedOwner] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [firestoreOnline, setFirestoreOnline] = useState(true);
  const [firestoreStatusMessage, setFirestoreStatusMessage] = useState('Checking Firestore connectivity...');

  const [systemStatus, setSystemStatus] = useState<SystemStatusResponse | null>(null);
  const [agents, setAgents] = useState<AgentCatalogItem[]>([]);
  const [weatherFeed, setWeatherFeed] = useState<NewsroomContextValue['weatherFeed']>({
    items: [],
    sourceStatus: 'loading',
  });

  const [projects, setProjects] = useState<VideoProjectRecord[]>([]);
  const [approvals, setApprovals] = useState<PublicationApprovalRecord[]>([]);
  const [pronunciations, setPronunciations] = useState<PronunciationTerm[]>([]);
  const [jobs, setJobs] = useState<OrchestratorJob[]>([]);
  const [auditEvents, setAuditEvents] = useState<SecurityAuditEntry[]>([]);
  const [githubStatus, setGithubStatus] = useState<GitHubStatusSummary | null>(null);
  const [skills, setSkills] = useState<SkillPackageDefinition[]>([]);
  const [importEvaluation, setImportEvaluation] = useState<SkillImportEvaluation | null>(null);
  const [skillPipelines, setSkillPipelines] = useState<SkillPipelineExecution[]>([]);
  const [upgradeProposals, setUpgradeProposals] = useState<UpgradeProposalItem[]>([]);
  const [adaptedYouTubeSkills, setAdaptedYouTubeSkills] = useState<AdaptedYouTubeSkillSummary[]>([]);
  const [actionMessage, setActionMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const clearActionMessage = useCallback(() => setActionMessage(null), []);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', themeMode === 'dark');
  }, [themeMode]);

  const refreshSystemData = useCallback(async () => {
    try {
      const [statusRes, agentsRes] = await Promise.all([
        fetch('/api/system/status'),
        fetch('/api/agents'),
      ]);
      if (statusRes.ok) {
        setSystemStatus((await statusRes.json()) as SystemStatusResponse);
      }
      if (agentsRes.ok) {
        const data = (await agentsRes.json()) as { agents: AgentCatalogItem[] };
        setAgents(data.agents || []);
      }
    } catch {
      // keep existing status
    }
  }, []);

  const refreshWeatherFeed = useCallback(async () => {
    setWeatherFeed((prev) => ({ ...prev, sourceStatus: 'loading' }));
    try {
      const res = await fetch('/api/weather/briefing');
      if (!res.ok) {
        setWeatherFeed({
          items: [],
          sourceStatus: 'unavailable',
          errorMessage: `Weather endpoint returned HTTP ${res.status}.`,
        });
        return;
      }
      const data = (await res.json()) as {
        items: WeatherIntelligenceItem[];
        sourceStatus: 'live' | 'unavailable';
        errorMessage?: string;
        retrievedAt?: string;
      };
      setWeatherFeed(data);
    } catch (err) {
      setWeatherFeed({
        items: [],
        sourceStatus: 'unavailable',
        errorMessage: err instanceof Error ? err.message : 'Unable to reach weather feed.',
      });
    }
  }, []);

  const refreshSkillsAndGitHub = useCallback(async () => {
    try {
      const [ghRes, skillsRes, evalRes, yt11Res] = await Promise.all([
        fetch('/api/github/status'),
        fetch('/api/skills'),
        fetch('/api/skills/import-evaluation'),
        fetch('/api/skills/youtube11'),
      ]);
      if (ghRes.ok) {
        setGithubStatus((await ghRes.json()) as GitHubStatusSummary);
      }
      if (skillsRes.ok) {
        const data = (await skillsRes.json()) as { skills: SkillPackageDefinition[] };
        setSkills(data.skills || []);
      }
      if (evalRes.ok) {
        const data = (await evalRes.json()) as { evaluation: SkillImportEvaluation };
        setImportEvaluation(data.evaluation || null);
      }
      if (yt11Res.ok) {
        const data = (await yt11Res.json()) as { skills: AdaptedYouTubeSkillSummary[] };
        setAdaptedYouTubeSkills(data.skills || []);
      }
    } catch {
      // handled gracefully
    }
  }, []);

  const fetchProtectedServerState = useCallback(async (token: string) => {
    try {
      const headers = { Authorization: `Bearer ${token}` };
      const [jobsRes, auditRes, pipeRes, upgRes] = await Promise.all([
        fetch('/api/orchestrator/jobs', { headers }),
        fetch('/api/security/audit', { headers }),
        fetch('/api/skills/pipelines', { headers }),
        fetch('/api/upgrades/proposals', { headers }),
      ]);
      if (jobsRes.ok) {
        const data = (await jobsRes.json()) as { jobs: OrchestratorJob[] };
        setJobs(data.jobs || []);
      }
      if (auditRes.ok) {
        const data = (await auditRes.json()) as { events: SecurityAuditEntry[] };
        setAuditEvents(data.events || []);
      }
      if (pipeRes.ok) {
        const data = (await pipeRes.json()) as { executions: SkillPipelineExecution[] };
        setSkillPipelines(data.executions || []);
      }
      if (upgRes.ok) {
        const data = (await upgRes.json()) as { proposals: UpgradeProposalItem[] };
        setUpgradeProposals(data.proposals || []);
      }
    } catch {
      // handled gracefully
    }
  }, []);

  useEffect(() => {
    void testFirestoreConnection().then((res) => {
      setFirestoreOnline(res.online);
      setFirestoreStatusMessage(res.message);
    });
    void refreshSystemData();
    void refreshWeatherFeed();
    void refreshSkillsAndGitHub();
  }, [refreshSystemData, refreshWeatherFeed, refreshSkillsAndGitHub]);

  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      const trusted =
        event.origin === window.location.origin ||
        event.origin.endsWith('.run.app') ||
        event.origin.startsWith('http://localhost') ||
        event.origin.startsWith('http://127.0.0.1');
      if (!trusted || !event.data || typeof event.data !== 'object') return;
      const msgType = (event.data as { type?: string }).type;
      if (msgType === 'GITHUB_OAUTH_SUCCESS') {
        void refreshSkillsAndGitHub();
        setActionMessage({
          type: 'success',
          text: 'GitHub OAuth verified via api.github.com.',
        });
      } else if (msgType === 'GITHUB_OAUTH_ERROR') {
        void refreshSkillsAndGitHub();
        setActionMessage({
          type: 'error',
          text: 'GitHub OAuth connection did not complete.',
        });
      }
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [refreshSkillsAndGitHub]);

  const bootstrapOwnerWorkspace = useCallback(async (fbUser: User) => {
    const adminRef = doc(db, 'admins', fbUser.uid);
    try {
      const adminSnap = await getDoc(adminRef);
      if (!adminSnap.exists()) {
        await setDoc(adminRef, {
          uid: fbUser.uid,
          email: fbUser.email || BOOTSTRAPPED_OWNER_EMAIL,
          displayName: fbUser.displayName || 'WeatherScope 24 Owner',
          role: 'owner',
          createdAt: serverTimestamp(),
        });
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `admins/${fbUser.uid}`);
    }

    const channelRef = doc(db, 'authorized_channels', AUTHORIZED_CHANNEL.channelId);
    try {
      const channelSnap = await getDoc(channelRef);
      if (!channelSnap.exists()) {
        await setDoc(channelRef, {
          ownerUid: fbUser.uid,
          channelId: AUTHORIZED_CHANNEL.channelId,
          channelTitle: AUTHORIZED_CHANNEL.channelTitle,
          channelHandle: AUTHORIZED_CHANNEL.channelHandle,
          primaryMarket: AUTHORIZED_CHANNEL.primaryMarket,
          publishingLanguage: AUTHORIZED_CHANNEL.publishingLanguage,
          ownerTimezone: AUTHORIZED_CHANNEL.ownerTimezone,
          oauthConnected: false,
          createdAt: serverTimestamp(),
        });
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `authorized_channels/${AUTHORIZED_CHANNEL.channelId}`);
    }

    const settingsRef = doc(db, 'channel_settings', 'default');
    try {
      const settingsSnap = await getDoc(settingsRef);
      if (!settingsSnap.exists()) {
        await setDoc(settingsRef, {
          ownerUid: fbUser.uid,
          channelId: AUTHORIZED_CHANNEL.channelId,
          uiLanguage: 'en',
          themeMode: 'light',
          timezone: AUTHORIZED_CHANNEL.ownerTimezone,
          shortsDailyTarget: AUTHORIZED_CHANNEL.shortsDailyTarget,
          longFormWeeklyTarget: AUTHORIZED_CHANNEL.longFormWeeklyTarget,
          activeVoiceProfileId: 'default_presenter',
          autoPublishAllowed: false,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } else {
        const data = settingsSnap.data() as { uiLanguage?: UILanguage; themeMode?: ThemeMode };
        if (data.uiLanguage) setUiLanguageState(data.uiLanguage);
        if (data.themeMode) setThemeModeState(data.themeMode);
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'channel_settings/default');
    }

    const voiceRef = doc(db, 'voice_profiles', 'default_presenter');
    try {
      const voiceSnap = await getDoc(voiceRef);
      if (!voiceSnap.exists()) {
        await setDoc(voiceRef, {
          ownerUid: fbUser.uid,
          name: 'WeatherScope 24 Lead Presenter',
          voiceId: 'Charon',
          directionPrompt: DEFAULT_VOICE_DIRECTION,
          speakingRate: 1.0,
          isDefault: true,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'voice_profiles/default_presenter');
    }
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (fbUser) => {
      if (!fbUser) {
        setUser(null);
        setIdToken(null);
        setIsAuthorizedOwner(false);
        setProjects([]);
        setApprovals([]);
        setPronunciations([]);
        setJobs([]);
        setAuditEvents([]);
        setSkillPipelines([]);
        setUpgradeProposals([]);
        setAuthReady(true);
        return;
      }

      if (!fbUser.emailVerified || fbUser.email !== BOOTSTRAPPED_OWNER_EMAIL) {
        setAuthError(
          `Access denied for ${fbUser.email || 'unknown account'}. Only the authorized WeatherScope 24 owner (${BOOTSTRAPPED_OWNER_EMAIL}) may access this workspace.`
        );
        await signOutOwner();
        setAuthReady(true);
        return;
      }

      setAuthError(null);
      setUser(fbUser);
      setIsAuthorizedOwner(true);
      const token = await fbUser.getIdToken();
      setIdToken(token);
      setAuthReady(true);

      await bootstrapOwnerWorkspace(fbUser);
      await fetchProtectedServerState(token);
    });

    return () => unsub();
  }, [bootstrapOwnerWorkspace, fetchProtectedServerState]);

  useEffect(() => {
    if (!authReady || !isAuthorizedOwner || !user) return;

    const projQ = query(
      collection(db, 'video_projects'),
      where('ownerUid', '==', user.uid),
      limit(30)
    );
    const unsubProj = onSnapshot(
      projQ,
      (snap) => {
        const list = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<VideoProjectRecord, 'id'>) }));
        setProjects(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'video_projects')
    );

    const apprQ = query(
      collection(db, 'publication_approvals'),
      where('ownerUid', '==', user.uid),
      limit(30)
    );
    const unsubAppr = onSnapshot(
      apprQ,
      (snap) => {
        const list = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<PublicationApprovalRecord, 'id'>),
        }));
        setApprovals(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'publication_approvals')
    );

    const pronQ = query(
      collection(db, 'pronunciation_dictionary'),
      where('ownerUid', '==', user.uid),
      limit(50)
    );
    const unsubPron = onSnapshot(
      pronQ,
      (snap) => {
        const list = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<PronunciationTerm, 'id'>),
        }));
        setPronunciations(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'pronunciation_dictionary')
    );

    return () => {
      unsubProj();
      unsubAppr();
      unsubPron();
    };
  }, [authReady, isAuthorizedOwner, user]);

  const signIn = useCallback(async () => {
    setAuthError(null);
    try {
      await signInOwnerWithGoogle();
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Google sign-in failed.');
    }
  }, []);

  const signOut = useCallback(async () => {
    await signOutOwner();
    setActionMessage({ type: 'success', text: 'Signed out cleanly.' });
  }, []);

  const setUiLanguage = useCallback(
    async (lang: UILanguage) => {
      setUiLanguageState(lang);
      if (user && isAuthorizedOwner) {
        try {
          await updateDoc(doc(db, 'channel_settings', 'default'), {
            uiLanguage: lang,
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, 'channel_settings/default');
        }
      }
    },
    [user, isAuthorizedOwner]
  );

  const setThemeMode = useCallback(
    async (mode: ThemeMode) => {
      setThemeModeState(mode);
      if (user && isAuthorizedOwner) {
        try {
          await updateDoc(doc(db, 'channel_settings', 'default'), {
            themeMode: mode,
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, 'channel_settings/default');
        }
      }
    },
    [user, isAuthorizedOwner]
  );

  const createProject = useCallback(
    async (input: {
      title: string;
      format: VideoFormat;
      workflowPath: WorkflowPath;
      topic: string;
      aiDisclosureRequired?: boolean;
    }): Promise<string | null> => {
      if (!user || !isAuthorizedOwner) {
        setActionMessage({ type: 'error', text: 'Sign in as the authorized owner to create projects.' });
        return null;
      }
      const id = makeDocId('proj');
      const trimmedTitle = input.title.trim().slice(0, 160);
      const trimmedTopic = input.topic.trim().slice(0, 240);
      if (!trimmedTitle) {
        setActionMessage({ type: 'error', text: 'Project title is required.' });
        return null;
      }
      try {
        await setDoc(doc(db, 'video_projects', id), {
          ownerUid: user.uid,
          channelId: AUTHORIZED_CHANNEL.channelId,
          title: trimmedTitle,
          format: input.format,
          workflowPath: input.workflowPath,
          status: 'draft',
          topic: trimmedTopic,
          aiDisclosureRequired: Boolean(input.aiDisclosureRequired),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        setActionMessage({ type: 'success', text: `Created project "${trimmedTitle}" in Firestore.` });
        return id;
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `video_projects/${id}`);
      }
    },
    [user, isAuthorizedOwner]
  );

  const requestApproval = useCallback(
    async (input: {
      projectId: string;
      title: string;
      privacyStatus: 'private' | 'unlisted' | 'public' | 'scheduled';
      aiDisclosure: boolean;
      scheduledAt?: string;
    }) => {
      if (!user || !isAuthorizedOwner) {
        setActionMessage({ type: 'error', text: 'Owner authentication required.' });
        return;
      }
      const id = makeDocId('appr');
      const versionHash = `v_${Date.now().toString(16)}_${input.projectId.slice(-6)}`;
      try {
        await setDoc(doc(db, 'publication_approvals', id), {
          ownerUid: user.uid,
          channelId: AUTHORIZED_CHANNEL.channelId,
          projectId: input.projectId,
          versionHash,
          title: input.title.trim().slice(0, 100),
          privacyStatus: input.privacyStatus,
          aiDisclosure: input.aiDisclosure,
          ...(input.scheduledAt ? { scheduledAt: input.scheduledAt } : {}),
          status: 'pending',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        setActionMessage({
          type: 'success',
          text: `Approval request bound to channel ${AUTHORIZED_CHANNEL.channelId} and version ${versionHash}.`,
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `publication_approvals/${id}`);
      }
    },
    [user, isAuthorizedOwner]
  );

  const decideApproval = useCallback(
    async (approvalId: string, decision: 'approved' | 'rejected') => {
      if (!user || !isAuthorizedOwner) return;
      try {
        await updateDoc(doc(db, 'publication_approvals', approvalId), {
          status: decision,
          approvedByEmail: user.email || BOOTSTRAPPED_OWNER_EMAIL,
          updatedAt: serverTimestamp(),
        });
        setActionMessage({
          type: 'success',
          text:
            decision === 'approved'
              ? 'Publication approval recorded. Note: YouTube upload activates once OAuth 2.0 is connected in Phase 7.'
              : 'Publication request rejected.',
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `publication_approvals/${approvalId}`);
      }
    },
    [user, isAuthorizedOwner]
  );

  const addPronunciation = useCallback(
    async (term: string, phonetic: string, region: string) => {
      if (!user || !isAuthorizedOwner) {
        setActionMessage({ type: 'error', text: 'Owner sign-in required to save pronunciation entries.' });
        return;
      }
      const id = makeDocId('pron');
      try {
        await setDoc(doc(db, 'pronunciation_dictionary', id), {
          ownerUid: user.uid,
          term: term.trim().slice(0, 80),
          phonetic: phonetic.trim().slice(0, 120),
          region: region.trim().slice(0, 80),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        setActionMessage({ type: 'success', text: `Saved pronunciation rule for "${term.trim()}".` });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `pronunciation_dictionary/${id}`);
      }
    },
    [user, isAuthorizedOwner]
  );

  const deletePronunciation = useCallback(
    async (termId: string) => {
      if (!user || !isAuthorizedOwner) return;
      try {
        await deleteDoc(doc(db, 'pronunciation_dictionary', termId));
        setActionMessage({ type: 'success', text: 'Removed pronunciation entry.' });
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `pronunciation_dictionary/${termId}`);
      }
    },
    [user, isAuthorizedOwner]
  );

  const getFreshBearer = useCallback(async (): Promise<string | null> => {
    if (!user) return idToken;
    const fresh = await user.getIdToken();
    setIdToken(fresh);
    return fresh;
  }, [user, idToken]);

  const dispatchAgentTask = useCallback(
    async (input: { agentId: string; jobType: string; topic: string; format: VideoFormat }) => {
      const token = await getFreshBearer();
      if (!token) {
        setActionMessage({ type: 'error', text: 'Owner Google sign-in is required to dispatch orchestrator jobs.' });
        return;
      }
      try {
        const res = await fetch('/api/orchestrator/dispatch', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            channelId: AUTHORIZED_CHANNEL.channelId,
            ...input,
          }),
        });
        const data = (await res.json()) as { job?: OrchestratorJob; deduplicated?: boolean; error?: string };
        if (!res.ok) {
          setActionMessage({ type: 'error', text: data.error || 'Orchestrator dispatch failed.' });
          return;
        }
        await fetchProtectedServerState(token);
        await refreshSystemData();
        setActionMessage({
          type: 'success',
          text: data.deduplicated
            ? `Returned existing job ${data.job?.id} (duplicate task prevented).`
            : `Job ${data.job?.id}: ${data.job?.summary}`,
        });
      } catch (err) {
        setActionMessage({ type: 'error', text: err instanceof Error ? err.message : 'Network error.' });
      }
    },
    [getFreshBearer, fetchProtectedServerState, refreshSystemData]
  );

  const retryJob = useCallback(
    async (jobId: string) => {
      const token = await getFreshBearer();
      if (!token) return;
      const res = await fetch(`/api/orchestrator/jobs/${jobId}/retry`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = (await res.json()) as { job?: OrchestratorJob; error?: string };
      if (!res.ok) {
        setActionMessage({ type: 'error', text: data.error || 'Retry failed.' });
        return;
      }
      await fetchProtectedServerState(token);
      setActionMessage({ type: 'success', text: `Retried job ${jobId}: ${data.job?.summary}` });
    },
    [getFreshBearer, fetchProtectedServerState]
  );

  const verifyChannelLock = useCallback(
    async (channelId: string): Promise<{ allowed: boolean; message: string }> => {
      const token = await getFreshBearer();
      if (!token) {
        return { allowed: false, message: 'Sign in as owner first to run server-side channel verification.' };
      }
      const res = await fetch('/api/channel/verify', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ channelId, action: 'owner_lock_test' }),
      });
      const data = (await res.json()) as { allowed?: boolean; error?: string; verifiedAt?: string };
      await fetchProtectedServerState(token);
      if (!res.ok || !data.allowed) {
        return { allowed: false, message: data.error || 'Channel rejected by One-Channel Lock.' };
      }
      return {
        allowed: true,
        message: `Verified authorized channel ${AUTHORIZED_CHANNEL.channelId} (${AUTHORIZED_CHANNEL.channelHandle}) at ${data.verifiedAt}.`,
      };
    },
    [getFreshBearer, fetchProtectedServerState]
  );

  const validateUploadMetadata = useCallback(
    async (input: {
      fileName: string;
      mimeType: string;
      sizeBytes: number;
      durationSec?: number;
      format: VideoFormat;
    }) => {
      const token = await getFreshBearer();
      if (!token) {
        return {
          valid: false,
          lowMemAndroidWarning: null,
          error: 'Sign in as owner first to validate uploads.',
        };
      }
      const res = await fetch('/api/projects/validate-upload', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          channelId: AUTHORIZED_CHANNEL.channelId,
          ...input,
        }),
      });
      const data = (await res.json()) as {
        valid?: boolean;
        lowMemAndroidWarning?: string | null;
        recommendedPreset?: string;
        error?: string;
      };
      if (!res.ok) {
        return { valid: false, lowMemAndroidWarning: null, error: data.error || 'Validation failed.' };
      }
      return {
        valid: Boolean(data.valid),
        lowMemAndroidWarning: data.lowMemAndroidWarning ?? null,
        recommendedPreset: data.recommendedPreset,
      };
    },
    [getFreshBearer]
  );

  const syncSkillToFirestore = useCallback(
    async (skill: SkillPackageDefinition) => {
      if (!user || !isAuthorizedOwner) return;
      const ref = doc(db, 'skill_registry', skill.id);
      try {
        const snap = await getDoc(ref);
        if (snap.exists()) {
          await updateDoc(ref, {
            installStatus: skill.installStatus,
            reviewStatus: skill.reviewStatus,
            testStatus: skill.testStatus,
            enabled: skill.enabled,
            version: skill.version,
            updatedAt: serverTimestamp(),
          });
        } else {
          await setDoc(ref, {
            ownerUid: user.uid,
            skillId: skill.id,
            version: skill.version,
            installStatus: skill.installStatus,
            reviewStatus: skill.reviewStatus,
            testStatus: skill.testStatus,
            enabled: skill.enabled,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `skill_registry/${skill.id}`);
      }
    },
    [user, isAuthorizedOwner]
  );

  const connectGitHubOAuth = useCallback(
    async (scopeMode: 'read_only' | 'read_write') => {
      const token = await getFreshBearer();
      if (!token) {
        setActionMessage({ type: 'error', text: 'Owner sign-in is required before starting GitHub OAuth.' });
        return;
      }
      try {
        const res = await fetch(`/api/github/oauth/url?scope=${encodeURIComponent(scopeMode)}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        const data = (await res.json()) as { url?: string; error?: string };
        if (!res.ok || !data.url) {
          setActionMessage({ type: 'error', text: data.error || 'Unable to generate GitHub OAuth URL.' });
          return;
        }
        window.open(data.url, 'github_oauth', 'width=620,height=720');
      } catch (err) {
        setActionMessage({ type: 'error', text: err instanceof Error ? err.message : 'GitHub OAuth initiation failed.' });
      }
    },
    [getFreshBearer]
  );

  const disconnectGitHub = useCallback(async () => {
    const token = await getFreshBearer();
    if (!token) return;
    const res = await fetch('/api/github/disconnect', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) {
      await refreshSkillsAndGitHub();
      await fetchProtectedServerState(token);
      setActionMessage({ type: 'success', text: 'Disconnected server-side GitHub OAuth session.' });
    }
  }, [getFreshBearer, refreshSkillsAndGitHub, fetchProtectedServerState]);

  const verifyGitHubBackup = useCallback(async (): Promise<SecretScanResult | null> => {
    const token = await getFreshBearer();
    if (!token) {
      setActionMessage({ type: 'error', text: 'Owner sign-in is required to verify repository backups.' });
      return null;
    }
    const res = await fetch('/api/github/backup/verify', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) {
      setActionMessage({ type: 'error', text: 'Backup verification failed.' });
      return null;
    }
    const data = (await res.json()) as {
      scan: { clean: boolean; findings: string[]; checkedFiles: number };
      githubConnected: boolean;
      repoFullName: string;
      branch: string;
      latestCommit: { sha: string; message: string; date: string } | null;
    };
    const result: SecretScanResult = {
      ...data.scan,
      githubConnected: data.githubConnected,
      repoFullName: data.repoFullName,
      branch: data.branch,
      latestCommit: data.latestCommit,
    };

    if (user && isAuthorizedOwner) {
      const backupId = makeDocId('ghbak');
      try {
        await setDoc(doc(db, 'github_backups', backupId), {
          ownerUid: user.uid,
          repoFullName: result.repoFullName.slice(0, 160),
          branch: result.branch.slice(0, 80),
          ...(result.latestCommit?.sha ? { commitSha: result.latestCommit.sha.slice(0, 64) } : {}),
          status: result.clean ? (result.githubConnected ? 'verified' : 'local_snapshot') : 'failed',
          notes: `Checked ${result.checkedFiles} files. ${result.clean ? 'Zero secret leaks detected.' : result.findings.join('; ')}`.slice(0, 600),
          createdAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `github_backups/${backupId}`);
      }
    }

    await refreshSkillsAndGitHub();
    await fetchProtectedServerState(token);
    setActionMessage({
      type: result.clean ? 'success' : 'error',
      text: result.clean
        ? `Secret scan clean across ${result.checkedFiles} files on branch ${result.branch}.`
        : `Secret scan flagged ${result.findings.length} item(s).`,
    });
    return result;
  }, [getFreshBearer, user, isAuthorizedOwner, refreshSkillsAndGitHub, fetchProtectedServerState]);

  const inspectCandidateRepo = useCallback(
    async (repoUrl: string) => {
      const token = await getFreshBearer();
      if (!token) {
        return { ok: false, error: 'Owner sign-in is required to inspect candidate repositories.' };
      }
      const res = await fetch('/api/github/inspect-repo', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ repoUrl }),
      });
      const data = (await res.json()) as { ok: boolean; evaluation?: SkillImportEvaluation; error?: string };
      await fetchProtectedServerState(token);
      return data;
    },
    [getFreshBearer, fetchProtectedServerState]
  );

  const reviewSkillDecision = useCallback(
    async (skillId: string, decision: 'approved' | 'rejected') => {
      const token = await getFreshBearer();
      if (!token) {
        setActionMessage({ type: 'error', text: 'Owner sign-in is required to review skills.' });
        return;
      }
      const res = await fetch('/api/skills/review', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ skillId, decision }),
      });
      const data = (await res.json()) as { ok?: boolean; skill?: SkillPackageDefinition; error?: string };
      if (!res.ok || !data.skill) {
        setActionMessage({ type: 'error', text: data.error || 'Skill review update failed.' });
        return;
      }
      await syncSkillToFirestore(data.skill);
      await refreshSkillsAndGitHub();
      await fetchProtectedServerState(token);
      setActionMessage({
        type: 'success',
        text: `Skill "${data.skill.name}" marked ${decision}.`,
      });
    },
    [getFreshBearer, syncSkillToFirestore, refreshSkillsAndGitHub, fetchProtectedServerState]
  );

  const toggleSkill = useCallback(
    async (skillId: string, enabled: boolean) => {
      const token = await getFreshBearer();
      if (!token) {
        setActionMessage({ type: 'error', text: 'Owner sign-in is required to toggle skills.' });
        return;
      }
      const res = await fetch('/api/skills/toggle', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ skillId, enabled }),
      });
      const data = (await res.json()) as { ok?: boolean; skill?: SkillPackageDefinition; error?: string };
      if (!res.ok || !data.skill) {
        setActionMessage({ type: 'error', text: data.error || 'Skill toggle blocked.' });
        return;
      }
      await syncSkillToFirestore(data.skill);
      await refreshSkillsAndGitHub();
      await fetchProtectedServerState(token);
      setActionMessage({
        type: 'success',
        text: `Skill "${data.skill.name}" is now ${enabled ? 'enabled' : 'disabled'}.`,
      });
    },
    [getFreshBearer, syncSkillToFirestore, refreshSkillsAndGitHub, fetchProtectedServerState]
  );

  const testSkill = useCallback(
    async (skillId: string): Promise<string | null> => {
      const token = await getFreshBearer();
      if (!token) {
        setActionMessage({ type: 'error', text: 'Owner sign-in is required to test skills.' });
        return null;
      }
      const res = await fetch(`/api/skills/${encodeURIComponent(skillId)}/test`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = (await res.json()) as {
        ok?: boolean;
        skill?: SkillPackageDefinition;
        testSummary?: string;
        error?: string;
      };
      if (!res.ok || !data.skill) {
        setActionMessage({ type: 'error', text: data.error || 'Skill self-test failed.' });
        return null;
      }
      await syncSkillToFirestore(data.skill);
      await refreshSkillsAndGitHub();
      const summary = data.testSummary || `Self-test ${data.ok ? 'passed' : 'failed'}.`;
      setActionMessage({ type: data.ok ? 'success' : 'error', text: summary });
      return summary;
    },
    [getFreshBearer, syncSkillToFirestore, refreshSkillsAndGitHub]
  );

  const runSkillPipelineFlow = useCallback(
    async (input: {
      pipelineName: string;
      topic: string;
      skillIds: string[];
      simulateFailureAtSkillId?: string;
    }): Promise<SkillPipelineExecution | null> => {
      const token = await getFreshBearer();
      if (!token) {
        setActionMessage({ type: 'error', text: 'Owner sign-in is required to run skill pipelines.' });
        return null;
      }
      const res = await fetch('/api/skills/pipeline/run', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          channelId: AUTHORIZED_CHANNEL.channelId,
          ...input,
        }),
      });
      const data = (await res.json()) as { ok?: boolean; execution?: SkillPipelineExecution; error?: string };
      if (!res.ok || !data.execution) {
        setActionMessage({ type: 'error', text: data.error || 'Skill pipeline run failed.' });
        return null;
      }
      if (user && isAuthorizedOwner) {
        const execId = data.execution.id.replace(/[^a-zA-Z0-9_-]/g, '');
        try {
          await setDoc(doc(db, 'skill_executions', execId), {
            ownerUid: user.uid,
            channelId: AUTHORIZED_CHANNEL.channelId,
            pipelineName: data.execution.pipelineName.slice(0, 120),
            status: data.execution.status,
            summary: (data.execution.logs[data.execution.logs.length - 1] || data.execution.topic).slice(0, 2000),
            createdAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, `skill_executions/${execId}`);
        }
      }
      await fetchProtectedServerState(token);
      setActionMessage({
        type: data.execution.status === 'failed' ? 'error' : 'success',
        text: `Pipeline "${data.execution.pipelineName}" ended in state: ${data.execution.status}.`,
      });
      return data.execution;
    },
    [getFreshBearer, user, isAuthorizedOwner, fetchProtectedServerState]
  );

  const runTitleThumbLint = useCallback(
    async (title: string, thumbnailText: string): Promise<TitleThumbLintResult | null> => {
      const token = await getFreshBearer();
      if (!token) {
        setActionMessage({ type: 'error', text: 'Owner sign-in is required to run skill adapters.' });
        return null;
      }
      const res = await fetch('/api/skills/adapter/title-lint', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ title, thumbnailText }),
      });
      if (!res.ok) return null;
      return (await res.json()) as TitleThumbLintResult;
    },
    [getFreshBearer]
  );

  const runDeadAirScan = useCallback(
    async (transcriptText: string, floorSeconds: number): Promise<DeadAirScanResult | null> => {
      const token = await getFreshBearer();
      if (!token) {
        setActionMessage({ type: 'error', text: 'Owner sign-in is required to run skill adapters.' });
        return null;
      }
      const res = await fetch('/api/skills/adapter/deadair-scan', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ transcriptText, floorSeconds }),
      });
      if (!res.ok) return null;
      return (await res.json()) as DeadAirScanResult;
    },
    [getFreshBearer]
  );

  const decideUpgrade = useCallback(
    async (proposalId: string, decision: 'approved' | 'rejected') => {
      const token = await getFreshBearer();
      if (!token) {
        setActionMessage({ type: 'error', text: 'Owner sign-in is required to approve or reject upgrades.' });
        return;
      }
      const res = await fetch('/api/upgrades/decide', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ proposalId, decision }),
      });
      const data = (await res.json()) as { ok?: boolean; proposal?: UpgradeProposalItem; error?: string };
      if (!res.ok || !data.proposal) {
        setActionMessage({ type: 'error', text: data.error || 'Upgrade decision failed.' });
        return;
      }
      if (user && isAuthorizedOwner) {
        const ref = doc(db, 'upgrade_proposals', data.proposal.id);
        try {
          const snap = await getDoc(ref);
          if (!snap.exists()) {
            await setDoc(ref, {
              ownerUid: user.uid,
              title: data.proposal.title.slice(0, 160),
              category: data.proposal.category,
              targetBranch: data.proposal.targetBranch.slice(0, 80),
              rationale: data.proposal.rationale.slice(0, 1500),
              approvalStatus: 'pending',
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          }
          await updateDoc(ref, {
            approvalStatus: decision,
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.WRITE, `upgrade_proposals/${data.proposal.id}`);
        }
      }
      await fetchProtectedServerState(token);
      setActionMessage({
        type: 'success',
        text: `Upgrade proposal "${data.proposal.title}" marked ${decision}.`,
      });
    },
    [getFreshBearer, user, isAuthorizedOwner, fetchProtectedServerState]
  );

  const runAdaptedSkill = useCallback(
    async (input: {
      skillId: AdaptedYouTubeSkillSummary['id'];
      region: string;
      topic?: string;
      title?: string;
      thumbnailText?: string;
      transcriptText?: string;
      commentsText?: string;
      ownerApproved?: boolean;
    }): Promise<AdaptedSkillRunResult | null> => {
      const token = await getFreshBearer();
      if (!token) {
        setActionMessage({ type: 'error', text: 'Owner sign-in is required to execute WeatherScope adapted skills.' });
        return null;
      }
      setAdaptedYouTubeSkills((prev) =>
        prev.map((s) => (s.id === input.skillId ? { ...s, status: 'Running' } : s))
      );
      try {
        const res = await fetch('/api/skills/youtube11/run', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            channelId: AUTHORIZED_CHANNEL.channelId,
            ...input,
          }),
        });
        const data = (await res.json()) as AdaptedSkillRunResult & { error?: string };
        await refreshSkillsAndGitHub();
        await fetchProtectedServerState(token);
        if (!res.ok) {
          setActionMessage({ type: 'error', text: data.error || 'Adapted skill execution failed.' });
          return null;
        }
        setActionMessage({
          type: data.status === 'Failed' ? 'error' : 'success',
          text: `${input.skillId} completed with status: ${data.status}.`,
        });
        return data;
      } catch (err) {
        await refreshSkillsAndGitHub();
        setActionMessage({ type: 'error', text: err instanceof Error ? err.message : 'Adapted skill failed.' });
        return null;
      }
    },
    [getFreshBearer, refreshSkillsAndGitHub, fetchProtectedServerState]
  );

  const testAdaptedSkill = useCallback(
    async (skillId: string): Promise<{ passed: boolean; detail: string } | null> => {
      const token = await getFreshBearer();
      if (!token) {
        setActionMessage({ type: 'error', text: 'Owner sign-in is required to run adapted skill tests.' });
        return null;
      }
      setAdaptedYouTubeSkills((prev) =>
        prev.map((s) => (s.id === skillId ? { ...s, status: 'Running' } : s))
      );
      try {
        const res = await fetch(`/api/skills/youtube11/${encodeURIComponent(skillId)}/test`, {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}` },
        });
        const data = (await res.json()) as { ok?: boolean; passed?: boolean; detail?: string; error?: string };
        await refreshSkillsAndGitHub();
        await fetchProtectedServerState(token);
        if (!res.ok) {
          setActionMessage({ type: 'error', text: data.error || 'Adapted skill test failed.' });
          return null;
        }
        const passed = Boolean(data.passed);
        const detail = data.detail || 'Self-test finished.';
        setActionMessage({ type: passed ? 'success' : 'error', text: `${skillId}: ${detail}` });
        return { passed, detail };
      } catch (err) {
        await refreshSkillsAndGitHub();
        setActionMessage({ type: 'error', text: err instanceof Error ? err.message : 'Test failed.' });
        return null;
      }
    },
    [getFreshBearer, refreshSkillsAndGitHub, fetchProtectedServerState]
  );

  const exportWorkspaceBackup = useCallback(() => {
    const backup = {
      exportedAt: new Date().toISOString(),
      channel: AUTHORIZED_CHANNEL,
      projects,
      approvals,
      pronunciations,
      orchestratorJobs: jobs,
      securityAuditEvents: auditEvents,
      skills,
      adaptedYouTubeSkills,
      skillPipelines,
      upgradeProposals,
    };
    const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `weatherscope24-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setActionMessage({ type: 'success', text: 'Downloaded WeatherScope 24 workspace backup JSON.' });
  }, [projects, approvals, pronunciations, jobs, auditEvents, skills, adaptedYouTubeSkills, skillPipelines, upgradeProposals]);

  return (
    <NewsroomContext.Provider
      value={{
        activeSection,
        setActiveSection,
        uiLanguage,
        setUiLanguage,
        themeMode,
        setThemeMode,
        authReady,
        user,
        isAuthorizedOwner,
        authError,
        firestoreOnline,
        firestoreStatusMessage,
        systemStatus,
        agents,
        weatherFeed,
        projects,
        approvals,
        pronunciations,
        jobs,
        auditEvents,
        githubStatus,
        skills,
        importEvaluation,
        skillPipelines,
        upgradeProposals,
        adaptedYouTubeSkills,
        actionMessage,
        clearActionMessage,
        signIn,
        signOut,
        refreshSystemData,
        refreshWeatherFeed,
        refreshSkillsAndGitHub,
        createProject,
        requestApproval,
        decideApproval,
        addPronunciation,
        deletePronunciation,
        dispatchAgentTask,
        retryJob,
        verifyChannelLock,
        validateUploadMetadata,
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
        exportWorkspaceBackup,
      }}
    >
      {children}
    </NewsroomContext.Provider>
  );
}
