import assert from 'node:assert/strict';
import fs from 'node:fs';
import { AUTHORIZED_CHANNEL, isAuthorizedChannelId, SPECIALIZED_AGENTS } from '../shared/constants/channel.ts';
import {
  ChannelVerifySchema,
  OrchestratorDispatchSchema,
  ValidateUploadMetadataSchema,
} from '../shared/schemas/api.ts';
import { getAgentRuntimeCatalog } from '../server/agents/registry.ts';
import { dispatchOrchestratorJob, listOrchestratorJobs, retryOrchestratorJob } from '../server/orchestrator/masterOrchestrator.ts';
import { assertLockedChannel, verifyFirebaseBearerToken } from '../server/security/middleware.ts';

async function runPhase1Tests() {
  // 1. One-Channel Lock enforcement
  assert.equal(isAuthorizedChannelId(AUTHORIZED_CHANNEL.channelId), true);
  assert.equal(isAuthorizedChannelId('UC_WRONG_CHANNEL_000'), false);

  const allowedCheck = assertLockedChannel(AUTHORIZED_CHANNEL.channelId, 'owner@test', 'unit_test');
  assert.equal(allowedCheck.allowed, true);

  const blockedCheck = assertLockedChannel('UC_ROGUE_CHANNEL', 'owner@test', 'unit_test');
  assert.equal(blockedCheck.allowed, false);
  assert.match(blockedCheck.reason || '', /UCKbTLYwThc5mbGC2XlhVePA/);

  // 2. Backend token protection rejects missing/malformed bearer tokens
  assert.equal(await verifyFirebaseBearerToken(undefined), null);
  assert.equal(await verifyFirebaseBearerToken('Bearer invalid.token.value'), null);

  // 3. All 18 specialized agents registered
  const catalog = getAgentRuntimeCatalog();
  assert.equal(catalog.length, 18);
  assert.equal(SPECIALIZED_AGENTS.length, 18);

  // 4. Zod contract validation
  assert.equal(ChannelVerifySchema.safeParse({ channelId: AUTHORIZED_CHANNEL.channelId }).success, true);
  assert.equal(
    ValidateUploadMetadataSchema.safeParse({
      channelId: AUTHORIZED_CHANNEL.channelId,
      fileName: 'storm_clip.mp4',
      mimeType: 'video/mp4',
      sizeBytes: 1024 * 1024 * 12,
      format: 'short',
    }).success,
    true
  );
  assert.equal(
    OrchestratorDispatchSchema.safeParse({
      channelId: AUTHORIZED_CHANNEL.channelId,
      agentId: 'script-storytelling-director',
      jobType: 'draft_outline',
      topic: 'Bay of Bengal Monsoon Shift',
      format: 'long_form',
    }).success,
    true
  );

  // 5. Orchestrator enforces channel lock, duplicate prevention, dependency checking, and approval gate
  const rogueDispatch = await dispatchOrchestratorJob({
    channelId: 'UC_OTHER_123',
    agentId: 'script-storytelling-director',
    jobType: 'draft_outline',
    topic: 'Test',
    format: 'short',
    dependsOn: [],
    actorEmail: 'owner@test',
  });
  assert.equal(rogueDispatch.ok, false);

  const approvalDispatch = await dispatchOrchestratorJob({
    channelId: AUTHORIZED_CHANNEL.channelId,
    agentId: 'youtube-upload-publishing',
    jobType: 'publish_video',
    topic: 'Test Publish Gate',
    format: 'short',
    dependsOn: [],
    actorEmail: 'owner@test',
  });
  assert.equal(approvalDispatch.ok, true);
  assert.equal(approvalDispatch.job?.status, 'awaiting_approval');
  assert.equal(approvalDispatch.job?.requiresApproval, true);

  const firstRun = await dispatchOrchestratorJob({
    channelId: AUTHORIZED_CHANNEL.channelId,
    agentId: 'script-storytelling-director',
    jobType: 'draft_outline',
    topic: 'Gulf Coast Sea Surface Anomalies',
    format: 'long_form',
    idempotencyKey: 'dedup_test_key_01',
    dependsOn: [],
    actorEmail: 'owner@test',
  });
  assert.equal(firstRun.ok, true);
  assert.equal(firstRun.job?.status, 'completed');

  const secondRun = await dispatchOrchestratorJob({
    channelId: AUTHORIZED_CHANNEL.channelId,
    agentId: 'script-storytelling-director',
    jobType: 'draft_outline',
    topic: 'Gulf Coast Sea Surface Anomalies',
    format: 'long_form',
    idempotencyKey: 'dedup_test_key_01',
    dependsOn: [],
    actorEmail: 'owner@test',
  });
  assert.equal(secondRun.ok, true);
  assert.equal(secondRun.deduplicated, true);
  assert.equal(secondRun.job?.id, firstRun.job?.id);

  // Dependency check rejects missing dependency
  const badDep = await dispatchOrchestratorJob({
    channelId: AUTHORIZED_CHANNEL.channelId,
    agentId: 'video-strategy-planner',
    jobType: 'plan_week',
    topic: 'Weekly Plan',
    format: 'short',
    dependsOn: ['job_missing_999'],
    actorEmail: 'owner@test',
  });
  assert.equal(badDep.ok, false);

  // Retry rejects non-failed job
  const retryNonFailed = await retryOrchestratorJob(firstRun.job!.id, 'owner@test');
  assert.equal(retryNonFailed.ok, false);

  assert.ok(listOrchestratorJobs().length >= 2);

  // 6. Firestore rules file check
  const rulesContent = fs.readFileSync('firestore.rules', 'utf8');
  assert.ok(rulesContent.includes('UCKbTLYwThc5mbGC2XlhVePA'));
  assert.ok(rulesContent.includes('abdullah369248@gmail.com'));

  console.log('Phase 1 verification suite passed: 100% checks green.');
}

runPhase1Tests().catch((err) => {
  console.error('Phase 1 test suite failed:', err);
  process.exit(1);
});
