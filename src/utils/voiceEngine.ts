import { studioApi } from '../services/studioApi';

export type VoiceEngineMode = 'auto' | 'gemini-tts' | 'browser-tts';

interface SpeakOptions {
  text: string;
  voice?: string;
  gender?: string;
  language?: string;
  speed?: number;
  pitch?: number;
  volume?: number;
  style?: string;
  mode?: VoiceEngineMode;
  onEngineUsed?: (engine: 'gemini-tts' | 'browser-tts') => void;
  onError?: (msg: string) => void;
}

const audioUrlCache = new Map<string, string>();
let currentAudio: HTMLAudioElement | null = null;
let currentSpeakToken = 0;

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

export function stopAllVoice(): void {
  currentSpeakToken += 1;
  if (currentAudio) {
    try {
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

export function speakWithBrowserTts(opts: SpeakOptions, token: number): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    opts.onError?.('Browser voice synthesis is not supported in this browser.');
    return;
  }
  const synth = window.speechSynthesis;
  try {
    synth.cancel();
  } catch {
    // ignore
  }
  if (token !== currentSpeakToken) return;

  const utterance = new SpeechSynthesisUtterance(opts.text);
  const langLower = (opts.language || 'hinglish').toLowerCase();
  const targetLang = langLower === 'hindi' ? 'hi-IN' : 'en-IN';
  utterance.lang = targetLang;
  utterance.rate = Math.max(0.75, Math.min(1.4, opts.speed ?? 1.0));
  utterance.pitch = Math.max(0.75, Math.min(1.35, opts.pitch ?? 1.0));
  utterance.volume = Math.max(0, Math.min(1, opts.volume ?? 0.95));

  const voices = synth.getVoices();
  const preferred =
    voices.find((v) => v.lang.toLowerCase().startsWith(langLower === 'hindi' ? 'hi' : 'en-in')) ||
    voices.find((v) => v.lang.toLowerCase().startsWith('hi')) ||
    voices.find((v) => v.lang.toLowerCase().startsWith('en'));
  if (preferred) {
    utterance.voice = preferred;
  }

  opts.onEngineUsed?.('browser-tts');
  synth.speak(utterance);
}

export async function speakSceneVoice(opts: SpeakOptions): Promise<void> {
  const cleanText = (opts.text || '').trim();
  if (!cleanText) return;
  if ((opts.volume ?? 1) <= 0.01) return;

  stopAllVoice();
  const myToken = currentSpeakToken;
  const mode = opts.mode ?? 'auto';

  if (mode === 'browser-tts') {
    speakWithBrowserTts(opts, myToken);
    return;
  }

  const cacheKey = `${opts.voice || 'Puck'}|${opts.language || 'Hinglish'}|${cleanText}`;
  let blobUrl = audioUrlCache.get(cacheKey);

  if (!blobUrl) {
    try {
      const res = await studioApi.synthesizeSpeech({
        text: cleanText,
        voice: opts.voice,
        gender: opts.gender,
        language: opts.language,
        style: opts.style,
      });
      if (myToken !== currentSpeakToken) return;
      blobUrl = base64ToBlobUrl(res.audioBase64, res.mimeType);
      if (audioUrlCache.size > 40) {
        const firstKey = audioUrlCache.keys().next().value;
        if (firstKey) {
          const oldUrl = audioUrlCache.get(firstKey);
          if (oldUrl) URL.revokeObjectURL(oldUrl);
          audioUrlCache.delete(firstKey);
        }
      }
      audioUrlCache.set(cacheKey, blobUrl);
    } catch (err) {
      if (myToken !== currentSpeakToken) return;
      if (mode === 'gemini-tts') {
        opts.onError?.(err instanceof Error ? err.message : 'AI voiceover unavailable.');
      }
      // Always fall back cleanly to browser TTS so preview never stays silent
      speakWithBrowserTts(opts, myToken);
      return;
    }
  }

  if (myToken !== currentSpeakToken) return;
  try {
    const audio = new Audio(blobUrl);
    audio.volume = Math.max(0, Math.min(1, opts.volume ?? 0.95));
    audio.playbackRate = Math.max(0.75, Math.min(1.4, opts.speed ?? 1.0));
    currentAudio = audio;
    opts.onEngineUsed?.('gemini-tts');
    await audio.play();
  } catch {
    if (myToken !== currentSpeakToken) return;
    speakWithBrowserTts(opts, myToken);
  }
}

export function playSceneTransitionSfx(volume = 0.25): void {
  if (typeof window === 'undefined' || volume <= 0.01) return;
  try {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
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
    gain.gain.setValueAtTime(Math.min(0.18, volume * 0.16), now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.19);
  } catch {
    // ignore audio context restrictions
  }
}

export function setAmbientMusicPlaying(enabled: boolean, volume = 0.2): void {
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
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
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
    musicGain.gain.setTargetAtTime(Math.min(0.08, volume * 0.08), ctx.currentTime, 0.1);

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
      env.gain.linearRampToValueAtTime(0.6, now + 0.04);
      env.gain.exponentialRampToValueAtTime(0.0001, now + 0.55);
      osc.connect(env);
      env.connect(musicGain);
      osc.start(now);
      osc.stop(now + 0.58);
    };

    triggerNote();
    musicInterval = window.setInterval(triggerNote, 620);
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
