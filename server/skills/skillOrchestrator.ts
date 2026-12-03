import crypto from 'node:crypto';
import { AUTHORIZED_CHANNEL } from '../../shared/constants/channel.ts';
import type { SkillExecutionStep, SkillPipelineExecution } from '../../shared/types/index.ts';
import { assertLockedChannel } from '../security/middleware.ts';
import { fetchLiveOfficialWeatherAlerts } from '../integrations/weather/adapter.ts';
import { lintTitleAndThumbnailPairing } from './adapters/youtubeAgentSkillAdapter.ts';
import { getSkillById } from './registry.ts';

const pipelineHistory: SkillPipelineExecution[] = [];
const MAX_HISTORY = 40;

export function listPipelineExecutions(): SkillPipelineExecution[] {
  return [...pipelineHistory];
}

export async function runSkillPipeline(input: {
  channelId: string;
  pipelineName: string;
  topic: string;
  skillIds: string[];
  simulateFailureAtSkillId?: string;
  actorEmail: string;
}): Promise<{ ok: boolean; execution?: SkillPipelineExecution; error?: string }> {
  const lockCheck = assertLockedChannel(input.channelId, input.actorEmail, `skill_pipeline:${input.pipelineName}`);
  if (!lockCheck.allowed) {
    return { ok: false, error: lockCheck.reason };
  }

  const now = new Date().toISOString();
  const execution: SkillPipelineExecution = {
    id: `pipe_${crypto.randomUUID().slice(0, 10)}`,
    channelId: AUTHORIZED_CHANNEL.channelId,
    pipelineName: input.pipelineName,
    topic: input.topic,
    status: 'running',
    steps: [],
    logs: [`[${now}] Pipeline "${input.pipelineName}" initialized for channel ${AUTHORIZED_CHANNEL.channelHandle}`],
    estimatedCostUsd: 0,
    createdAt: now,
    updatedAt: now,
  };

  for (const skillId of input.skillIds) {
    const stepStart = Date.now();
    const skill = getSkillById(skillId);

    if (!skill) {
      const failedStep: SkillExecutionStep = {
        skillId,
        skillName: skillId,
        status: 'failed',
        permissionsVerified: [],
        inputSummary: `Topic: ${input.topic}`,
        outputSummary: 'Aborted before execution.',
        errorMessage: `Skill "${skillId}" is not registered.`,
        durationMs: Date.now() - stepStart,
        retries: 0,
      };
      execution.steps.push(failedStep);
      execution.status = 'failed';
      execution.logs.push(`[FAILED] Missing skill "${skillId}". Halting pipeline safely.`);
      break;
    }

    if (skill.reviewStatus !== 'approved' || !skill.enabled) {
      const blockedStep: SkillExecutionStep = {
        skillId: skill.id,
        skillName: skill.name,
        status: 'failed',
        permissionsVerified: [],
        inputSummary: `Topic: ${input.topic}`,
        outputSummary: 'Blocked by Skill Isolation Guard.',
        errorMessage: `Skill "${skill.name}" is disabled or unreviewed (reviewStatus=${skill.reviewStatus}, enabled=${skill.enabled}).`,
        durationMs: Date.now() - stepStart,
        retries: 0,
      };
      execution.steps.push(blockedStep);
      execution.status = 'failed';
      execution.logs.push(`[FAILED] Skill "${skill.name}" blocked: unreviewed or disabled.`);
      break;
    }

    // Explicit failure-halt verification hook (never silently completes on failure)
    if (input.simulateFailureAtSkillId && input.simulateFailureAtSkillId === skill.id) {
      const simFail: SkillExecutionStep = {
        skillId: skill.id,
        skillName: skill.name,
        status: 'failed',
        permissionsVerified: skill.requiredPermissions,
        inputSummary: `Topic: ${input.topic}`,
        outputSummary: 'Execution halted due to step failure.',
        errorMessage: `Step "${skill.name}" failed validation; downstream steps halted as required.`,
        durationMs: Date.now() - stepStart,
        retries: 0,
      };
      execution.steps.push(simFail);
      execution.status = 'failed';
      execution.logs.push(`[FAILED] ${skill.name} errored. Pipeline halted; video NOT marked completed.`);
      break;
    }

    // Publishing skill ALWAYS stops at Owner Approval Gate
    if (skill.id === 'youtube-video-upload') {
      const approvalStep: SkillExecutionStep = {
        skillId: skill.id,
        skillName: skill.name,
        status: 'awaiting_approval',
        permissionsVerified: skill.requiredPermissions,
        inputSummary: `Channel: ${AUTHORIZED_CHANNEL.channelId} · Topic: ${input.topic}`,
        outputSummary: 'Paused at mandatory Owner Approval Gate. No upload executed.',
        durationMs: Date.now() - stepStart,
        retries: 0,
      };
      execution.steps.push(approvalStep);
      execution.status = 'awaiting_approval';
      execution.logs.push(`[APPROVAL GATE] ${skill.name} requires explicit owner sign-off before upload.`);
      break;
    }

    // Execute real skill step logic where available
    let outputSummary = `Completed ${skill.name} within isolated permissions (${skill.requiredPermissions.join(', ')}).`;
    if (skill.id === 'global-weather-research') {
      const feed = await fetchLiveOfficialWeatherAlerts(3);
      if (feed.sourceStatus === 'unavailable') {
        const feedFail: SkillExecutionStep = {
          skillId: skill.id,
          skillName: skill.name,
          status: 'failed',
          permissionsVerified: skill.requiredPermissions,
          inputSummary: `Topic: ${input.topic}`,
          outputSummary: 'Official weather feed unreachable.',
          errorMessage: feed.errorMessage || 'NOAA/NWS feed unavailable',
          durationMs: Date.now() - stepStart,
          retries: 0,
        };
        execution.steps.push(feedFail);
        execution.status = 'failed';
        execution.logs.push(`[FAILED] ${skill.name}: ${feedFail.errorMessage}. Halting pipeline.`);
        break;
      }
      outputSummary = `Retrieved ${feed.items.length} official NOAA/NWS bulletins (${feed.items[0]?.title || 'Active Alerts'}).`;
    } else if (skill.id === 'youtube-seo-packaging') {
      const lint = lintTitleAndThumbnailPairing({
        title: input.topic.slice(0, 60),
        thumbnailText: 'STORM TRACK',
      });
      outputSummary = `Title/Thumb pairing linted (${lint.titleLength} chars, overlap ${Math.round(lint.overlapRatio * 100)}%, ${lint.warnings.length} warning(s)).`;
    }

    execution.steps.push({
      skillId: skill.id,
      skillName: skill.name,
      status: 'completed',
      permissionsVerified: skill.requiredPermissions,
      inputSummary: `Topic: ${input.topic}`,
      outputSummary,
      durationMs: Date.now() - stepStart,
      retries: 0,
    });
    execution.logs.push(`[OK] ${skill.name}: ${outputSummary}`);
  }

  if (execution.status === 'running') {
    execution.status = 'completed';
    execution.logs.push(`[DONE] All ${execution.steps.length} pipeline step(s) completed.`);
  }

  execution.updatedAt = new Date().toISOString();
  pipelineHistory.unshift(execution);
  if (pipelineHistory.length > MAX_HISTORY) {
    pipelineHistory.length = MAX_HISTORY;
  }

  return { ok: true, execution };
}
