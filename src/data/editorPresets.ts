import type { AspectRatio, BackgroundPreset, InfographicWidget, VideoFrameStyle } from '../types/studio';

export const BG_CYCLE: BackgroundPreset[] = [
  'security-green-grid',
  'auth-purple-grid',
  'teal-purple-grid',
  'chai-stall',
  'alert-red-grid',
  'neon-terminal',
  'obsidian-gold',
  'mumbai-night',
];

export const WIDGET_CYCLE: InfographicWidget[] = [
  'chai-prep',
  'security',
  'auth',
  'backend',
  'orders',
  'website',
  'uiux',
  'voting',
  'reveal',
];

export const BG_PALETTES: Record<
  BackgroundPreset,
  { label: string; top: string; bottom: string; grid: string; accent: string; swatch: string }
> = {
  'security-green-grid': {
    label: 'Security Emerald',
    top: '#052920',
    bottom: '#081A15',
    grid: 'rgba(16, 185, 129, 0.16)',
    accent: '#34D399',
    swatch: 'linear-gradient(135deg, #052920, #10B981)',
  },
  'auth-purple-grid': {
    label: 'Royal Violet',
    top: '#200D3F',
    bottom: '#110924',
    grid: 'rgba(139, 92, 246, 0.16)',
    accent: '#A78BFA',
    swatch: 'linear-gradient(135deg, #200D3F, #8B5CF6)',
  },
  'alert-red-grid': {
    label: 'Crimson Alert',
    top: '#320B16',
    bottom: '#16060B',
    grid: 'rgba(244, 63, 94, 0.16)',
    accent: '#FB7185',
    swatch: 'linear-gradient(135deg, #320B16, #F43F5E)',
  },
  'teal-purple-grid': {
    label: 'Studio Teal Gold',
    top: '#062830',
    bottom: '#1A0E2E',
    grid: 'rgba(212, 175, 55, 0.13)',
    accent: '#D4AF37',
    swatch: 'linear-gradient(135deg, #062830, #1A0E2E)',
  },
  'obsidian-gold': {
    label: 'Obsidian Gold',
    top: '#0B0B0D',
    bottom: '#1B1508',
    grid: 'rgba(212, 175, 55, 0.14)',
    accent: '#F2D98A',
    swatch: 'linear-gradient(135deg, #0B0B0D, #D4AF37)',
  },
  'mumbai-night': {
    label: 'Indore Night Sky',
    top: '#081C30',
    bottom: '#1E1038',
    grid: 'rgba(56, 189, 248, 0.14)',
    accent: '#38BDF8',
    swatch: 'linear-gradient(135deg, #081C30, #38BDF8)',
  },
  'chai-stall': {
    label: 'Warm Masala Chai',
    top: '#17292D',
    bottom: '#341B10',
    grid: 'rgba(245, 158, 11, 0.15)',
    accent: '#F59E0B',
    swatch: 'linear-gradient(135deg, #17292D, #F59E0B)',
  },
  'neon-terminal': {
    label: 'Cyber Terminal',
    top: '#180B33',
    bottom: '#06282E',
    grid: 'rgba(20, 184, 166, 0.16)',
    accent: '#2DD4BF',
    swatch: 'linear-gradient(135deg, #180B33, #14B8A6)',
  },
  'courtroom-grid': {
    label: 'Slate Blueprint',
    top: '#141B29',
    bottom: '#0B1018',
    grid: 'rgba(212, 175, 55, 0.11)',
    accent: '#D4AF37',
    swatch: 'linear-gradient(135deg, #141B29, #334155)',
  },
  custom: {
    label: 'Custom Color',
    top: '#06252B',
    bottom: '#1A0E2E',
    grid: 'rgba(212, 175, 55, 0.12)',
    accent: '#D4AF37',
    swatch: 'linear-gradient(135deg, #06252B, #D4AF37)',
  },
};

export interface SfxPreset {
  id: string;
  label: string;
  category: 'transition' | 'comedy' | 'tech' | 'brand';
  color: string;
}

export const SFX_LIBRARY: SfxPreset[] = [
  { id: 'none', label: 'No SFX', category: 'transition', color: '#666666' },
  { id: 'whoosh', label: 'Fast Whoosh', category: 'transition', color: '#38BDF8' },
  { id: 'pop', label: 'Cartoon Pop', category: 'comedy', color: '#F43F5E' },
  { id: 'ding', label: 'Idea Ding', category: 'brand', color: '#F59E0B' },
  { id: 'shield', label: 'Shield Block', category: 'tech', color: '#10B981' },
  { id: 'chai-pour', label: 'Chai Pour Fizz', category: 'brand', color: '#D4AF37' },
  { id: 'glitch', label: 'Digital Glitch', category: 'tech', color: '#8B5CF6' },
  { id: 'coin', label: 'Cash Register', category: 'comedy', color: '#14B8A6' },
  { id: 'boom', label: 'Dramatic Boom', category: 'transition', color: '#EF4444' },
];

export interface FrameStyleOption {
  id: VideoFrameStyle;
  label: string;
  description: string;
}

export const FRAME_STYLES: FrameStyleOption[] = [
  { id: 'clean', label: 'Clean Full', description: 'Edge-to-edge video frame with no bezel.' },
  { id: 'mobile-reel', label: 'Mobile Reel', description: 'Phone bezel mockup with top notch & progress bar.' },
  { id: 'cinema', label: 'Cinema Bars', description: 'Anamorphic widescreen black letterbox bars.' },
  { id: 'gold-studio', label: 'Gold Studio', description: 'Metallic double-gold Chuskify corner brackets.' },
  { id: 'polaroid', label: 'Creator Card', description: 'Rounded editorial frame with footer label.' },
];

export const ASPECT_RATIO_OPTIONS: Array<{ id: AspectRatio; label: string; use: string }> = [
  { id: '9:16', label: '9:16 Vertical', use: 'Reels / Shorts' },
  { id: '16:9', label: '16:9 Wide', use: 'YouTube' },
  { id: '1:1', label: '1:1 Square', use: 'Feed Post' },
  { id: '4:5', label: '4:5 Portrait', use: 'Instagram' },
  { id: '21:9', label: '21:9 Cinema', use: 'Trailer' },
];

export const TEXT_COLOR_PRESETS = [
  '#FFFFFF',
  '#F2D98A',
  '#D4AF37',
  '#14B8A6',
  '#38BDF8',
  '#A78BFA',
  '#FB7185',
  '#34D399',
  '#F59E0B',
];

export const EFFECT_PRESETS = [
  {
    id: 'normal',
    label: 'Natural',
    effects: { brightness: 100, contrast: 100, saturation: 100, blur: 0, vignette: 0, grain: 0, sepia: 0 },
  },
  {
    id: 'cinema-gold',
    label: 'Cinema Gold',
    effects: { brightness: 102, contrast: 118, saturation: 112, blur: 0, vignette: 35, grain: 14, sepia: 16 },
  },
  {
    id: 'vibrant-pop',
    label: 'Vibrant Pop',
    effects: { brightness: 108, contrast: 114, saturation: 138, blur: 0, vignette: 10, grain: 0, sepia: 0 },
  },
  {
    id: 'moody-noir',
    label: 'Moody Teal',
    effects: { brightness: 92, contrast: 128, saturation: 75, blur: 0, vignette: 55, grain: 22, sepia: 8 },
  },
  {
    id: 'vintage-chai',
    label: 'Vintage Warm',
    effects: { brightness: 104, contrast: 105, saturation: 92, blur: 0, vignette: 40, grain: 28, sepia: 38 },
  },
  {
    id: 'soft-dream',
    label: 'Soft Focus',
    effects: { brightness: 106, contrast: 96, saturation: 108, blur: 1.5, vignette: 20, grain: 0, sepia: 5 },
  },
];

export interface AnimationStyleDef {
  id: import('../types/studio').VideoStyle;
  label: string;
  category: import('../types/studio').VisualCategory;
  bestFor: string;
  accent: string;
}

export const ANIMATION_STYLES: AnimationStyleDef[] = [
  { id: '2D Cartoon Animation', label: '2D Cartoon Animation', category: '2d_animation', bestFor: 'Stories, mascots & comedy', accent: '#F59E0B' },
  { id: '2D Anime', label: '2D Anime', category: '2d_animation', bestFor: 'Emotional & dramatic arcs', accent: '#F43F5E' },
  { id: 'Motion Graphics', label: 'Motion Graphics', category: 'motion_graphics', bestFor: 'Tech, SaaS & explainers', accent: '#14B8A6' },
  { id: 'Whiteboard Animation', label: 'Whiteboard Animation', category: 'motion_graphics', bestFor: 'Teaching & step-by-step math', accent: '#38BDF8' },
  { id: 'Flat Illustration', label: 'Flat Illustration', category: '2d_animation', bestFor: 'Clean brand & product videos', accent: '#8B5CF6' },
  { id: 'Comic Style', label: 'Comic Style', category: '2d_animation', bestFor: 'Action, punchlines & hooks', accent: '#EF4444' },
  { id: '2D Cinematic Storytelling', label: '2D Cinematic Storytelling', category: '2d_animation', bestFor: 'Deep emotional short films', accent: '#D4AF37' },
  { id: 'Paper-Cut Animation', label: 'Paper-Cut Animation', category: '2d_animation', bestFor: 'Folklore & kids stories', accent: '#EC4899' },
  { id: 'Isometric 2D Animation', label: 'Isometric 2D Animation', category: 'motion_graphics', bestFor: 'Systems, maps & architecture', accent: '#06B6D4' },
  { id: 'Pixel-Art Animation', label: 'Pixel-Art Animation', category: '2d_animation', bestFor: 'Gaming & retro explainers', accent: '#A855F7' },
  { id: 'Documentary-Style 2D Visuals', label: 'Documentary-Style 2D', category: '2d_animation', bestFor: 'History & real case studies', accent: '#94A3B8' },
  { id: 'Educational Diagrams & Infographics', label: 'Educational Diagrams', category: 'motion_graphics', bestFor: 'Formulas, graphs & science', accent: '#10B981' },
];

export const VISUAL_CATEGORIES: Array<{
  id: import('../types/studio').VisualCategory;
  label: string;
  description: string;
}> = [
  { id: '2d_animation', label: '2D Animation', description: 'Cartoon, anime, comic, paper-cut & 2D cinematic storytelling.' },
  { id: 'motion_graphics', label: 'Motion Graphics & Diagrams', description: 'Kinetic typography, whiteboard, isometric & precise educational visuals.' },
  { id: 'realistic_ai', label: 'Realistic AI Visuals (Separate)', description: 'Photorealistic AI stills/storyboards kept strictly separate from 2D animation.' },
];

export interface EmotionProfile {
  id: import('../types/studio').VoiceEmotion;
  label: string;
  rateMult: number;
  pitchMult: number;
  volumeMult: number;
  ttsStyle: string;
  facialExpression: string;
  musicMood: string;
  color: string;
}

export const EMOTION_PROFILES: Record<import('../types/studio').VoiceEmotion, EmotionProfile> = {
  neutral: { id: 'neutral', label: 'Neutral', rateMult: 1.0, pitchMult: 1.0, volumeMult: 1.0, ttsStyle: 'Clear, natural balanced delivery', facialExpression: 'Relaxed smile', musicMood: 'Subtle ambient pulse', color: '#A1A1A1' },
  happy: { id: 'happy', label: 'Happy / Excited', rateMult: 1.12, pitchMult: 1.12, volumeMult: 1.0, ttsStyle: 'Cheerful, bright, upbeat and energetic', facialExpression: 'Wide joyful smile, raised brows', musicMood: 'Upbeat acoustic / bright synth', color: '#F59E0B' },
  sad: { id: 'sad', label: 'Sad / Heartbroken', rateMult: 0.84, pitchMult: 0.9, volumeMult: 0.88, ttsStyle: 'Soft, slow, gentle and deeply emotional with pauses', facialExpression: 'Soft drooping eyes, slight frown', musicMood: 'Slow piano chords', color: '#60A5FA' },
  angry: { id: 'angry', label: 'Angry / Intense', rateMult: 1.08, pitchMult: 0.94, volumeMult: 1.0, ttsStyle: 'Firm, intense, sharp and forceful', facialExpression: 'Furrowed brows, clenched jaw', musicMood: 'Driving low percussion', color: '#EF4444' },
  suspense: { id: 'suspense', label: 'Suspense / Tension', rateMult: 0.86, pitchMult: 0.92, volumeMult: 0.86, ttsStyle: 'Whispering, hushed, deliberate pauses building tension', facialExpression: 'Wide alert eyes, leaning forward', musicMood: 'Dark drone & ticking pulse', color: '#8B5CF6' },
  fear: { id: 'fear', label: 'Fear', rateMult: 1.05, pitchMult: 1.1, volumeMult: 0.88, ttsStyle: 'Breathy, trembling, nervous urgency', facialExpression: 'Raised worried brows, tense posture', musicMood: 'Eerie high strings', color: '#A78BFA' },
  love: { id: 'love', label: 'Love / Warmth', rateMult: 0.92, pitchMult: 1.02, volumeMult: 0.92, ttsStyle: 'Warm, tender, affectionate and sincere', facialExpression: 'Gentle eyes, warm soft smile', musicMood: 'Warm guitar & pad', color: '#FB7185' },
  confidence: { id: 'confidence', label: 'Confidence', rateMult: 1.0, pitchMult: 0.96, volumeMult: 1.0, ttsStyle: 'Steady, assured, clear authority', facialExpression: 'Standing tall, steady gaze', musicMood: 'Bold rhythmic underscore', color: '#D4AF37' },
  sarcasm: { id: 'sarcasm', label: 'Sarcasm', rateMult: 0.96, pitchMult: 1.04, volumeMult: 0.96, ttsStyle: 'Wry, dry, playfully exaggerated emphasis', facialExpression: 'Raised single eyebrow, smirk', musicMood: 'Light quirky pizzicato', color: '#F97316' },
  surprise: { id: 'surprise', label: 'Surprise', rateMult: 1.1, pitchMult: 1.18, volumeMult: 1.0, ttsStyle: 'Sudden, lively, amazed reaction', facialExpression: 'Open mouth, lifted eyebrows', musicMood: 'Quick chime stinger', color: '#2DD4BF' },
  nervous: { id: 'nervous', label: 'Nervousness', rateMult: 1.08, pitchMult: 1.08, volumeMult: 0.9, ttsStyle: 'Hesitant, slightly rushed, uncertain pauses', facialExpression: 'Shifty eyes, tense shoulders', musicMood: 'Light ticking synth', color: '#FACC15' },
  disappointed: { id: 'disappointed', label: 'Disappointment', rateMult: 0.86, pitchMult: 0.89, volumeMult: 0.88, ttsStyle: 'Heavy sigh, muted, low energy', facialExpression: 'Lowered gaze, slumped posture', musicMood: 'Sparse melancholic notes', color: '#64748B' },
  motivation: { id: 'motivation', label: 'Motivation', rateMult: 1.06, pitchMult: 1.03, volumeMult: 1.0, ttsStyle: 'Inspiring, rising energy, determined conviction', facialExpression: 'Focused eyes, uplifting gesture', musicMood: 'Rising cinematic swell', color: '#10B981' },
  calm: { id: 'calm', label: 'Calmness', rateMult: 0.9, pitchMult: 0.97, volumeMult: 0.9, ttsStyle: 'Peaceful, soothing, unhurried clarity', facialExpression: 'Serene open face', musicMood: 'Soft lo-fi breeze', color: '#38BDF8' },
  crying: { id: 'crying', label: 'Crying / Choked', rateMult: 0.78, pitchMult: 1.06, volumeMult: 0.82, ttsStyle: 'Fragile, wavering, deeply heartbroken pauses', facialExpression: 'Teary eyes, trembling lip', musicMood: 'Delicate solo violin/piano', color: '#818CF8' },
  laughter: { id: 'laughter', label: 'Laughter / Playful', rateMult: 1.14, pitchMult: 1.16, volumeMult: 1.0, ttsStyle: 'Lighthearted, chuckling, joyful comedic timing', facialExpression: 'Laughing eyes, open grin', musicMood: 'Bouncy playful beat', color: '#FBBF24' },
};

export const EDUCATIONAL_SUBJECTS = [
  { id: 'General', label: 'Any Field / General', treatment: 'Structured explanation with clear examples and summary.' },
  { id: 'Mathematics', label: 'Mathematics', treatment: 'Deterministic equations, graphs & geometry (SVG/MathJax safe).' },
  { id: 'Physics', label: 'Physics', treatment: 'Force diagrams, experiments & motion vectors.' },
  { id: 'Chemistry', label: 'Chemistry', treatment: 'Balanced reactions, molecular structures & lab visuals.' },
  { id: 'Biology', label: 'Biology', treatment: 'Cells, organs & accurately labeled body systems.' },
  { id: 'Computer Science', label: 'Programming & CS', treatment: 'Verified code blocks, flowcharts & network diagrams.' },
  { id: 'History', label: 'History', treatment: 'Verified dates, historical maps & chronological timelines.' },
  { id: 'Geography', label: 'Geography', treatment: 'Labeled terrain maps, climate zones & regions.' },
  { id: 'Business', label: 'Business & Marketing', treatment: 'Clean charts, unit economics & real case frameworks.' },
  { id: 'Storytelling', label: 'Stories & Creative', treatment: 'Hooks, character arcs, suspense, climax & emotional ending.' },
];

