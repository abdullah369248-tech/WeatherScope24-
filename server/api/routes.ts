import { Router } from 'express';
import { AUTHORIZED_CHANNEL } from '../../shared/constants/channel.ts';
import {
  AdaptedSkillRunSchema,
  ChannelVerifySchema,
  DeadAirScanSchema,
  GitHubRepoInspectSchema,
  OrchestratorDispatchSchema,
  SkillPipelineRunSchema,
  SkillReviewSchema,
  SkillToggleSchema,
  TitleThumbLintSchema,
  UpgradeDecisionSchema,
  ValidateUploadMetadataSchema,
} from '../../shared/schemas/api.ts';
import type { IntegrationReadiness, SystemStatusResponse } from '../../shared/types/index.ts';
import { getAgentRuntimeCatalog } from '../agents/registry.ts';
import { getGeminiConfigSummary, isGeminiConfigured } from '../integrations/gemini/client.ts';
import {
  completeGitHubOAuthCallback,
  createGitHubAuthorizeUrl,
  disconnectGitHubSession,
  getGitHubStatusSummary,
  inspectCandidateGitHubRepo,
  scanWorkspaceForSecrets,
} from '../integrations/github/adapter.ts';
import { getVidIQIntegrationStatus } from '../integrations/vidiq/adapter.ts';
import { fetchLiveOfficialWeatherAlerts } from '../integrations/weather/adapter.ts';
import { getYouTubeIntegrationStatus } from '../integrations/youtube/adapter.ts';
import {
  dispatchOrchestratorJob,
  getOrchestratorCounts,
  listOrchestratorJobs,
  retryOrchestratorJob,
} from '../orchestrator/masterOrchestrator.ts';
import {
  type AuthenticatedRequest,
  assertLockedChannel,
  getAuditEvents,
  recordAuditEvent,
  requireOwnerAuth,
} from '../security/middleware.ts';
import {
  YOUTUBE_AGENT_SKILL_EVALUATION,
  analyzeTranscriptDeadAir,
  lintTitleAndThumbnailPairing,
} from '../skills/adapters/youtubeAgentSkillAdapter.ts';
import {
  listAdaptedYouTubeSkills,
  runAdaptedYouTubeSkill,
  testAdaptedYouTubeSkill,
} from '../skills/youtube11/index.ts';
import { listSkills, reviewSkill, runSkillSelfTest, toggleSkillEnabled } from '../skills/registry.ts';
import { listPipelineExecutions, runSkillPipeline } from '../skills/skillOrchestrator.ts';
import { decideUpgradeProposal, listUpgradeProposals } from '../skills/upgradeAdvisor.ts';

export function createApiRouter(): Router {
  const router = Router();

  router.get('/health', (_req, res) => {
    res.json({
      status: 'ok',
      service: 'weatherscope24-ai-ceo',
      channelId: AUTHORIZED_CHANNEL.channelId,
      timestamp: new Date().toISOString(),
    });
  });

  router.get('/system/status', (_req, res) => {
    const geminiConfig = getGeminiConfigSummary();
    const youtube = getYouTubeIntegrationStatus();
    const vidiq = getVidIQIntegrationStatus();

    const integrations: IntegrationReadiness[] = [
      {
        id: 'firebase',
        name: 'Firebase Auth & Firestore',
        connected: true,
        mode: 'ready',
        detail: 'Provisioned & rules deployed. Persistent storage activates on owner Google sign-in.',
        missingRequirements: [],
      },
      {
        id: 'gemini',
        name: 'Gemini Intelligence API',
        connected: geminiConfig.geminiApiKeyConfigured,
        mode: geminiConfig.geminiApiKeyConfigured ? 'ready' : 'missing_credentials',
        detail: geminiConfig.geminiApiKeyConfigured
          ? `Server-side key configured. Default free-tier-first model: ${geminiConfig.geminiDefaultTextModel}.`
          : 'GEMINI_API_KEY not detected in server environment. Configure in Settings > Secrets.',
        missingRequirements: geminiConfig.geminiApiKeyConfigured
          ? []
          : ['GEMINI_API_KEY in AI Studio Settings > Secrets'],
      },
      {
        id: 'gemini_tts',
        name: 'Gemini Voice Studio TTS',
        connected: geminiConfig.geminiApiKeyConfigured,
        mode: geminiConfig.geminiApiKeyConfigured ? 'ready' : 'missing_credentials',
        detail: geminiConfig.geminiApiKeyConfigured
          ? `Configured model: ${geminiConfig.geminiTtsModel}. Audition & synthesis unlock in Phase 4.`
          : 'Requires GEMINI_API_KEY or owner-uploaded voice track fallback.',
        missingRequirements: geminiConfig.geminiApiKeyConfigured
          ? []
          : ['GEMINI_API_KEY or owner-recorded voice track'],
      },
      youtube,
      vidiq,
      {
        id: 'ffmpeg_client',
        name: 'Browser Video Engine (FFmpeg.wasm)',
        connected: false,
        mode: 'browser_dependent',
        detail: 'Client-side lightweight editing & preview engine loads in Phase 3 subject to device RAM.',
        missingRequirements: ['Phase 3 timeline & FFmpeg.wasm worker integration'],
      },
    ];

    const now = new Date();
    const karachiFormatted = new Intl.DateTimeFormat('en-US', {
      timeZone: AUTHORIZED_CHANNEL.ownerTimezone,
      dateStyle: 'medium',
      timeStyle: 'medium',
    }).format(now);

    const payload: SystemStatusResponse = {
      channel: {
        channelId: AUTHORIZED_CHANNEL.channelId,
        channelTitle: AUTHORIZED_CHANNEL.channelTitle,
        channelHandle: AUTHORIZED_CHANNEL.channelHandle,
        primaryMarket: AUTHORIZED_CHANNEL.primaryMarket,
        publishingLanguage: AUTHORIZED_CHANNEL.publishingLanguage,
        ownerTimezone: AUTHORIZED_CHANNEL.ownerTimezone,
        oneChannelLockActive: true,
        autoPublishAllowed: false,
      },
      integrations,
      quotas: {
        ...geminiConfig,
        youtubeQuotaAvailable: youtube.connected,
        vidiqCreditsAvailable: vidiq.connected,
      },
      orchestrator: getOrchestratorCounts(),
      serverTimeUtc: now.toISOString(),
      serverTimeKarachi: karachiFormatted,
    };

    res.json(payload);
  });

  router.get('/agents', (_req, res) => {
    res.json({ agents: getAgentRuntimeCatalog() });
  });

  router.get('/weather/briefing', async (_req, res) => {
    const result = await fetchLiveOfficialWeatherAlerts(6);
    res.json({
      ...result,
      geminiConfigured: isGeminiConfigured(),
      retrievedAt: new Date().toISOString(),
    });
  });

  // Protected routes below require verified owner Firebase Bearer token
  router.get('/orchestrator/jobs', requireOwnerAuth, (_req, res) => {
    res.json({ jobs: listOrchestratorJobs() });
  });

  router.post('/orchestrator/dispatch', requireOwnerAuth, async (req: AuthenticatedRequest, res) => {
    const parsed = OrchestratorDispatchSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid orchestrator dispatch request.', details: parsed.error.flatten() });
      return;
    }

    const result = await dispatchOrchestratorJob({
      ...parsed.data,
      actorEmail: req.owner?.email || 'unknown',
    });

    if (!result.ok) {
      res.status(403).json({ error: result.error });
      return;
    }

    res.status(201).json(result);
  });

  router.post('/orchestrator/jobs/:jobId/retry', requireOwnerAuth, async (req: AuthenticatedRequest, res) => {
    const jobId = String(req.params.jobId || '').trim();
    if (!/^[a-zA-Z0-9_-]{1,64}$/.test(jobId)) {
      res.status(400).json({ error: 'Invalid job ID format.' });
      return;
    }
    const result = await retryOrchestratorJob(jobId, req.owner?.email || 'unknown');
    if (!result.ok) {
      res.status(400).json({ error: result.error });
      return;
    }
    res.json(result);
  });

  router.post('/channel/verify', requireOwnerAuth, (req: AuthenticatedRequest, res) => {
    const parsed = ChannelVerifySchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid channel verification payload.' });
      return;
    }
    const check = assertLockedChannel(
      parsed.data.channelId,
      req.owner?.email || 'unknown',
      parsed.data.action
    );
    if (!check.allowed) {
      res.status(403).json({ allowed: false, error: check.reason, authorizedChannelId: AUTHORIZED_CHANNEL.channelId });
      return;
    }
    res.json({
      allowed: true,
      channel: AUTHORIZED_CHANNEL,
      verifiedAt: new Date().toISOString(),
    });
  });

  router.post('/projects/validate-upload', requireOwnerAuth, (req: AuthenticatedRequest, res) => {
    const parsed = ValidateUploadMetadataSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Upload metadata validation failed.', details: parsed.error.flatten() });
      return;
    }
    const check = assertLockedChannel(
      parsed.data.channelId,
      req.owner?.email || 'unknown',
      'validate_upload_metadata'
    );
    if (!check.allowed) {
      res.status(403).json({ error: check.reason });
      return;
    }

    const allowedMimeTypes = new Set([
      'video/mp4',
      'video/quicktime',
      'video/webm',
      'audio/mpeg',
      'audio/wav',
      'audio/mp4',
      'audio/aac',
    ]);
    if (!allowedMimeTypes.has(parsed.data.mimeType)) {
      recordAuditEvent({
        actorEmail: req.owner?.email || 'unknown',
        action: 'validate_upload_metadata',
        channelId: parsed.data.channelId,
        outcome: 'blocked',
        reason: `Unsupported MIME type: ${parsed.data.mimeType}`,
      });
      res.status(400).json({
        error: `Unsupported media format "${parsed.data.mimeType}". Use MP4, MOV, WebM, WAV, MP3, or AAC.`,
      });
      return;
    }

    const lowMemAndroidWarning =
      parsed.data.sizeBytes > 150 * 1024 * 1024
        ? 'File exceeds 150 MB. On low-memory Android browsers, use the preview preset (540x960 or 960x540) or split clips before exporting.'
        : null;

    res.json({
      valid: true,
      nonDestructiveCopyRequired: true,
      lowMemAndroidWarning,
      recommendedPreset: parsed.data.format === 'short' ? 'shorts_1080x1920' : 'long_1920x1080',
    });
  });

  router.get('/security/audit', requireOwnerAuth, (_req, res) => {
    res.json({ events: getAuditEvents() });
  });

  // =========================================================
  // GITHUB INTEGRATION ROUTES
  // =========================================================
  router.get('/github/status', async (_req, res) => {
    const summary = await getGitHubStatusSummary();
    res.json(summary);
  });

  router.get('/github/oauth/url', requireOwnerAuth, (req: AuthenticatedRequest, res) => {
    const scopeMode = req.query.scope === 'read_write' ? 'read_write' : 'read_only';
    const result = createGitHubAuthorizeUrl({
      scopeMode,
      actorEmail: req.owner?.email || 'unknown',
    });
    if (!result.ok) {
      res.status(400).json({ error: result.error });
      return;
    }
    res.json({ url: result.url });
  });

  router.get(['/github/callback', '/github/callback/'], async (req, res) => {
    const code = typeof req.query.code === 'string' ? req.query.code : '';
    const state = typeof req.query.state === 'string' ? req.query.state : '';
    if (!code || !state) {
      res.status(400).send('<html><body><p>Missing GitHub OAuth code or state.</p></body></html>');
      return;
    }
    const result = await completeGitHubOAuthCallback({ code, state });
    if (!result.ok) {
      res.status(400).send(
        `<html><body><script>if(window.opener){window.opener.postMessage({type:'GITHUB_OAUTH_ERROR'},'*');window.close();}</script><p>GitHub authentication did not complete. Return to WeatherScope 24 AI CEO.</p></body></html>`
      );
      return;
    }
    res.send(
      `<html><body><script>if(window.opener){window.opener.postMessage({type:'GITHUB_OAUTH_SUCCESS'},'*');window.close();}else{window.location.href='/';}</script><p>GitHub connected. You may close this window.</p></body></html>`
    );
  });

  router.post('/github/disconnect', requireOwnerAuth, (req: AuthenticatedRequest, res) => {
    disconnectGitHubSession(req.owner?.email || 'unknown');
    res.json({ disconnected: true });
  });

  router.post('/github/backup/verify', requireOwnerAuth, async (req: AuthenticatedRequest, res) => {
    const scan = scanWorkspaceForSecrets();
    const ghStatus = await getGitHubStatusSummary();
    recordAuditEvent({
      actorEmail: req.owner?.email || 'unknown',
      action: 'github_backup_secret_scan',
      channelId: AUTHORIZED_CHANNEL.channelId,
      outcome: scan.clean ? 'allowed' : 'blocked',
      reason: scan.clean
        ? `Secret scan clean across ${scan.checkedFiles} files (${ghStatus.currentBranch}).`
        : `Secret scan flagged ${scan.findings.length} item(s).`,
    });
    res.json({
      scan,
      githubConnected: ghStatus.connected,
      repoFullName: ghStatus.repoFullName,
      branch: ghStatus.currentBranch,
      latestCommit: ghStatus.latestCommit,
    });
  });

  router.post('/github/inspect-repo', requireOwnerAuth, async (req: AuthenticatedRequest, res) => {
    const parsed = GitHubRepoInspectSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid GitHub repository URL.' });
      return;
    }
    const result = await inspectCandidateGitHubRepo(parsed.data.repoUrl);
    if (!result.ok) {
      res.status(400).json({ error: result.error });
      return;
    }
    recordAuditEvent({
      actorEmail: req.owner?.email || 'unknown',
      action: 'skill_repo_inspect',
      channelId: AUTHORIZED_CHANNEL.channelId,
      outcome: 'allowed',
      reason: `Inspected ${result.evaluation?.repoFullName} read-only (verdict: ${result.evaluation?.compatibilityVerdict}).`,
    });
    res.json(result);
  });

  // =========================================================
  // MODULAR SKILLS ENGINE & ADAPTER ROUTES
  // =========================================================
  router.get('/skills', (_req, res) => {
    res.json({ skills: listSkills() });
  });

  router.get('/skills/import-evaluation', (_req, res) => {
    res.json({ evaluation: YOUTUBE_AGENT_SKILL_EVALUATION });
  });

  router.post('/skills/review', requireOwnerAuth, (req: AuthenticatedRequest, res) => {
    const parsed = SkillReviewSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid skill review payload.' });
      return;
    }
    const result = reviewSkill(parsed.data.skillId, parsed.data.decision);
    if (!result.ok) {
      res.status(404).json({ error: result.error });
      return;
    }
    recordAuditEvent({
      actorEmail: req.owner?.email || 'unknown',
      action: `skill_review:${parsed.data.skillId}`,
      channelId: AUTHORIZED_CHANNEL.channelId,
      outcome: 'allowed',
      reason: `Owner set reviewStatus=${parsed.data.decision}.`,
    });
    res.json(result);
  });

  router.post('/skills/toggle', requireOwnerAuth, (req: AuthenticatedRequest, res) => {
    const parsed = SkillToggleSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid skill toggle payload.' });
      return;
    }
    const result = toggleSkillEnabled(parsed.data.skillId, parsed.data.enabled);
    if (!result.ok) {
      res.status(400).json({ error: result.error });
      return;
    }
    recordAuditEvent({
      actorEmail: req.owner?.email || 'unknown',
      action: `skill_toggle:${parsed.data.skillId}`,
      channelId: AUTHORIZED_CHANNEL.channelId,
      outcome: 'allowed',
      reason: `Skill enabled=${parsed.data.enabled}.`,
    });
    res.json(result);
  });

  router.post('/skills/:skillId/test', requireOwnerAuth, (req, res) => {
    const skillId = String(req.params.skillId || '').trim();
    if (!/^[a-z0-9-]{1,80}$/.test(skillId)) {
      res.status(400).json({ error: 'Invalid skill ID.' });
      return;
    }
    const result = runSkillSelfTest(skillId);
    if (!result.skill) {
      res.status(404).json({ error: result.error });
      return;
    }
    res.json(result);
  });

  router.get('/skills/pipelines', requireOwnerAuth, (_req, res) => {
    res.json({ executions: listPipelineExecutions() });
  });

  router.post('/skills/pipeline/run', requireOwnerAuth, async (req: AuthenticatedRequest, res) => {
    const parsed = SkillPipelineRunSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid skill pipeline request.', details: parsed.error.flatten() });
      return;
    }
    const result = await runSkillPipeline({
      ...parsed.data,
      actorEmail: req.owner?.email || 'unknown',
    });
    if (!result.ok) {
      res.status(403).json({ error: result.error });
      return;
    }
    res.status(201).json(result);
  });

  router.post('/skills/adapter/title-lint', requireOwnerAuth, (req, res) => {
    const parsed = TitleThumbLintSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid title/thumbnail lint input.' });
      return;
    }
    res.json(lintTitleAndThumbnailPairing(parsed.data));
  });

  router.post('/skills/adapter/deadair-scan', requireOwnerAuth, (req, res) => {
    const parsed = DeadAirScanSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid transcript scan input.' });
      return;
    }
    res.json(analyzeTranscriptDeadAir(parsed.data));
  });

  // =========================================================
  // 11 ADAPTED YOUTUBE AGENT SKILLS FOR WEATHERSCOPE 24
  // =========================================================
  router.get('/skills/youtube11', (_req, res) => {
    res.json({ skills: listAdaptedYouTubeSkills() });
  });

  router.post('/skills/youtube11/run', requireOwnerAuth, async (req: AuthenticatedRequest, res) => {
    const parsed = AdaptedSkillRunSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid adapted skill run payload.', details: parsed.error.flatten() });
      return;
    }
    const { skillId, ...rest } = parsed.data;
    const outcome = await runAdaptedYouTubeSkill(skillId, {
      ...rest,
      actorEmail: req.owner?.email || 'unknown',
    });
    if (!outcome.ok) {
      res.status(403).json({ error: outcome.error });
      return;
    }
    res.json(outcome.result);
  });

  router.post('/skills/youtube11/:skillId/test', requireOwnerAuth, async (req: AuthenticatedRequest, res) => {
    const skillId = String(req.params.skillId || '').trim();
    if (!/^yt-[a-z]{2,15}$/.test(skillId)) {
      res.status(400).json({ error: 'Invalid adapted skill ID.' });
      return;
    }
    const outcome = await testAdaptedYouTubeSkill(skillId, req.owner?.email || 'unknown');
    if (!outcome.ok) {
      res.status(404).json({ error: outcome.error });
      return;
    }
    res.json(outcome);
  });

  // =========================================================
  // SELF-UPGRADING RULES PROPOSALS (OWNER-GATED)
  // =========================================================
  router.get('/upgrades/proposals', requireOwnerAuth, (_req, res) => {
    res.json({ proposals: listUpgradeProposals() });
  });

  router.post('/upgrades/decide', requireOwnerAuth, (req: AuthenticatedRequest, res) => {
    const parsed = UpgradeDecisionSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid upgrade decision payload.' });
      return;
    }
    const result = decideUpgradeProposal(parsed.data.proposalId, parsed.data.decision);
    if (!result.ok) {
      res.status(404).json({ error: result.error });
      return;
    }
    recordAuditEvent({
      actorEmail: req.owner?.email || 'unknown',
      action: `upgrade_proposal:${parsed.data.proposalId}`,
      channelId: AUTHORIZED_CHANNEL.channelId,
      outcome: 'allowed',
      reason: `Owner decided ${parsed.data.decision} on upgrade proposal.`,
    });
    res.json(result);
  });

  return router;
}
