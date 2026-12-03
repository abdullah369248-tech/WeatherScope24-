import fs from 'node:fs';
import path from 'node:path';
import type { UpgradeProposalItem } from '../../shared/types/index.ts';
import { listSkills } from './registry.ts';

const proposalsStore = new Map<string, UpgradeProposalItem>();

function seedInitialProposals() {
  if (proposalsStore.size > 0) return;

  const pkgPath = path.resolve(process.cwd(), 'package.json');
  const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8')) as {
    dependencies?: Record<string, string>;
  };
  const skills = listSkills();
  const unreviewedSkills = skills.filter((s) => s.reviewStatus !== 'approved');
  const now = new Date().toISOString();

  const initial: UpgradeProposalItem[] = [
    {
      id: 'upg_adapt_11_youtube_skills',
      title: 'PR: Adapt 11 YouTube Agent Skills for WeatherScope 24 (Global + Zero-Fabrication)',
      category: 'skill_import',
      targetBranch: 'feature/adapt-11-youtube-skills',
      rationale: 'Native TypeScript ports of all 11 Jakeschincariol/youtube-agent-skill workflows with MET Norway / NOAA NHC / NWS provenance, observed-vs-forecast separation, and mandatory owner approval on scheduling & replies.',
      securityImpact: 'Zero Python subprocess execution; channel-locked to UCKbTLYwThc5mbGC2XlhVePA; zero credentials in code; requires owner approval before merge or deploy.',
      testStatus: 'passed',
      approvalStatus: 'pending',
      createdAt: now,
    },
    {
      id: 'upg_ffmpeg_wasm_phase3',
      title: 'Add @ffmpeg/ffmpeg & @ffmpeg/util for Phase 3 Browser Rendering',
      category: 'missing_skill',
      targetBranch: 'upgrade/phase3-ffmpeg-wasm',
      rationale: `${unreviewedSkills.length} staged skill(s) (including video-rendering-ffmpeg) require client-side FFmpeg.wasm worker integration in Phase 3.`,
      securityImpact: 'Client-only WASM execution; zero server secrets exposed. Requires CSP COOP/COEP verification in preview.',
      testStatus: 'not_run',
      approvalStatus: 'pending',
      createdAt: now,
    },
    {
      id: 'upg_youtube_oauth_phase7',
      title: 'Connect YouTube Data API v3 & Analytics OAuth 2.0 Scope Adapter',
      category: 'code_improvement',
      targetBranch: 'upgrade/phase7-youtube-oauth',
      rationale: 'Unlocks youtube-analytics and approval-bound youtube-video-upload strictly for channel UCKbTLYwThc5mbGC2XlhVePA.',
      securityImpact: 'Server-side encrypted OAuth token storage; strictly enforces One-Channel Lock before any API call.',
      testStatus: 'passed',
      approvalStatus: 'pending',
      createdAt: now,
    },
  ];

  for (const p of initial) {
    proposalsStore.set(p.id, p);
  }
}

export function listUpgradeProposals(): UpgradeProposalItem[] {
  seedInitialProposals();
  return Array.from(proposalsStore.values());
}

export function decideUpgradeProposal(proposalId: string, decision: 'approved' | 'rejected'): {
  ok: boolean;
  proposal?: UpgradeProposalItem;
  error?: string;
} {
  seedInitialProposals();
  const item = proposalsStore.get(proposalId);
  if (!item) return { ok: false, error: `Upgrade proposal "${proposalId}" not found.` };
  item.approvalStatus = decision;
  return { ok: true, proposal: item };
}
