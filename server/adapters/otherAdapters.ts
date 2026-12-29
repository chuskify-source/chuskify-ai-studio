import type { AdapterConnectionInfo } from '../../src/types/studio';
import { geminiTextAdapter } from './aiTextAdapter';
import type { AdapterStatusProvider } from './types';

export const adapterStatusProvider: AdapterStatusProvider = {
  getStatuses(): AdapterConnectionInfo[] {
    const geminiConnected = geminiTextAdapter.isConfigured();
    const dbConnected = Boolean(process.env.DATABASE_URL);
    const imageConnected = Boolean(process.env.IMAGE_PROVIDER_API_KEY);
    const videoConnected = Boolean(process.env.VIDEO_PROVIDER_API_KEY);
    const ttsConnected = Boolean(process.env.TTS_PROVIDER_API_KEY);
    const ffmpegConnected = Boolean(process.env.FFMPEG_PATH);
    const analyticsConnected = Boolean(process.env.SOCIAL_ANALYTICS_API_KEY);

    return [
      {
        id: 'ai-text',
        name: 'AI Director, Ideas & Scripts',
        category: 'LLM Reasoning',
        provider: 'Gemini Interactions API (gemini-helium)',
        envVar: 'GEMINI_API_KEY',
        connected: geminiConnected,
        mode: geminiConnected ? 'live' : 'demo_fallback',
        phase: 'Phase 1',
        description:
          'Powers autonomous AI Idea Lab, Script Writer, Storyboard breakdown, Hinglish/Hindi/English AI Chat Director, and Cover & Caption copy.',
        activeCapability: geminiConnected
          ? 'Live server-side generation enabled'
          : 'Demo workflow active — add GEMINI_API_KEY in Settings > Secrets',
      },
      {
        id: 'database',
        name: 'Project Database',
        category: 'Persistence',
        provider: dbConnected ? 'PostgreSQL' : 'Local File Repository (JSON Adapter)',
        envVar: 'DATABASE_URL',
        connected: dbConnected,
        mode: dbConnected ? 'live' : 'demo_fallback',
        phase: 'Phase 1',
        description:
          'Stores projects, version snapshots, scripts, scenes, characters, ideas, render jobs, and studio settings behind a replaceable repository interface.',
        activeCapability: dbConnected
          ? 'Connected to PostgreSQL'
          : 'Persisting locally in ./data/studio-db.json until DATABASE_URL is connected',
      },
      {
        id: 'image-gen',
        name: 'Scene & Character Image Generator',
        category: 'Visual Generation',
        provider: 'Pluggable Image Adapter (Imagen / External API)',
        envVar: 'IMAGE_PROVIDER_API_KEY',
        connected: imageConnected,
        mode: imageConnected ? 'live' : 'demo_fallback',
        phase: 'Phase 2',
        description:
          'Generates consistent character sheets and custom storyboard scene art locked to reference descriptions.',
        activeCapability: imageConnected
          ? 'External image provider ready'
          : 'Using built-in Chuskify Animated Explainer SVG/Canvas renderer & bundled studio art',
      },
      {
        id: 'voice-tts',
        name: 'Hindi / Hinglish Neural Voiceover',
        category: 'Audio & TTS',
        provider: 'Pluggable TTS Adapter (ElevenLabs / Gemini TTS)',
        envVar: 'TTS_PROVIDER_API_KEY',
        connected: ttsConnected,
        mode: ttsConnected ? 'live' : 'demo_fallback',
        phase: 'Phase 2',
        description:
          'Synthesizes expressive Hindi, English, and Hinglish narration synchronized to each storyboard scene.',
        activeCapability: ttsConnected
          ? 'Neural TTS provider ready'
          : 'Live preview uses browser SpeechSynthesis (no external key required)',
      },
      {
        id: 'video-gen',
        name: 'AI Video Animation Engine',
        category: 'Motion & Video',
        provider: 'Pluggable Video Adapter (Veo / Runway / Kling)',
        envVar: 'VIDEO_PROVIDER_API_KEY',
        connected: videoConnected,
        mode: videoConnected ? 'live' : 'setup_required',
        phase: 'Phase 3',
        description:
          'Converts approved storyboard scenes into motion-animated video clips with camera pans and character lip-sync.',
        activeCapability: videoConnected
          ? 'External video generator ready'
          : 'Setup required — local interactive Canvas preview & WebM capture active',
      },
      {
        id: 'ffmpeg-remotion',
        name: 'Composition & Render Worker',
        category: 'Rendering Pipeline',
        provider: 'Remotion + FFmpeg',
        envVar: 'FFMPEG_PATH',
        connected: ffmpegConnected,
        mode: ffmpegConnected ? 'live' : 'setup_required',
        phase: 'Phase 3',
        description:
          'Server-side background queue combining scenes, Remotion compositions, audio tracks, and burned-in subtitles into H.264 MP4.',
        activeCapability: ffmpegConnected
          ? 'Server FFmpeg binary configured'
          : 'Browser Canvas/MediaRecorder composition active for instant local downloads',
      },
      {
        id: 'social-analytics',
        name: 'Social Accounts, Publishing & Analytics',
        category: 'Distribution',
        provider: 'Meta Graph OAuth (IG/FB) + YouTube Google OAuth',
        envVar: 'META_APP_ID / YOUTUBE_CLIENT_ID',
        connected: Boolean(
          (process.env.META_APP_ID && process.env.META_APP_SECRET) ||
            (process.env.YOUTUBE_CLIENT_ID && process.env.YOUTUBE_CLIENT_SECRET)
        ),
        mode:
          (process.env.META_APP_ID && process.env.META_APP_SECRET) ||
          (process.env.YOUTUBE_CLIENT_ID && process.env.YOUTUBE_CLIENT_SECRET)
            ? 'live'
            : 'setup_required',
        phase: 'Phase 4',
        description:
          'Connects Instagram Professional, Facebook Pages, and YouTube channels via official OAuth popups (no passwords) for publishing and real analytics.',
        activeCapability:
          (process.env.META_APP_ID && process.env.META_APP_SECRET) ||
          (process.env.YOUTUBE_CLIENT_ID && process.env.YOUTUBE_CLIENT_SECRET)
            ? 'OAuth credentials configured — ready to link accounts in Social Hub'
            : 'Setup required — add META_APP_ID/SECRET or YOUTUBE_CLIENT_ID/SECRET in Settings > Secrets',
      },
    ];
  },
};
