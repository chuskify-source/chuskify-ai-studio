import { BG_CYCLE, WIDGET_CYCLE } from '../data/editorPresets';
import type {
  AspectRatio,
  BackgroundPreset,
  InfographicWidget,
  ProjectLanguage,
  SceneItem,
  ScriptSection,
  TransitionType,
  VoiceEmotion,
} from '../types/studio';

/**
 * Single source of truth for spoken narration & animated subtitle text.
 * Guarantees voice, typewriter captions, SRT export, and presenter lip-sync NEVER drift apart.
 */
export function getSceneSpokenText(scene: Pick<SceneItem, 'voiceover' | 'dialogue' | 'title'>): string {
  const vo = (scene.voiceover || '').trim();
  const dl = (scene.dialogue || '').trim();
  return vo || dl || (scene.title || '').trim();
}

function parseTimestampRangeSeconds(header: string): number | null {
  const m = header.match(/(\d{1,2}):(\d{2})\s*[–\-—to]+\s*(\d{1,2}):(\d{2})/i);
  if (!m) return null;
  const start = Number(m[1]) * 60 + Number(m[2]);
  const end = Number(m[3]) * 60 + Number(m[4]);
  const diff = end - start;
  return diff >= 2 && diff <= 180 ? diff : null;
}

function detectWidgetFromText(title: string, body: string, idx: number): InfographicWidget {
  const s = `${title} ${body}`.toLowerCase();
  if (s.includes('calendar') || s.includes('voting') || s.includes('31 december') || s.includes('7 january') || s.includes('launch date')) {
    return 'calendar-voting';
  }
  if (s.includes('kitchen') || s.includes('founder') || s.includes('emotional') || s.includes('registration') || s.includes('pouring')) {
    return 'emotional-kitchen';
  }
  if (s.includes('final') || s.includes('ending') || s.includes('coming soon') || s.includes('tagline') || s.includes('logo reveal')) {
    return 'final-ending';
  }
  if (s.includes('confused') || s.includes('problem') || s.includes('question mark') || s.includes('interaction')) {
    return 'confusion-problem';
  }
  if (s.includes('brand reveal') || s.includes('golden particles') || s.includes('delivery') || s.includes('doorstep')) {
    return 'brand-reveal';
  }
  if (s.includes('indore') || s.includes('evening') || s.includes('intro') || s.includes('street light') || s.includes('chai stall')) {
    return 'indore-intro';
  }
  if (s.includes('waf') || s.includes('security') || s.includes('ddos')) return 'security';
  if (s.includes('auth') || s.includes('login') || s.includes('mtls')) return 'auth';
  if (s.includes('backend') || s.includes('server') || s.includes('queue')) return 'backend';
  if (s.includes('order')) return 'orders';
  if (s.includes('chai') || s.includes('tea')) return 'chai-prep';
  return WIDGET_CYCLE[idx % WIDGET_CYCLE.length];
}

function detectEmotionFromWidget(widget: InfographicWidget, body: string): VoiceEmotion {
  const b = body.toLowerCase();
  if (widget === 'indore-intro') return 'happy';
  if (widget === 'brand-reveal') return 'confidence';
  if (widget === 'confusion-problem') return 'surprise';
  if (widget === 'calendar-voting') return 'motivation';
  if (widget === 'emotional-kitchen') return 'love';
  if (widget === 'final-ending') return 'confidence';
  if (b.includes('suspense') || b.includes('mystery')) return 'suspense';
  if (b.includes('sad') || b.includes('cry') || b.includes('struggle')) return 'sad';
  if (b.includes('angry')) return 'angry';
  return 'neutral';
}

function detectSfxForWidget(widget: InfographicWidget): { id: string; label: string } {
  if (widget === 'indore-intro') return { id: 'whoosh', label: 'Soft Fade Whoosh' };
  if (widget === 'brand-reveal') return { id: 'boom', label: 'Cinematic Brand Impact' };
  if (widget === 'confusion-problem') return { id: 'pop', label: 'Playful Question Pop' };
  if (widget === 'calendar-voting') return { id: 'ding', label: 'Date Flip & Vote Ding' };
  if (widget === 'emotional-kitchen') return { id: 'chai-pour', label: 'Warm Chai Pour' };
  if (widget === 'final-ending') return { id: 'ding', label: 'Logo Reveal Chime' };
  return { id: 'whoosh', label: 'Scene Transition Whoosh' };
}

function extractLaunchDates(raw: string): string[] {
  const found = raw.match(/\b\d{1,2}\s+(?:January|February|March|April|May|June|July|August|September|October|November|December|Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\b/gi);
  if (!found || found.length === 0) return [];
  const seen = new Set<string>();
  const unique: string[] = [];
  for (const d of found) {
    const clean = d.replace(/\s+/g, ' ').trim();
    const key = clean.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      unique.push(clean);
    }
  }
  return unique.slice(0, 10);
}

export interface ParsedManualStory {
  title: string;
  aspectRatio: AspectRatio;
  language: ProjectLanguage;
  totalDuration: number;
  script: ScriptSection;
  scenes: SceneItem[];
  isStructured: boolean;
}

/**
 * Checks whether user text already looks like a scene-by-scene manual script/story
 * so Chuskify can convert it into a 2D animated video directly WITHOUT altering their words!
 */
export function isStructuredManualStory(raw: string): boolean {
  const text = raw || '';
  const sceneMatches = text.match(/\bSCENE\s*\d+\b/gi);
  return Boolean((sceneMatches && sceneMatches.length >= 2) || /narration\s*:/i.test(text));
}

/**
 * Parses a manual story/script verbatim into 2D animated scenes.
 * NEVER rewrites narration or display copy — exact 1:1 sync between voice & on-screen captions.
 */
export function parseManualStoryExact(
  rawInput: string,
  options?: {
    fallbackTitle?: string;
    aspectRatio?: AspectRatio;
    language?: ProjectLanguage;
  }
): ParsedManualStory {
  const raw = rawInput.trim();
  const aspectRatio: AspectRatio =
    options?.aspectRatio ||
    (/16:9|youtube\s+wide/i.test(raw)
      ? '16:9'
      : /1:1|square/i.test(raw)
      ? '1:1'
      : /4:5/i.test(raw)
      ? '4:5'
      : '9:16');

  const language: ProjectLanguage =
    options?.language ||
    (/hinglish|dosto|chai|aaj|hum|nahi/i.test(raw)
      ? 'Hinglish'
      : /[\u0900-\u097F]/.test(raw)
      ? 'Hindi'
      : 'English');

  const globalDates = extractLaunchDates(raw);
  const bgMap: Record<string, BackgroundPreset> = {
    'indore-intro': 'chai-stall',
    'brand-reveal': 'obsidian-gold',
    'confusion-problem': 'chai-stall',
    'calendar-voting': 'obsidian-gold',
    'emotional-kitchen': 'chai-stall',
    'final-ending': 'obsidian-gold',
  };

  // Split by SCENE N headings
  const parts = raw.split(/(?=(?:^|\n)\s*SCENE\s+\d+\s*[–\-—:]?)/i).filter((p) => p.trim());
  const sceneBlocks = parts.filter((p) => /^\s*SCENE\s+\d+/i.test(p.trim()));

  const scenes: SceneItem[] = [];
  const transitions: TransitionType[] = ['fade', 'zoom', 'slide', 'fade', 'zoom', 'fade'];

  if (sceneBlocks.length >= 2) {
    sceneBlocks.forEach((block, idx) => {
      const lines = block.trim().split('\n');
      const header = lines[0].trim();
      const body = lines.slice(1).join('\n').trim();

      const titleMatch = header.match(/SCENE\s+\d+\s*[–\-—:]?\s*([^(\n]+)/i);
      const title = (titleMatch?.[1] || `Scene ${idx + 1}`).trim();
      const parsedDur = parseTimestampRangeSeconds(header);

      const narrationMatch = body.match(/Narration\s*:\s*["“]?([^"”\n]+)["”]?/i);
      const displayMatch = body.match(/Display\s*:\s*["“]?([^"”\n]+)["”]?/i);
      const taglineMatch = body.match(/Final\s+tagline\s*:\s*["“]?([^"”\n]+)["”]?/i);
      const finalTextMatch = body.match(/Final\s+text\s*:\s*["“]?([^"”\n]+)["”]?/i);

      const fallbackBody = body
        .replace(/^(Display|Final tagline|Final text|Use gentle).*$/gim, '')
        .replace(/\s+/g, ' ')
        .trim();

      // Exact verbatim narration — identical for BOTH voiceover and animated captions!
      const exactNarration = (narrationMatch?.[1] || fallbackBody || title).trim();
      const displayLine = (displayMatch?.[1] || taglineMatch?.[1] || finalTextMatch?.[1] || title).trim();

      const widget = detectWidgetFromText(title, body, idx);
      const emotion = detectEmotionFromWidget(widget, body);
      const sfx = detectSfxForWidget(widget);
      const sceneDates = extractLaunchDates(body);
      const items =
        widget === 'calendar-voting' || widget === 'final-ending'
          ? (sceneDates.length >= 2 ? sceneDates : globalDates.length >= 2 ? globalDates : ['31 Dec', '1 Jan', '2 Jan', '3 Jan', '4 Jan', '5 Jan', '6 Jan', '7 Jan'])
          : [
              displayLine,
              ...(taglineMatch?.[1] ? [taglineMatch[1].trim()] : []),
              ...(finalTextMatch?.[1] ? [finalTextMatch[1].trim()] : []),
            ].filter(Boolean);

      const duration = parsedDur ?? Math.max(6, Math.min(20, Math.round(exactNarration.split(/\s+/).length / 2.2) + 2));

      scenes.push({
        id: `sc-man-${Date.now()}-${idx}`,
        order: idx + 1,
        title,
        duration,
        dialogue: exactNarration,
        voiceover: exactNarration,
        characterId: 'char-chuskify-boy',
        characterName: 'Chuskify Boy',
        backgroundPreset: bgMap[widget] || BG_CYCLE[idx % BG_CYCLE.length],
        backgroundLabel: title,
        cameraMovement: idx === 0 ? 'Slow cinematic push-in' : idx === 1 ? 'Steam reveal zoom' : 'Smooth parallax pan',
        animationInstructions: body.slice(0, 260),
        soundEffects: sfx.label,
        sfxId: sfx.id,
        visualPrompt: `Hand-drawn 2D commercial animation — ${title}`,
        transition: transitions[idx % transitions.length],
        captionOverlay: displayLine.toUpperCase(),
        approvalStatus: 'approved',
        trimStart: 0,
        trimEnd: duration,
        isPreviewGenerated: true,
        hasCustomLogo: widget === 'brand-reveal' || widget === 'final-ending',
        infographicWidget: widget,
        infographicItems: items,
        mascotEnabled: true,
        mascotSide: idx % 2 === 0 ? 'left' : 'right',
        emotion,
        visualCategory: '2d_animation',
        previewImageUrl: '/assets/aistudio/male_mascot_e12a2248.jpeg',
      });
    });
  } else {
    // Unstructured manual story: split verbatim into sentences/paragraphs without rewriting a word
    const paragraphs = raw
      .split(/\n{2,}|(?<=[.!?।])\s+(?=[A-Z\u0900-\u097F])/)
      .map((s) => s.trim())
      .filter((s) => s.length > 6);
    const chunks = paragraphs.length > 0 ? paragraphs.slice(0, 12) : [raw];
    chunks.forEach((chunk, idx) => {
      const widget = detectWidgetFromText(`Scene ${idx + 1}`, chunk, idx);
      const emotion = detectEmotionFromWidget(widget, chunk);
      const sfx = detectSfxForWidget(widget);
      const duration = Math.max(5, Math.min(18, Math.round(chunk.split(/\s+/).length / 2.2) + 2));
      scenes.push({
        id: `sc-man-${Date.now()}-${idx}`,
        order: idx + 1,
        title: `Scene ${idx + 1}`,
        duration,
        dialogue: chunk,
        voiceover: chunk,
        characterId: 'char-chuskify-boy',
        characterName: 'Chuskify Boy',
        backgroundPreset: bgMap[widget] || BG_CYCLE[idx % BG_CYCLE.length],
        backgroundLabel: `Scene ${idx + 1}`,
        cameraMovement: 'Smooth 2D push-in',
        animationInstructions: 'Exact manual story preserved verbatim',
        soundEffects: sfx.label,
        sfxId: sfx.id,
        visualPrompt: chunk.slice(0, 140),
        transition: transitions[idx % transitions.length],
        captionOverlay: chunk.split(/[.,!?]/)[0].trim().toUpperCase().slice(0, 34),
        approvalStatus: 'approved',
        trimStart: 0,
        trimEnd: duration,
        isPreviewGenerated: true,
        hasCustomLogo: idx === chunks.length - 1,
        infographicWidget: widget,
        infographicItems: globalDates.length >= 2 && widget === 'calendar-voting' ? globalDates : [chunk.slice(0, 26)],
        mascotEnabled: true,
        mascotSide: idx % 2 === 0 ? 'left' : 'right',
        emotion,
        visualCategory: '2d_animation',
        previewImageUrl: '/assets/aistudio/male_mascot_e12a2248.jpeg',
      });
    });
  }

  const totalDuration = scenes.reduce((sum, s) => sum + s.duration, 0);
  const titleMatch = raw.match(/named\s+([A-Z0-9\s]{2,28})/i);
  const derivedTitle =
    options?.fallbackTitle?.trim() ||
    (titleMatch ? `${titleMatch[1].trim()} – Launch Teaser` : scenes[0]?.title || 'Manual 2D Story');

  return {
    title: derivedTitle,
    aspectRatio,
    language,
    totalDuration,
    isStructured: sceneBlocks.length >= 2,
    script: {
      openingHook: scenes[0]?.voiceover || '',
      narration: scenes.map((s) => s.voiceover).join('\n\n'),
      characterDialogue: scenes.map((s) => `Scene ${s.order}: "${s.voiceover}"`).join('\n'),
      sceneDescriptions: scenes.map((s) => `Scene ${s.order} (${s.duration}s) – ${s.title}`).join('\n'),
      visualInstructions: 'Strictly 2D hand-drawn brand animation (NO 3D). Warm black, champagne gold, tea brown, cream & amber palette.',
      soundEffects: 'Tea pouring, golden reveal impact, calendar page flips, playful pops, notification chime.',
      musicDirection: 'Warm emotional Indian acoustic-lo-fi pulse rising into confident brand finale.',
      endingCta: scenes[scenes.length - 1]?.captionOverlay || 'COMING SOON',
    },
    scenes,
  };
}
