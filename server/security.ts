import type { NextFunction, Request, Response } from 'express';

export interface AuditEntry {
  id: string;
  timestamp: string;
  action: string;
  category: 'security' | 'auth' | 'ai' | 'production' | 'data';
  status: 'ok' | 'blocked' | 'error';
  detail: string;
  ip?: string;
}

const MAX_AUDIT_ENTRIES = 120;
const AUDIT_GLOBAL_KEY = '__chuskifyAuditLog';
const RATE_GLOBAL_KEY = '__chuskifyRateBuckets';

type RateBucket = { timestamps: number[] };

const g = globalThis as unknown as {
  [AUDIT_GLOBAL_KEY]?: AuditEntry[];
  [RATE_GLOBAL_KEY]?: Map<string, RateBucket>;
};

const auditLog: AuditEntry[] = g[AUDIT_GLOBAL_KEY] ?? (g[AUDIT_GLOBAL_KEY] = []);
const rateBuckets: Map<string, RateBucket> =
  g[RATE_GLOBAL_KEY] ?? (g[RATE_GLOBAL_KEY] = new Map<string, RateBucket>());

export function recordAudit(entry: Omit<AuditEntry, 'id' | 'timestamp'>): void {
  const safeDetail = String(entry.detail || '')
    .replace(/(bearer\s+)[a-z0-9._-]+/gi, '$1[redacted]')
    .replace(/(api[_-]?key|secret|token|password)=[^&\s]+/gi, '$1=[redacted]')
    .slice(0, 240);

  auditLog.unshift({
    id: `aud-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    timestamp: new Date().toISOString(),
    action: entry.action.slice(0, 64),
    category: entry.category,
    status: entry.status,
    detail: safeDetail,
    ip: entry.ip,
  });

  if (auditLog.length > MAX_AUDIT_ENTRIES) {
    auditLog.length = MAX_AUDIT_ENTRIES;
  }
}

export function getAuditLog(limit = 50): AuditEntry[] {
  return auditLog.slice(0, Math.max(1, Math.min(MAX_AUDIT_ENTRIES, limit)));
}

export function getClientIp(req: Request): string {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.trim()) {
    return forwarded.split(',')[0].trim().slice(0, 64);
  }
  return (req.ip || req.socket?.remoteAddress || 'unknown').slice(0, 64);
}

/**
 * Security headers tuned for iframe-hosted previews (omits X-Frame-Options: DENY
 * and restrictive frame-ancestors so AI Studio preview embedding keeps working).
 */
export function securityHeadersMiddleware(req: Request, res: Response, next: NextFunction): void {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('X-DNS-Prefetch-Control', 'off');
  res.setHeader('Cross-Origin-Resource-Policy', 'same-site');
  res.setHeader('Permissions-Policy', 'camera=(), geolocation=(), payment=()');
  res.removeHeader('X-Powered-By');
  if (req.secure || req.headers['x-forwarded-proto'] === 'https') {
    res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  }
  next();
}

export function createRateLimiter(options: {
  name: string;
  windowMs: number;
  maxRequests: number;
}) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const ip = getClientIp(req);
    const key = `${options.name}:${ip}`;
    const now = Date.now();
    const cutoff = now - options.windowMs;

    const bucket = rateBuckets.get(key) ?? { timestamps: [] };
    bucket.timestamps = bucket.timestamps.filter((t) => t > cutoff);

    if (bucket.timestamps.length >= options.maxRequests) {
      const oldest = bucket.timestamps[0] ?? now;
      const retryAfterSec = Math.max(1, Math.ceil((oldest + options.windowMs - now) / 1000));
      res.setHeader('Retry-After', String(retryAfterSec));
      recordAudit({
        action: `rate_limit:${options.name}`,
        category: 'security',
        status: 'blocked',
        detail: `Too many requests on ${options.name}; retry in ${retryAfterSec}s.`,
        ip,
      });
      res.status(429).json({
        error: `Rate limit reached for ${options.name}. Please wait ${retryAfterSec} seconds and retry.`,
      });
      return;
    }

    bucket.timestamps.push(now);
    rateBuckets.set(key, bucket);

    // Opportunistic bucket cleanup to keep memory bounded
    if (rateBuckets.size > 2000) {
      for (const [k, b] of rateBuckets.entries()) {
        if (b.timestamps.every((t) => t <= cutoff)) rateBuckets.delete(k);
      }
    }

    next();
  };
}

/**
 * Clamp video durations to the studio range: minimum 30 seconds, maximum 12 minutes (720 seconds).
 */
export const MIN_VIDEO_DURATION_SEC = 30;
export const MAX_VIDEO_DURATION_SEC = 720;

export function clampVideoDuration(raw: unknown, fallback = 60): number {
  const n = Number(raw);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(MIN_VIDEO_DURATION_SEC, Math.min(MAX_VIDEO_DURATION_SEC, Math.round(n)));
}

/**
 * Validates outbound URLs against SSRF targets (blocks loopback, private IP ranges, metadata hosts).
 */
export function isSafeExternalUrl(rawUrl: string, allowedHosts?: string[]): boolean {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    return false;
  }
  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return false;
  const host = parsed.hostname.toLowerCase();

  if (
    host === 'localhost' ||
    host === '127.0.0.1' ||
    host === '0.0.0.0' ||
    host === '::1' ||
    host === '[::1]' ||
    host === '169.254.169.254' ||
    host.endsWith('.local') ||
    host.endsWith('.internal') ||
    /^10\.\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(host) ||
    /^192\.168\.\d{1,3}\.\d{1,3}$/.test(host) ||
    /^172\.(1[6-9]|2\d|3[0-1])\.\d{1,3}\.\d{1,3}$/.test(host) ||
    host.startsWith('fc') ||
    host.startsWith('fd') ||
    host.startsWith('fe80')
  ) {
    return false;
  }

  if (allowedHosts && allowedHosts.length > 0) {
    return allowedHosts.some((allowed) => host === allowed || host.endsWith(`.${allowed}`));
  }

  return true;
}

export function sanitizeShortText(value: unknown, maxLen = 500): string {
  if (typeof value !== 'string') return '';
  return value.replace(/\0/g, '').trim().slice(0, maxLen);
}
