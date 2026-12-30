import crypto from 'node:crypto';
import express from 'express';
import cookieParser from 'cookie-parser';
import dotenv from 'dotenv';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import {
  analyzeSocialPerformanceWithAI,
  geminiTextAdapter,
  generateSeriesEpisodeWithAI,
  generateWeeklyCalendarWithAI,
} from './server/adapters/aiTextAdapter';
import { adapterStatusProvider } from './server/adapters/otherAdapters';
import { generateBrandImage } from './server/adapters/imageAdapter';
import { studioStorageRepository } from './server/adapters/mongooseRepository';
import { generateSpeechWav } from './server/adapters/ttsAdapter';
import {
  runPromptToVideoEngine,
  runUniversalBrain,
} from './server/adapters/universalBrainAdapter';
import {
  clampVideoDuration,
  createRateLimiter,
  getAuditLog,
  getClientIp,
  recordAudit,
  sanitizeShortText,
  securityHeadersMiddleware,
} from './server/security';
import {
  SESSION_COOKIE_NAME,
  STATE_COOKIE_NAME,
  type SocialProviderId,
  consumeOAuthState,
  createOAuthState,
  disconnectProviderSession,
  getProviderConfig,
  getProviderConnectionMap,
  getRedirectUri,
  isAllowedRequestOrigin,
  renderOAuthCallbackHtml,
  saveProviderSession,
} from './server/oauthHelpers';
import { MUSIC_TRACKS, VOICE_PRESETS } from './server/seedData';
import type {
  RenderJob,
  RenderStageId,
  RenderStageStatus,
  StudioDatabase,
} from './src/types/studio';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const isProduction = process.env.NODE_ENV === 'production';
const PORT = Number(process.env.PORT) || 3000;

const STAGE_DEFS: Array<{ id: RenderStageId; label: string; detail: string }> = [
  { id: 'assets', label: '1. Prepare Scene Assets', detail: 'Validating character refs, backgrounds, and frame layouts' },
  { id: 'animation', label: '2. Compose Animations', detail: 'Building kinetic headings, motion curves, and transitions' },
  { id: 'voiceover', label: '3. Sync Voiceover', detail: 'Aligning narration cues to scene durations' },
  { id: 'subtitles', label: '4. Build Subtitles', detail: 'Generating terminal typewriter caption timeline (.srt)' },
  { id: 'audio_mix', label: '5. Mix Music & SFX', detail: 'Balancing background bed and transition cues' },
  { id: 'combine', label: '6. Combine Scenes', detail: 'Assembling master reel composition sequence' },
  { id: 'render', label: '7. Ready for Export', detail: 'Final composition package ready for browser MP4/WebM export' },
];

// Active job timers (in-memory worker tracking backed by persisted DB state)
const jobTimers = new Map<string, NodeJS.Timeout>();

function stopJobTimer(jobId: string) {
  const timer = jobTimers.get(jobId);
  if (timer) {
    clearInterval(timer);
    jobTimers.delete(jobId);
  }
}

async function advanceRenderJob(jobId: string) {
  const db = await studioStorageRepository.load();
  const job = db.jobs.find((j) => j.id === jobId);
  if (!job || job.status !== 'running') {
    stopJobTimer(jobId);
    return;
  }

  const nextProgress = Math.min(100, job.progress + Math.ceil(100 / Math.max(7, job.sceneStatuses.length + 5)));
  const stageIdx = Math.min(STAGE_DEFS.length - 1, Math.floor((nextProgress / 100) * STAGE_DEFS.length));

  job.progress = nextProgress;
  job.currentStage = STAGE_DEFS[stageIdx].id;
  job.updatedAt = new Date().toISOString();
  job.estimatedSecondsLeft = nextProgress >= 100 ? 0 : Math.max(1, Math.round((100 - nextProgress) / 14));

  job.stages = job.stages.map((st, idx) => {
    if (nextProgress >= 100 || idx < stageIdx) return { ...st, status: 'completed' };
    if (idx === stageIdx) return { ...st, status: 'running' };
    return { ...st, status: 'queued' };
  });

  const doneCount = Math.floor((nextProgress / 100) * job.sceneStatuses.length);
  job.sceneStatuses = job.sceneStatuses.map((sc, idx) => {
    if (nextProgress >= 100 || idx < doneCount) return { ...sc, status: 'done' };
    if (idx === doneCount) return { ...sc, status: 'rendering' };
    return { ...sc, status: 'queued' };
  });

  if (nextProgress >= 100) {
    job.status = 'completed';
    const proj = db.projects.find((p) => p.id === job.projectId);
    if (proj && proj.status !== 'exported') {
      proj.status = 'approved';
      proj.updatedAt = new Date().toISOString();
    }
    stopJobTimer(jobId);
  }

  await studioStorageRepository.save(db);
}

function scheduleJob(jobId: string) {
  stopJobTimer(jobId);
  const timer = setInterval(() => {
    advanceRenderJob(jobId).catch((err) => {
      console.error('Render job tick failed:', err);
      stopJobTimer(jobId);
    });
  }, 1100);
  jobTimers.set(jobId, timer);
}

function formatError(error: unknown): { status: number; message: string } {
  const msg = error instanceof Error ? error.message : 'Unexpected server error';
  if (msg.includes('GEMINI_API_KEY is not configured')) {
    return { status: 503, message: msg };
  }
  if (msg.includes('PERMISSION_DENIED') || msg.includes('API_KEY_INVALID')) {
    return {
      status: 403,
      message: 'API key was rejected. Please verify GEMINI_API_KEY in Settings > Secrets.',
    };
  }
  if (msg.includes('RESOURCE_EXHAUSTED') || msg.includes('429')) {
    return {
      status: 429,
      message: 'AI quota limit reached. Please retry shortly or check your plan in Settings > Secrets.',
    };
  }
  return { status: 500, message: msg };
}

async function createServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(securityHeadersMiddleware);
  app.use(express.json({ limit: '15mb' }));
  app.use(cookieParser());

  const aiRateLimiter = createRateLimiter({
    name: 'ai',
    windowMs: 60_000,
    maxRequests: 24,
  });
  const ttsRateLimiter = createRateLimiter({
    name: 'tts',
    windowMs: 60_000,
    maxRequests: 36,
  });
  const authRateLimiter = createRateLimiter({
    name: 'oauth',
    windowMs: 60_000,
    maxRequests: 20,
  });
  const syncRateLimiter = createRateLimiter({
    name: 'sync',
    windowMs: 60_000,
    maxRequests: 90,
  });

  // Serve brand favicon for /favicon.ico requests so browsers never log a 404
  app.get('/favicon.ico', (_req, res) => {
    const svgPath = path.resolve(__dirname, 'public', 'favicon.svg');
    if (fs.existsSync(svgPath)) {
      res.type('image/svg+xml').sendFile(svgPath);
      return;
    }
    res.status(204).end();
  });

  app.get('/api/security/audit', (_req, res) => {
    res.json({
      entries: getAuditLog(40),
      protections: [
        'Security headers enabled (nosniff, Referrer-Policy, Permissions-Policy, HSTS on HTTPS)',
        'Sliding-window rate limiting on AI, TTS, OAuth, and state sync routes',
        'Server-side secret isolation (no keys exposed to browser code)',
        'Single-use CSRF state + SHA-256 cookie nonce + Origin check on OAuth routes',
        'Outbound URL validation against loopback and private network addresses',
        'Video duration bounds strictly enforced (30s min – 12 min max)',
      ],
    });
  });

  app.post('/api/ai/tts', ttsRateLimiter, async (req, res) => {
    try {
      const text = sanitizeShortText(req.body?.text, 1200);
      if (!text) {
        res.status(400).json({ error: 'Voiceover text is required.' });
        return;
      }
      const result = await generateSpeechWav({
        text,
        voice: sanitizeShortText(req.body?.voice, 60),
        gender: sanitizeShortText(req.body?.gender, 16),
        language: sanitizeShortText(req.body?.language, 24),
        style: sanitizeShortText(req.body?.style, 180),
      });
      recordAudit({
        action: 'tts_generated',
        category: 'ai',
        status: 'ok',
        detail: `Synthesized ${text.length} chars using ${result.model} (${result.voice}).`,
        ip: getClientIp(req),
      });
      res.json(result);
    } catch (err) {
      const { status, message } = formatError(err);
      recordAudit({
        action: 'tts_failed',
        category: 'ai',
        status: 'error',
        detail: message,
        ip: getClientIp(req),
      });
      res.status(status).json({ error: message });
    }
  });

  app.post('/api/ai/image', aiRateLimiter, async (req, res) => {
    try {
      const prompt = sanitizeShortText(req.body?.prompt, 1200);
      if (!prompt) {
        res.status(400).json({ error: 'Image prompt is required.' });
        return;
      }
      const result = await generateBrandImage({
        prompt,
        aspectRatio: sanitizeShortText(req.body?.aspectRatio, 10) || '9:16',
        referenceAssetPaths: Array.isArray(req.body?.referenceAssetPaths)
          ? req.body.referenceAssetPaths.filter((x: unknown): x is string => typeof x === 'string')
          : [],
      });
      recordAudit({
        action: 'image_generated',
        category: 'ai',
        status: 'ok',
        detail: `Generated ${result.model} image (${req.body?.aspectRatio || '9:16'}) with ${result.referencesUsed.length} brand ref(s).`,
        ip: getClientIp(req),
      });
      res.json(result);
    } catch (err) {
      const { status, message } = formatError(err);
      recordAudit({
        action: 'image_failed',
        category: 'ai',
        status: 'error',
        detail: message,
        ip: getClientIp(req),
      });
      res.status(status).json({ error: message });
    }
  });

  app.post('/api/ai/brain', aiRateLimiter, async (req, res) => {
    try {
      const question = sanitizeShortText(req.body?.question, 3500);
      if (!question) {
        res.status(400).json({ error: 'Please enter a question or creative prompt.' });
        return;
      }
      const history = Array.isArray(req.body?.history)
        ? req.body.history
            .filter(
              (m: unknown): m is { role: 'user' | 'assistant'; text: string } =>
                Boolean(
                  m &&
                    typeof m === 'object' &&
                    ((m as { role?: unknown }).role === 'user' ||
                      (m as { role?: unknown }).role === 'assistant') &&
                    typeof (m as { text?: unknown }).text === 'string'
                )
            )
            .slice(-6)
        : [];
      const result = await runUniversalBrain({
        question,
        subject: sanitizeShortText(req.body?.subject, 60) || 'General',
        language: req.body?.language,
        history,
      });
      recordAudit({
        action: 'universal_brain_query',
        category: 'ai',
        status: 'ok',
        detail: `Intent: ${result.intent} • Subject: ${result.subject} • Confidence: ${result.confidenceLevel}`,
        ip: getClientIp(req),
      });
      res.json(result);
    } catch (err) {
      const { status, message } = formatError(err);
      recordAudit({
        action: 'universal_brain_failed',
        category: 'ai',
        status: 'error',
        detail: message,
        ip: getClientIp(req),
      });
      res.status(status).json({ error: message });
    }
  });

  app.post('/api/ai/prompt-to-video', aiRateLimiter, async (req, res) => {
    try {
      const prompt = sanitizeShortText(req.body?.prompt, 4000);
      if (!prompt) {
        res.status(400).json({ error: 'A video prompt is required.' });
        return;
      }
      const db = await studioStorageRepository.load();
      const duration = clampVideoDuration(req.body?.duration, 90);
      const blueprint = await runPromptToVideoEngine({
        prompt,
        language: req.body?.language || db.settings.defaultLanguage,
        duration,
        aspectRatio: req.body?.aspectRatio || db.settings.defaultAspectRatio,
        style: req.body?.style || '2D Cinematic Storytelling',
        visualCategory: req.body?.visualCategory || '2d_animation',
        audience: sanitizeShortText(req.body?.audience, 160) || db.settings.targetAudienceDefault,
        voiceGender: req.body?.voiceGender === 'Female' ? 'Female' : 'Male',
        existingCharacters: db.characters,
      });
      recordAudit({
        action: 'prompt_to_video_generated',
        category: 'ai',
        status: 'ok',
        detail: `Built "${blueprint.title}" (${blueprint.scenes.length} 2D scenes, ${duration}s).`,
        ip: getClientIp(req),
      });
      res.json({ blueprint, duration });
    } catch (err) {
      const { status, message } = formatError(err);
      recordAudit({
        action: 'prompt_to_video_failed',
        category: 'ai',
        status: 'error',
        detail: message,
        ip: getClientIp(req),
      });
      res.status(status).json({ error: message });
    }
  });

  const BASE_COOKIE_OPTIONS = {
    httpOnly: true,
    secure: true,
    sameSite: 'none' as const,
    path: '/',
  };
  const STATE_COOKIE_BASE = {
    httpOnly: true,
    secure: true,
    sameSite: 'none' as const,
    path: '/auth/callback',
  };

  const VALID_PROVIDERS: SocialProviderId[] = ['instagram', 'facebook', 'youtube'];

  app.get('/api/auth/social-status', (req, res) => {
    const sid = req.cookies?.[SESSION_COOKIE_NAME] as string | undefined;
    const connectedMap = getProviderConnectionMap(sid);
    res.json({
      redirectUri: getRedirectUri('/auth/callback'),
      providers: VALID_PROVIDERS.map((p) => {
        const cfg = getProviderConfig(p);
        return {
          id: p,
          label: cfg.label,
          envId: cfg.envId,
          envSecret: cfg.envSecret,
          configured: cfg.configured,
          ...connectedMap[p],
        };
      }),
    });
  });

  app.get('/api/auth/:provider/url', authRateLimiter, (req, res) => {
    const provider = req.params.provider as SocialProviderId;
    if (!VALID_PROVIDERS.includes(provider)) {
      res.status(400).json({ error: 'Unsupported social provider.' });
      return;
    }
    const cfg = getProviderConfig(provider);
    if (!cfg.configured) {
      res.status(400).json({
        error: `${cfg.envId} and ${cfg.envSecret} are not configured in Settings > Secrets.`,
      });
      return;
    }
    const { state, nonce } = createOAuthState(provider);
    res.cookie(STATE_COOKIE_NAME, nonce, {
      ...STATE_COOKIE_BASE,
      maxAge: 10 * 60 * 1000,
    });
    const params = new URLSearchParams({
      client_id: cfg.clientId,
      redirect_uri: getRedirectUri('/auth/callback'),
      response_type: 'code',
      scope: cfg.scope,
      state,
      ...cfg.extraAuthParams,
    });
    res.json({ url: `${cfg.authorizeUrl}?${params.toString()}` });
  });

  app.get(['/auth/callback', '/auth/callback/'], async (req, res) => {
    const error = typeof req.query['error'] === 'string' ? req.query['error'] : undefined;
    const code = typeof req.query['code'] === 'string' ? req.query['code'] : undefined;
    const state = typeof req.query['state'] === 'string' ? req.query['state'] : undefined;
    const stateNonce = req.cookies?.[STATE_COOKIE_NAME] as string | undefined;

    res.clearCookie(STATE_COOKIE_NAME, STATE_COOKIE_BASE);

    const consumed = consumeOAuthState(state, stateNonce);
    if (error || !code || !consumed.valid || !consumed.provider) {
      res
        .status(400)
        .type('html')
        .send(renderOAuthCallbackHtml(false, consumed.provider, error || 'Invalid OAuth state'));
      return;
    }

    const cfg = getProviderConfig(consumed.provider);
    try {
      const tokenResp = await fetch(cfg.tokenUrl, {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: new URLSearchParams({
          grant_type: 'authorization_code',
          client_id: cfg.clientId,
          client_secret: cfg.clientSecret,
          code,
          redirect_uri: getRedirectUri('/auth/callback'),
        }),
      });
      const tokenData = (await tokenResp.json()) as {
        access_token?: string;
        refresh_token?: string;
        error?: string | { message?: string };
      };
      if (!tokenResp.ok || !tokenData.access_token) {
        const errMsg =
          typeof tokenData.error === 'string'
            ? tokenData.error
            : tokenData.error?.message || 'Token exchange failed';
        throw new Error(errMsg);
      }

      const existingSid = req.cookies?.[SESSION_COOKIE_NAME] as string | undefined;
      const sessionId = existingSid || crypto.randomBytes(32).toString('hex');
      saveProviderSession(sessionId, consumed.provider, {
        accessToken: tokenData.access_token,
        refreshToken: tokenData.refresh_token,
        accountLabel: `${cfg.label} connected via OAuth`,
      });
      res.cookie(SESSION_COOKIE_NAME, sessionId, {
        ...BASE_COOKIE_OPTIONS,
        maxAge: 7 * 24 * 60 * 60 * 1000,
      });
      res.type('html').send(renderOAuthCallbackHtml(true, consumed.provider));
    } catch (err) {
      console.error('Social OAuth callback error:', err);
      res
        .status(500)
        .type('html')
        .send(renderOAuthCallbackHtml(false, consumed.provider, 'Token exchange failed'));
    }
  });

  app.post('/api/auth/:provider/disconnect', authRateLimiter, (req, res) => {
    if (!isAllowedRequestOrigin(req.headers.origin)) {
      recordAudit({
        action: 'oauth_disconnect_origin_blocked',
        category: 'security',
        status: 'blocked',
        detail: `Rejected invalid origin on disconnect.`,
        ip: getClientIp(req),
      });
      res.status(403).json({ error: 'Forbidden origin' });
      return;
    }
    const provider = req.params.provider as SocialProviderId;
    if (!VALID_PROVIDERS.includes(provider)) {
      res.status(400).json({ error: 'Unsupported social provider.' });
      return;
    }
    const sid = req.cookies?.[SESSION_COOKIE_NAME] as string | undefined;
    disconnectProviderSession(sid, provider);
    recordAudit({
      action: 'oauth_disconnect',
      category: 'auth',
      status: 'ok',
      detail: `Disconnected ${provider} OAuth session.`,
      ip: getClientIp(req),
    });
    res.json({ ok: true });
  });

  app.get('/api/status', (_req, res) => {
    res.json({
      adapters: adapterStatusProvider.getStatuses(),
      aiConfigured: geminiTextAdapter.isConfigured(),
      voices: VOICE_PRESETS,
      musicTracks: MUSIC_TRACKS,
      serverTime: new Date().toISOString(),
    });
  });

  app.get('/api/state', async (_req, res) => {
    try {
      const db = await studioStorageRepository.load();
      res.json({
        db,
        adapters: adapterStatusProvider.getStatuses(),
        aiConfigured: geminiTextAdapter.isConfigured(),
        voices: VOICE_PRESETS,
        musicTracks: MUSIC_TRACKS,
      });
    } catch (err) {
      const { status, message } = formatError(err);
      res.status(status).json({ error: message });
    }
  });

  app.post('/api/state/sync', syncRateLimiter, async (req, res) => {
    try {
      const body = req.body as Partial<StudioDatabase>;
      if (!body || typeof body !== 'object') {
        res.status(400).json({ error: 'Invalid state payload.' });
        return;
      }
      const existing = await studioStorageRepository.load();
      const updated: StudioDatabase = {
        projects: Array.isArray(body.projects) ? body.projects : existing.projects,
        ideas: Array.isArray(body.ideas) ? body.ideas : existing.ideas,
        characters: Array.isArray(body.characters) ? body.characters : existing.characters,
        exports: Array.isArray(body.exports) ? body.exports : existing.exports,
        jobs: existing.jobs, // Server remains authoritative for active jobs
        settings: body.settings ? { ...existing.settings, ...body.settings } : existing.settings,
        activeProjectId:
          body.activeProjectId !== undefined ? body.activeProjectId : existing.activeProjectId,
        series: Array.isArray(body.series) ? body.series : existing.series,
        socialCalendar: Array.isArray(body.socialCalendar)
          ? body.socialCalendar
          : existing.socialCalendar,
        socialMetrics: Array.isArray(body.socialMetrics)
          ? body.socialMetrics
          : existing.socialMetrics,
        socialAnalysis:
          body.socialAnalysis !== undefined ? body.socialAnalysis : existing.socialAnalysis,
        autoMode: body.autoMode ? { ...existing.autoMode, ...body.autoMode } : existing.autoMode,
      };
      await studioStorageRepository.save(updated);
      res.json({ ok: true, savedAt: new Date().toISOString() });
    } catch (err) {
      const { status, message } = formatError(err);
      res.status(status).json({ error: message });
    }
  });

  app.post('/api/state/reset', authRateLimiter, async (req, res) => {
    try {
      for (const id of jobTimers.keys()) stopJobTimer(id);
      const db = await studioStorageRepository.reset();
      recordAudit({
        action: 'state_reset',
        category: 'data',
        status: 'ok',
        detail: 'Workspace reset to starter dataset.',
        ip: getClientIp(req),
      });
      res.json({ ok: true, db });
    } catch (err) {
      const { status, message } = formatError(err);
      res.status(status).json({ error: message });
    }
  });

  app.post('/api/ai/test', async (_req, res) => {
    try {
      const result = await geminiTextAdapter.testConnection();
      res.json(result);
    } catch (err) {
      const { status, message } = formatError(err);
      res.status(status).json({ ok: false, message });
    }
  });

  app.post('/api/ai/ideas', aiRateLimiter, async (req, res) => {
    try {
      const db = await studioStorageRepository.load();
      const count = Math.min(12, Math.max(1, Number(req.body?.count) || 6));
      const category = req.body?.category || 'daily';
      const ideas = await geminiTextAdapter.generateIdeas({
        count,
        category,
        topic: typeof req.body?.topic === 'string' ? req.body.topic.trim() : undefined,
        objective: typeof req.body?.objective === 'string' ? req.body.objective : undefined,
        audience: typeof req.body?.audience === 'string' ? req.body.audience : undefined,
        language: req.body?.language,
        style: req.body?.style,
        tone: req.body?.tone,
        settings: db.settings,
        existingProjectsSummary: db.projects
          .slice(0, 6)
          .map((p) => `${p.name} (${p.style}, ${p.tone})`)
          .join('; '),
      });
      res.json({
        ideas,
        generatedAt: new Date().toISOString(),
        provider: geminiTextAdapter.id,
      });
    } catch (err) {
      const { status, message } = formatError(err);
      res.status(status).json({ error: message });
    }
  });

  app.post('/api/ai/script', aiRateLimiter, async (req, res) => {
    try {
      const db = await studioStorageRepository.load();
      const topic = sanitizeShortText(req.body?.topic, 4000);
      if (!topic) {
        res.status(400).json({ error: 'Video topic is required to generate a script.' });
        return;
      }
      const duration = clampVideoDuration(req.body?.duration, 60);
      const script = await geminiTextAdapter.generateScript({
        projectName: sanitizeShortText(req.body?.projectName, 140) || 'Untitled Reel',
        topic,
        objective: sanitizeShortText(req.body?.objective, 60) || 'Educational',
        targetAudience: sanitizeShortText(req.body?.targetAudience, 180) || db.settings.targetAudienceDefault,
        language: req.body?.language || db.settings.defaultLanguage,
        duration,
        style: sanitizeShortText(req.body?.style, 80) || db.settings.defaultStyle,
        tone: sanitizeShortText(req.body?.tone, 40) || db.settings.defaultTone,
        characterStyle: sanitizeShortText(req.body?.characterStyle, 100) || 'Chuskify 2D Vector Cartoon',
        settings: db.settings,
        characters: db.characters,
      });
      recordAudit({
        action: 'script_generated',
        category: 'ai',
        status: 'ok',
        detail: `Generated ${duration}s script (${sanitizeShortText(req.body?.style, 60)}).`,
        ip: getClientIp(req),
      });
      res.json({ script, duration, generatedAt: new Date().toISOString() });
    } catch (err) {
      const { status, message } = formatError(err);
      res.status(status).json({ error: message });
    }
  });

  app.post('/api/ai/script/refine', aiRateLimiter, async (req, res) => {
    try {
      const db = await studioStorageRepository.load();
      const project = req.body?.project;
      const action = req.body?.action;
      if (!project || !action) {
        res.status(400).json({ error: 'Project and refinement action are required.' });
        return;
      }
      const script = await geminiTextAdapter.refineScript({
        action,
        targetLanguage: req.body?.targetLanguage,
        project,
        settings: db.settings,
      });
      res.json({ script, refinedAt: new Date().toISOString() });
    } catch (err) {
      const { status, message } = formatError(err);
      res.status(status).json({ error: message });
    }
  });

  app.post('/api/ai/storyboard', aiRateLimiter, async (req, res) => {
    try {
      const db = await studioStorageRepository.load();
      const project = req.body?.project;
      if (!project) {
        res.status(400).json({ error: 'Project payload is required.' });
        return;
      }
      if (db.settings.strictApprovalGate && !project.scriptApproved) {
        res.status(409).json({
          error: 'Approve the script before generating the storyboard.',
        });
        return;
      }
      const scenes = await geminiTextAdapter.generateStoryboard(project, db.characters);
      res.json({ scenes, generatedAt: new Date().toISOString() });
    } catch (err) {
      const { status, message } = formatError(err);
      res.status(status).json({ error: message });
    }
  });

  app.post('/api/ai/chat', aiRateLimiter, async (req, res) => {
    try {
      const db = await studioStorageRepository.load();
      const instruction = typeof req.body?.instruction === 'string' ? req.body.instruction.trim() : '';
      const project = req.body?.project;
      if (!instruction || !project) {
        res.status(400).json({ error: 'Instruction and active project are required.' });
        return;
      }
      const response = await geminiTextAdapter.processChatInstruction({
        instruction,
        project,
        selectedSceneId: req.body?.selectedSceneId || null,
        characters: db.characters,
      });
      res.json(response);
    } catch (err) {
      const { status, message } = formatError(err);
      res.status(status).json({ error: message });
    }
  });

  app.post('/api/ai/cover-caption', aiRateLimiter, async (req, res) => {
    try {
      const project = req.body?.project;
      if (!project) {
        res.status(400).json({ error: 'Project payload is required.' });
        return;
      }
      const coverAndCaption = await geminiTextAdapter.generateCoverAndCaption(project);
      res.json({ coverAndCaption });
    } catch (err) {
      const { status, message } = formatError(err);
      res.status(status).json({ error: message });
    }
  });

  app.post('/api/ai/character', aiRateLimiter, async (req, res) => {
    try {
      const prompt = typeof req.body?.prompt === 'string' ? req.body.prompt.trim() : '';
      const style = String(req.body?.style || 'Chuskify 2D Vector Cartoon');
      if (!prompt) {
        res.status(400).json({ error: 'Character prompt is required.' });
        return;
      }
      const character = await geminiTextAdapter.generateCharacterConcept(prompt, style);
      res.json({ character });
    } catch (err) {
      const { status, message } = formatError(err);
      res.status(status).json({ error: message });
    }
  });

  app.post('/api/ai/series/episode', aiRateLimiter, async (req, res) => {
    try {
      const db = await studioStorageRepository.load();
      const series = req.body?.series;
      const dayNumber = Math.max(1, Number(req.body?.dayNumber) || 1);
      const userProgressUpdate =
        typeof req.body?.userProgressUpdate === 'string' ? req.body.userProgressUpdate.trim() : '';
      if (!series || !userProgressUpdate) {
        res.status(400).json({
          error: 'Please enter today’s real progress update before generating an episode.',
        });
        return;
      }
      const episode = await generateSeriesEpisodeWithAI({
        series,
        dayNumber,
        userProgressUpdate,
        settings: db.settings,
      });
      res.json({ episode });
    } catch (err) {
      const { status, message } = formatError(err);
      res.status(status).json({ error: message });
    }
  });

  app.post('/api/ai/social/calendar', aiRateLimiter, async (req, res) => {
    try {
      const db = await studioStorageRepository.load();
      const activeSeries = db.series[0];
      const calendar = await generateWeeklyCalendarWithAI({
        settings: db.settings,
        activeSeriesTitle: activeSeries?.title,
        currentDay: activeSeries?.currentDay,
        metrics: Array.isArray(req.body?.metrics) ? req.body.metrics : db.socialMetrics,
        analysis: req.body?.analysis ?? db.socialAnalysis,
      });
      res.json({ calendar });
    } catch (err) {
      const { status, message } = formatError(err);
      res.status(status).json({ error: message });
    }
  });

  app.post('/api/ai/social/analyze', aiRateLimiter, async (req, res) => {
    try {
      const db = await studioStorageRepository.load();
      const metrics = Array.isArray(req.body?.metrics) ? req.body.metrics : db.socialMetrics;
      const report = await analyzeSocialPerformanceWithAI({
        metrics,
        settings: db.settings,
      });
      res.json({ report });
    } catch (err) {
      const { status, message } = formatError(err);
      res.status(status).json({ error: message });
    }
  });

  app.get('/api/jobs', async (_req, res) => {
    try {
      const db = await studioStorageRepository.load();
      res.json({ jobs: db.jobs });
    } catch (err) {
      const { status, message } = formatError(err);
      res.status(status).json({ error: message });
    }
  });

  app.post('/api/jobs/start', async (req, res) => {
    try {
      const db = await studioStorageRepository.load();
      const projectId = String(req.body?.projectId || '');
      const project = db.projects.find((p) => p.id === projectId);
      if (!project) {
        res.status(404).json({ error: 'Project not found.' });
        return;
      }
      if (!project.scriptApproved) {
        res.status(409).json({ error: 'Approve the script before starting production.' });
        return;
      }
      const unapproved = project.scenes.filter((s) => s.approvalStatus !== 'approved');
      if (project.scenes.length === 0 || (db.settings.strictApprovalGate && unapproved.length > 0)) {
        res.status(409).json({
          error: `All storyboard scenes must be approved before production (${unapproved.length} pending).`,
        });
        return;
      }

      const now = new Date().toISOString();
      const stages: RenderStageStatus[] = STAGE_DEFS.map((d, i) => ({
        ...d,
        status: i === 0 ? 'running' : 'queued',
      }));

      const job: RenderJob = {
        id: `job-${Date.now()}`,
        projectId: project.id,
        projectName: project.name,
        status: 'running',
        progress: 6,
        currentStage: 'assets',
        stages,
        sceneStatuses: project.scenes.map((s, i) => ({
          sceneId: s.id,
          title: s.title,
          order: s.order,
          status: i === 0 ? 'rendering' : 'queued',
        })),
        startedAt: now,
        updatedAt: now,
        estimatedSecondsLeft: 9,
        mode: process.env.FFMPEG_PATH ? 'ffmpeg-remotion' : 'browser-canvas-composition',
      };

      project.status = 'rendering';
      project.updatedAt = now;
      db.jobs = [job, ...db.jobs.slice(0, 14)];
      await studioStorageRepository.save(db);
      scheduleJob(job.id);

      res.json({ job });
    } catch (err) {
      const { status, message } = formatError(err);
      res.status(status).json({ error: message });
    }
  });

  app.post('/api/jobs/:jobId/action', async (req, res) => {
    try {
      const db = await studioStorageRepository.load();
      const job = db.jobs.find((j) => j.id === req.params.jobId);
      if (!job) {
        res.status(404).json({ error: 'Render job not found.' });
        return;
      }
      const action = String(req.body?.action || '');
      if (action === 'pause' && job.status === 'running') {
        stopJobTimer(job.id);
        job.status = 'paused';
        job.stages = job.stages.map((s) => (s.status === 'running' ? { ...s, status: 'paused' } : s));
      } else if (action === 'resume' && job.status === 'paused') {
        job.status = 'running';
        job.stages = job.stages.map((s) => (s.status === 'paused' ? { ...s, status: 'running' } : s));
        scheduleJob(job.id);
      } else if (action === 'cancel') {
        stopJobTimer(job.id);
        job.status = 'cancelled';
        job.estimatedSecondsLeft = null;
      } else if (action === 'retry') {
        job.status = 'running';
        job.error = undefined;
        job.progress = Math.max(8, job.progress);
        job.sceneStatuses = job.sceneStatuses.map((sc) =>
          sc.status === 'failed' ? { ...sc, status: 'queued', error: undefined } : sc
        );
        scheduleJob(job.id);
      } else {
        res.status(400).json({ error: `Action "${action}" is not valid for job status "${job.status}".` });
        return;
      }

      job.updatedAt = new Date().toISOString();
      await studioStorageRepository.save(db);
      res.json({ job });
    } catch (err) {
      const { status, message } = formatError(err);
      res.status(status).json({ error: message });
    }
  });

  if (!isProduction) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.use('/src/assets', express.static(path.resolve(distDir, 'src/assets')));
    app.get('*', (_req, res) => {
      const indexHtml = path.resolve(distDir, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Build output missing. Run npm run build.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Chuskify AI Studio server running on http://localhost:${PORT}`);
  });
}

createServer().catch((err) => {
  console.error('Failed to start Chuskify AI Studio server:', err);
  process.exit(1);
});
