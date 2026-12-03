import { AUTHORIZED_CHANNEL } from '../../../shared/constants/channel.ts';
import type {
  AdaptedSkillRunResult,
  AdaptedSkillStatus,
  AdaptedYouTubeSkillSummary,
} from '../../../shared/types/index.ts';
import { assertLockedChannel, recordAuditEvent } from '../../security/middleware.ts';
import { weatherScriptHookAgent } from './01_weatherScriptHookAgent.ts';
import { titleThumbnailPackagingAgent } from './02_titleThumbnailPackagingAgent.ts';
import { transcriptEditAgent } from './03_transcriptEditAgent.ts';
import { audienceRetentionAgent } from './04_audienceRetentionAgent.ts';
import { longToShortsAgent } from './05_longToShortsAgent.ts';
import { weatherTrendResearchAgent } from './06_weatherTrendResearchAgent.ts';
import { weeklyContentPlannerAgent } from './07_weeklyContentPlannerAgent.ts';
import { weatherSeoAgent } from './08_weatherSeoAgent.ts';
import { commentInsightsAgent } from './09_commentInsightsAgent.ts';
import { youtubeChaptersAgent } from './10_youtubeChaptersAgent.ts';
import { channelAuditAgent } from './11_channelAuditAgent.ts';
import type { AdaptedSkillModule, AdaptedSkillRunContext } from './shared.ts';

export const ALL_ADAPTED_YOUTUBE_SKILLS: AdaptedSkillModule[] = [
  weatherScriptHookAgent,
  titleThumbnailPackagingAgent,
  transcriptEditAgent,
  audienceRetentionAgent,
  longToShortsAgent,
  weatherTrendResearchAgent,
  weeklyContentPlannerAgent,
  weatherSeoAgent,
  commentInsightsAgent,
  youtubeChaptersAgent,
  channelAuditAgent,
];

interface SkillRuntimeTracker {
  status: AdaptedSkillStatus;
  lastRunAt: string | null;
  lastTestPassed: boolean | null;
  lastError: string | null;
  lastSummary: string | null;
}

const runtimeStatusMap = new Map<string, SkillRuntimeTracker>();

function getTracker(mod: AdaptedSkillModule): SkillRuntimeTracker {
  const existing = runtimeStatusMap.get(mod.id);
  if (existing) return existing;
  const init: SkillRuntimeTracker = {
    status: mod.getDefaultStatus(),
    lastRunAt: null,
    lastTestPassed: null,
    lastError: null,
    lastSummary: null,
  };
  runtimeStatusMap.set(mod.id, init);
  return init;
}

export function listAdaptedYouTubeSkills(): AdaptedYouTubeSkillSummary[] {
  return ALL_ADAPTED_YOUTUBE_SKILLS.map((mod) => {
    const tracker = getTracker(mod);
    return {
      number: mod.number,
      id: mod.id,
      sourceSkill: mod.sourceSkill,
      name: mod.name,
      role: mod.role,
      status: tracker.status,
      requiresOwnerApproval: mod.requiresOwnerApproval,
      lastRunAt: tracker.lastRunAt,
      lastTestPassed: tracker.lastTestPassed,
      lastError: tracker.lastError,
      lastSummary: tracker.lastSummary,
      weatherSafetyEnforced: true,
    };
  });
}

export async function runAdaptedYouTubeSkill(
  skillId: string,
  ctx: AdaptedSkillRunContext & { actorEmail: string }
): Promise<{ ok: boolean; result?: AdaptedSkillRunResult; error?: string }> {
  const lockCheck = assertLockedChannel(ctx.channelId, ctx.actorEmail, `adapted_skill:${skillId}`);
  if (!lockCheck.allowed) {
    return { ok: false, error: lockCheck.reason };
  }

  const mod = ALL_ADAPTED_YOUTUBE_SKILLS.find((m) => m.id === skillId);
  if (!mod) {
    return { ok: false, error: `Unknown adapted YouTube skill "${skillId}".` };
  }

  const tracker = getTracker(mod);
  tracker.status = 'Running';
  tracker.lastError = null;

  try {
    const result = await mod.run(ctx);
    tracker.status = result.status;
    tracker.lastRunAt = result.executedAt;
    tracker.lastSummary = result.weatherGuard.passed
      ? `Executed cleanly (${result.citations.length} verified meteorological source(s)).`
      : `Flagged weather guard: ${result.weatherGuard.warnings.join('; ')}`;
    if (result.status === 'Failed') {
      tracker.lastError = result.weatherGuard.warnings[0] || String(result.output.error || 'Skill execution failed.');
    }

    recordAuditEvent({
      actorEmail: ctx.actorEmail,
      action: `adapted_skill_run:${mod.id}`,
      channelId: AUTHORIZED_CHANNEL.channelId,
      outcome: result.status === 'Failed' ? 'blocked' : 'allowed',
      reason: `Status=${result.status}; weatherGuard=${result.weatherGuard.passed}`,
    });

    return { ok: true, result };
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Adapted skill failed.';
    tracker.status = 'Failed';
    tracker.lastRunAt = new Date().toISOString();
    tracker.lastError = msg;
    return { ok: false, error: msg };
  }
}

export async function testAdaptedYouTubeSkill(
  skillId: string,
  actorEmail: string
): Promise<{ ok: boolean; passed?: boolean; detail?: string; error?: string }> {
  const mod = ALL_ADAPTED_YOUTUBE_SKILLS.find((m) => m.id === skillId);
  if (!mod) {
    return { ok: false, error: `Unknown adapted YouTube skill "${skillId}".` };
  }

  const tracker = getTracker(mod);
  tracker.status = 'Running';

  try {
    const res = await mod.selfTest();
    tracker.lastTestPassed = res.passed;
    tracker.lastRunAt = new Date().toISOString();
    tracker.lastSummary = res.detail;
    tracker.status = res.passed ? mod.getDefaultStatus() : 'Failed';
    tracker.lastError = res.passed ? null : res.detail;

    recordAuditEvent({
      actorEmail,
      action: `adapted_skill_test:${mod.id}`,
      channelId: AUTHORIZED_CHANNEL.channelId,
      outcome: res.passed ? 'allowed' : 'blocked',
      reason: res.detail,
    });

    return { ok: true, passed: res.passed, detail: res.detail };
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Self-test crashed.';
    tracker.lastTestPassed = false;
    tracker.status = 'Failed';
    tracker.lastError = msg;
    return { ok: false, error: msg };
  }
}
