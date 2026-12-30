import { GoogleGenAI } from '@google/genai';
import { BG_CYCLE, EMOTION_PROFILES, SFX_LIBRARY, WIDGET_CYCLE } from '../../src/data/editorPresets';
import type {
  AspectRatio,
  BrainMessage,
  CharacterProfile,
  ProjectLanguage,
  QualityCheckItem,
  SceneItem,
  ScriptSection,
  VideoStyle,
  VisualCategory,
  VoiceEmotion,
} from '../../src/types/studio';

const MODEL = 'gemini-helium';

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured. Add it in Settings > Secrets.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

function parseJsonSafe<T>(raw: string | undefined, fallbackMsg: string): T {
  const cleaned = (raw || '')
    .trim()
    .replace(/^```(?:json)?/i, '')
    .replace(/```$/, '')
    .trim();
  if (!cleaned) throw new Error(fallbackMsg);
  return JSON.parse(cleaned) as T;
}

const VALID_2D_STYLES: VideoStyle[] = [
  '2D Cartoon Animation',
  '2D Anime',
  'Motion Graphics',
  'Whiteboard Animation',
  'Flat Illustration',
  'Comic Style',
  '2D Cinematic Storytelling',
  'Paper-Cut Animation',
  'Isometric 2D Animation',
  'Pixel-Art Animation',
  'Documentary-Style 2D Visuals',
  'Educational Diagrams & Infographics',
];

const VALID_EMOTIONS: VoiceEmotion[] = [
  'neutral',
  'happy',
  'sad',
  'angry',
  'suspense',
  'fear',
  'love',
  'confidence',
  'sarcasm',
  'surprise',
  'nervous',
  'disappointed',
  'motivation',
  'calm',
  'crying',
  'laughter',
];

export interface UniversalBrainInput {
  question: string;
  subject?: string;
  language?: ProjectLanguage;
  history?: Array<{ role: 'user' | 'assistant'; text: string }>;
}

export interface UniversalBrainResponse {
  answer: string;
  intent: 'text_answer' | 'video_request' | 'design_request';
  subject: string;
  confidenceLevel: 'high' | 'medium' | 'uncertain';
  verificationNotes: string[];
  keyPoints: string[];
  formulaOrCode: string;
  suggestedVisualTreatment: string;
  videoProposal?: BrainMessage['videoProposal'];
}

export async function runUniversalBrain(input: UniversalBrainInput): Promise<UniversalBrainResponse> {
  const ai = getAiClient();
  const question = input.question.trim().slice(0, 3500);
  const subject = (input.subject || 'General').trim();
  const language = input.language || 'Hinglish';

  const recentHistory = (input.history || [])
    .slice(-6)
    .map((m) => `${m.role === 'user' ? 'User' : 'AI'}: ${m.text.slice(0, 350)}`)
    .join('\n');

  const systemInstruction = `You are the Universal AI Brain inside Chuskify AI Studio — a 2D-focused AI Content & Animation Studio.
Core Rules:
1. You understand ANY subject: Mathematics, Physics, Chemistry, Biology, History, Geography, Politics, General Knowledge, Programming, CS, Engineering, Business, Marketing, Economics, Storytelling, Scripts, and everyday questions.
2. DEFAULT BEHAVIOUR is "text_answer": give a clear, accurate, well-structured explanation in ${language} (natural Hindi/Hinglish/English mix as requested).
3. ONLY set intent to "video_request" when the user explicitly asks to CREATE/MAKE/GENERATE a video, reel, animated story, documentary, or explainer video.
4. Set intent to "design_request" when the user asks to design a poster, thumbnail, image, logo, or character art.
5. Verify facts, calculations, formulas, dates, and code edge cases. If anything is uncertain, time-sensitive, or speculative, set confidenceLevel to "medium" or "uncertain" and clearly explain in verificationNotes.
6. NEVER propose "3D Animation" — this studio is strictly 2D Animation + Motion Graphics + AI-generated visual storytelling (with Realistic AI Visuals kept as a separate image category).
7. Allowed 2D video styles: ${VALID_2D_STYLES.join(', ')}.
8. Allowed emotions: ${VALID_EMOTIONS.join(', ')}.
9. For STEM subjects (Math, Physics, Chemistry, Biology, CS), suggest deterministic rendering (equations, SVG diagrams, graphs, labeled maps, code blocks) inside suggestedVisualTreatment so labels and formulas are never garbled.`;

  const prompt = `${recentHistory ? `Recent context:\n${recentHistory}\n\n` : ''}Subject hint: ${subject}\nPreferred language: ${language}\nUser message:\n"""${question}"""\n\nRespond ONLY with valid JSON matching the schema.`;

  const interaction = await ai.interactions.create({
    model: MODEL,
    input: prompt,
    system_instruction: systemInstruction,
    store: false,
    response_format: {
      type: 'text',
      mime_type: 'application/json',
      schema: {
        type: 'object',
        properties: {
          answer: { type: 'string' },
          intent: { type: 'string', enum: ['text_answer', 'video_request', 'design_request'] },
          subject: { type: 'string' },
          confidenceLevel: { type: 'string', enum: ['high', 'medium', 'uncertain'] },
          verificationNotes: { type: 'array', items: { type: 'string' } },
          keyPoints: { type: 'array', items: { type: 'string' } },
          formulaOrCode: { type: 'string' },
          suggestedVisualTreatment: { type: 'string' },
          hasVideoProposal: { type: 'boolean' },
          videoTitle: { type: 'string' },
          videoGenre: { type: 'string' },
          videoEmotion: { type: 'string', enum: VALID_EMOTIONS },
          videoStyle: { type: 'string', enum: VALID_2D_STYLES },
          videoDuration: { type: 'integer' },
          videoAspectRatio: { type: 'string', enum: ['9:16', '16:9', '1:1', '4:5', '21:9'] },
          videoAudience: { type: 'string' },
        },
        required: [
          'answer',
          'intent',
          'subject',
          'confidenceLevel',
          'verificationNotes',
          'keyPoints',
          'formulaOrCode',
          'suggestedVisualTreatment',
          'hasVideoProposal',
        ],
      },
    },
  });

  const parsed = parseJsonSafe<Record<string, unknown>>(
    interaction.output_text,
    'Universal AI Brain returned an empty response.'
  );

  const intent =
    parsed.intent === 'video_request' || parsed.intent === 'design_request'
      ? parsed.intent
      : 'text_answer';

  const safeStyle = VALID_2D_STYLES.includes(parsed.videoStyle as VideoStyle)
    ? (parsed.videoStyle as VideoStyle)
    : '2D Cartoon Animation';

  const safeEmotion = VALID_EMOTIONS.includes(parsed.videoEmotion as VoiceEmotion)
    ? (parsed.videoEmotion as VoiceEmotion)
    : 'neutral';

  const safeRatio = (['9:16', '16:9', '1:1', '4:5', '21:9'] as AspectRatio[]).includes(
    parsed.videoAspectRatio as AspectRatio
  )
    ? (parsed.videoAspectRatio as AspectRatio)
    : '9:16';

  const showProposal = intent === 'video_request' || Boolean(parsed.hasVideoProposal);

  return {
    answer: String(parsed.answer || ''),
    intent,
    subject: String(parsed.subject || subject),
    confidenceLevel:
      parsed.confidenceLevel === 'high' || parsed.confidenceLevel === 'uncertain'
        ? parsed.confidenceLevel
        : 'medium',
    verificationNotes: Array.isArray(parsed.verificationNotes)
      ? parsed.verificationNotes.map((x) => String(x)).filter(Boolean).slice(0, 5)
      : [],
    keyPoints: Array.isArray(parsed.keyPoints)
      ? parsed.keyPoints.map((x) => String(x)).filter(Boolean).slice(0, 6)
      : [],
    formulaOrCode: typeof parsed.formulaOrCode === 'string' ? parsed.formulaOrCode : '',
    suggestedVisualTreatment: String(parsed.suggestedVisualTreatment || ''),
    videoProposal: showProposal
      ? {
          title: String(parsed.videoTitle || question.slice(0, 48)),
          prompt: question,
          genre: String(parsed.videoGenre || subject),
          emotion: safeEmotion,
          style: safeStyle,
          duration: Math.max(30, Math.min(720, Number(parsed.videoDuration) || 60)),
          aspectRatio: safeRatio,
          language,
          audience: String(parsed.videoAudience || 'Students, creators & general audience'),
        }
      : undefined,
  };
}

export interface PromptToVideoInput {
  prompt: string;
  language?: ProjectLanguage;
  duration?: number;
  aspectRatio?: AspectRatio;
  style?: VideoStyle;
  visualCategory?: VisualCategory;
  audience?: string;
  voiceGender?: 'Male' | 'Female';
  existingCharacters: CharacterProfile[];
}

export interface PromptToVideoBlueprint {
  title: string;
  genre: string;
  tone: string;
  style: VideoStyle;
  visualCategory: VisualCategory;
  script: ScriptSection;
  scenes: SceneItem[];
  suggestedCharacters: Array<{
    name: string;
    role: string;
    appearanceDescription: string;
    clothing: string;
    colors: string;
    facialFeatures: string;
    accentColor: string;
  }>;
  qualityChecks: QualityCheckItem[];
}

export async function runPromptToVideoEngine(
  input: PromptToVideoInput
): Promise<PromptToVideoBlueprint> {
  const ai = getAiClient();
  const promptText = input.prompt.trim().slice(0, 4000);
  const language = input.language || 'Hinglish';
  const duration = Math.max(30, Math.min(720, Number(input.duration) || 90));
  const aspectRatio = input.aspectRatio || '9:16';
  const visualCategory: VisualCategory = input.visualCategory || '2d_animation';
  const chosenStyle: VideoStyle = VALID_2D_STYLES.includes(input.style as VideoStyle)
    ? (input.style as VideoStyle)
    : '2D Cinematic Storytelling';

  const targetSceneCount = Math.max(4, Math.min(18, Math.round(duration / 12)));
  const charList = input.existingCharacters
    .slice(0, 8)
    .map((c) => `${c.name} (${c.role})`)
    .join(', ');

  const systemInstruction = `You are the Prompt-to-Professional-2D-Video Production Engine inside Chuskify AI Studio.
Never use 3D animation. Focus strictly on 2D animation (${chosenStyle}), motion graphics, and deterministic educational visuals.
For the user's single prompt, execute the entire pre-production pipeline in one pass:
1. Prompt Understanding (genre, tone, audience, emotion arc)
2. Professional Script Writing (attention-grabbing hook, story development, natural dialogues, suspense/tension, emotional moments, climax, memorable ending)
3. Storyboard Creation (${targetSceneCount} distinct scenes covering roughly ${duration}s total)
4. Character Consistency (consistent character sheet attributes reused across scenes; reuse existing characters when appropriate: ${charList || 'Chuskify Boy, Chuskify Girl'})
5. Emotion-Aware Voice Direction per scene (assign one emotion from: ${VALID_EMOTIONS.join(', ')} matching the dialogue context, plus facial expression & body language note!)
6. Deterministic Educational Note (for any math/physics/code/diagram scene, note exact labels/equations to render accurately)
7. Pre-Render Quality Checks (honest verification notes across script match, continuity, character consistency, voice/lip-sync, subtitles, audio, labels, and duration/aspect ratio).`;

  const interaction = await ai.interactions.create({
    model: MODEL,
    input: `Create a complete ${duration}-second (${aspectRatio}) ${chosenStyle} production plan in ${language} for audience "${input.audience || 'General & Creators'}".
User prompt:
"""${promptText}"""`,
    system_instruction: systemInstruction,
    store: false,
    response_format: {
      type: 'text',
      mime_type: 'application/json',
      schema: {
        type: 'object',
        properties: {
          title: { type: 'string' },
          genre: { type: 'string' },
          tone: { type: 'string', enum: ['Funny', 'Emotional', 'Professional', 'Energetic', 'Educational', 'Dramatic'] },
          openingHook: { type: 'string' },
          narration: { type: 'string' },
          characterDialogue: { type: 'string' },
          sceneDescriptions: { type: 'string' },
          visualInstructions: { type: 'string' },
          soundEffects: { type: 'string' },
          musicDirection: { type: 'string' },
          endingCta: { type: 'string' },
          suggestedCharacters: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                name: { type: 'string' },
                role: { type: 'string' },
                appearanceDescription: { type: 'string' },
                clothing: { type: 'string' },
                colors: { type: 'string' },
                facialFeatures: { type: 'string' },
                accentColor: { type: 'string' },
              },
              required: ['name', 'role', 'appearanceDescription', 'clothing', 'colors', 'facialFeatures', 'accentColor'],
            },
          },
          scenes: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                title: { type: 'string' },
                duration: { type: 'integer' },
                dialogue: { type: 'string' },
                voiceover: { type: 'string' },
                characterName: { type: 'string' },
                emotion: { type: 'string', enum: VALID_EMOTIONS },
                expressionNote: { type: 'string' },
                backgroundPreset: { type: 'string', enum: BG_CYCLE },
                backgroundLabel: { type: 'string' },
                cameraMovement: { type: 'string' },
                animationInstructions: { type: 'string' },
                soundEffects: { type: 'string' },
                captionOverlay: { type: 'string' },
                infographicWidget: { type: 'string', enum: WIDGET_CYCLE },
                infographicItems: { type: 'array', items: { type: 'string' } },
                deterministicNote: { type: 'string' },
              },
              required: [
                'title',
                'duration',
                'dialogue',
                'voiceover',
                'characterName',
                'emotion',
                'expressionNote',
                'backgroundLabel',
                'cameraMovement',
                'animationInstructions',
                'soundEffects',
                'captionOverlay',
              ],
            },
          },
          qualityChecks: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                label: { type: 'string' },
                status: { type: 'string', enum: ['pass', 'warning', 'manual'] },
                detail: { type: 'string' },
              },
              required: ['label', 'status', 'detail'],
            },
          },
        },
        required: [
          'title',
          'genre',
          'tone',
          'openingHook',
          'narration',
          'characterDialogue',
          'sceneDescriptions',
          'visualInstructions',
          'soundEffects',
          'musicDirection',
          'endingCta',
          'scenes',
          'qualityChecks',
        ],
      },
    },
  });

  const parsed = parseJsonSafe<Record<string, unknown>>(
    interaction.output_text,
    'Prompt-to-Video Engine returned an empty blueprint.'
  );

  const rawScenes = Array.isArray(parsed.scenes) ? parsed.scenes : [];
  const transitions: SceneItem['transition'][] = ['fade', 'slide', 'zoom', 'glitch', 'cut'];

  const hydratedScenes: SceneItem[] = rawScenes.map((raw, idx) => {
    const s = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
    const dur = Math.max(4, Math.min(45, Number(s.duration) || Math.round(duration / Math.max(1, rawScenes.length))));
    const emotion: VoiceEmotion = VALID_EMOTIONS.includes(s.emotion as VoiceEmotion)
      ? (s.emotion as VoiceEmotion)
      : 'neutral';
    const profile = EMOTION_PROFILES[emotion];
    const charName = String(s.characterName || input.existingCharacters[0]?.name || 'Chuskify Boy');
    const charObj = input.existingCharacters.find((c) =>
      c.name.toLowerCase().includes(charName.toLowerCase().split(' ')[0] || '')
    );
    const sfxEntry = SFX_LIBRARY[(idx + 1) % SFX_LIBRARY.length];
    const bgPreset = BG_CYCLE.includes(s.backgroundPreset as (typeof BG_CYCLE)[number])
      ? (s.backgroundPreset as SceneItem['backgroundPreset'])
      : BG_CYCLE[idx % BG_CYCLE.length];
    const widget = WIDGET_CYCLE.includes(s.infographicWidget as (typeof WIDGET_CYCLE)[number])
      ? (s.infographicWidget as SceneItem['infographicWidget'])
      : WIDGET_CYCLE[idx % WIDGET_CYCLE.length];

    return {
      id: `sc-p2v-${Date.now()}-${idx}`,
      order: idx + 1,
      title: String(s.title || `Scene ${idx + 1}`),
      duration: dur,
      dialogue: String(s.dialogue || s.voiceover || ''),
      voiceover: String(s.voiceover || s.dialogue || ''),
      characterId: charObj?.id || input.existingCharacters[0]?.id || null,
      characterName: charName,
      backgroundPreset: bgPreset,
      backgroundLabel: String(s.backgroundLabel || s.title || `Scene ${idx + 1}`),
      cameraMovement: String(s.cameraMovement || 'Slow push-in'),
      animationInstructions: String(s.animationInstructions || ''),
      soundEffects: String(s.soundEffects || sfxEntry?.label || 'Fast Whoosh'),
      sfxId: sfxEntry?.id || 'whoosh',
      visualPrompt: `${chosenStyle}: ${String(s.title || '')} — ${String(s.expressionNote || profile.facialExpression)}`,
      previewImageUrl: charObj?.referenceImageUrl,
      transition: transitions[idx % transitions.length],
      captionOverlay: String(s.captionOverlay || s.title || '').toUpperCase().slice(0, 34),
      approvalStatus: 'approved',
      trimStart: 0,
      trimEnd: dur,
      isPreviewGenerated: true,
      infographicWidget: widget,
      infographicItems: Array.isArray(s.infographicItems)
        ? s.infographicItems.map((x) => String(x)).filter(Boolean).slice(0, 5)
        : undefined,
      mascotEnabled: true,
      mascotSide: idx % 2 === 0 ? 'left' : 'right',
      emotion,
      expressionNote: String(s.expressionNote || profile.facialExpression),
      visualCategory,
      deterministicNote: typeof s.deterministicNote === 'string' ? s.deterministicNote : undefined,
    };
  });

  const rawChecks = Array.isArray(parsed.qualityChecks) ? parsed.qualityChecks : [];
  const qualityChecks: QualityCheckItem[] = rawChecks.map((c, idx) => {
    const obj = (c && typeof c === 'object' ? c : {}) as Record<string, unknown>;
    return {
      id: `qc-${idx}`,
      label: String(obj.label || `Check ${idx + 1}`),
      status:
        obj.status === 'pass' || obj.status === 'warning' || obj.status === 'manual'
          ? obj.status
          : 'manual',
      detail: String(obj.detail || ''),
    };
  });

  const suggestedCharacters = Array.isArray(parsed.suggestedCharacters)
    ? parsed.suggestedCharacters.map((ch) => {
        const obj = (ch && typeof ch === 'object' ? ch : {}) as Record<string, unknown>;
        return {
          name: String(obj.name || 'Story Lead'),
          role: String(obj.role || 'Protagonist'),
          appearanceDescription: String(obj.appearanceDescription || ''),
          clothing: String(obj.clothing || ''),
          colors: String(obj.colors || '#D4AF37, #111111'),
          facialFeatures: String(obj.facialFeatures || ''),
          accentColor: String(obj.accentColor || '#D4AF37'),
        };
      })
    : [];

  return {
    title: String(parsed.title || promptText.slice(0, 48)),
    genre: String(parsed.genre || 'Storytelling'),
    tone: String(parsed.tone || 'Emotional'),
    style: chosenStyle,
    visualCategory,
    script: {
      openingHook: String(parsed.openingHook || ''),
      narration: String(parsed.narration || ''),
      characterDialogue: String(parsed.characterDialogue || ''),
      sceneDescriptions: String(parsed.sceneDescriptions || ''),
      visualInstructions: String(parsed.visualInstructions || ''),
      soundEffects: String(parsed.soundEffects || ''),
      musicDirection: String(parsed.musicDirection || ''),
      endingCta: String(parsed.endingCta || ''),
    },
    scenes: hydratedScenes,
    suggestedCharacters,
    qualityChecks,
  };
}
