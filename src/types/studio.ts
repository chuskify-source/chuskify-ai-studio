export type NavPage =
  | 'dashboard'
  | 'brain'
  | 'create'
  | 'design'
  | 'idea-lab'
  | 'projects'
  | 'storyboard'
  | 'series'
  | 'social'
  | 'characters'
  | 'voices'
  | 'editor'
  | 'exports'
  | 'settings'
  | 'connections'
  | 'guide';

export type ProjectLanguage = 'Hindi' | 'English' | 'Hinglish';

export type VideoObjective =
  | 'Brand Awareness'
  | 'Product Promotion'
  | 'Educational'
  | 'Storytelling'
  | 'Entertainment'
  | 'Sales Conversion';

export type AspectRatio = '9:16' | '16:9' | '1:1' | '4:5' | '21:9';

export type VideoFrameStyle = 'clean' | 'mobile-reel' | 'cinema' | 'gold-studio' | 'polaroid';

export type MascotPose = 'wave' | 'shield' | 'point' | 'cheer' | 'serve';

export interface SceneEffects {
  brightness: number; // 50..150 (100 default)
  contrast: number; // 50..160 (100 default)
  saturation: number; // 0..200 (100 default)
  blur: number; // 0..10
  vignette: number; // 0..100
  grain: number; // 0..60
  sepia: number; // 0..100
}

export interface SceneKeyframe {
  id: string;
  at: number; // 0..1 normalized within scene
  scale: number;
  offsetX: number; // -200..200 px
  offsetY: number; // -200..200 px
  rotation: number; // -45..45 deg
  opacity: number; // 0..1
  easing: 'linear' | 'ease-in' | 'ease-out' | 'ease-in-out';
}

export type VoiceEmotion =
  | 'neutral'
  | 'happy'
  | 'sad'
  | 'angry'
  | 'suspense'
  | 'fear'
  | 'love'
  | 'confidence'
  | 'sarcasm'
  | 'surprise'
  | 'nervous'
  | 'disappointed'
  | 'motivation'
  | 'calm'
  | 'crying'
  | 'laughter';

export type VisualCategory = '2d_animation' | 'motion_graphics' | 'realistic_ai';

export type VideoQualityTier = 'Draft' | 'Standard' | 'High';

export type VideoStyle =
  | '2D Cartoon Animation'
  | '2D Anime'
  | 'Motion Graphics'
  | 'Whiteboard Animation'
  | 'Flat Illustration'
  | 'Comic Style'
  | '2D Cinematic Storytelling'
  | 'Paper-Cut Animation'
  | 'Isometric 2D Animation'
  | 'Pixel-Art Animation'
  | 'Documentary-Style 2D Visuals'
  | 'Educational Diagrams & Infographics'
  | 'Chuskify Animated Explainer'
  | 'Chuskify Hybrid Infographic'
  | '2D Animated Explainer'
  | 'Cinematic Animation';

export type VideoTone =
  | 'Funny'
  | 'Emotional'
  | 'Professional'
  | 'Energetic'
  | 'Educational'
  | 'Dramatic';

export type ProjectStatus =
  | 'draft'
  | 'script_review'
  | 'storyboard_review'
  | 'approved'
  | 'rendering'
  | 'exported'
  | 'archived';

export type SceneApprovalStatus = 'pending' | 'approved' | 'needs_revision';

export type TransitionType = 'fade' | 'slide' | 'zoom' | 'glitch' | 'cut';

export type BackgroundPreset =
  | 'teal-purple-grid'
  | 'security-green-grid'
  | 'auth-purple-grid'
  | 'alert-red-grid'
  | 'obsidian-gold'
  | 'mumbai-night'
  | 'chai-stall'
  | 'neon-terminal'
  | 'courtroom-grid'
  | 'custom';

export type InfographicWidget =
  | 'indore-intro'
  | 'brand-reveal'
  | 'confusion-problem'
  | 'calendar-voting'
  | 'emotional-kitchen'
  | 'final-ending'
  | 'security'
  | 'auth'
  | 'backend'
  | 'uiux'
  | 'reveal'
  | 'chai-prep'
  | 'orders'
  | 'voting'
  | 'website';

export interface IdeaItem {
  id: string;
  title: string;
  hook: string;
  description: string;
  concept: string;
  targetAudience: string;
  duration: number;
  style: VideoStyle;
  language: ProjectLanguage;
  category: 'daily' | 'fresh' | 'trending' | 'educational' | 'storytelling' | 'promotional' | 'competitor';
  reason: string;
  sourceNote: string;
  createdAt: string;
  saved: boolean;
  rejected?: boolean;
  isDemoSample?: boolean;
}

export interface ScriptSection {
  openingHook: string;
  narration: string;
  characterDialogue: string;
  sceneDescriptions: string;
  visualInstructions: string;
  soundEffects: string;
  musicDirection: string;
  endingCta: string;
}

export interface SceneItem {
  id: string;
  order: number;
  title: string;
  duration: number;
  dialogue: string;
  voiceover: string;
  characterId: string | null;
  characterName: string;
  backgroundPreset: BackgroundPreset;
  backgroundLabel: string;
  cameraMovement: string;
  animationInstructions: string;
  soundEffects: string;
  visualPrompt: string;
  previewImageUrl?: string;
  previewVideoNote?: string;
  transition: TransitionType;
  captionOverlay: string;
  approvalStatus: SceneApprovalStatus;
  trimStart: number;
  trimEnd: number;
  isPreviewGenerated: boolean;
  hasCustomLogo?: boolean;
  infographicWidget?: InfographicWidget;
  infographicItems?: string[];
  mascotEnabled?: boolean;
  // Professional Video Editor per-scene manual controls
  mascotPose?: MascotPose;
  mascotSide?: 'left' | 'center' | 'right';
  mascotScale?: number; // 0.5..1.8
  mascotOffsetX?: number; // -220..220
  mascotOffsetY?: number; // -220..220
  mascotRotation?: number; // -45..45 deg
  mascotOpacity?: number; // 0.1..1
  mascotFlipX?: boolean;
  useRealMascotPhoto?: boolean;
  customImageUrl?: string;
  customBgColor?: string;
  sfxId?: string;
  sfxVolume?: number; // 0..1
  frameStyle?: VideoFrameStyle;
  effects?: Partial<SceneEffects>;
  textColor?: string;
  textBg?: string;
  textSize?: number; // 0.7..1.6 multiplier
  textAlign?: 'left' | 'center' | 'right';
  keyframes?: SceneKeyframe[];
  emotion?: VoiceEmotion;
  expressionNote?: string;
  visualCategory?: VisualCategory;
  deterministicNote?: string;
}

export interface QualityCheckItem {
  id: string;
  label: string;
  status: 'pass' | 'warning' | 'manual';
  detail: string;
}

export interface BrainMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  timestamp: string;
  subject?: string;
  intent?: 'text_answer' | 'video_request' | 'design_request';
  confidenceLevel?: 'high' | 'medium' | 'uncertain';
  verificationNotes?: string[];
  keyPoints?: string[];
  formulaOrCode?: string;
  suggestedVisualTreatment?: string;
  videoProposal?: {
    title: string;
    prompt: string;
    genre: string;
    emotion: VoiceEmotion;
    style: VideoStyle;
    duration: number;
    aspectRatio: AspectRatio;
    language: ProjectLanguage;
    audience: string;
  };
  isError?: boolean;
}

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  action: string;
  category: 'security' | 'auth' | 'ai' | 'production' | 'data';
  status: 'ok' | 'blocked' | 'error';
  detail: string;
  ip?: string;
}

export interface CharacterProfile {
  id: string;
  name: string;
  role: string;
  referenceImageUrl?: string;
  appearanceDescription: string;
  clothing: string;
  colors: string;
  facialFeatures: string;
  artStyle: string;
  expressions: string[];
  poses: string[];
  accentColor: string;
  createdAt: string;
}

export interface VoicePreset {
  id: string;
  name: string;
  language: ProjectLanguage;
  gender: 'Male' | 'Female';
  style: string;
  defaultSpeed: number;
  defaultPitch: number;
  emotion: 'Neutral' | 'Energetic' | 'Warm' | 'Comedic' | 'Dramatic' | 'Authoritative';
  sampleLine: string;
  provider: 'browser-tts' | 'external-tts';
}

export interface AudioSettings {
  voiceId: string;
  voiceName: string;
  language: ProjectLanguage;
  gender: 'Male' | 'Female';
  speed: number;
  pitch: number;
  emotion: string;
  autoEmotionModulation?: boolean;
  voiceVolume: number;
  musicTrack: string;
  musicVolume: number;
  sfxEnabled: boolean;
  sfxVolume: number;
  customAudioName?: string;
  customAudioDataUrl?: string;
}

export interface CoverAndCaption {
  coverTitle: string;
  coverSubtitle: string;
  coverImageUrl?: string;
  caption: string;
  hashtags: string[];
  cta: string;
  youtubeTitle: string;
  youtubeDescription: string;
  generatedAt?: string;
  isDemoSample?: boolean;
}

export interface ProjectVersion {
  id: string;
  timestamp: string;
  label: string;
  script: ScriptSection;
  scenes: SceneItem[];
  scriptApproved: boolean;
}

export interface SubtitleCue {
  id: string;
  sceneId: string;
  start: number;
  end: number;
  text: string;
}

export interface ExportedAsset {
  id: string;
  projectId: string;
  projectName: string;
  resolution: '1080x1920' | '1920x1080' | '1080x1080';
  aspectRatio: AspectRatio;
  format: 'MP4' | 'WEBM';
  duration: number;
  fileName: string;
  createdAt: string;
  thumbnailUrl?: string;
  notes: string;
}

export interface ReelProject {
  id: string;
  name: string;
  topic: string;
  objective: VideoObjective;
  targetAudience: string;
  language: ProjectLanguage;
  duration: number;
  customDuration?: number;
  aspectRatio: AspectRatio;
  style: VideoStyle;
  tone: VideoTone;
  characterStyle: string;
  status: ProjectStatus;
  thumbnailUrl?: string;
  script: ScriptSection;
  scriptApproved: boolean;
  scenes: SceneItem[];
  audio: AudioSettings;
  subtitles: SubtitleCue[];
  coverAndCaption: CoverAndCaption;
  versions: ProjectVersion[];
  chatHistory: ChatMessage[];
  createdAt: string;
  updatedAt: string;
  isDemoSample?: boolean;
  performanceNote?: string;
}

export interface ProposedChange {
  id: string;
  summary: string;
  target:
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
  explanation: string;
  beforePreview?: string;
  afterPreview?: string;
  payload: Record<string, unknown>;
  status: 'pending' | 'applied' | 'cancelled';
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  timestamp: string;
  selectedSceneId?: string | null;
  proposedChange?: ProposedChange;
  generatedImageUrl?: string;
  generatedImagePrompt?: string;
  isError?: boolean;
}

export type RenderStageId =
  | 'assets'
  | 'animation'
  | 'voiceover'
  | 'subtitles'
  | 'audio_mix'
  | 'combine'
  | 'render';

export interface RenderStageStatus {
  id: RenderStageId;
  label: string;
  status: 'queued' | 'running' | 'paused' | 'completed' | 'failed';
  detail: string;
}

export interface RenderJob {
  id: string;
  projectId: string;
  projectName: string;
  status: 'queued' | 'running' | 'paused' | 'completed' | 'cancelled' | 'failed';
  progress: number;
  currentStage: RenderStageId;
  stages: RenderStageStatus[];
  sceneStatuses: Array<{
    sceneId: string;
    title: string;
    order: number;
    status: 'queued' | 'rendering' | 'done' | 'failed';
    error?: string;
  }>;
  startedAt: string;
  updatedAt: string;
  estimatedSecondsLeft: number | null;
  error?: string;
  mode: 'browser-canvas-composition' | 'ffmpeg-remotion';
}

export interface StudioSettings {
  brandName: string;
  brandIdentity: string;
  targetAudienceDefault: string;
  defaultLanguage: ProjectLanguage;
  defaultStyle: VideoStyle;
  defaultTone: VideoTone;
  defaultDuration: number;
  defaultAspectRatio: AspectRatio;
  autosaveEnabled: boolean;
  strictApprovalGate: boolean;
  includeChuskifyWatermark: boolean;
  contentPillars: string[];
  previousPerformanceSummary: string;
}

export interface AdapterConnectionInfo {
  id: string;
  name: string;
  category: string;
  provider: string;
  envVar: string;
  connected: boolean;
  mode: 'live' | 'demo_fallback' | 'setup_required';
  phase: 'Phase 1' | 'Phase 2' | 'Phase 3' | 'Phase 4';
  description: string;
  activeCapability: string;
}

export interface ProgressBoardItem {
  id: string;
  label: string;
  current: string;
  target: string;
}

export interface SeriesScene {
  id: string;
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
  isPreviewGenerated: boolean;
}

export interface SeriesEpisode {
  id: string;
  dayNumber: number;
  title: string;
  date: string;
  userProgressUpdate: string;
  previousEpisodeSummary: string;
  storyArc: string;
  hindiScript: string;
  nextEpisodeTeaser: string;
  endingSummary: string;
  boardSnapshot: ProgressBoardItem[];
  scenes: SeriesScene[];
  approvalStatus: 'draft' | 'review' | 'approved' | 'rendered';
  renderedAt?: string;
  isDemoSample?: boolean;
}

export interface DailySeries {
  id: string;
  title: string;
  premise: string;
  totalDays: number;
  currentDay: number;
  language: ProjectLanguage;
  hostCharacterId: string;
  hostCharacterName: string;
  characterLocked: boolean;
  backgroundPreset: BackgroundPreset;
  backgroundLabel: string;
  floorTheme: string;
  musicTrack: string;
  progressBoard: ProgressBoardItem[];
  episodes: SeriesEpisode[];
  createdAt: string;
  updatedAt: string;
}

export type SocialPlatform = 'Instagram' | 'Facebook' | 'YouTube';
export type SocialPostFormat =
  | 'Instagram Reel'
  | 'Facebook Post'
  | 'YouTube Short'
  | 'Instagram Carousel'
  | 'Facebook + Instagram Reel'
  | 'YouTube Video'
  | 'Performance Report';

export interface SocialCalendarItem {
  id: string;
  dayLabel: 'MON' | 'TUE' | 'WED' | 'THU' | 'FRI' | 'SAT' | 'SUN';
  dateLabel: string;
  platform: SocialPlatform | 'All Platforms';
  format: SocialPostFormat;
  title: string;
  hook: string;
  bestTime: string;
  objective: string;
  status: 'planned' | 'awaiting_approval' | 'approved' | 'scheduled' | 'published';
  linkedSeriesEpisodeId?: string;
  aiReason: string;
  isDemoSample?: boolean;
}

export interface SocialPerformanceEntry {
  id: string;
  title: string;
  platform: SocialPlatform;
  format: string;
  postedDay: string;
  postedTime: string;
  hookUsed: string;
  views: number;
  reach: number;
  watchTimeSec: number;
  retentionPct: number;
  likes: number;
  comments: number;
  shares: number;
  saves: number;
  source: 'manual_log' | 'oauth_api';
  loggedAt: string;
}

export interface SocialAnalysisReport {
  analyzedAt: string;
  dataSourceSummary: string;
  topInsights: string[];
  bestHooks: string[];
  bestFormats: string[];
  activeTimeWindows: string[];
  weakContentDiagnosis: string[];
  nextWeekStrategy: string[];
  basedOnCount: number;
}

export interface AutoModeConfig {
  enabled: boolean;
  requireApprovalBeforePublish: boolean;
  autoPlanWeeklyCalendar: boolean;
  autoImproveFromAnalytics: boolean;
  postingWindows: string;
  platforms: {
    instagram: boolean;
    facebook: boolean;
    youtube: boolean;
  };
}

export interface StudioDatabase {
  projects: ReelProject[];
  ideas: IdeaItem[];
  characters: CharacterProfile[];
  exports: ExportedAsset[];
  jobs: RenderJob[];
  settings: StudioSettings;
  activeProjectId: string | null;
  series: DailySeries[];
  socialCalendar: SocialCalendarItem[];
  socialMetrics: SocialPerformanceEntry[];
  socialAnalysis: SocialAnalysisReport | null;
  autoMode: AutoModeConfig;
}
