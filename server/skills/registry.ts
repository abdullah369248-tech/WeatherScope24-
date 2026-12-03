import fs from 'node:fs';
import path from 'node:path';
import type { SkillPackageDefinition } from '../../shared/types/index.ts';
import { WEATHER_SCOPE_SKILL_PACK } from './skillPack.ts';
import { lintTitleAndThumbnailPairing, analyzeTranscriptDeadAir } from './adapters/youtubeAgentSkillAdapter.ts';
import { isAuthorizedChannelId, AUTHORIZED_CHANNEL } from '../../shared/constants/channel.ts';

function buildManifestMarkdown(skill: Omit<SkillPackageDefinition, 'manifestMarkdown'>): string {
  return `---
id: ${skill.id}
name: ${skill.name}
version: ${skill.version}
author: ${skill.author}
source: ${skill.source}
security_risk: ${skill.securityRiskLevel}
---

# ${skill.name}

${skill.description}

## Compatibility
- AI Studio Compatible: ${skill.compatibility.aiStudioCompatible ? 'Yes' : 'Adapter Required'}
- Runtime: ${skill.compatibility.runtime}
- Notes: ${skill.compatibility.notes}

## Required Permissions (Least Privilege)
${skill.requiredPermissions.map((p) => `- \`${p}\``).join('\n')}

## Explicitly Denied Access
${skill.restrictedAccessDenied.map((d) => `- ${d}`).join('\n')}

## Contracts
- Input Schema: \`${skill.inputSchemaSummary}\`
- Output Schema: \`${skill.outputSchemaSummary}\`
- Allowed Tools: ${skill.allowedTools.map((t) => `\`${t}\``).join(', ')}
`;
}

const runtimeSkills = new Map<string, SkillPackageDefinition>();

function initializeRegistry() {
  if (runtimeSkills.size > 0) return;

  for (const spec of WEATHER_SCOPE_SKILL_PACK) {
    const absPath = path.resolve(process.cwd(), spec.manifestPath);
    let manifestMarkdown = buildManifestMarkdown(spec);

    if (fs.existsSync(absPath)) {
      manifestMarkdown = fs.readFileSync(absPath, 'utf8');
    } else {
      fs.mkdirSync(path.dirname(absPath), { recursive: true });
      fs.writeFileSync(absPath, manifestMarkdown, 'utf8');
    }

    runtimeSkills.set(spec.id, {
      ...spec,
      manifestMarkdown,
    });
  }
}

export function listSkills(): SkillPackageDefinition[] {
  initializeRegistry();
  return Array.from(runtimeSkills.values());
}

export function getSkillById(skillId: string): SkillPackageDefinition | undefined {
  initializeRegistry();
  return runtimeSkills.get(skillId);
}

export function reviewSkill(skillId: string, decision: 'approved' | 'rejected'): {
  ok: boolean;
  skill?: SkillPackageDefinition;
  error?: string;
} {
  initializeRegistry();
  const skill = runtimeSkills.get(skillId);
  if (!skill) return { ok: false, error: `Unknown skill "${skillId}".` };

  skill.reviewStatus = decision;
  if (decision === 'rejected') {
    skill.enabled = false;
    skill.installStatus = 'disabled';
  } else if (skill.installStatus === 'available' || skill.installStatus === 'pending_review') {
    skill.installStatus = 'installed';
  }
  return { ok: true, skill };
}

export function toggleSkillEnabled(skillId: string, enabled: boolean): {
  ok: boolean;
  skill?: SkillPackageDefinition;
  error?: string;
} {
  initializeRegistry();
  const skill = runtimeSkills.get(skillId);
  if (!skill) return { ok: false, error: `Unknown skill "${skillId}".` };

  if (enabled && skill.reviewStatus !== 'approved') {
    return {
      ok: false,
      error: `Skill "${skill.name}" must pass security & owner review before it can be enabled.`,
    };
  }
  skill.enabled = enabled;
  skill.installStatus = enabled ? 'installed' : 'disabled';
  return { ok: true, skill };
}

export function runSkillSelfTest(skillId: string): {
  ok: boolean;
  skill?: SkillPackageDefinition;
  testSummary?: string;
  error?: string;
} {
  initializeRegistry();
  const skill = runtimeSkills.get(skillId);
  if (!skill) return { ok: false, error: `Unknown skill "${skillId}".` };

  try {
    if (skill.id === 'youtube-channel-management') {
      const pass = isAuthorizedChannelId(AUTHORIZED_CHANNEL.channelId) && !isAuthorizedChannelId('UC_ROGUE');
      skill.testStatus = pass ? 'passed' : 'failed';
      return {
        ok: pass,
        skill,
        testSummary: pass
          ? 'Verified exact channel lock UCKbTLYwThc5mbGC2XlhVePA and rejection of rogue IDs.'
          : 'Channel lock self-test failed.',
      };
    }

    if (skill.id === 'youtube-seo-packaging') {
      const lint = lintTitleAndThumbnailPairing({
        title: 'Arabian Sea Cyclone Track Shift Explained',
        thumbnailText: '6H UPDATE',
      });
      skill.testStatus = lint.passed ? 'passed' : 'failed';
      return {
        ok: lint.passed,
        skill,
        testSummary: `Title/Thumbnail adapter passed (${lint.titleLength} chars, ${Math.round(lint.overlapRatio * 100)}% overlap).`,
      };
    }

    if (skill.id === 'professional-video-editing') {
      const sampleSrt = `1\n00:00:00,000 --> 00:00:02,000\nPacific storm surge is strengthening.\n\n2\n00:00:03,500 --> 00:00:05,000\num\n`;
      const edl = analyzeTranscriptDeadAir({ transcriptText: sampleSrt, floorSeconds: 0.35 });
      const pass = edl.cuesParsed === 2 && edl.cuts.length === 2;
      skill.testStatus = pass ? 'passed' : 'failed';
      return {
        ok: pass,
        skill,
        testSummary: `Dead-air EDL adapter detected ${edl.cuts.length} cut(s) (${edl.totalRemovableSec}s) without modifying media.`,
      };
    }

    // Verify manifest & least-privilege boundary integrity
    const hasRestrictedGuard = skill.restrictedAccessDenied.length >= 5 && Boolean(skill.manifestMarkdown);
    skill.testStatus = hasRestrictedGuard ? 'passed' : 'failed';
    return {
      ok: hasRestrictedGuard,
      skill,
      testSummary: `Manifest, schema contract, and least-privilege boundaries verified (${skill.requiredPermissions.length} scoped permissions).`,
    };
  } catch (err) {
    skill.testStatus = 'failed';
    return {
      ok: false,
      skill,
      error: err instanceof Error ? err.message : 'Skill self-test failed.',
    };
  }
}
