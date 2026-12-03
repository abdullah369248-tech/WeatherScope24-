import crypto from 'node:crypto';
import { AUTHORIZED_CHANNEL, SPECIALIZED_AGENTS } from '../../shared/constants/channel.ts';
import type { OrchestratorJob } from '../../shared/types/index.ts';
import { fetchLiveOfficialWeatherAlerts } from '../integrations/weather/adapter.ts';
import { isGeminiConfigured, synthesizeWeatherBriefing } from '../integrations/gemini/client.ts';
import { assertLockedChannel, recordAuditEvent } from '../security/middleware.ts';

const jobsStore = new Map<string, OrchestratorJob>();
const idempotencyIndex = new Map<string, string>();

export interface DispatchRequest {
  channelId: string;
  agentId: string;
  jobType: string;
  topic: string;
  format: 'short' | 'long_form';
  idempotencyKey?: string;
  dependsOn: string[];
  actorEmail: string;
}

export function listOrchestratorJobs(): OrchestratorJob[] {
  return Array.from(jobsStore.values()).sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
}

export function getOrchestratorCounts() {
  const all = listOrchestratorJobs();
  return {
    activeJobsCount: all.filter((j) => j.status === 'queued' || j.status === 'running').length,
    pendingApprovalCount: all.filter((j) => j.status === 'awaiting_approval').length,
    failedJobsCount: all.filter((j) => j.status === 'failed').length,
  };
}

export async function dispatchOrchestratorJob(input: DispatchRequest): Promise<{
  ok: boolean;
  deduplicated?: boolean;
  job?: OrchestratorJob;
  error?: string;
}> {
  // 1. Enforce One-Channel Lock deterministically
  const channelCheck = assertLockedChannel(input.channelId, input.actorEmail, `dispatch:${input.agentId}`);
  if (!channelCheck.allowed) {
    return { ok: false, error: channelCheck.reason };
  }

  // 2. Verify agent exists
  const agent = SPECIALIZED_AGENTS.find((a) => a.id === input.agentId);
  if (!agent) {
    return { ok: false, error: `Unknown agent "${input.agentId}".` };
  }

  // 3. Prevent duplicate tasks via idempotencyKey
  const key =
    input.idempotencyKey ||
    crypto
      .createHash('sha256')
      .update(`${input.channelId}:${input.agentId}:${input.jobType}:${input.topic}:${input.format}`)
      .digest('hex')
      .slice(0, 24);

  const existingId = idempotencyIndex.get(key);
  if (existingId && jobsStore.has(existingId)) {
    const existingJob = jobsStore.get(existingId)!;
    if (existingJob.status !== 'failed') {
      return { ok: true, deduplicated: true, job: existingJob };
    }
  }

  // 4. Verify dependencies have completed
  for (const depId of input.dependsOn) {
    const depJob = jobsStore.get(depId);
    if (!depJob) {
      return { ok: false, error: `Dependency job "${depId}" was not found.` };
    }
    if (depJob.status !== 'completed') {
      return { ok: false, error: `Dependency job "${depId}" is in state "${depJob.status}" and must complete first.` };
    }
  }

  const now = new Date().toISOString();
  const requiresApproval = agent.autonomy === 'approval_required';
  const job: OrchestratorJob = {
    id: `job_${crypto.randomUUID().slice(0, 10)}`,
    idempotencyKey: key,
    channelId: AUTHORIZED_CHANNEL.channelId,
    agentId: agent.id,
    agentName: agent.name,
    jobType: input.jobType,
    status: requiresApproval ? 'awaiting_approval' : 'running',
    requiresApproval,
    approved: false,
    retries: 0,
    maxRetries: 2,
    dependsOn: input.dependsOn,
    estimatedCostUsd: 0,
    summary: requiresApproval
      ? `Queued for explicit owner approval before ${agent.name} may proceed.`
      : `Dispatched ${agent.name} for "${input.topic}" (${input.format}).`,
    createdAt: now,
    updatedAt: now,
  };

  jobsStore.set(job.id, job);
  idempotencyIndex.set(key, job.id);

  if (requiresApproval) {
    return { ok: true, job };
  }

  // Execute supported Phase 1 deterministic + AI tasks safely
  return executeJobWork(job, input.topic);
}

async function executeJobWork(job: OrchestratorJob, topic: string): Promise<{
  ok: boolean;
  job: OrchestratorJob;
}> {
  try {
    if (job.agentId === 'global-weather-intelligence') {
      const feed = await fetchLiveOfficialWeatherAlerts(4);
      if (feed.sourceStatus === 'unavailable') {
        job.status = 'failed';
        job.errorMessage = feed.errorMessage || 'Official weather feed unreachable.';
        job.summary = `Weather feed verification failed: ${job.errorMessage}`;
        job.updatedAt = new Date().toISOString();
        return { ok: true, job };
      }

      if (isGeminiConfigured() && feed.items.length > 0) {
        const synthesis = await synthesizeWeatherBriefing(topic, feed.items);
        job.status = 'completed';
        job.summary = `Verified ${feed.items.length} live NOAA/NWS bulletins (${synthesis.modelUsed}): ${synthesis.brief}`;
        job.updatedAt = new Date().toISOString();
        return { ok: true, job };
      }

      job.status = 'completed';
      job.summary = `Retrieved ${feed.items.length} verified NOAA/NWS bulletins for "${topic}". ${
        isGeminiConfigured() ? '' : 'Gemini synthesis skipped (GEMINI_API_KEY not configured).'
      }`.trim();
      job.updatedAt = new Date().toISOString();
      return { ok: true, job };
    }

    // Other agents are staged by Phase
    const agent = SPECIALIZED_AGENTS.find((a) => a.id === job.agentId);
    job.status = 'completed';
    job.summary = `Orchestrator registered task "${job.jobType}" for ${job.agentName} (Phase ${agent?.phase ?? 1} execution pipeline). No synthetic output fabricated.`;
    job.updatedAt = new Date().toISOString();
    return { ok: true, job };
  } catch (err) {
    job.status = 'failed';
    job.errorMessage = err instanceof Error ? err.message : 'Execution error';
    job.summary = `Job failed safely: ${job.errorMessage}`;
    job.updatedAt = new Date().toISOString();
    return { ok: true, job };
  }
}

export async function retryOrchestratorJob(jobId: string, actorEmail: string): Promise<{
  ok: boolean;
  job?: OrchestratorJob;
  error?: string;
}> {
  const job = jobsStore.get(jobId);
  if (!job) {
    return { ok: false, error: 'Job not found.' };
  }
  if (job.status !== 'failed') {
    return { ok: false, error: `Only failed jobs can be retried (current status: ${job.status}).` };
  }
  if (job.retries >= job.maxRetries) {
    return { ok: false, error: `Maximum retries (${job.maxRetries}) reached for this job.` };
  }
  job.retries += 1;
  job.status = 'running';
  job.errorMessage = undefined;
  job.updatedAt = new Date().toISOString();
  recordAuditEvent({
    actorEmail,
    action: `retry:${job.agentId}`,
    channelId: job.channelId,
    outcome: 'allowed',
    reason: `Retry attempt ${job.retries} of ${job.maxRetries}.`,
  });
  return executeJobWork(job, job.jobType);
}
