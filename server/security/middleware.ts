import crypto from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';
import { AUTHORIZED_CHANNEL, BOOTSTRAPPED_OWNER_EMAIL, isAuthorizedChannelId } from '../../shared/constants/channel.ts';
import type { SecurityAuditEntry } from '../../shared/types/index.ts';
import firebaseConfig from '../../firebase-applet-config.json' with { type: 'json' };

const auditLogBuffer: SecurityAuditEntry[] = [];
const MAX_AUDIT_BUFFER = 200;

export function recordAuditEvent(entry: Omit<SecurityAuditEntry, 'id' | 'createdAt'>): SecurityAuditEntry {
  const full: SecurityAuditEntry = {
    id: `aud_${crypto.randomUUID().slice(0, 12)}`,
    createdAt: new Date().toISOString(),
    ...entry,
  };
  auditLogBuffer.unshift(full);
  if (auditLogBuffer.length > MAX_AUDIT_BUFFER) {
    auditLogBuffer.length = MAX_AUDIT_BUFFER;
  }
  return full;
}

export function getAuditEvents(): SecurityAuditEntry[] {
  return [...auditLogBuffer];
}

export function applySecurityHeaders(_req: Request, res: Response, next: NextFunction): void {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=()');
  next();
}

const rateBuckets = new Map<string, { count: number; resetAt: number }>();

export function apiRateLimiter(windowMs = 60_000, maxRequests = 120) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const key = req.ip || 'unknown';
    const now = Date.now();
    const bucket = rateBuckets.get(key);
    if (!bucket || now > bucket.resetAt) {
      rateBuckets.set(key, { count: 1, resetAt: now + windowMs });
      next();
      return;
    }
    bucket.count += 1;
    if (bucket.count > maxRequests) {
      res.status(429).json({
        error: 'Rate limit exceeded. Please wait a moment before sending more requests.',
      });
      return;
    }
    next();
  };
}

let cachedCerts: Record<string, string> = {};
let certsExpiresAt = 0;

async function getGoogleSecureTokenCerts(): Promise<Record<string, string>> {
  const now = Date.now();
  if (now < certsExpiresAt && Object.keys(cachedCerts).length > 0) {
    return cachedCerts;
  }
  const resp = await fetch(
    'https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com',
    { signal: AbortSignal.timeout(5000) }
  );
  if (!resp.ok) {
    throw new Error(`Failed to fetch Google public keys (${resp.status})`);
  }
  const cacheControl = resp.headers.get('cache-control') || '';
  const maxAgeMatch = /max-age=(\d+)/.exec(cacheControl);
  const maxAgeSec = maxAgeMatch ? Number(maxAgeMatch[1]) : 3600;
  cachedCerts = (await resp.json()) as Record<string, string>;
  certsExpiresAt = now + maxAgeSec * 1000;
  return cachedCerts;
}

function decodeBase64Url(segment: string): Buffer {
  const normalized = segment.replace(/-/g, '+').replace(/_/g, '/');
  const padded = normalized.padEnd(normalized.length + ((4 - (normalized.length % 4)) % 4), '=');
  return Buffer.from(padded, 'base64');
}

export interface VerifiedOwner {
  uid: string;
  email: string;
}

export async function verifyFirebaseBearerToken(authHeader: string | undefined): Promise<VerifiedOwner | null> {
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return null;
  }
  const token = authHeader.slice('Bearer '.length).trim();
  const parts = token.split('.');
  if (parts.length !== 3) {
    return null;
  }

  try {
    const [headerB64, payloadB64, signatureB64] = parts;
    const header = JSON.parse(decodeBase64Url(headerB64).toString('utf8')) as { alg?: string; kid?: string };
    const payload = JSON.parse(decodeBase64Url(payloadB64).toString('utf8')) as {
      aud?: string;
      iss?: string;
      sub?: string;
      exp?: number;
      email?: string;
      email_verified?: boolean;
    };

    if (header.alg !== 'RS256' || !header.kid) {
      return null;
    }
    const expectedProjectId = firebaseConfig.projectId;
    const nowSec = Math.floor(Date.now() / 1000);
    if (
      payload.aud !== expectedProjectId ||
      payload.iss !== `https://securetoken.google.com/${expectedProjectId}` ||
      !payload.sub ||
      !payload.exp ||
      payload.exp <= nowSec ||
      payload.email_verified !== true ||
      payload.email !== BOOTSTRAPPED_OWNER_EMAIL
    ) {
      return null;
    }

    const certs = await getGoogleSecureTokenCerts();
    const certPem = certs[header.kid];
    if (!certPem) {
      return null;
    }

    const verifier = crypto.createVerify('RSA-SHA256');
    verifier.update(`${headerB64}.${payloadB64}`);
    verifier.end();
    const isValidSig = verifier.verify(certPem, decodeBase64Url(signatureB64));
    if (!isValidSig) {
      return null;
    }

    return { uid: payload.sub, email: payload.email };
  } catch {
    return null;
  }
}

export interface AuthenticatedRequest extends Request {
  owner?: VerifiedOwner;
}

export async function requireOwnerAuth(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const owner = await verifyFirebaseBearerToken(req.headers.authorization);
    if (!owner) {
      recordAuditEvent({
        actorEmail: 'unauthenticated',
        action: `${req.method} ${req.path}`,
        channelId: AUTHORIZED_CHANNEL.channelId,
        outcome: 'blocked',
        reason: 'Missing or unverified owner Bearer token',
      });
      res.status(401).json({
        error: 'Owner Google authentication is required for this operation.',
      });
      return;
    }
    req.owner = owner;
    next();
  } catch (err) {
    res.status(401).json({
      error: err instanceof Error ? err.message : 'Token verification failed.',
    });
  }
}

export function assertLockedChannel(channelId: string, actorEmail: string, action: string): { allowed: boolean; reason?: string } {
  if (!isAuthorizedChannelId(channelId)) {
    const reason = `Channel ID "${channelId || 'empty'}" rejected. WeatherScope 24 AI CEO is permanently locked to ${AUTHORIZED_CHANNEL.channelId} (${AUTHORIZED_CHANNEL.channelHandle}).`;
    recordAuditEvent({
      actorEmail,
      action,
      channelId: channelId || 'unknown',
      outcome: 'blocked',
      reason,
    });
    return { allowed: false, reason };
  }
  recordAuditEvent({
    actorEmail,
    action,
    channelId,
    outcome: 'allowed',
    reason: 'Verified authorized WeatherScope 24 channel lock.',
  });
  return { allowed: true };
}
