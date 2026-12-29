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
