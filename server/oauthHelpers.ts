import crypto from 'node:crypto';

export type SocialProviderId = 'instagram' | 'facebook' | 'youtube';

const STATE_TTL_MS = 10 * 60 * 1000;
const MAX_PENDING_STATES = 1000;
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const MAX_SESSIONS = 5000;

interface PendingStateEntry {
  nonceHash: string;
  provider: SocialProviderId;
  expiresAt: number;
}

interface ProviderTokenRecord {
  accessToken: string;
  refreshToken?: string;
  accountLabel?: string;
  connectedAt: string;
  expiresAt: number;
}

type ProviderTokenMap = Partial<Record<SocialProviderId, ProviderTokenRecord>>;

const globalStore = globalThis as typeof globalThis & {
  __chuskifyOAuthStates?: Map<string, PendingStateEntry>;
  __chuskifyOAuthSessions?: Map<string, ProviderTokenMap>;
};

const pendingStates = (globalStore.__chuskifyOAuthStates ??= new Map());
const sessions = (globalStore.__chuskifyOAuthSessions ??= new Map());

export const STATE_COOKIE_NAME = 'oauth_state_nonce';
export const SESSION_COOKIE_NAME = 'oauth_session';

export function getAppUrl(): string {
  const raw = process.env['APP_URL'] || 'http://localhost:3000';
  return raw.replace(/\/+$/, '');
}

export function getExpectedOrigin(): string {
  try {
    return new URL(getAppUrl()).origin;
  } catch {
    return 'http://localhost:3000';
  }
}

const EXTRA_ALLOWED_ORIGINS = [
  'https://chuskifyaistudio.abasthan.app',
  'https://cinder-total-frog.abasthan.app',
];

export function isAllowedRequestOrigin(originHeader: string | undefined): boolean {
  if (!originHeader) return false;
  if (originHeader === getExpectedOrigin()) return true;
  return EXTRA_ALLOWED_ORIGINS.includes(originHeader);
}

export function getRedirectUri(callbackPath = '/auth/callback', requestOrigin?: string): string {
  if (requestOrigin && isAllowedRequestOrigin(requestOrigin)) {
    return `${requestOrigin.replace(/\/+$/, '')}${callbackPath}`;
  }
  return `${getAppUrl()}${callbackPath}`;
}

export function getProviderConfig(provider: SocialProviderId) {
  if (provider === 'youtube') {
    const clientId = process.env['YOUTUBE_CLIENT_ID'] || '';
    const clientSecret = process.env['YOUTUBE_CLIENT_SECRET'] || '';
    return {
      provider,
      label: 'YouTube',
      envId: 'YOUTUBE_CLIENT_ID',
      envSecret: 'YOUTUBE_CLIENT_SECRET',
      configured: Boolean(clientId && clientSecret),
      clientId,
      clientSecret,
      authorizeUrl: 'https://accounts.google.com/o/oauth2/v2/auth',
      tokenUrl: 'https://oauth2.googleapis.com/token',
      scope:
        'https://www.googleapis.com/auth/youtube.readonly https://www.googleapis.com/auth/youtube.upload https://www.googleapis.com/auth/yt-analytics.readonly',
      extraAuthParams: {
        access_type: 'offline',
        prompt: 'consent',
      } as Record<string, string>,
    };
  }

  // Instagram & Facebook both use Meta OAuth with distinct permission scopes
  const clientId = process.env['META_APP_ID'] || '';
  const clientSecret = process.env['META_APP_SECRET'] || '';
  return {
    provider,
    label: provider === 'instagram' ? 'Instagram' : 'Facebook',
    envId: 'META_APP_ID',
    envSecret: 'META_APP_SECRET',
    configured: Boolean(clientId && clientSecret),
    clientId,
    clientSecret,
    authorizeUrl: 'https://www.facebook.com/v20.0/dialog/oauth',
    tokenUrl: 'https://graph.facebook.com/v20.0/oauth/access_token',
    scope:
      provider === 'instagram'
        ? 'public_profile,pages_show_list,instagram_basic,instagram_content_publish,instagram_manage_insights'
        : 'public_profile,pages_show_list,pages_read_engagement,pages_manage_posts',
    extraAuthParams: {} as Record<string, string>,
  };
}

function sha256Hex(value: string): string {
  return crypto.createHash('sha256').update(value, 'utf8').digest('hex');
}

export function createOAuthState(provider: SocialProviderId): { state: string; nonce: string } {
  const now = Date.now();
  for (const [k, entry] of pendingStates.entries()) {
    if (entry.expiresAt <= now) pendingStates.delete(k);
  }
  while (pendingStates.size >= MAX_PENDING_STATES) {
    const oldest = pendingStates.keys().next().value;
    if (!oldest) break;
    pendingStates.delete(oldest);
  }
  const state = crypto.randomBytes(32).toString('hex');
  const nonce = crypto.randomBytes(32).toString('hex');
  pendingStates.set(state, {
    nonceHash: sha256Hex(nonce),
    provider,
    expiresAt: now + STATE_TTL_MS,
  });
  return { state, nonce };
}

export function consumeOAuthState(
  incomingState: string | undefined,
  cookieNonce: string | undefined
): { valid: boolean; provider?: SocialProviderId } {
  if (!incomingState || !cookieNonce) return { valid: false };
  const entry = pendingStates.get(incomingState);
  if (!entry) return { valid: false };
  pendingStates.delete(incomingState); // Single-use
  if (entry.expiresAt <= Date.now()) return { valid: false };

  const expectedBuf = Buffer.from(entry.nonceHash, 'utf8');
  const actualBuf = Buffer.from(sha256Hex(cookieNonce), 'utf8');
  if (expectedBuf.length !== actualBuf.length) return { valid: false };
  if (!crypto.timingSafeEqual(expectedBuf, actualBuf)) return { valid: false };
  return { valid: true, provider: entry.provider };
}

export function saveProviderSession(
  sessionId: string,
  provider: SocialProviderId,
  record: Omit<ProviderTokenRecord, 'expiresAt' | 'connectedAt'>
): void {
  const now = Date.now();
  for (const [k, map] of sessions.entries()) {
    const recs = Object.values(map) as Array<ProviderTokenRecord | undefined>;
    const hasLive = recs.some((r) => Boolean(r && r.expiresAt > now));
    if (!hasLive) sessions.delete(k);
  }
  while (sessions.size >= MAX_SESSIONS) {
    const oldest = sessions.keys().next().value;
    if (!oldest) break;
    sessions.delete(oldest);
  }
  const existing = sessions.get(sessionId) || {};
  existing[provider] = {
    ...record,
    connectedAt: new Date().toISOString(),
    expiresAt: now + SESSION_TTL_MS,
  };
  sessions.set(sessionId, existing);
}

export function getProviderConnectionMap(
  sessionId: string | undefined
): Record<SocialProviderId, { connected: boolean; connectedAt?: string; accountLabel?: string }> {
  const now = Date.now();
  const map = sessionId ? sessions.get(sessionId) : undefined;
  const check = (p: SocialProviderId) => {
    const rec = map?.[p];
    if (!rec || rec.expiresAt <= now) return { connected: false };
    return {
      connected: true,
      connectedAt: rec.connectedAt,
      accountLabel: rec.accountLabel,
    };
  };
  return {
    instagram: check('instagram'),
    facebook: check('facebook'),
    youtube: check('youtube'),
  };
}

export function disconnectProviderSession(
  sessionId: string | undefined,
  provider: SocialProviderId
): void {
  if (!sessionId) return;
  const map = sessions.get(sessionId);
  if (map) {
    delete map[provider];
  }
}

export function renderOAuthCallbackHtml(
  success: boolean,
  provider?: SocialProviderId,
  errorMessage?: string
): string {
  const payload = success
    ? { type: 'OAUTH_AUTH_SUCCESS', provider }
    : { type: 'OAUTH_AUTH_ERROR', provider, error: errorMessage || 'Authentication failed' };
  const safeJson = JSON.stringify(payload).replace(/</g, '\\u003c');
  const statusText = success
    ? `${provider ? provider.toUpperCase() : 'Social account'} connected. This window will close automatically.`
    : 'Authentication failed. You can close this window and try again.';

  return `<!doctype html>
<html>
  <head><meta charset="utf-8" /><title>OAuth Callback</title></head>
  <body style="background:#050505;color:#fff;font-family:sans-serif;padding:24px;">
    <script>
      (function () {
        var msg = ${safeJson};
        if (window.opener) {
          window.opener.postMessage(msg, window.location.origin);
          window.close();
        } else {
          window.location.href = '/';
        }
      })();
    </script>
    <p>${statusText}</p>
  </body>
</html>`;
}
