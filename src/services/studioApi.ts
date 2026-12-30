import type {
  AdapterConnectionInfo,
  CharacterProfile,
  CoverAndCaption,
  DailySeries,
  IdeaItem,
  ProjectLanguage,
  ProposedChange,
  ReelProject,
  RenderJob,
  SceneItem,
  ScriptSection,
  SeriesEpisode,
  SocialAnalysisReport,
  SocialCalendarItem,
  SocialPerformanceEntry,
  StudioDatabase,
  VoicePreset,
} from '../types/studio';

export interface SocialProviderStatus {
  id: 'instagram' | 'facebook' | 'youtube';
  label: string;
  envId: string;
  envSecret: string;
  configured: boolean;
  connected: boolean;
  connectedAt?: string;
  accountLabel?: string;
}

export interface StudioBootstrapResponse {
  db: StudioDatabase;
  adapters: AdapterConnectionInfo[];
  aiConfigured: boolean;
  voices: VoicePreset[];
  musicTracks: string[];
}

async function handleJson<T>(res: Response): Promise<T> {
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const message =
      (data as { error?: string; message?: string })?.error ||
      (data as { message?: string })?.message ||
      `Request failed (${res.status})`;
    throw new Error(message);
  }
  return data as T;
}

export const studioApi = {
  async loadState(): Promise<StudioBootstrapResponse> {
    const res = await fetch('/api/state');
    return handleJson<StudioBootstrapResponse>(res);
  },

  async syncState(db: StudioDatabase): Promise<{ ok: boolean; savedAt: string }> {
    const res = await fetch('/api/state/sync', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(db),
    });
    return handleJson(res);
  },

  async resetState(): Promise<{ ok: boolean; db: StudioDatabase }> {
    const res = await fetch('/api/state/reset', { method: 'POST' });
    return handleJson(res);
  },

  async testAiConnection(): Promise<{ ok: boolean; model?: string; message: string }> {
    const res = await fetch('/api/ai/test', { method: 'POST' });
    return res.json();
  },

  async generateIdeas(params: {
    count: number;
    category: IdeaItem['category'];
    topic?: string;
    objective?: string;
    audience?: string;
    language?: ProjectLanguage;
    style?: string;
    tone?: string;
  }): Promise<{ ideas: Array<Omit<IdeaItem, 'id' | 'createdAt' | 'saved'>>; generatedAt: string }> {
    const res = await fetch('/api/ai/ideas', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
    });
    return handleJson(res);
  },

  async generateScript(params: {
    projectName: string;
    topic: string;
    objective: string;
    targetAudience: string;
    language: ProjectLanguage;
    duration: number;
    style: string;
    tone: string;
    characterStyle: string;
  }): Promise<{ script: ScriptSection; generatedAt: string }> {
    const res = await fetch('/api/ai/script', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
    });
    return handleJson(res);
  },

  async refineScript(params: {
    action:
      | 'regenerate'
      | 'improve_hook'
      | 'make_funnier'
      | 'more_engaging'
      | 'shorten'
      | 'expand'
      | 'change_language';
    targetLanguage?: ProjectLanguage;
    project: ReelProject;
  }): Promise<{ script: ScriptSection; refinedAt: string }> {
    const res = await fetch('/api/ai/script/refine', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
    });
    return handleJson(res);
  },

  async generateStoryboard(project: ReelProject): Promise<{ scenes: Array<Omit<SceneItem, 'id'>> }> {
    const res = await fetch('/api/ai/storyboard', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ project }),
    });
    return handleJson(res);
  },

  async chatDirector(params: {
    instruction: string;
    project: ReelProject;
    selectedSceneId?: string | null;
  }): Promise<{ reply: string; proposedChange?: Omit<ProposedChange, 'id' | 'status'> }> {
    const res = await fetch('/api/ai/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
    });
    return handleJson(res);
  },

  async generateCoverAndCaption(project: ReelProject): Promise<{ coverAndCaption: CoverAndCaption }> {
    const res = await fetch('/api/ai/cover-caption', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ project }),
    });
    return handleJson(res);
  },

  async generateCharacterConcept(
    prompt: string,
    style: string
  ): Promise<{ character: Omit<CharacterProfile, 'id' | 'createdAt'> }> {
    const res = await fetch('/api/ai/character', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt, style }),
    });
    return handleJson(res);
  },

  async listJobs(): Promise<{ jobs: RenderJob[] }> {
    const res = await fetch('/api/jobs');
    return handleJson(res);
  },

  async startRenderJob(projectId: string): Promise<{ job: RenderJob }> {
    const res = await fetch('/api/jobs/start', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ projectId }),
    });
    return handleJson(res);
  },

  async jobAction(
    jobId: string,
    action: 'pause' | 'resume' | 'cancel' | 'retry'
  ): Promise<{ job: RenderJob }> {
    const res = await fetch(`/api/jobs/${encodeURIComponent(jobId)}/action`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action }),
    });
    return handleJson(res);
  },

  async generateSeriesEpisode(params: {
    series: DailySeries;
    dayNumber: number;
    userProgressUpdate: string;
  }): Promise<{
    episode: Omit<SeriesEpisode, 'id' | 'approvalStatus' | 'date' | 'boardSnapshot'>;
  }> {
    const res = await fetch('/api/ai/series/episode', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
    });
    return handleJson(res);
  },

  async generateWeeklyCalendar(params: {
    metrics: SocialPerformanceEntry[];
    analysis: SocialAnalysisReport | null;
  }): Promise<{ calendar: SocialCalendarItem[] }> {
    const res = await fetch('/api/ai/social/calendar', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
    });
    return handleJson(res);
  },

  async analyzeSocialPerformance(
    metrics: SocialPerformanceEntry[]
  ): Promise<{ report: SocialAnalysisReport }> {
    const res = await fetch('/api/ai/social/analyze', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ metrics }),
    });
    return handleJson(res);
  },

  async getSocialOAuthStatus(): Promise<{
    redirectUri: string;
    providers: SocialProviderStatus[];
  }> {
    const res = await fetch('/api/auth/social-status', { credentials: 'include' });
    return handleJson(res);
  },

  async getSocialOAuthUrl(provider: 'instagram' | 'facebook' | 'youtube'): Promise<{ url: string }> {
    const res = await fetch(`/api/auth/${provider}/url`, { credentials: 'include' });
    return handleJson(res);
  },

  async disconnectSocialProvider(
    provider: 'instagram' | 'facebook' | 'youtube'
  ): Promise<{ ok: boolean }> {
    const res = await fetch(`/api/auth/${provider}/disconnect`, {
      method: 'POST',
      credentials: 'include',
    });
    return handleJson(res);
  },

  async synthesizeSpeech(params: {
    text: string;
    voice?: string;
    gender?: string;
    language?: string;
    style?: string;
  }): Promise<{ audioBase64: string; mimeType: string; voice: string; model: string }> {
    const res = await fetch('/api/ai/tts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
    });
    return handleJson(res);
  },

  async generateBrandImage(params: {
    prompt: string;
    aspectRatio?: string;
    referenceAssetPaths?: string[];
  }): Promise<{
    imageUrl: string;
    mimeType: string;
    model: string;
    prompt: string;
    referencesUsed: string[];
  }> {
    const res = await fetch('/api/ai/image', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
    });
    return handleJson(res);
  },

  async askUniversalBrain(params: {
    question: string;
    subject?: string;
    language?: ProjectLanguage;
    history?: Array<{ role: 'user' | 'assistant'; text: string }>;
  }): Promise<{
    answer: string;
    intent: 'text_answer' | 'video_request' | 'design_request';
    subject: string;
    confidenceLevel: 'high' | 'medium' | 'uncertain';
    verificationNotes: string[];
    keyPoints: string[];
    formulaOrCode: string;
    suggestedVisualTreatment: string;
    videoProposal?: import('../types/studio').BrainMessage['videoProposal'];
  }> {
    const res = await fetch('/api/ai/brain', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
    });
    return handleJson(res);
  },

  async generatePromptToVideo(params: {
    prompt: string;
    language?: ProjectLanguage;
    duration?: number;
    aspectRatio?: import('../types/studio').AspectRatio;
    style?: import('../types/studio').VideoStyle;
    visualCategory?: import('../types/studio').VisualCategory;
    audience?: string;
    voiceGender?: 'Male' | 'Female';
  }): Promise<{
    blueprint: {
      title: string;
      genre: string;
      tone: string;
      style: import('../types/studio').VideoStyle;
      visualCategory: import('../types/studio').VisualCategory;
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
      qualityChecks: import('../types/studio').QualityCheckItem[];
    };
    duration: number;
  }> {
    const res = await fetch('/api/ai/prompt-to-video', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
    });
    return handleJson(res);
  },

  async getSecurityAudit(): Promise<{
    entries: Array<{
      id: string;
      timestamp: string;
      action: string;
      category: 'security' | 'auth' | 'ai' | 'production' | 'data';
      status: 'ok' | 'blocked' | 'error';
      detail: string;
      ip?: string;
    }>;
    protections: string[];
  }> {
    const res = await fetch('/api/security/audit');
    return handleJson(res);
  },
};
