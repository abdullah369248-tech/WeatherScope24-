import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { AUTHORIZED_CHANNEL } from '../shared/constants/channel.ts';
import { inspectCandidateGitHubRepo, scanWorkspaceForSecrets } from '../server/integrations/github/adapter.ts';
import { verifyWeatherClaimIntegrity } from '../server/integrations/weather/adapter.ts';
import { analyzeTranscriptDeadAir, lintTitleAndThumbnailPairing } from '../server/skills/adapters/youtubeAgentSkillAdapter.ts';
import { listSkills, reviewSkill, runSkillSelfTest, toggleSkillEnabled } from '../server/skills/registry.ts';
import { runSkillPipeline } from '../server/skills/skillOrchestrator.ts';
import { decideUpgradeProposal, listUpgradeProposals } from '../server/skills/upgradeAdvisor.ts';
import {
  ALL_ADAPTED_YOUTUBE_SKILLS,
  listAdaptedYouTubeSkills,
  runAdaptedYouTubeSkill,
  testAdaptedYouTubeSkill,
} from '../server/skills/youtube11/index.ts';

async function runGitHubAndSkillsTests() {
  // 1. All 20 WeatherScope skill packages + on-disk SKILL.md manifests
  const skills = listSkills();
  assert.equal(skills.length, 20);
  for (const s of skills) {
    assert.ok(fs.existsSync(path.resolve(process.cwd(), s.manifestPath)), `Missing manifest: ${s.manifestPath}`);
    assert.ok(s.restrictedAccessDenied.length >= 5, `Missing least-privilege denials on ${s.id}`);
  }

  // 2. Unreviewed skill cannot be enabled before security/owner review
  const blockedEnable = toggleSkillEnabled('video-rendering-ffmpeg', true);
  assert.equal(blockedEnable.ok, false);
  const approved = reviewSkill('video-rendering-ffmpeg', 'approved');
  assert.equal(approved.ok, true);
  const nowEnabled = toggleSkillEnabled('video-rendering-ffmpeg', true);
  assert.equal(nowEnabled.ok, true);
  // Restore to disabled so state stays clean
  toggleSkillEnabled('video-rendering-ffmpeg', false);

  // 3. Skill self-tests & sandboxed youtube-agent-skill adapters
  const seoTest = runSkillSelfTest('youtube-seo-packaging');
  assert.equal(seoTest.ok, true);
  const lintFail = lintTitleAndThumbnailPairing({
    title: 'INSANE STORM!!',
    thumbnailText: 'INSANE STORM',
  });
  assert.equal(lintFail.passed, false);
  assert.ok(lintFail.hypeWordsFound.includes('insane'));

  const edl = analyzeTranscriptDeadAir({
    transcriptText: '1\n00:00:00,000 --> 00:00:02,000\nObserved storm winds.\n\n2\n00:00:03,200 --> 00:00:04,000\num\n',
    floorSeconds: 0.35,
  });
  assert.equal(edl.cuesParsed, 2);
  assert.equal(edl.cuts.length, 2);

  // 4. Skill Orchestrator halts on failure and stops at Owner Approval Gate
  const roguePipe = await runSkillPipeline({
    channelId: 'UC_ROGUE_999',
    pipelineName: 'Rogue Test',
    topic: 'Test',
    skillIds: ['youtube-seo-packaging'],
    actorEmail: 'owner@test',
  });
  assert.equal(roguePipe.ok, false);

  const failedPipe = await runSkillPipeline({
    channelId: AUTHORIZED_CHANNEL.channelId,
    pipelineName: 'Failure Halt Test',
    topic: 'Pacific Basin Gale Warning',
    skillIds: ['weather-fact-verification', 'youtube-seo-packaging', 'youtube-video-upload'],
    simulateFailureAtSkillId: 'weather-fact-verification',
    actorEmail: 'owner@test',
  });
  assert.equal(failedPipe.ok, true);
  assert.equal(failedPipe.execution?.status, 'failed');
  assert.equal(failedPipe.execution?.steps.length, 1);

  const approvalGatePipe = await runSkillPipeline({
    channelId: AUTHORIZED_CHANNEL.channelId,
    pipelineName: 'Approval Gate Test',
    topic: 'Karachi Coastal Breeze Forecast',
    skillIds: ['weather-fact-verification', 'youtube-seo-packaging', 'youtube-video-upload'],
    actorEmail: 'owner@test',
  });
  assert.equal(approvalGatePipe.ok, true);
  assert.equal(approvalGatePipe.execution?.status, 'awaiting_approval');

  // 5. GitHub secret scanner & strict SSRF allowlist
  const scan = scanWorkspaceForSecrets();
  assert.equal(scan.clean, true, `Secret scan found issues: ${scan.findings.join('; ')}`);

  const ssrfBlocked = await inspectCandidateGitHubRepo('http://127.0.0.1:8080/secret');
  assert.equal(ssrfBlocked.ok, false);

  // 6. Self-upgrading branch proposals include feature/adapt-11-youtube-skills and require owner approval
  const proposals = listUpgradeProposals();
  const adaptPr = proposals.find((p) => p.targetBranch === 'feature/adapt-11-youtube-skills');
  assert.ok(adaptPr, 'Expected feature/adapt-11-youtube-skills PR proposal');
  const prDecision = decideUpgradeProposal(adaptPr.id, 'approved');
  assert.equal(prDecision.ok, true);
  assert.equal(prDecision.proposal?.approvalStatus, 'approved');

  // 7. All 11 adapted YouTube agent skills registered and independently passing selfTest()
  assert.equal(ALL_ADAPTED_YOUTUBE_SKILLS.length, 11);
  assert.equal(listAdaptedYouTubeSkills().length, 11);
  for (const sk of ALL_ADAPTED_YOUTUBE_SKILLS) {
    const testOut = await testAdaptedYouTubeSkill(sk.id, 'owner@test');
    assert.equal(testOut.ok, true, `Failed calling selfTest for ${sk.id}`);
    assert.equal(testOut.passed, true, `Self-test failed for ${sk.id}: ${testOut.detail}`);
  }

  // 8. Weather Claim Guard blocks unverified figures & certainty inflation
  const mockSources = [
    {
      id: 'src_tokyo',
      title: 'Tokyo, Japan Official Model Forecast',
      publisher: 'MET Norway',
      sourceUrl: 'https://api.met.no/weatherapi/locationforecast/2.0/compact?lat=35.6762&lon=139.6503',
      classification: 'official_forecast' as const,
      weatherCategory: 'forecast' as const,
      forecastPeriod: '2026-11-29T18:00Z to 2026-11-30T00:00Z',
      location: 'Tokyo, Japan',
      eventTime: '2026-11-29T18:00Z',
      publishedTime: '2026-11-29T17:00Z',
      retrievedTime: '2026-11-29T17:05Z',
      timezone: 'Asia/Tokyo',
      confidence: 'high' as const,
      limitations: 'Official numerical forecast.',
      summary: 'Forecast snapshot: 14.2 C, wind 4.1 m/s, 6h precip 0 mm.',
    },
  ];
  const fabricatedClaim = verifyWeatherClaimIntegrity({
    draftText: 'Guaranteed to hit Tokyo with 210 mm rainfall and 4 deaths tonight.',
    sources: mockSources,
  });
  assert.equal(fabricatedClaim.passed, false);
  assert.ok(fabricatedClaim.unverifiedFigures.length >= 2);
  assert.ok(fabricatedClaim.forecastCertaintyFlags.length >= 1);

  // 9. Honest Not configured & Needs approval enforcement on adapted skills
  const planPending = await runAdaptedYouTubeSkill('yt-plan', {
    channelId: AUTHORIZED_CHANNEL.channelId,
    region: 'Global',
    ownerApproved: false,
    sourcesOverride: mockSources,
    actorEmail: 'owner@test',
  });
  assert.equal(planPending.ok, true);
  assert.equal(planPending.result?.status, 'Needs approval');

  const rogueAdapted = await runAdaptedYouTubeSkill('yt-script', {
    channelId: 'UC_ROGUE_CHANNEL',
    region: 'Global',
    actorEmail: 'owner@test',
  });
  assert.equal(rogueAdapted.ok, false);

  console.log('GitHub + 20-Skill Registry + 11 Adapted YouTube Skills suite passed: 100% green.');
}

runGitHubAndSkillsTests().catch((err) => {
  console.error('GitHub + Skills test suite failed:', err);
  process.exit(1);
});
