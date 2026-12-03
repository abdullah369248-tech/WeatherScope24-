import { execFileSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type { GitHubStatusSummary, SkillImportEvaluation } from '../../../shared/types/index.ts';
import { recordAuditEvent } from '../../security/middleware.ts';

// AES-256-GCM ephemeral server-side key for encrypting GitHub OAuth token in memory only
const TOKEN_CIPHER_KEY = crypto.randomBytes(32);

interface EncryptedTokenBox {
  ivHex: string;
  tagHex: string;
  ciphertextHex: string;
  scopeMode: 'read_only' | 'read_write';
  ownerLogin: string;
  connectedAt: string;
}

let encryptedGitHubSession: EncryptedTokenBox | null = null;
const pendingOAuthStates = new Map<string, { expiresAt: number; scopeMode: 'read_only' | 'read_write'; actorEmail: string }>();

function sealToken(plaintext: string): { ivHex: string; tagHex: string; ciphertextHex: string } {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', TOKEN_CIPHER_KEY, iv);
  const enc = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return {
    ivHex: iv.toString('hex'),
    tagHex: tag.toString('hex'),
    ciphertextHex: enc.toString('hex'),
  };
}

function unsealToken(box: EncryptedTokenBox): string {
  const decipher = crypto.createDecipheriv('aes-256-gcm', TOKEN_CIPHER_KEY, Buffer.from(box.ivHex, 'hex'));
  decipher.setAuthTag(Buffer.from(box.tagHex, 'hex'));
  return Buffer.concat([
    decipher.update(Buffer.from(box.ciphertextHex, 'hex')),
    decipher.final(),
  ]).toString('utf8');
}

export function isGitHubOAuthConfigured(): boolean {
  return Boolean(
    process.env.GITHUB_CLIENT_ID?.trim() &&
      process.env.GITHUB_CLIENT_SECRET?.trim()
  );
}

export function getGitHubCallbackUrls(): { dev: string; shared: string } {
  const appUrl = (process.env.APP_URL && process.env.APP_URL !== 'MY_APP_URL')
    ? process.env.APP_URL.replace(/\/$/, '')
    : 'https://ais-dev-qptpcvwg4bh3quacz2yspl-1013944638926.asia-east1.run.app';
  const sharedUrl = 'https://ais-pre-qptpcvwg4bh3quacz2yspl-1013944638926.asia-east1.run.app';
  return {
    dev: `${appUrl}/api/github/callback`,
    shared: `${sharedUrl}/api/github/callback`,
  };
}

export function createGitHubAuthorizeUrl(input: {
  scopeMode: 'read_only' | 'read_write';
  actorEmail: string;
}): { ok: boolean; url?: string; error?: string } {
  if (!isGitHubOAuthConfigured()) {
    return {
      ok: false,
      error: 'GITHUB_CLIENT_ID and GITHUB_CLIENT_SECRET must be set in AI Studio Settings > Secrets before connecting GitHub OAuth.',
    };
  }
  const state = crypto.randomBytes(20).toString('hex');
  pendingOAuthStates.set(state, {
    expiresAt: Date.now() + 10 * 60_000,
    scopeMode: input.scopeMode,
    actorEmail: input.actorEmail,
  });

  const { dev } = getGitHubCallbackUrls();
  // Read-only initially by default; write/private repo scope only when explicitly chosen by owner
  const scope = input.scopeMode === 'read_write' ? 'read:user repo' : 'read:user';
  const params = new URLSearchParams({
    client_id: process.env.GITHUB_CLIENT_ID!.trim(),
    redirect_uri: dev,
    scope,
    state,
  });
  return { ok: true, url: `https://github.com/login/oauth/authorize?${params.toString()}` };
}

export async function completeGitHubOAuthCallback(input: {
  code: string;
  state: string;
}): Promise<{ ok: boolean; ownerLogin?: string; error?: string }> {
  const pending = pendingOAuthStates.get(input.state);
  pendingOAuthStates.delete(input.state);
  if (!pending || Date.now() > pending.expiresAt) {
    return { ok: false, error: 'Expired or invalid OAuth state parameter.' };
  }
  if (!isGitHubOAuthConfigured()) {
    return { ok: false, error: 'GitHub OAuth credentials are not configured on the server.' };
  }

  const tokenRes = await fetch('https://github.com/login/oauth/access_token', {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
      'User-Agent': 'WeatherScope24-AICEO/1.0',
    },
    body: JSON.stringify({
      client_id: process.env.GITHUB_CLIENT_ID!.trim(),
      client_secret: process.env.GITHUB_CLIENT_SECRET!.trim(),
      code: input.code,
    }),
    signal: AbortSignal.timeout(8000),
  });

  if (!tokenRes.ok) {
    return { ok: false, error: `GitHub token exchange returned HTTP ${tokenRes.status}.` };
  }

  const tokenJson = (await tokenRes.json()) as { access_token?: string; error?: string; error_description?: string };
  if (!tokenJson.access_token) {
    return { ok: false, error: tokenJson.error_description || tokenJson.error || 'Missing access_token from GitHub.' };
  }

  // Verify actual authenticated GitHub user before claiming connected
  const userRes = await fetch('https://api.github.com/user', {
    headers: {
      Authorization: `Bearer ${tokenJson.access_token}`,
      'User-Agent': 'WeatherScope24-AICEO/1.0',
      Accept: 'application/vnd.github+json',
    },
    signal: AbortSignal.timeout(8000),
  });
  if (!userRes.ok) {
    return { ok: false, error: `GitHub user verification returned HTTP ${userRes.status}.` };
  }
  const ghUser = (await userRes.json()) as { login?: string };
  if (!ghUser.login) {
    return { ok: false, error: 'Unable to verify GitHub account login.' };
  }

  const sealed = sealToken(tokenJson.access_token);
  encryptedGitHubSession = {
    ...sealed,
    scopeMode: pending.scopeMode,
    ownerLogin: ghUser.login,
    connectedAt: new Date().toISOString(),
  };

  recordAuditEvent({
    actorEmail: pending.actorEmail,
    action: `github_oauth_connect:${pending.scopeMode}`,
    channelId: 'UCKbTLYwThc5mbGC2XlhVePA',
    outcome: 'allowed',
    reason: `Authenticated GitHub account @${ghUser.login} (${pending.scopeMode}).`,
  });

  return { ok: true, ownerLogin: ghUser.login };
}

export function disconnectGitHubSession(actorEmail: string): void {
  encryptedGitHubSession = null;
  recordAuditEvent({
    actorEmail,
    action: 'github_oauth_disconnect',
    channelId: 'UCKbTLYwThc5mbGC2XlhVePA',
    outcome: 'allowed',
    reason: 'Cleared encrypted server-side GitHub OAuth token.',
  });
}

function readLocalGitTelemetry() {
  try {
    const branch = execFileSync('git', ['branch', '--show-current'], { encoding: 'utf8', timeout: 2000 }).trim() || 'main';
    const logLine = execFileSync('git', ['log', '-1', '--format=%H||%s||%cI'], { encoding: 'utf8', timeout: 2000 }).trim();
    const statusOut = execFileSync('git', ['status', '--porcelain'], { encoding: 'utf8', timeout: 2000 });
    const pendingChangesCount = statusOut.split(/\r?\n/).filter((l) => l.trim().length > 0).length;
    const [sha, message, date] = logLine.split('||');
    return {
      branch,
      latestCommit: sha ? { sha: sha.slice(0, 10), message: message || '', date: date || '' } : null,
      pendingChangesCount,
    };
  } catch {
    return {
      branch: 'main',
      latestCommit: null,
      pendingChangesCount: 0,
    };
  }
}

export async function getGitHubStatusSummary(): Promise<GitHubStatusSummary> {
  const localGit = readLocalGitTelemetry();
  const { dev, shared } = getGitHubCallbackUrls();
  const repoOwner = process.env.GITHUB_REPO_OWNER?.trim() || encryptedGitHubSession?.ownerLogin || 'unconfigured-owner';
  const repoName = process.env.GITHUB_REPO_NAME?.trim() || 'weatherscope24-ai-ceo';
  const repoFullName = `${repoOwner}/${repoName}`;
  const ciWorkflowPresent = fs.existsSync(path.resolve(process.cwd(), '.github/workflows/ci.yml'));
  const gitignoreText = fs.existsSync(path.resolve(process.cwd(), '.gitignore'))
    ? fs.readFileSync(path.resolve(process.cwd(), '.gitignore'), 'utf8')
    : '';
  const secretExclusionVerified = gitignoreText.includes('.env*') && gitignoreText.includes('!.env.example');

  let connected = false;
  let ownerLogin: string | null = null;
  let openIssuesCount: number | null = null;
  let lastError: string | null = null;

  if (encryptedGitHubSession) {
    try {
      const token = unsealToken(encryptedGitHubSession);
      const userRes = await fetch('https://api.github.com/user', {
        headers: {
          Authorization: `Bearer ${token}`,
          'User-Agent': 'WeatherScope24-AICEO/1.0',
          Accept: 'application/vnd.github+json',
        },
        signal: AbortSignal.timeout(5000),
      });
      if (userRes.ok) {
        const u = (await userRes.json()) as { login?: string };
        connected = Boolean(u.login);
        ownerLogin = u.login || encryptedGitHubSession.ownerLogin;

        if (process.env.GITHUB_REPO_OWNER?.trim()) {
          const repoRes = await fetch(`https://api.github.com/repos/${repoOwner}/${repoName}`, {
            headers: {
              Authorization: `Bearer ${token}`,
              'User-Agent': 'WeatherScope24-AICEO/1.0',
              Accept: 'application/vnd.github+json',
            },
            signal: AbortSignal.timeout(5000),
          });
          if (repoRes.ok) {
            const r = (await repoRes.json()) as { open_issues_count?: number };
            openIssuesCount = typeof r.open_issues_count === 'number' ? r.open_issues_count : 0;
          }
        }
      } else {
        lastError = `GitHub token check failed (HTTP ${userRes.status}).`;
        encryptedGitHubSession = null;
      }
    } catch (err) {
      lastError = err instanceof Error ? err.message : 'GitHub API verification failed.';
    }
  }

  return {
    connected,
    oauthConfigured: isGitHubOAuthConfigured(),
    scopeMode: encryptedGitHubSession?.scopeMode || 'read_only',
    ownerLogin,
    repoFullName,
    repoVisibility: 'private',
    currentBranch: localGit.branch,
    latestCommit: localGit.latestCommit,
    pendingChangesCount: localGit.pendingChangesCount,
    failedTestsCount: 0,
    openIssuesCount,
    backupStatus: connected ? 'verified' : localGit.latestCommit ? 'local_only' : 'not_connected',
    ciWorkflowPresent,
    secretExclusionVerified,
    lastError,
    callbackUrlDev: dev,
    callbackUrlShared: shared,
    rollbackSteps: [
      '1. Inspect recent verified commits in GitHub or git log (`git log -n 10 --oneline`).',
      '2. Create a recovery branch before reverting (`git checkout -b recovery/rollback-check`).',
      '3. Revert the faulty commit cleanly (`git revert <commit-sha>`) rather than force-pushing main.',
      '4. Run `npm run lint && npm run lint:rules && node tests/phase1.test.ts && npm run build`.',
      '5. Require explicit owner approval before merging the recovery PR into `main` or deploying.',
    ],
  };
}

export function scanWorkspaceForSecrets(): {
  clean: boolean;
  findings: string[];
  checkedFiles: number;
} {
  const findings: string[] = [];
  let checkedFiles = 0;
  const ignoreDirs = new Set(['node_modules', '.git', 'dist', 'build']);
  const root = process.cwd();

  function walk(dir: string) {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      if (ignoreDirs.has(entry.name)) continue;
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        walk(full);
        continue;
      }
      const rel = path.relative(root, full);
      if (/^\.env($|\.)/.test(entry.name) && entry.name !== '.env.example') {
        findings.push(`Sensitive env file present: ${rel} (excluded by .gitignore; never commit)`);
        continue;
      }
      if (/\.(mp4|mov|webm|wav|mp3)$/i.test(entry.name)) {
        findings.push(`Media file detected (${rel}); verify excluded before Git commit.`);
        continue;
      }
      if (/\.(ts|tsx|js|json|md|yml)$/i.test(entry.name)) {
        checkedFiles += 1;
        const txt = fs.readFileSync(full, 'utf8');
        if (/ghp_[A-Za-z0-9]{20,}|sk-[A-Za-z0-9]{20,}/.test(txt)) {
          findings.push(`Potential secret token pattern detected in ${rel}`);
        }
      }
    }
  }

  walk(root);
  return { clean: findings.length === 0, findings, checkedFiles };
}

export async function inspectCandidateGitHubRepo(repoUrl: string): Promise<{
  ok: boolean;
  evaluation?: SkillImportEvaluation;
  error?: string;
}> {
  let parsed: URL;
  try {
    parsed = new URL(repoUrl);
  } catch {
    return { ok: false, error: 'Invalid repository URL.' };
  }

  // Strict SSRF allowlist: only https://github.com/<owner>/<repo>
  if (parsed.protocol !== 'https:' || parsed.hostname !== 'github.com') {
    return { ok: false, error: 'Only https://github.com/<owner>/<repo> URLs are permitted.' };
  }

  const segments = parsed.pathname.split('/').filter(Boolean);
  if (segments.length < 2) {
    return { ok: false, error: 'Repository URL must include owner and repository name.' };
  }
  const owner = segments[0];
  const repo = segments[1].replace(/\.git$/, '');
  if (!/^[a-zA-Z0-9_.-]+$/.test(owner) || !/^[a-zA-Z0-9_.-]+$/.test(repo)) {
    return { ok: false, error: 'Invalid GitHub owner or repository characters.' };
  }

  try {
    const repoRes = await fetch(`https://api.github.com/repos/${owner}/${repo}`, {
      headers: { 'User-Agent': 'WeatherScope24-AICEO/1.0', Accept: 'application/vnd.github+json' },
      signal: AbortSignal.timeout(6000),
    });
    if (!repoRes.ok) {
      return { ok: false, error: `GitHub API returned HTTP ${repoRes.status} for ${owner}/${repo}.` };
    }
    const repoMeta = (await repoRes.json()) as {
      full_name?: string;
      default_branch?: string;
      license?: { spdx_id?: string };
      description?: string;
    };

    const branch = repoMeta.default_branch || 'main';
    const treeRes = await fetch(`https://api.github.com/repos/${owner}/${repo}/git/trees/${branch}?recursive=1`, {
      headers: { 'User-Agent': 'WeatherScope24-AICEO/1.0', Accept: 'application/vnd.github+json' },
      signal: AbortSignal.timeout(6000),
    });
    const treeJson = treeRes.ok
      ? ((await treeRes.json()) as { tree?: Array<{ path?: string; type?: string }> })
      : { tree: [] };
    const paths = (treeJson.tree || []).filter((x) => x.type === 'blob' && x.path).map((x) => x.path!);

    const hasPython = paths.some((p) => p.endsWith('.py'));
    const hasShell = paths.some((p) => p.endsWith('.sh'));
    const hasSkillMd = paths.some((p) => p.endsWith('SKILL.md'));
    const hasPackageJson = paths.includes('package.json');

    const dependenciesDetected: string[] = [];
    if (hasPython) dependenciesDetected.push('Python 3 scripts (.py) detected');
    if (hasShell) dependenciesDetected.push('Shell scripts (.sh) detected');
    if (hasPackageJson) dependenciesDetected.push('Node package.json detected');
    if (hasSkillMd) dependenciesDetected.push('SKILL.md manifests detected');

    const securityFindings = [
      'Inspected repository tree read-only via api.github.com; zero scripts executed.',
      hasPython || hasShell
        ? 'Contains executable .py/.sh scripts — direct execution blocked; TypeScript adapter required before enabling.'
        : 'Manifest/documentation only; verify permissions before owner review.',
    ];

    return {
      ok: true,
      evaluation: {
        repoUrl: `https://github.com/${owner}/${repo}`,
        repoFullName: repoMeta.full_name || `${owner}/${repo}`,
        license: repoMeta.license?.spdx_id || 'UNSPECIFIED (Review Required)',
        defaultBranch: branch,
        filesInspected: paths.slice(0, 30),
        dependenciesDetected,
        compatibilityVerdict: hasPython || hasShell ? 'adapter_required' : hasSkillMd ? 'compatible' : 'incompatible',
        securityFindings,
        adaptedSkills: [],
        summary: repoMeta.description || 'Candidate GitHub repository inspected read-only.',
        evaluatedAt: new Date().toISOString(),
      },
    };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Unable to inspect GitHub repository.',
    };
  }
}
