import type { SkillImportEvaluation } from '../../../shared/types/index.ts';

/**
 * Evaluated inspection record for https://github.com/Jakeschincariol/youtube-agent-skill
 * Preserves the original MIT repository as a reference and adapts safe, deterministic
 * algorithms into sandboxed TypeScript (zero arbitrary Python/shell execution).
 */
export const YOUTUBE_AGENT_SKILL_EVALUATION: SkillImportEvaluation = {
  repoUrl: 'https://github.com/Jakeschincariol/youtube-agent-skill',
  repoFullName: 'Jakeschincariol/youtube-agent-skill',
  license: 'MIT',
  defaultBranch: 'main',
  filesInspected: [
    'README.md',
    '.claude-plugin/plugin.json',
    'skills/yt-audit/SKILL.md',
    'skills/yt-package/SKILL.md',
    'skills/yt-package/title.py',
    'skills/yt-retention/SKILL.md',
    'skills/yt-retention/retention.py',
    'skills/yt-edit/SKILL.md',
    'skills/yt-edit/deadair.py',
    'skills/yt-script/hookscore.py',
    'skills/yt-chapters/chapters.py',
    'skills/yt-viral/swipe.py',
  ],
  dependenciesDetected: [
    'Claude Code plugin manifest (.claude-plugin/plugin.json)',
    'Python 3 stdlib scripts (json, re, sys, os)',
    'Assumes local ~/.claude/youtube/voice.md profile',
  ],
  compatibilityVerdict: 'adapter_required',
  securityFindings: [
    'Inspected Python scripts use stdlib only (no external network exfiltration found).',
    'Direct execution incompatible with Google AI Studio Node/browser sandbox and ~/.claude filesystem assumptions.',
    'Unreviewed external scripts are NEVER executed directly; pure TypeScript adapters created instead.',
  ],
  adaptedSkills: ['youtube-seo-packaging', 'youtube-retention-analysis', 'professional-video-editing'],
  summary:
    'MIT-licensed YouTube workflow pack. Built sandboxed TypeScript adapters for Title/Thumbnail Pairing Linter (title.py rules) and Transcript Dead-Air EDL Analyzer (deadair.py rules) without running external Python scripts.',
  evaluatedAt: '2026-11-29T11:15:00.000Z',
};

const HYPE_WORDS = new Set([
  'amazing',
  'incredible',
  'insane',
  'crazy',
  'huge',
  'massive',
  'ultimate',
  'best',
  'powerful',
  'secret',
  'revolutionary',
  'mindblowing',
  'epic',
  'shocking',
  'unbelievable',
]);

export interface TitleThumbLintResult {
  titleLength: number;
  mobileSafe: boolean;
  desktopSafe: boolean;
  withinHardLimit: boolean;
  overlapRatio: number;
  hypeWordsFound: string[];
  warnings: string[];
  passed: boolean;
  adapterSource: string;
}

export function lintTitleAndThumbnailPairing(input: {
  title: string;
  thumbnailText: string;
}): TitleThumbLintResult {
  const title = input.title.trim();
  const thumb = input.thumbnailText.trim();
  const titleWords = title
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length > 2);
  const thumbWords = thumb
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length > 2);

  const thumbSet = new Set(thumbWords);
  const sharedWords = titleWords.filter((w) => thumbSet.has(w));
  const overlapRatio = thumbWords.length > 0 ? Number((sharedWords.length / thumbWords.length).toFixed(2)) : 0;

  const hypeWordsFound = titleWords.filter((w) => HYPE_WORDS.has(w));
  const mobileSafe = title.length <= 40;
  const desktopSafe = title.length <= 60;
  const withinHardLimit = title.length <= 100;

  const warnings: string[] = [];
  if (!withinHardLimit) warnings.push(`Title exceeds YouTube 100-char limit (${title.length} chars).`);
  else if (!desktopSafe) warnings.push(`Title exceeds 60-char desktop truncation target (${title.length} chars).`);
  else if (!mobileSafe) warnings.push(`Title exceeds 40-char mobile home-feed safe target (${title.length} chars).`);

  if (thumb.length > 0 && overlapRatio >= 0.5) {
    warnings.push(
      `Thumbnail text repeats ${Math.round(overlapRatio * 100)}% of title words; differentiate visual hook from title.`
    );
  }
  if (hypeWordsFound.length > 0) {
    warnings.push(
      `Avoid unverified hype words (${hypeWordsFound.join(', ')}) to uphold WeatherScope 24 editorial credibility.`
    );
  }

  return {
    titleLength: title.length,
    mobileSafe,
    desktopSafe,
    withinHardLimit,
    overlapRatio,
    hypeWordsFound,
    warnings,
    passed: withinHardLimit && overlapRatio < 0.5 && hypeWordsFound.length === 0,
    adapterSource: 'Sandboxed TS adapter (MIT: Jakeschincariol/youtube-agent-skill/yt-package)',
  };
}

const FILLER_REGEX = /^[\s,.-]*((um+|uh+|er+|ah+|so|okay|ok|right|yeah|like|anyway|basically|actually|you know|i mean)[\s,.-]*)+$/i;

export interface DeadAirCut {
  type: 'DEAD_AIR' | 'FILLER' | 'REPEAT_START';
  startSec: number;
  endSec: number;
  durationSec: number;
  detail: string;
}

export interface DeadAirScanResult {
  cuesParsed: number;
  cuts: DeadAirCut[];
  totalRemovableSec: number;
  adapterSource: string;
}

function parseTimestampToSec(ts: string): number {
  const clean = ts.trim().replace(',', '.');
  const parts = clean.split(':').map(Number);
  if (parts.length === 3 && parts.every((n) => !Number.isNaN(n))) {
    return parts[0] * 3600 + parts[1] * 60 + parts[2];
  }
  if (parts.length === 2 && parts.every((n) => !Number.isNaN(n))) {
    return parts[0] * 60 + parts[1];
  }
  return 0;
}

export function analyzeTranscriptDeadAir(input: {
  transcriptText: string;
  floorSeconds: number;
}): DeadAirScanResult {
  const lines = input.transcriptText.split(/\r?\n/);
  const cues: Array<{ startSec: number; endSec: number; text: string }> = [];

  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i].trim();
    const match = /^(\d{1,2}:?\d{2}:\d{2}[.,]\d{3})\s*-->\s*(\d{1,2}:?\d{2}:\d{2}[.,]\d{3})/.exec(line);
    if (match) {
      const startSec = parseTimestampToSec(match[1]);
      const endSec = parseTimestampToSec(match[2]);
      const textLines: string[] = [];
      let j = i + 1;
      while (j < lines.length && lines[j].trim() !== '') {
        textLines.push(lines[j].trim());
        j += 1;
      }
      cues.push({ startSec, endSec, text: textLines.join(' ') });
      i = j;
    }
  }

  const cuts: DeadAirCut[] = [];
  for (let i = 0; i < cues.length; i += 1) {
    const cue = cues[i];
    if (i > 0) {
      const gap = Number((cue.startSec - cues[i - 1].endSec).toFixed(2));
      if (gap >= input.floorSeconds) {
        cuts.push({
          type: 'DEAD_AIR',
          startSec: cues[i - 1].endSec,
          endSec: cue.startSec,
          durationSec: gap,
          detail: `Silence gap of ${gap}s before "${cue.text.slice(0, 48)}"`,
        });
      }
    }
    if (FILLER_REGEX.test(cue.text)) {
      const dur = Number(Math.max(0, cue.endSec - cue.startSec).toFixed(2));
      cuts.push({
        type: 'FILLER',
        startSec: cue.startSec,
        endSec: cue.endSec,
        durationSec: dur,
        detail: `Filler-only cue: "${cue.text}"`,
      });
    }
    if (i > 0) {
      const prevFirst3 = cues[i - 1].text.toLowerCase().split(/\s+/).slice(0, 3).join(' ');
      const curFirst3 = cue.text.toLowerCase().split(/\s+/).slice(0, 3).join(' ');
      if (prevFirst3.length > 6 && prevFirst3 === curFirst3) {
        const dur = Number(Math.max(0, cues[i - 1].endSec - cues[i - 1].startSec).toFixed(2));
        cuts.push({
          type: 'REPEAT_START',
          startSec: cues[i - 1].startSec,
          endSec: cues[i - 1].endSec,
          durationSec: dur,
          detail: `Possible restarted take starting with "${prevFirst3}"`,
        });
      }
    }
  }

  const totalRemovableSec = Number(cuts.reduce((acc, c) => acc + c.durationSec, 0).toFixed(2));

  return {
    cuesParsed: cues.length,
    cuts,
    totalRemovableSec,
    adapterSource: 'Sandboxed TS adapter (MIT: Jakeschincariol/youtube-agent-skill/yt-edit)',
  };
}
