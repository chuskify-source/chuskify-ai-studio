import { GoogleGenAI } from '@google/genai';
import type {
  CharacterProfile,
  CoverAndCaption,
  DailySeries,
  IdeaItem,
  ReelProject,
  SceneItem,
  ScriptSection,
  SeriesEpisode,
  SocialAnalysisReport,
  SocialCalendarItem,
  SocialPerformanceEntry,
  StudioSettings,
} from '../../src/types/studio';
import type {
  AITextAdapter,
  ChatDirectorRequest,
  ChatDirectorResponse,
  IdeaGenerationRequest,
  ScriptGenerationRequest,
  ScriptRefineRequest,
} from './types';
import { BG_CYCLE, WIDGET_CYCLE } from '../../src/data/editorPresets';

const MODEL = 'gemini-helium';

function getClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error(
      'GEMINI_API_KEY is not configured on the server. Add it in Settings > Secrets to enable live AI generation.'
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

function parseJsonResponse<T>(raw: string | undefined, fallbackLabel: string): T {
  const trimmed = raw?.trim();
  if (!trimmed) {
    throw new Error(`AI returned an empty response while generating ${fallbackLabel}.`);
  }
  try {
    return JSON.parse(trimmed) as T;
  } catch {
    const startObj = trimmed.indexOf('{');
    const startArr = trimmed.indexOf('[');
    const start =
      startObj === -1 ? startArr : startArr === -1 ? startObj : Math.min(startObj, startArr);
    const end = Math.max(trimmed.lastIndexOf('}'), trimmed.lastIndexOf(']'));
    if (start !== -1 && end > start) {
      return JSON.parse(trimmed.slice(start, end + 1)) as T;
    }
    throw new Error(`AI returned invalid JSON while generating ${fallbackLabel}.`);
  }
}

export const geminiTextAdapter: AITextAdapter = {
  id: 'gemini-interactions',

  isConfigured(): boolean {
    return Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY');
  },

  async testConnection() {
    if (!this.isConfigured()) {
      return {
        ok: false,
        model: MODEL,
        message: 'GEMINI_API_KEY is not set in server environment. Running in clearly labeled demo mode.',
      };
    }
    const ai = getClient();
    const interaction = await ai.interactions.create({
      model: MODEL,
      input: 'Reply with the single word: READY',
      generation_config: { thinking_level: 'minimal' },
      store: false,
    });
    return {
      ok: true,
      model: MODEL,
      message: `Connected to ${MODEL}. Response: ${(interaction.output_text ?? 'READY').trim()}`,
    };
  },

  async generateIdeas(req: IdeaGenerationRequest) {
    const ai = getClient();
    const categoryGuidance: Record<IdeaItem['category'], string> = {
      daily: 'fresh daily reel concepts tailored for immediate filming and high retention',
      fresh: 'unexpected creative angles that fill content gaps in the brand library',
      trending:
        'timely evergreen cultural and social-media pattern concepts (do NOT invent fake live trend percentages, fake dates, or fabricated statistics; label them as AI-synthesized pattern ideas)',
      educational: 'clear, punchy explainer concepts that teach one surprising idea fast',
      storytelling: 'mini narrative arcs with relatable characters, conflict, and a memorable twist',
      promotional: 'conversion-friendly brand & product storytelling without feeling pushy',
      competitor:
        'strategic content-gap & differentiation angles inspired by typical short-form explainer formats (do NOT fabricate competitor names or stats)',
    };

    const systemInstruction = `You are the Creative Director of CHUSKIFY AI STUDIO, an animated reel production studio specializing in punchy 2D animated explainers (dark teal & purple grid, cartoon characters, terminal-style typewriter captions, witty storytelling).
Respect brand identity and audience. Never invent live trending data, view counts, or fake analytics sources. Return clean valid JSON matching the requested schema.`;

    const prompt = `Generate exactly ${req.count} reel ideas in category "${req.category}" (${categoryGuidance[req.category]}).
Brand Name: ${req.settings.brandName}
Brand Identity: ${req.settings.brandIdentity}
Content Pillars: ${req.settings.contentPillars.join(', ')}
Previous Performance Summary: ${req.settings.previousPerformanceSummary}
Existing Projects: ${req.existingProjectsSummary || 'None yet'}
Requested Topic Focus: ${req.topic || 'Choose autonomously based on brand and content gaps'}
Objective: ${req.objective || 'Balanced mix of awareness, education, and storytelling'}
Target Audience: ${req.audience || req.settings.targetAudienceDefault}
Preferred Language: ${req.language || req.settings.defaultLanguage}
Preferred Style: ${req.style || req.settings.defaultStyle}
Preferred Tone: ${req.tone || req.settings.defaultTone}

Note: Make every sourceNote honest, e.g. "AI-synthesized from studio brand profile (no live trend feed connected)".`;

    const interaction = await ai.interactions.create({
      model: MODEL,
      system_instruction: systemInstruction,
      input: prompt,
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              title: { type: 'string' },
              hook: { type: 'string' },
              description: { type: 'string' },
              concept: { type: 'string' },
              targetAudience: { type: 'string' },
              duration: { type: 'integer' },
              style: {
                type: 'string',
                enum: [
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
                  'Chuskify Animated Explainer',
                  'Chuskify Hybrid Infographic',
                ],
              },
              language: { type: 'string', enum: ['Hindi', 'English', 'Hinglish'] },
              category: {
                type: 'string',
                enum: ['daily', 'fresh', 'trending', 'educational', 'storytelling', 'promotional', 'competitor'],
              },
              reason: { type: 'string' },
              sourceNote: { type: 'string' },
            },
            required: [
              'title',
              'hook',
              'description',
              'concept',
              'targetAudience',
              'duration',
              'style',
              'language',
              'category',
              'reason',
              'sourceNote',
            ],
          },
        },
      },
    });

    return parseJsonResponse<Array<Omit<IdeaItem, 'id' | 'createdAt' | 'saved'>>>(
      interaction.output_text,
      'reel ideas'
    );
  },

  async generateScript(req: ScriptGenerationRequest): Promise<ScriptSection> {
    const ai = getClient();
    const characterCtx = req.characters
      .map((c) => `${c.name} (${c.role}): ${c.appearanceDescription}, wears ${c.clothing}`)
      .join('; ');

    const interaction = await ai.interactions.create({
      model: MODEL,
      system_instruction: `You are the Lead Scriptwriter at CHUSKIFY AI STUDIO. Write crisp, retention-optimized short-form reel scripts tailored to the chosen language (Hindi, English, or natural Hinglish in Roman script). Keep pacing tight for ${req.duration} seconds. Match the selected visual style (${req.style}).`,
      input: `Write a complete video script:
Project Name: ${req.projectName}
Topic: ${req.topic}
Objective: ${req.objective}
Target Audience: ${req.targetAudience}
Language: ${req.language}
Duration: ${req.duration} seconds
Visual Style: ${req.style}
Tone: ${req.tone}
Character Style: ${req.characterStyle}
Available Studio Characters: ${characterCtx || 'Aarav (Host), Maya (Analyst)'}
Brand Context: ${req.settings.brandIdentity}

Return every script field filled clearly and ready to break into storyboard scenes.`,
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            openingHook: { type: 'string' },
            narration: { type: 'string' },
            characterDialogue: { type: 'string' },
            sceneDescriptions: { type: 'string' },
            visualInstructions: { type: 'string' },
            soundEffects: { type: 'string' },
            musicDirection: { type: 'string' },
            endingCta: { type: 'string' },
          },
          required: [
            'openingHook',
            'narration',
            'characterDialogue',
            'sceneDescriptions',
            'visualInstructions',
            'soundEffects',
            'musicDirection',
            'endingCta',
          ],
        },
      },
    });

    return parseJsonResponse<ScriptSection>(interaction.output_text, 'script');
  },

  async refineScript(req: ScriptRefineRequest): Promise<ScriptSection> {
    const ai = getClient();
    const actionMap: Record<ScriptRefineRequest['action'], string> = {
      regenerate: 'Rewrite a fresh take on this script while preserving the core topic and concept.',
      improve_hook: 'Keep the body mostly consistent, but make the opening hook dramatically sharper and scroll-stopping in the first 3 seconds.',
      make_funnier: 'Add clever wit, comedic timing, and relatable humor while preserving the original core message.',
      more_engaging: 'Increase narrative tension, punchy transitions, and viewer curiosity while preserving the original concept.',
      shorten: 'Tighten and condense the script so it flows cleanly for a shorter, faster-paced reel without losing the punchline.',
      expand: 'Add one richer example, visual beat, or comedic callback while staying true to the original concept.',
      change_language: `Translate and culturally adapt the script naturally into ${req.targetLanguage ?? req.project.language} while preserving tone, humor, and original concept.`,
    };

    const interaction = await ai.interactions.create({
      model: MODEL,
      system_instruction: `You are refining an existing script for CHUSKIFY AI STUDIO. Always preserve the core concept and brand voice.`,
      input: `Instruction: ${actionMap[req.action]}
Current Project: ${req.project.name} (${req.project.duration}s, ${req.project.style}, ${req.project.tone})
Current Script JSON:
${JSON.stringify(req.project.script, null, 2)}`,
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            openingHook: { type: 'string' },
            narration: { type: 'string' },
            characterDialogue: { type: 'string' },
            sceneDescriptions: { type: 'string' },
            visualInstructions: { type: 'string' },
            soundEffects: { type: 'string' },
            musicDirection: { type: 'string' },
            endingCta: { type: 'string' },
          },
          required: [
            'openingHook',
            'narration',
            'characterDialogue',
            'sceneDescriptions',
            'visualInstructions',
            'soundEffects',
            'musicDirection',
            'endingCta',
          ],
        },
      },
    });

    return parseJsonResponse<ScriptSection>(interaction.output_text, 'refined script');
  },

  async generateStoryboard(project: ReelProject, characters: CharacterProfile[]) {
    const ai = getClient();
    const charList = characters
      .map((c) => `${c.id} => ${c.name} (${c.appearanceDescription}, ${c.clothing})`)
      .join('\n');

    const targetSceneCount =
      project.duration <= 45
        ? '4 to 5'
        : project.duration <= 95
        ? '5 to 7'
        : project.duration <= 240
        ? '8 to 10'
        : project.duration <= 480
        ? '10 to 12'
        : '12 to 15';

    const interaction = await ai.interactions.create({
      model: MODEL,
      system_instruction: `You are the Storyboard Director at CHUSKIFY AI STUDIO. Divide the approved script into ${targetSceneCount} distinct, visually engaging scenes totaling approximately ${project.duration} seconds (minimum 30s, maximum 12 minutes / 720s). Maintain strict character consistency using the provided character IDs and names.
For "Chuskify Hybrid Infographic" or "Chuskify Animated Explainer":
- Alternate dark green ("security-green-grid"), purple ("auth-purple-grid"), red ("alert-red-grid"), and teal-purple ("teal-purple-grid") grid backgrounds across chapters.
- Pair an expressive orange/gold cartoon mascot host with animated UI widgets ("security", "auth", "backend", "uiux", "reveal", "chai-prep", "orders", "voting", "website").
- Provide 3 to 6 concise topic labels in "infographicItems" per scene so animated cards/chips appear on screen while the mascot speaks.
- Keep bottom caption dialogue punchy and natural for voiceover narration.`,
      input: `Create storyboard scenes for "${project.name}" (${project.style}, ${project.language}, ${project.duration}s, ${project.aspectRatio}):
Approved Script:
${JSON.stringify(project.script, null, 2)}

Studio Characters:
${charList || 'aarav => Aarav'}`,
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              order: { type: 'integer' },
              title: { type: 'string' },
              duration: { type: 'integer' },
              dialogue: { type: 'string' },
              voiceover: { type: 'string' },
              characterId: { type: 'string' },
              characterName: { type: 'string' },
              backgroundPreset: {
                type: 'string',
                enum: [
                  'security-green-grid',
                  'auth-purple-grid',
                  'alert-red-grid',
                  'teal-purple-grid',
                  'obsidian-gold',
                  'mumbai-night',
                  'chai-stall',
                  'neon-terminal',
                  'courtroom-grid',
                ],
              },
              backgroundLabel: { type: 'string' },
              cameraMovement: { type: 'string' },
              animationInstructions: { type: 'string' },
              soundEffects: { type: 'string' },
              visualPrompt: { type: 'string' },
              transition: { type: 'string', enum: ['fade', 'slide', 'zoom', 'glitch', 'cut'] },
              captionOverlay: { type: 'string' },
              infographicWidget: {
                type: 'string',
                enum: [
                  'security',
                  'auth',
                  'backend',
                  'uiux',
                  'reveal',
                  'chai-prep',
                  'orders',
                  'voting',
                  'website',
                ],
              },
              infographicItems: { type: 'array', items: { type: 'string' } },
              mascotEnabled: { type: 'boolean' },
            },
            required: [
              'order',
              'title',
              'duration',
              'dialogue',
              'voiceover',
              'characterId',
              'characterName',
              'backgroundPreset',
              'backgroundLabel',
              'cameraMovement',
              'animationInstructions',
              'soundEffects',
              'visualPrompt',
              'transition',
              'captionOverlay',
            ],
          },
        },
      },
    });

    const rawScenes = parseJsonResponse<Array<Partial<SceneItem>>>(
      interaction.output_text,
      'storyboard scenes'
    );

    return rawScenes.map((s, idx) => ({
      order: idx + 1,
      title: s.title || `Scene ${idx + 1}`,
      duration: Math.max(4, Math.min(30, Number(s.duration) || 6)),
      dialogue: s.dialogue || '',
      voiceover: s.voiceover || s.dialogue || '',
      characterId: s.characterId || characters[0]?.id || null,
      characterName: s.characterName || characters[0]?.name || 'Chuskify Boy',
      backgroundPreset: s.backgroundPreset || BG_CYCLE[idx % BG_CYCLE.length],
      backgroundLabel: s.backgroundLabel || 'Animated Grid Stage',
      cameraMovement: s.cameraMovement || 'Gentle zoom in',
      animationInstructions: s.animationInstructions || 'Distinct 2D cartoon scene animation with caption',
      soundEffects: s.soundEffects || 'Soft whoosh + pop',
      visualPrompt: s.visualPrompt || s.title || '',
      transition: s.transition || (idx % 2 === 0 ? 'zoom' : 'slide'),
      captionOverlay: s.captionOverlay || s.title || '',
      approvalStatus: 'pending' as const,
      trimStart: 0,
      trimEnd: Math.max(4, Math.min(30, Number(s.duration) || 6)),
      isPreviewGenerated: true,
      hasCustomLogo: idx === rawScenes.length - 1,
      infographicWidget:
        s.infographicWidget ||
        (idx === rawScenes.length - 1 ? 'reveal' : WIDGET_CYCLE[idx % WIDGET_CYCLE.length]),
      infographicItems:
        Array.isArray(s.infographicItems) && s.infographicItems.length > 0
          ? s.infographicItems
          : [s.title || `Scene ${idx + 1}`, s.captionOverlay || 'Animated Beat', 'Chuskify 2D'],
      mascotEnabled: s.mascotEnabled !== false,
    }));
  },

  async processChatInstruction(req: ChatDirectorRequest): Promise<ChatDirectorResponse> {
    const ai = getClient();
    const selectedScene = req.project.scenes.find((s) => s.id === req.selectedSceneId);

    const interaction = await ai.interactions.create({
      model: MODEL,
      system_instruction: `You are the AI Creative Director Assistant inside CHUSKIFY AI STUDIO.
Respond naturally in the same language the user writes (Hindi, English, or Hinglish).
NEVER pretend you silently overwrote anything—always propose a structured change that the user can preview and click "Apply Change" or "Cancel Change" on.
Valid target values: "script", "scene", "add_scene", "remove_scene", "build_storyboard", "generate_image", "voice", "duration", "ending_logo".

CRITICAL FOR "generate_image":
When the user asks to create/generate/make an image, poster, banner, thumbnail, mascot art, or scene photo (e.g. "image banao", "poster design karo", "mascot ke sath thumbnail banao", "generate a photo"):
- Set target = "generate_image".
- Set payloadJson to {"prompt": "<detailed English studio art prompt>", "aspectRatio": "9:16"|"16:9"|"1:1"|"4:5", "referenceAssetPaths": [...]}.
- Include official Chuskify mascot references inside referenceAssetPaths when relevant:
  - Male mascot: "/assets/aistudio/male_mascot_e12a2248.jpeg"
  - Female mascot: "/assets/aistudio/mascot_female_18445ec9.jpeg"
  - Golden logo: "/assets/aistudio/Chuskify_Golden_Chai_Logo_-_Copy_05b4172b.png"

CRITICAL FOR "build_storyboard":
When the user pastes a script, topic, or says "is script ko alag-alag scene mein divide karo", "har scene ka alag 2D animated cartoon video banao", or "is prompt ka complete video banao":
- Set target = "build_storyboard".
- Analyze the prompt/script and split it into 4 to 8 DISTINCT scenes inside payloadJson as {"scenes": [...]}.
- Give EVERY scene a DIFFERENT backgroundPreset ("security-green-grid", "auth-purple-grid", "teal-purple-grid", "alert-red-grid", "chai-stall", "neon-terminal", "obsidian-gold", "mumbai-night") and DIFFERENT infographicWidget ("security", "auth", "backend", "uiux", "chai-prep", "orders", "website", "voting", "reveal") so no two scenes look the same!
- Each scene object must have: title, duration (5-12), dialogue, voiceover, backgroundPreset, backgroundLabel, characterName, captionOverlay, infographicWidget, infographicItems (3-5 short labels), soundEffects, transition, mascotSide ("left" or "right"), mascotPose ("wave"|"shield"|"point"|"cheer"|"serve").

For other targets:
- "scene": include sceneId (if matching an existing scene) and payload with fields to update (title, dialogue, voiceover, backgroundPreset, backgroundLabel, infographicWidget, infographicItems, animationInstructions, visualPrompt, characterName, duration, captionOverlay, soundEffects, mascotPose, mascotSide, sfxId).
- "add_scene": put full new scene fields including infographicWidget and infographicItems in payload.
- "voice": set payload.gender ("Male" or "Female") and optional payload.language / payload.emotion.
- "duration": set payload.duration (30 to 720 seconds).
- "ending_logo": set payload.hasCustomLogo: true.
- "script": set payload.openingHook / narration / endingCta / etc.
Only omit proposedChange if the user is purely asking a question with no edit requested.`,
      input: `User Instruction: "${req.instruction}"
Selected Scene: ${selectedScene ? JSON.stringify(selectedScene) : 'None selected'}
Project Context:
Name: ${req.project.name}
Language: ${req.project.language}
Duration: ${req.project.duration}s
Voice: ${req.project.audio.voiceName} (${req.project.audio.gender}, ${req.project.audio.language})
Script Hook: ${req.project.script.openingHook}
Script Narration: ${req.project.script.narration}
Ending CTA: ${req.project.script.endingCta}
Scenes (${req.project.scenes.length}):
${req.project.scenes
  .map((s) => `#${s.order} [id:${s.id}] ${s.title} (${s.duration}s) — bg:${s.backgroundPreset}, widget:${s.infographicWidget || 'auto'}, char:${s.characterName}, dialogue:"${s.dialogue}"`)
  .join('\n')}
Available Characters: ${req.characters.map((c) => `${c.id}:${c.name}`).join(', ')}`,
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            reply: { type: 'string' },
            hasProposedChange: { type: 'boolean' },
            proposedSummary: { type: 'string' },
            target: {
              type: 'string',
              enum: [
                'script',
                'scene',
                'add_scene',
                'remove_scene',
                'build_storyboard',
                'generate_image',
                'voice',
                'duration',
                'ending_logo',
              ],
            },
            sceneId: { type: 'string' },
            sceneNumber: { type: 'integer' },
            explanation: { type: 'string' },
            beforePreview: { type: 'string' },
            afterPreview: { type: 'string' },
            payloadJson: { type: 'string', description: 'JSON object string of changes to apply.' },
          },
          required: ['reply', 'hasProposedChange'],
        },
      },
    });

    const parsed = parseJsonResponse<{
      reply: string;
      hasProposedChange: boolean;
      proposedSummary?: string;
      target?:
        | 'script'
        | 'scene'
        | 'add_scene'
        | 'remove_scene'
        | 'build_storyboard'
        | 'generate_image'
        | 'voice'
        | 'duration'
        | 'ending_logo';
      sceneId?: string;
      sceneNumber?: number;
      explanation?: string;
      beforePreview?: string;
      afterPreview?: string;
      payloadJson?: string;
    }>(interaction.output_text, 'chat assistant response');

    if (!parsed.hasProposedChange || !parsed.target) {
      return { reply: parsed.reply };
    }

    let payload: Record<string, unknown> = {};
    if (parsed.payloadJson) {
      try {
        payload = JSON.parse(parsed.payloadJson) as Record<string, unknown>;
      } catch {
        payload = {};
      }
    }

    return {
      reply: parsed.reply,
      proposedChange: {
        summary: parsed.proposedSummary || 'Proposed studio edit',
        target: parsed.target,
        sceneId: parsed.sceneId,
        sceneNumber: parsed.sceneNumber,
        explanation: parsed.explanation || parsed.reply,
        beforePreview: parsed.beforePreview,
        afterPreview: parsed.afterPreview,
        payload,
      },
    };
  },

  async generateCoverAndCaption(project: ReelProject): Promise<CoverAndCaption> {
    const ai = getClient();
    const interaction = await ai.interactions.create({
      model: MODEL,
      system_instruction:
        'You are the Social Media Packaging Strategist at CHUSKIFY AI STUDIO. Generate high-converting reel cover titles, captions, hashtags, CTAs, and YouTube Shorts title/description matching the project language.',
      input: `Generate packaging assets for:
Project: ${project.name}
Topic: ${project.topic}
Language: ${project.language}
Tone: ${project.tone}
Hook: ${project.script.openingHook}
CTA: ${project.script.endingCta}
Scenes: ${project.scenes.map((s) => s.title).join(' -> ')}`,
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            coverTitle: { type: 'string' },
            coverSubtitle: { type: 'string' },
            caption: { type: 'string' },
            hashtags: { type: 'array', items: { type: 'string' } },
            cta: { type: 'string' },
            youtubeTitle: { type: 'string' },
            youtubeDescription: { type: 'string' },
          },
          required: [
            'coverTitle',
            'coverSubtitle',
            'caption',
            'hashtags',
            'cta',
            'youtubeTitle',
            'youtubeDescription',
          ],
        },
      },
    });

    const data = parseJsonResponse<CoverAndCaption>(interaction.output_text, 'cover and caption');
    return {
      ...data,
      coverImageUrl: project.coverAndCaption.coverImageUrl || project.thumbnailUrl,
      generatedAt: new Date().toISOString(),
      isDemoSample: false,
    };
  },

  async generateCharacterConcept(prompt: string, style: string) {
    const ai = getClient();
    const interaction = await ai.interactions.create({
      model: MODEL,
      system_instruction:
        'You are a Character Designer for CHUSKIFY AI STUDIO. Create a reusable, visually consistent character specification that can be injected into every future scene prompt.',
      input: `Design a consistent character for art style "${style}". Description: ${prompt}`,
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            name: { type: 'string' },
            role: { type: 'string' },
            appearanceDescription: { type: 'string' },
            clothing: { type: 'string' },
            colors: { type: 'string' },
            facialFeatures: { type: 'string' },
            artStyle: { type: 'string' },
            expressions: { type: 'array', items: { type: 'string' } },
            poses: { type: 'array', items: { type: 'string' } },
            accentColor: { type: 'string' },
          },
          required: [
            'name',
            'role',
            'appearanceDescription',
            'clothing',
            'colors',
            'facialFeatures',
            'artStyle',
            'expressions',
            'poses',
            'accentColor',
          ],
        },
      },
    });

    return parseJsonResponse<Omit<CharacterProfile, 'id' | 'createdAt'>>(
      interaction.output_text,
      'character concept'
    );
  },
};

export async function generateSeriesEpisodeWithAI(params: {
  series: DailySeries;
  dayNumber: number;
  userProgressUpdate: string;
  settings: StudioSettings;
}): Promise<Omit<SeriesEpisode, 'id' | 'approvalStatus' | 'date' | 'boardSnapshot'>> {
  const ai = getClient();
  const prevEp = params.series.episodes[params.series.episodes.length - 1];
  const boardSummary = params.series.progressBoard
    .map((b) => `${b.label}: ${b.current} / ${b.target}`)
    .join('\n');

  const interaction = await ai.interactions.create({
    model: MODEL,
    system_instruction: `You are the Showrunner for "${params.series.title}", a continuous vertical 9:16 2D animated storytelling series inside CHUSKIFY AI STUDIO.
CRITICAL RULES:
- Speak naturally in direct-to-audience ${params.series.language} (conversational, warm, human — never robotic or repetitive).
- Connect seamlessly to the previous episode's ending and teaser.
- Use ONLY the real Progress Board values and user-provided update below. NEVER invent fake follower counts, fake revenue, fake events, or unverified milestones.
- Return 3 to 5 tightly paced scenes (5–9 seconds each) featuring the permanent host "${params.series.hostCharacterName}" in the fixed environment "${params.series.backgroundLabel}".
- Highlight 1–3 punchy Hindi/Hinglish keywords per scene for animated gold subtitle highlights.`,
    input: `Series Premise: ${params.series.premise}
Current Episode: DAY ${String(params.dayNumber).padStart(2, '0')}/${params.series.totalDays}
Previous Episode: ${prevEp ? `DAY ${prevEp.dayNumber} — ${prevEp.title}. Ending: ${prevEp.endingSummary}. Teaser: ${prevEp.nextEpisodeTeaser}` : 'None — this is the opening episode!'}
Real Progress Board Values:
${boardSummary}
Today's REAL User Update: "${params.userProgressUpdate}"
Brand Context: ${params.settings.brandIdentity}

Generate a fresh, connected episode with distinct natural dialogue (not copying old catchphrases verbatim).`,
    store: false,
    response_format: {
      type: 'text',
      mime_type: 'application/json',
      schema: {
        type: 'object',
        properties: {
          title: { type: 'string' },
          previousEpisodeSummary: { type: 'string' },
          storyArc: { type: 'string' },
          hindiScript: { type: 'string' },
          nextEpisodeTeaser: { type: 'string' },
          endingSummary: { type: 'string' },
          scenes: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                order: { type: 'integer' },
                title: { type: 'string' },
                duration: { type: 'integer' },
                dialogue: { type: 'string' },
                expression: { type: 'string' },
                gesture: { type: 'string' },
                graphicOverlay: { type: 'string' },
                highlightedKeywords: { type: 'array', items: { type: 'string' } },
                soundEffect: { type: 'string' },
                backgroundNote: { type: 'string' },
              },
              required: [
                'order',
                'title',
                'duration',
                'dialogue',
                'expression',
                'gesture',
                'graphicOverlay',
                'highlightedKeywords',
                'soundEffect',
                'backgroundNote',
              ],
            },
          },
        },
        required: [
          'title',
          'previousEpisodeSummary',
          'storyArc',
          'hindiScript',
          'nextEpisodeTeaser',
          'endingSummary',
          'scenes',
        ],
      },
    },
  });

  const raw = parseJsonResponse<{
    title: string;
    previousEpisodeSummary: string;
    storyArc: string;
    hindiScript: string;
    nextEpisodeTeaser: string;
    endingSummary: string;
    scenes: Array<{
      order: number;
      title: string;
      duration: number;
      dialogue: string;
      expression: string;
      gesture: string;
      graphicOverlay: string;
      highlightedKeywords: string[];
      soundEffect: string;
      backgroundNote: string;
    }>;
  }>(interaction.output_text, 'daily series episode');

  return {
    dayNumber: params.dayNumber,
    title: raw.title,
    userProgressUpdate: params.userProgressUpdate,
    previousEpisodeSummary: raw.previousEpisodeSummary,
    storyArc: raw.storyArc,
    hindiScript: raw.hindiScript,
    nextEpisodeTeaser: raw.nextEpisodeTeaser,
    endingSummary: raw.endingSummary,
    scenes: raw.scenes.map((sc, idx) => ({
      ...sc,
      id: `ss-${params.dayNumber}-${Date.now()}-${idx}`,
      order: idx + 1,
      duration: Math.max(4, Math.min(15, Number(sc.duration) || 6)),
      isPreviewGenerated: false,
    })),
    isDemoSample: false,
  };
}

export async function generateWeeklyCalendarWithAI(params: {
  settings: StudioSettings;
  activeSeriesTitle?: string;
  currentDay?: number;
  metrics: SocialPerformanceEntry[];
  analysis: SocialAnalysisReport | null;
}): Promise<SocialCalendarItem[]> {
  const ai = getClient();
  const hasRealMetrics = params.metrics.length > 0;

  const interaction = await ai.interactions.create({
    model: MODEL,
    system_instruction: `You are the Social Media Strategist for CHUSKIFY AI STUDIO.
Build a smart 7-day plan (MON, TUE, WED, THU, FRI, SAT, SUN) across Instagram, Facebook, and YouTube.
Match these core formats:
MON: Instagram Reel
TUE: Facebook Post
WED: YouTube Short
THU: Instagram Carousel
FRI: Facebook + Instagram Reel
SAT: YouTube Video
SUN: Performance Report
Never claim guaranteed virality or fabricate analytics numbers. If no real analytics exist yet, say so honestly in aiReason.`,
    input: `Brand: ${params.settings.brandName} — ${params.settings.brandIdentity}
Target Audience: ${params.settings.targetAudienceDefault}
Default Language: ${params.settings.defaultLanguage}
Active Daily Series: ${params.activeSeriesTitle ? `${params.activeSeriesTitle} (Day ${params.currentDay})` : 'None'}
Real Logged Metrics Count: ${params.metrics.length}
${hasRealMetrics ? `Previous Analysis Strategy: ${params.analysis?.nextWeekStrategy.join('; ') || JSON.stringify(params.metrics.slice(0, 6))}` : 'No real platform metrics logged yet — design a balanced baseline test week.'}`,
    store: false,
    response_format: {
      type: 'text',
      mime_type: 'application/json',
      schema: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            dayLabel: { type: 'string', enum: ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'] },
            platform: { type: 'string', enum: ['Instagram', 'Facebook', 'YouTube', 'All Platforms'] },
            format: {
              type: 'string',
              enum: [
                'Instagram Reel',
                'Facebook Post',
                'YouTube Short',
                'Instagram Carousel',
                'Facebook + Instagram Reel',
                'YouTube Video',
                'Performance Report',
              ],
            },
            title: { type: 'string' },
            hook: { type: 'string' },
            bestTime: { type: 'string' },
            objective: { type: 'string' },
            aiReason: { type: 'string' },
          },
          required: ['dayLabel', 'platform', 'format', 'title', 'hook', 'bestTime', 'objective', 'aiReason'],
        },
      },
    },
  });

  const rows = parseJsonResponse<
    Array<Omit<SocialCalendarItem, 'id' | 'dateLabel' | 'status' | 'isDemoSample'>>
  >(interaction.output_text, '7-day content calendar');

  const today = new Date();
  return rows.map((row, idx) => {
    const d = new Date(today.getTime() + idx * 86400_000);
    return {
      ...row,
      id: `cal-${Date.now()}-${idx}`,
      dateLabel: d.toLocaleDateString('en-IN', { month: 'short', day: 'numeric' }),
      status: 'awaiting_approval',
      isDemoSample: false,
    };
  });
}

export async function analyzeSocialPerformanceWithAI(params: {
  metrics: SocialPerformanceEntry[];
  settings: StudioSettings;
}): Promise<SocialAnalysisReport> {
  if (params.metrics.length === 0) {
    throw new Error('Log at least one real post performance entry (or connect Meta/YouTube OAuth) before running AI analysis.');
  }
  const ai = getClient();
  const interaction = await ai.interactions.create({
    model: MODEL,
    system_instruction: `You are the Performance Analyst for CHUSKIFY AI STUDIO.
Analyze ONLY the real post metrics provided below.
NEVER invent missing metrics, fake benchmarks, or guaranteed viral claims. Clearly reference actual titles, hooks, formats, and posting times from the data.`,
    input: `Brand: ${params.settings.brandName}
Actual Post Metrics (${params.metrics.length} entries):
${JSON.stringify(params.metrics, null, 2)}`,
    store: false,
    response_format: {
      type: 'text',
      mime_type: 'application/json',
      schema: {
        type: 'object',
        properties: {
          topInsights: { type: 'array', items: { type: 'string' } },
          bestHooks: { type: 'array', items: { type: 'string' } },
          bestFormats: { type: 'array', items: { type: 'string' } },
          activeTimeWindows: { type: 'array', items: { type: 'string' } },
          weakContentDiagnosis: { type: 'array', items: { type: 'string' } },
          nextWeekStrategy: { type: 'array', items: { type: 'string' } },
        },
        required: [
          'topInsights',
          'bestHooks',
          'bestFormats',
          'activeTimeWindows',
          'weakContentDiagnosis',
          'nextWeekStrategy',
        ],
      },
    },
  });

  const parsed = parseJsonResponse<
    Omit<SocialAnalysisReport, 'analyzedAt' | 'dataSourceSummary' | 'basedOnCount'>
  >(interaction.output_text, 'social performance analysis');

  const apiCount = params.metrics.filter((m) => m.source === 'oauth_api').length;
  const manualCount = params.metrics.length - apiCount;

  return {
    ...parsed,
    analyzedAt: new Date().toISOString(),
    basedOnCount: params.metrics.length,
    dataSourceSummary: `Based strictly on ${params.metrics.length} real record(s) (${manualCount} manually logged, ${apiCount} synced from OAuth API). No synthetic benchmarks used.`,
  };
}
