import { studioApi } from '../services/studioApi';

export type VoiceEngineMode = 'auto' | 'gemini-tts' | 'browser-tts';

export interface SpeakOptions {
  text: string;
  voice?: string;
  gender?: string;
  language?: string;
  speed?: number;
  pitch?: number;
  volume?: number;
  style?: string;
  mode?: VoiceEngineMode;
  onLoading?: (loading: boolean) => void;
  onEngineUsed?: (engine: 'gemini-tts' | 'browser-tts') => void;
  onEnded?: () => void;
  onError?: (msg: string) => void;
}

const audioUrlCache = new Map<string, string>();
const inFlightCache = new Map<string, Promise<string | null>>();
let currentAudio: HTMLAudioElement | null = null;
let currentSpeakToken = 0;
let synthHeartbeat: number | null = null;

// Subtle Web Audio API ambient music bed & SFX
let musicCtx: AudioContext | null = null;
let musicGain: GainNode | null = null;
let musicInterval: number | null = null;
let musicRunning = false;

function base64ToBlobUrl(base64: string, mimeType: string): string {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  const blob = new Blob([bytes], { type: mimeType || 'audio/wav' });
  return URL.createObjectURL(blob);
}

function makeCacheKey(voice: string | undefined, language: string | undefined, text: string) {
  return `${voice || 'Puck'}|${language || 'Hinglish'}|${text.trim()}`;
}

function clearSynthHeartbeat() {
  if (synthHeartbeat !== null) {
    window.clearInterval(synthHeartbeat);
    synthHeartbeat = null;
  }
}

export function stopAllVoice(): void {
  currentSpeakToken += 1;
  clearSynthHeartbeat();
  if (currentAudio) {
    try {
      currentAudio.onended = null;
      currentAudio.onerror = null;
      currentAudio.pause();
      currentAudio.currentTime = 0;
    } catch {
      // ignore
    }
    currentAudio = null;
  }
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // ignore
    }
  }
}

function splitIntoSpeechChunks(text: string): string[] {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (!clean) return [];
  const rawParts = clean.match(/[^.!?।]+[.!?।]*/g) || [clean];
  const chunks: string[] = [];
  for (const part of rawParts) {
    const trimmed = part.trim();
    if (!trimmed) continue;
    if (trimmed.length <= 160) {
      chunks.push(trimmed);
    } else {
      const words = trimmed.split(' ');
      let buf = '';
      for (const w of words) {
        if ((buf + ' ' + w).trim().length > 150 && buf) {
          chunks.push(buf.trim());
          buf = w;
        } else {
          buf = `${buf} ${w}`.trim();
        }
      }
      if (buf.trim()) chunks.push(buf.trim());
    }
  }
  return chunks;
}

export function speakWithBrowserTts(opts: SpeakOptions, token: number): void {
  opts.onLoading?.(false);
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    opts.onError?.('Browser voice synthesis is not supported in this browser.');
    opts.onEnded?.();
    return;
  }
  const synth = window.speechSynthesis;
  try {
    synth.cancel();
  } catch {
    // ignore
  }
  if (token !== currentSpeakToken) return;

  const chunks = splitIntoSpeechChunks(opts.text);
  if (chunks.length === 0) {
    opts.onEnded?.();
    return;
  }

  const langLower = (opts.language || 'hinglish').toLowerCase();
  const targetLang = langLower === 'hindi' ? 'hi-IN' : 'en-IN';
  const voices = synth.getVoices();
  const preferred =
    voices.find((v) => v.lang.toLowerCase().startsWith(langLower === 'hindi' ? 'hi' : 'en-in')) ||
    voices.find((v) => v.lang.toLowerCase().startsWith('hi')) ||
    voices.find((v) => v.lang.toLowerCase().startsWith('en'));

  opts.onEngineUsed?.('browser-tts');

  // Chrome pauses speechSynthesis after ~15s on some systems; keep it alive smoothly.
  clearSynthHeartbeat();
  synthHeartbeat = window.setInterval(() => {
    if (token !== currentSpeakToken) {
      clearSynthHeartbeat();
      return;
    }
    try {
      if (synth.speaking && synth.paused) synth.resume();
    } catch {
      // ignore
    }
  }, 5000);

  let idx = 0;
  const speakNext = () => {
    if (token !== currentSpeakToken) {
      clearSynthHeartbeat();
      return;
    }
    if (idx >= chunks.length) {
      clearSynthHeartbeat();
      opts.onEnded?.();
      return;
    }
    const utterance = new SpeechSynthesisUtterance(chunks[idx]);
    idx += 1;
    utterance.lang = targetLang;
    utterance.rate = Math.max(0.8, Math.min(1.3, opts.speed ?? 0.98));
    utterance.pitch = Math.max(0.8, Math.min(1.25, opts.pitch ?? 1.0));
    utterance.volume = Math.max(0, Math.min(1, opts.volume ?? 0.95));
    if (preferred) utterance.voice = preferred;

    utterance.onend = () => {
      if (token !== currentSpeakToken) return;
      window.setTimeout(speakNext, 60);
    };
    utterance.onerror = () => {
      if (token !== currentSpeakToken) return;
      window.setTimeout(speakNext, 60);
    };
    synth.speak(utterance);
  };

  speakNext();
}

async function fetchGeminiAudioUrl(params: {
  text: string;
  voice?: string;
  gender?: string;
  language?: string;
  style?: string;
}): Promise<string | null> {
  const cleanText = params.text.trim();
  if (!cleanText) return null;
  const key = makeCacheKey(params.voice, params.language, cleanText);
  const cached = audioUrlCache.get(key);
  if (cached) return cached;

  const existing = inFlightCache.get(key);
  if (existing) return existing;

  const p = studioApi
    .synthesizeSpeech({
      text: cleanText,
      voice: params.voice,
      gender: params.gender,
      language: params.language,
      style: params.style,
    })
    .then((res) => {
      const url = base64ToBlobUrl(res.audioBase64, res.mimeType);
      if (audioUrlCache.size > 50) {
        const oldestKey = audioUrlCache.keys().next().value;
        if (oldestKey) {
          const oldUrl = audioUrlCache.get(oldestKey);
          if (oldUrl) URL.revokeObjectURL(oldUrl);
          audioUrlCache.delete(oldestKey);
        }
      }
      audioUrlCache.set(key, url);
      return url;
    })
    .catch(() => null)
    .finally(() => {
      inFlightCache.delete(key);
    });

  inFlightCache.set(key, p);
  return p;
}

/**
 * Warm up upcoming scene voiceover WAV in background so playback never pauses between scenes.
 */
export function prefetchSceneVoice(params: {
  text: string;
  voice?: string;
  gender?: string;
  language?: string;
  style?: string;
  mode?: VoiceEngineMode;
}): void {
  if (params.mode === 'browser-tts') return;
  if (!params.text || !params.text.trim()) return;
  void fetchGeminiAudioUrl(params);
}

export async function speakSceneVoice(opts: SpeakOptions): Promise<void> {
  const cleanText = (opts.text || '').trim();
  if (!cleanText || (opts.volume ?? 1) <= 0.01) {
    opts.onEnded?.();
    return;
  }

  stopAllVoice();
  const myToken = currentSpeakToken;
  const mode = opts.mode ?? 'auto';

  if (mode === 'browser-tts') {
    speakWithBrowserTts(opts, myToken);
    return;
  }

  const key = makeCacheKey(opts.voice, opts.language, cleanText);
  let blobUrl = audioUrlCache.get(key) || null;

  if (!blobUrl) {
    opts.onLoading?.(true);
    blobUrl = await fetchGeminiAudioUrl({
      text: cleanText,
      voice: opts.voice,
      gender: opts.gender,
      language: opts.language,
      style: opts.style,
    });
    if (myToken !== currentSpeakToken) return;
    opts.onLoading?.(false);
  }

  if (!blobUrl) {
    if (mode === 'gemini-tts') {
      opts.onError?.('Gemini AI voiceover temporarily unavailable — using smooth browser voice.');
    }
    speakWithBrowserTts(opts, myToken);
    return;
  }

  try {
    const audio = new Audio(blobUrl);
    audio.volume = Math.max(0, Math.min(1, opts.volume ?? 0.95));
    audio.playbackRate = Math.max(0.8, Math.min(1.3, opts.speed ?? 1.0));
    audio.onended = () => {
      if (myToken !== currentSpeakToken) return;
      currentAudio = null;
      opts.onEnded?.();
    };
    audio.onerror = () => {
      if (myToken !== currentSpeakToken) return;
      currentAudio = null;
      speakWithBrowserTts(opts, myToken);
    };
    currentAudio = audio;
    opts.onEngineUsed?.('gemini-tts');
    await audio.play();
  } catch {
    if (myToken !== currentSpeakToken) return;
    speakWithBrowserTts(opts, myToken);
  }
}

export function playSceneTransitionSfx(volume = 0.2): void {
  if (typeof window === 'undefined' || volume <= 0.01) return;
  try {
    const Ctx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return;
    const ctx = musicCtx ?? new Ctx();
    musicCtx = ctx;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    const now = ctx.currentTime;
    osc.frequency.setValueAtTime(340, now);
    osc.frequency.exponentialRampToValueAtTime(680, now + 0.11);
    gain.gain.setValueAtTime(Math.min(0.14, volume * 0.12), now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.17);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.18);
  } catch {
    // ignore
  }
}

export function setAmbientMusicPlaying(enabled: boolean, volume = 0.15): void {
  if (typeof window === 'undefined') return;
  if (!enabled || volume <= 0.01) {
    musicRunning = false;
    if (musicInterval) {
      window.clearInterval(musicInterval);
      musicInterval = null;
    }
    if (musicGain && musicCtx) {
      try {
        musicGain.gain.setTargetAtTime(0.0001, musicCtx.currentTime, 0.08);
      } catch {
        // ignore
      }
    }
    return;
  }

  try {
    const Ctx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return;
    if (!musicCtx) musicCtx = new Ctx();
    const ctx = musicCtx;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    if (!musicGain) {
      musicGain = ctx.createGain();
      musicGain.connect(ctx.destination);
    }
    musicGain.gain.setTargetAtTime(Math.min(0.055, volume * 0.055), ctx.currentTime, 0.1);

    if (musicRunning) return;
    musicRunning = true;

    const notes = [220, 261.63, 329.63, 293.66, 220, 261.63, 392.0, 329.63];
    let idx = 0;
    const triggerNote = () => {
      if (!musicRunning || !musicCtx || !musicGain) return;
      const osc = musicCtx.createOscillator();
      const env = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(notes[idx % notes.length], musicCtx.currentTime);
      idx += 1;
      const now = musicCtx.currentTime;
      env.gain.setValueAtTime(0.0001, now);
      env.gain.linearRampToValueAtTime(0.55, now + 0.04);
      env.gain.exponentialRampToValueAtTime(0.0001, now + 0.55);
      osc.connect(env);
      env.connect(musicGain);
      osc.start(now);
      osc.stop(now + 0.58);
    };

    triggerNote();
    musicInterval = window.setInterval(triggerNote, 680);
  } catch {
    musicRunning = false;
  }
}

export function clearVoiceCache(): void {
  for (const url of audioUrlCache.values()) {
    URL.revokeObjectURL(url);
  }
  audioUrlCache.clear();
}
