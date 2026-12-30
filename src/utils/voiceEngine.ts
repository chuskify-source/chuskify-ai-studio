import { EMOTION_PROFILES } from '../data/editorPresets';
import { studioApi } from '../services/studioApi';
import type { VoiceEmotion } from '../types/studio';

export type VoiceEngineMode = 'fast' | 'auto' | 'gemini-tts' | 'browser-tts';

export interface SpeakOptions {
  text: string;
  voice?: string;
  gender?: string;
  language?: string;
  speed?: number;
  pitch?: number;
  volume?: number;
  style?: string;
  emotion?: VoiceEmotion;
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

// Shared Web Audio API context for zero-latency SFX & subtle ambient music bed
let musicCtx: AudioContext | null = null;
let musicGain: GainNode | null = null;
let musicInterval: number | null = null;
let musicRunning = false;

function getAudioCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  if (!musicCtx) musicCtx = new Ctx();
  if (musicCtx.state === 'suspended') {
    musicCtx.resume().catch(() => {});
  }
  return musicCtx;
}

function base64ToBlobUrl(base64: string, mimeType: string): string {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return URL.createObjectURL(new Blob([bytes], { type: mimeType || 'audio/wav' }));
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
    if (trimmed.length <= 155) {
      chunks.push(trimmed);
    } else {
      const words = trimmed.split(' ');
      let buf = '';
      for (const w of words) {
        if ((buf + ' ' + w).trim().length > 145 && buf) {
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
  const isFemale = (opts.gender || '').toLowerCase() === 'female';
  const langVoices = voices.filter(
    (v) =>
      v.lang.toLowerCase().startsWith(langLower === 'hindi' ? 'hi' : 'en-in') ||
      v.lang.toLowerCase().startsWith('hi')
  );
  const pool = langVoices.length > 0 ? langVoices : voices.filter((v) => v.lang.toLowerCase().startsWith('en'));
  const preferred =
    (isFemale
      ? pool.find((v) => /female|zira|heera|kalpana|samantha|veena|lekha|aditi|tessa/i.test(v.name))
      : pool.find((v) => /male|ravi|david|mark|alex|rishi|daniel|hemant/i.test(v.name))) ||
    pool[0] ||
    voices[0];

  opts.onEngineUsed?.('browser-tts');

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
  }, 4000);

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
    const emo = opts.emotion ? EMOTION_PROFILES[opts.emotion] : EMOTION_PROFILES.neutral;
    const utterance = new SpeechSynthesisUtterance(chunks[idx]);
    idx += 1;
    utterance.lang = targetLang;
    utterance.rate = Math.max(0.68, Math.min(1.45, (opts.speed ?? 1.0) * emo.rateMult));
    utterance.pitch = Math.max(
      0.7,
      Math.min(1.38, (opts.pitch ?? (isFemale ? 1.08 : 0.96)) * emo.pitchMult)
    );
    utterance.volume = Math.max(0, Math.min(1, (opts.volume ?? 0.95) * emo.volumeMult));
    if (preferred) utterance.voice = preferred;

    utterance.onend = () => {
      if (token !== currentSpeakToken) return;
      window.setTimeout(speakNext, 45);
    };
    utterance.onerror = () => {
      if (token !== currentSpeakToken) return;
      window.setTimeout(speakNext, 45);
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
      if (audioUrlCache.size > 60) {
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

export function prefetchSceneVoice(params: {
  text: string;
  voice?: string;
  gender?: string;
  language?: string;
  style?: string;
  emotion?: VoiceEmotion;
  mode?: VoiceEngineMode;
}): void {
  if (params.mode === 'browser-tts' || params.mode === 'fast') return;
  if (!params.text || !params.text.trim()) return;
  const emo = params.emotion ? EMOTION_PROFILES[params.emotion] : null;
  const combinedStyle = [params.style, emo?.ttsStyle].filter(Boolean).join('. ');
  void fetchGeminiAudioUrl({ ...params, style: combinedStyle || params.style });
}

/**
 * Plays scene voiceover smoothly:
 * - 'fast' / 'browser-tts': Instant 0ms start with zero server wait.
 * - 'auto': Uses cached Gemini HD WAV if ready; otherwise races server for max 1.8s
 *   and falls back immediately to instant browser TTS so playback NEVER hangs!
 * - 'gemini-tts': Waits up to 4.5s for Gemini HD WAV, then falls back cleanly.
 */
export async function speakSceneVoice(opts: SpeakOptions): Promise<void> {
  const cleanText = (opts.text || '').trim();
  if (!cleanText || (opts.volume ?? 1) <= 0.01) {
    opts.onLoading?.(false);
    opts.onEnded?.();
    return;
  }

  stopAllVoice();
  const myToken = currentSpeakToken;
  const mode = opts.mode ?? 'fast';
  const emo = opts.emotion ? EMOTION_PROFILES[opts.emotion] : null;
  const enrichedOpts: SpeakOptions = emo
    ? { ...opts, style: [opts.style, emo.ttsStyle].filter(Boolean).join('. ') }
    : opts;

  if (mode === 'browser-tts' || mode === 'fast') {
    speakWithBrowserTts(enrichedOpts, myToken);
    return;
  }

  const key = makeCacheKey(opts.voice, opts.language, cleanText);
  let blobUrl = audioUrlCache.get(key) || null;

  if (!blobUrl) {
    const timeoutMs = mode === 'auto' ? 1800 : 4500;
    opts.onLoading?.(true);
    const fetchPromise = fetchGeminiAudioUrl({
      text: cleanText,
      voice: enrichedOpts.voice,
      gender: enrichedOpts.gender,
      language: enrichedOpts.language,
      style: enrichedOpts.style,
    });
    blobUrl = await Promise.race([
      fetchPromise,
      new Promise<null>((resolve) => window.setTimeout(() => resolve(null), timeoutMs)),
    ]);
    if (myToken !== currentSpeakToken) return;
    opts.onLoading?.(false);
  }

  if (!blobUrl) {
    if (mode === 'gemini-tts') {
      opts.onError?.('Gemini HD voice took too long — switched to instant voice so playback stays smooth.');
    }
    speakWithBrowserTts(enrichedOpts, myToken);
    return;
  }

  try {
    const audio = new Audio(blobUrl);
    audio.volume = Math.max(0, Math.min(1, (opts.volume ?? 0.95) * (emo?.volumeMult ?? 1)));
    audio.playbackRate = Math.max(0.72, Math.min(1.42, (opts.speed ?? 1.0) * (emo?.rateMult ?? 1)));
    audio.onended = () => {
      if (myToken !== currentSpeakToken) return;
      currentAudio = null;
      opts.onEnded?.();
    };
    audio.onerror = () => {
      if (myToken !== currentSpeakToken) return;
      currentAudio = null;
      speakWithBrowserTts(enrichedOpts, myToken);
    };
    currentAudio = audio;
    opts.onEngineUsed?.('gemini-tts');
    await audio.play();
  } catch {
    if (myToken !== currentSpeakToken) return;
    speakWithBrowserTts(opts, myToken);
  }
}

/**
 * Plays 8 distinct built-in Web Audio SFX instantly (₹0 cost, zero external audio files).
 */
export function playSfxById(sfxId: string | undefined, volume = 0.4): void {
  if (!sfxId || sfxId === 'none' || volume <= 0.01) return;
  const ctx = getAudioCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const v = Math.min(0.24, volume * 0.22);

  try {
    if (sfxId === 'whoosh') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(180, now);
      osc.frequency.exponentialRampToValueAtTime(920, now + 0.14);
      osc.frequency.exponentialRampToValueAtTime(140, now + 0.28);
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(600, now);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(v, now + 0.08);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.3);
      osc.connect(filter).connect(gain).connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.32);
    } else if (sfxId === 'pop') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(220, now);
      osc.frequency.exponentialRampToValueAtTime(680, now + 0.08);
      gain.gain.setValueAtTime(v, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.12);
      osc.connect(gain).connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.14);
    } else if (sfxId === 'ding') {
      [880, 1320].forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + i * 0.06);
        gain.gain.setValueAtTime(v * 0.8, now + i * 0.06);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.06 + 0.45);
        osc.connect(gain).connect(ctx.destination);
        osc.start(now + i * 0.06);
        osc.stop(now + i * 0.06 + 0.48);
      });
    } else if (sfxId === 'shield') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(420, now);
      osc.frequency.exponentialRampToValueAtTime(160, now + 0.22);
      gain.gain.setValueAtTime(v, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.24);
      osc.connect(gain).connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.26);
    } else if (sfxId === 'chai-pour') {
      const bufferSize = ctx.sampleRate * 0.38;
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) data[i] = (Math.random() * 2 - 1) * 0.5;
      const noise = ctx.createBufferSource();
      noise.buffer = buffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(1200, now);
      filter.frequency.exponentialRampToValueAtTime(2800, now + 0.35);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(v * 0.9, now + 0.08);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.38);
      noise.connect(filter).connect(gain).connect(ctx.destination);
      noise.start(now);
    } else if (sfxId === 'glitch') {
      for (let i = 0; i < 4; i++) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'square';
        osc.frequency.setValueAtTime(180 + Math.random() * 900, now + i * 0.045);
        gain.gain.setValueAtTime(v * 0.45, now + i * 0.045);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.045 + 0.04);
        osc.connect(gain).connect(ctx.destination);
        osc.start(now + i * 0.045);
        osc.stop(now + i * 0.045 + 0.042);
      }
    } else if (sfxId === 'coin') {
      [987.77, 1318.51].forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now + i * 0.075);
        gain.gain.setValueAtTime(v, now + i * 0.075);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.075 + 0.25);
        osc.connect(gain).connect(ctx.destination);
        osc.start(now + i * 0.075);
        osc.stop(now + i * 0.075 + 0.27);
      });
    } else if (sfxId === 'boom') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(130, now);
      osc.frequency.exponentialRampToValueAtTime(34, now + 0.42);
      gain.gain.setValueAtTime(v * 1.4, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.45);
      osc.connect(gain).connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.48);
    }
  } catch {
    // ignore
  }
}

export function playSceneTransitionSfx(volume = 0.2): void {
  playSfxById('whoosh', volume);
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

  const ctx = getAudioCtx();
  if (!ctx) return;
  if (!musicGain) {
    musicGain = ctx.createGain();
    musicGain.connect(ctx.destination);
  }
  musicGain.gain.setTargetAtTime(Math.min(0.05, volume * 0.05), ctx.currentTime, 0.1);

  if (musicRunning) return;
  musicRunning = true;

  const notes = [220, 261.63, 329.63, 293.66, 220, 261.63, 392.0, 329.63];
  let idx = 0;
  const triggerNote = () => {
    if (!musicRunning || !musicCtx || !musicGain) return;
    const osc = musicCtx.createOscillator();
    const env = musicCtx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(notes[idx % notes.length], musicCtx.currentTime);
    idx += 1;
    const now = musicCtx.currentTime;
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(0.55, now + 0.04);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 0.55);
    osc.connect(env).connect(musicGain);
    osc.start(now);
    osc.stop(now + 0.58);
  };

  triggerNote();
  musicInterval = window.setInterval(triggerNote, 680);
}

export function clearVoiceCache(): void {
  for (const url of audioUrlCache.values()) {
    URL.revokeObjectURL(url);
  }
  audioUrlCache.clear();
}
