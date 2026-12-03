import { z } from 'zod';

export const ChannelVerifySchema = z.object({
  channelId: z.string().trim().min(1).max(64),
  action: z.string().trim().min(1).max(80).default('manual_verification'),
});

export const OrchestratorDispatchSchema = z.object({
  channelId: z.string().trim().min(1).max(64),
  agentId: z.string().trim().min(1).max(64),
  jobType: z.string().trim().min(1).max(80),
  topic: z.string().trim().min(1).max(240),
  format: z.enum(['short', 'long_form']).default('short'),
  idempotencyKey: z.string().trim().min(4).max(128).optional(),
  dependsOn: z.array(z.string().trim().min(1).max(128)).max(10).default([]),
});

export const ValidateUploadMetadataSchema = z.object({
  channelId: z.string().trim().min(1).max(64),
  fileName: z.string().trim().min(1).max(200),
  mimeType: z.string().trim().min(1).max(80),
  sizeBytes: z.number().int().positive().max(2147483648),
  durationSec: z.number().nonnegative().max(43200).optional(),
  format: z.enum(['short', 'long_form']),
});

export const WeatherBriefingQuerySchema = z.object({
  region: z.string().trim().min(1).max(80).default('Global'),
});

export const SkillToggleSchema = z.object({
  skillId: z.string().trim().min(1).max(80).regex(/^[a-z0-9-]+$/),
  enabled: z.boolean(),
});

export const SkillReviewSchema = z.object({
  skillId: z.string().trim().min(1).max(80).regex(/^[a-z0-9-]+$/),
  decision: z.enum(['approved', 'rejected']),
});

export const SkillPipelineRunSchema = z.object({
  channelId: z.string().trim().min(1).max(64),
  pipelineName: z.string().trim().min(1).max(120),
  topic: z.string().trim().min(1).max(240),
  skillIds: z.array(z.string().trim().min(1).max(80).regex(/^[a-z0-9-]+$/)).min(1).max(12),
  simulateFailureAtSkillId: z.string().trim().max(80).optional(),
});

export const GitHubRepoInspectSchema = z.object({
  repoUrl: z.string().trim().url().max(300),
});

export const TitleThumbLintSchema = z.object({
  title: z.string().trim().min(1).max(120),
  thumbnailText: z.string().trim().max(120).default(''),
});

export const DeadAirScanSchema = z.object({
  transcriptText: z.string().trim().min(1).max(40000),
  floorSeconds: z.number().min(0.1).max(10).default(0.35),
});

export const UpgradeDecisionSchema = z.object({
  proposalId: z.string().trim().min(1).max(80),
  decision: z.enum(['approved', 'rejected']),
});

export const AdaptedSkillRunSchema = z.object({
  channelId: z.string().trim().min(1).max(64),
  skillId: z.enum([
    'yt-script',
    'yt-package',
    'yt-edit',
    'yt-retention',
    'yt-shorts',
    'yt-viral',
    'yt-plan',
    'yt-seo',
    'yt-comment',
    'yt-chapters',
    'yt-audit',
  ]),
  region: z.string().trim().min(1).max(80).default('Global'),
  topic: z.string().trim().max(240).optional(),
  title: z.string().trim().max(140).optional(),
  thumbnailText: z.string().trim().max(120).optional(),
  transcriptText: z.string().trim().max(40000).optional(),
  commentsText: z.string().trim().max(10000).optional(),
  retentionPoints: z
    .array(z.object({ second: z.number().nonnegative(), retentionPct: z.number().min(0).max(100) }))
    .max(200)
    .optional(),
  ownerApproved: z.boolean().default(false),
});


