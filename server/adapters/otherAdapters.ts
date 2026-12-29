import type { AdapterConnectionInfo } from '../../src/types/studio';
import { geminiTextAdapter } from './aiTextAdapter';
import { isMongoConfigured, isMongoConnected } from './mongooseRepository';
import type { AdapterStatusProvider } from './types';

export const adapterStatusProvider: AdapterStatusProvider = {
  getStatuses(): AdapterConnectionInfo[] {
    const geminiConnected = geminiTextAdapter.isConfigured();
    const dbConfigured = isMongoConfigured();
    const dbConnected = isMongoConnected();
    const imageConnected = geminiConnected;
    const videoConnected = Boolean(process.env.VIDEO_PROVIDER_API_KEY);
    const ttsConnected = geminiConnected || Boolean(process.env.TTS_PROVIDER_API_KEY);
    const ffmpegConnected = Boolean(process.env.FFMPEG_PATH);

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
          'Powers autonomous AI Idea Lab, Script Writer, multi-scene Storyboard breakdown, Hinglish/Hindi/English AI Chat Director, and Cover & Caption copy.',
        activeCapability: geminiConnected
          ? 'Live server-side generation enabled'
          : 'Demo workflow active — add GEMINI_API_KEY in Settings > Secrets',
      },
      {
        id: 'database',
        name: 'Project Database (Mongoose)',
        category: 'Persistence',
        provider: dbConfigured ? 'MongoDB (Mongoose)' : 'Local File Repository (Mongoose-Ready)',
        envVar: 'MONGODB_URI',
        connected: dbConnected,
        mode: dbConnected ? 'live' : 'demo_fallback',
        phase: 'Phase 1',
        description:
          'Stores projects, version snapshots, scripts, scenes, characters, ideas, render jobs, and studio settings via Mongoose schema.',
        activeCapability: dbConnected
          ? 'Connected to MongoDB via Mongoose'
          : dbConfigured
          ? 'MONGODB_URI configured — connecting with safe local JSON mirror fallback'
          : 'Persisting locally in ./data/studio-db.json until MONGODB_URI is set in Secrets',
      },
      {
        id: 'image-gen',
        name: 'AI Image Generator (Chat + Brand Refs)',
        category: 'Visual Generation',
        provider: 'Gemini Image (gemini-3.1-flash-lite-image)',
        envVar: 'GEMINI_API_KEY',
        connected: imageConnected,
        mode: imageConnected ? 'live' : 'setup_required',
        phase: 'Phase 2',
        description:
          'Generates custom scene backgrounds, posters, and brand visuals right inside AI Chat using your uploaded Chuskify mascots as visual references (requires billing-enabled Gemini key).',
        activeCapability: imageConnected
          ? 'Route /api/ai/image live with 15 uploaded Chuskify reference assets'
          : 'Add GEMINI_API_KEY in Settings > Secrets to generate custom images',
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
