export type UILanguage = 'en' | 'ur';
export type ThemeMode = 'light' | 'dark';
export type VideoFormat = 'short' | 'long_form';
export type WorkflowPath = 'improve_upload' | 'create_new';

export type JobState =
  | 'queued'
  | 'running'
  | 'awaiting_approval'
  | 'completed'
  | 'failed';

export interface OrchestratorJob {
  id: string;
  idempotencyKey: string;
  channelId: string;
  agentId: string;
  agentName: string;
  jobType: string;
  status: JobState;
  requiresApproval: boolean;
  approved: boolean;
  retries: number;
  maxRetries: number;
  dependsOn: string[];
  estimatedCostUsd: number;
  summary: string;
  errorMessage?: string;
  createdAt: string;
  updatedAt: string;
}

export interface IntegrationReadiness {
  id: 'firebase' | 'gemini' | 'gemini_tts' | 'youtube_oauth' | 'vidiq_mcp' | 'ffmpeg_client';
  name: string;
  connected: boolean;
  mode: 'ready' | 'missing_credentials' | 'oauth_required' | 'browser_dependent';
  detail: string;
  missingRequirements: string[];
}

export interface SystemStatusResponse {
  channel: {
    channelId: string;
    channelTitle: string;
    channelHandle: string;
    primaryMarket: string;
    publishingLanguage: string;
    ownerTimezone: string;
    oneChannelLockActive: boolean;
    autoPublishAllowed: boolean;
  };
  integrations: IntegrationReadiness[];
  quotas: {
    geminiApiKeyConfigured: boolean;
    geminiDefaultTextModel: string;
    geminiTtsModel: string;
    freeTierFirstEnforced: boolean;
    paidModelsBlockedWithoutApproval: boolean;
    youtubeQuotaAvailable: boolean;
    vidiqCreditsAvailable: boolean;
  };
  orchestrator: {
    activeJobsCount: number;
    pendingApprovalCount: number;
    failedJobsCount: number;
  };
  serverTimeUtc: string;
  serverTimeKarachi: string;
}

export interface WeatherIntelligenceItem {
  id: string;
  title: string;
  publisher: string;
  sourceUrl: string;
  classification: 'confirmed_observation' | 'official_forecast' | 'preliminary_report' | 'ai_illustration';
  weatherCategory?: 'observed' | 'forecast' | 'warning';
  forecastPeriod?: string;
  location: string;
  eventTime: string;
  publishedTime: string;
  retrievedTime: string;
  timezone: string;
  confidence: 'high' | 'moderate' | 'low';
  limitations: string;
  summary: string;
}

export interface SecurityAuditEntry {
  id: string;
  actorEmail: string;
  action: string;
  channelId: string;
  outcome: 'allowed' | 'blocked';
  reason: string;
  createdAt: string;
}

export interface VideoProjectRecord {
  id: string;
  ownerUid: string;
  channelId: string;
  title: string;
  format: VideoFormat;
  workflowPath: WorkflowPath;
  status:
    | 'draft'
    | 'analyzing'
    | 'editing'
    | 'review_pending'
    | 'approved_for_export'
    | 'exported'
    | 'approval_pending'
    | 'published'
    | 'archived';
  topic?: string;
  aiDisclosureRequired?: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface PublicationApprovalRecord {
  id: string;
  ownerUid: string;
  channelId: string;
  projectId: string;
  versionHash: string;
  title: string;
  privacyStatus: 'private' | 'unlisted' | 'public' | 'scheduled';
  aiDisclosure: boolean;
  scheduledAt?: string;
  status: 'pending' | 'approved' | 'rejected' | 'invalidated' | 'published';
  approvedByEmail?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface SkillPackageDefinition {
  id: string;
  name: string;
  description: string;
  version: string;
  versionHistory: string[];
  author: string;
  source: string;
  compatibility: {
    aiStudioCompatible: boolean;
    runtime: string;
    notes: string;
  };
  requiredPermissions: string[];
  requiredIntegrations: string[];
  allowedTools: string[];
  restrictedAccessDenied: string[];
  inputSchemaSummary: string;
  outputSchemaSummary: string;
  installStatus: 'installed' | 'available' | 'pending_review' | 'disabled';
  reviewStatus: 'approved' | 'pending_review' | 'rejected';
  testStatus: 'passed' | 'not_run' | 'failed';
  enabled: boolean;
  securityRiskLevel: 'low' | 'moderate' | 'restricted';
  manifestPath: string;
  manifestMarkdown: string;
}

export interface SkillExecutionStep {
  skillId: string;
  skillName: string;
  status: 'queued' | 'running' | 'awaiting_approval' | 'completed' | 'failed';
  permissionsVerified: string[];
  inputSummary: string;
  outputSummary: string;
  errorMessage?: string;
  durationMs: number;
  retries: number;
}

export interface SkillPipelineExecution {
  id: string;
  channelId: string;
  pipelineName: string;
  topic: string;
  status: 'queued' | 'running' | 'awaiting_approval' | 'completed' | 'failed';
  steps: SkillExecutionStep[];
  logs: string[];
  estimatedCostUsd: number;
  createdAt: string;
  updatedAt: string;
}

export interface SkillImportEvaluation {
  repoUrl: string;
  repoFullName: string;
  license: string;
  defaultBranch: string;
  filesInspected: string[];
  dependenciesDetected: string[];
  compatibilityVerdict: 'compatible' | 'adapter_required' | 'incompatible';
  securityFindings: string[];
  adaptedSkills: string[];
  summary: string;
  evaluatedAt: string;
}

export interface GitHubStatusSummary {
  connected: boolean;
  oauthConfigured: boolean;
  scopeMode: 'read_only' | 'read_write';
  ownerLogin: string | null;
  repoFullName: string;
  repoVisibility: 'private';
  currentBranch: string;
  latestCommit: {
    sha: string;
    message: string;
    date: string;
  } | null;
  pendingChangesCount: number;
  failedTestsCount: number;
  openIssuesCount: number | null;
  backupStatus: 'verified' | 'local_only' | 'not_connected';
  ciWorkflowPresent: boolean;
  secretExclusionVerified: boolean;
  lastError: string | null;
  callbackUrlDev: string;
  callbackUrlShared: string;
  rollbackSteps: string[];
}

export interface UpgradeProposalItem {
  id: string;
  title: string;
  category: 'missing_skill' | 'dependency_update' | 'code_improvement' | 'skill_import';
  targetBranch: string;
  rationale: string;
  securityImpact: string;
  testStatus: 'passed' | 'not_run' | 'failed';
  approvalStatus: 'pending' | 'approved' | 'rejected';
  createdAt: string;
}

export type AdaptedSkillStatus =
  | 'Not configured'
  | 'Ready'
  | 'Running'
  | 'Failed'
  | 'Needs approval';

export interface WeatherClaimCheckResult {
  passed: boolean;
  warnings: string[];
  unverifiedFigures: string[];
  forecastCertaintyFlags: string[];
  provenanceComplete: boolean;
}

export interface AdaptedYouTubeSkillSummary {
  number: number;
  id: string;
  sourceSkill: string;
  name: string;
  role: string;
  status: AdaptedSkillStatus;
  requiresOwnerApproval: boolean;
  lastRunAt: string | null;
  lastTestPassed: boolean | null;
  lastError: string | null;
  lastSummary: string | null;
  weatherSafetyEnforced: boolean;
}

export interface AdaptedSkillRunResult {
  skillId: string;
  status: AdaptedSkillStatus;
  requiresOwnerApproval: boolean;
  channelId: string;
  weatherGuard: WeatherClaimCheckResult;
  citations: Array<{
    publisher: string;
    sourceUrl: string;
    publishedTime: string;
    location: string;
    forecastPeriod: string;
    weatherCategory: 'observed' | 'forecast' | 'warning';
  }>;
  output: Record<string, unknown>;
  executedAt: string;
}


