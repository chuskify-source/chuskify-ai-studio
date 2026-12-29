import { GoogleGenAI } from '@google/genai';

const TTS_MODEL = 'gemini-3.8-flash-lite-tts';
const VALID_VOICES = ['Puck', 'Charon', 'Kore', 'Fenrir', 'Zephyr'] as const;
export type GeminiTtsVoice = (typeof VALID_VOICES)[number];

// Dedicated module-scope audio client pinned to v1beta (required for Gemini 3.8 TTS).
const audioAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: 'v1beta',
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

export function mapStudioVoiceToGemini(voiceNameOrId: string, gender?: string): GeminiTtsVoice {
  const lower = (voiceNameOrId || '').toLowerCase();
  if ((VALID_VOICES as readonly string[]).some((v) => v.toLowerCase() === lower)) {
    return VALID_VOICES.find((v) => v.toLowerCase() === lower) ?? 'Puck';
  }
  if (lower.includes('maya') || lower.includes('ananya') || lower.includes('female') || gender === 'Female') {
    return 'Kore';
  }
  if (lower.includes('kabir') || lower.includes('inspector') || lower.includes('authoritative')) {
    return 'Charon';
  }
  if (lower.includes('dramatic') || lower.includes('fenrir')) {
    return 'Fenrir';
  }
  if (lower.includes('calm') || lower.includes('warm') || lower.includes('zephyr')) {
    return 'Zephyr';
  }
  return 'Puck';
}

export function mapLanguageToBcp47(language: string): string {
  const lower = (language || '').toLowerCase();
  if (lower === 'hindi') return 'hi-IN';
  if (lower === 'hinglish') return 'hi-IN';
  return 'en-IN';
}

export async function generateSpeechWav(params: {
  text: string;
  voice?: string;
  gender?: string;
  language?: string;
  style?: string;
}): Promise<{
  audioBase64: string;
  mimeType: string;
  voice: GeminiTtsVoice;
  model: string;
}> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error(
      'GEMINI_API_KEY is not configured on the server. Add it in Settings > Secrets to enable AI voiceover.'
    );
  }

  const cleanText = params.text.trim().slice(0, 1200);
  if (!cleanText) {
    throw new Error('Voiceover text cannot be empty.');
  }

  const voice = mapStudioVoiceToGemini(params.voice || '', params.gender);
  const languageCode = mapLanguageToBcp47(params.language || 'Hinglish');
  const style = (params.style || 'Natural, energetic, clear animated video narrator').slice(0, 180);

  const interaction = await audioAi.interactions.create({
    model: TTS_MODEL,
    input: [
      {
        type: 'text',
        text: cleanText,
        annotations: [
          {
            type: 'speech_metadata',
            style,
          },
        ],
      },
    ],
    response_format: { type: 'audio' },
    generation_config: {
      speech_config: [
        {
          language: languageCode,
          voice,
        },
      ],
    },
    store: false,
  });

  const audio = interaction.output_audio;
  if (!audio?.data) {
    throw new Error('AI voice generator returned no audio data.');
  }

  return {
    audioBase64: audio.data,
    mimeType: audio.mime_type || 'audio/wav',
    voice,
    model: TTS_MODEL,
  };
}
