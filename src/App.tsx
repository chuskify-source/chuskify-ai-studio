import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  Brain,
  CalendarDays,
  Clapperboard,
  Download,
  Film,
  FolderOpen,
  HelpCircle,
  LayoutDashboard,
  Lightbulb,
  Loader2,
  Menu,
  MessageSquare,
  Mic,
  Palette,
  Plug,
  PlusSquare,
  Repeat2,
  Search,
  Settings,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import { AiChatPanel } from './components/AiChatPanel';
import { CommandPalette } from './components/CommandPalette';
import { BG_CYCLE, SFX_LIBRARY, WIDGET_CYCLE } from './data/editorPresets';
import { HYBRID_TEMPLATES, type HybridTemplate } from './data/productionTemplates';
import { CharacterLibraryPage } from './pages/CharacterLibraryPage';
import { ConnectionsPage } from './pages/ConnectionsPage';
import { CreateReelPage, type CreateReelFormValues } from './pages/CreateReelPage';
import { DailySeriesPage } from './pages/DailySeriesPage';
import { DashboardPage } from './pages/DashboardPage';
import { DesignStudioPage } from './pages/DesignStudioPage';
import { ExportsPage } from './pages/ExportsPage';
import { HowToUsePage } from './pages/HowToUsePage';
import { IdeaLabPage } from './pages/IdeaLabPage';
import { ProjectsPage } from './pages/ProjectsPage';
import { SettingsPage } from './pages/SettingsPage';
import { SocialHubPage } from './pages/SocialHubPage';
import { StoryboardWorkspacePage } from './pages/StoryboardWorkspacePage';
import { UniversalBrainPage } from './pages/UniversalBrainPage';
import { VideoEditorPage } from './pages/VideoEditorPage';
import { VoiceLibraryPage } from './pages/VoiceLibraryPage';
import { studioApi } from './services/studioApi';
import { parseManualStoryExact } from './utils/manualStoryParser';
import type {
  AdapterConnectionInfo,
  BackgroundPreset,
  BrainMessage,
  CharacterProfile,
  CoverAndCaption,
  IdeaItem,
  InfographicWidget,
  NavPage,
  ProjectLanguage,
  ProjectVersion,
  ProposedChange,
  ReelProject,
  SceneItem,
  ScriptSection,
  StudioDatabase,
  StudioSettings,
  VoicePreset,
} from './types/studio';

const NAV_ITEMS: Array<{ id: NavPage; label: string; icon: typeof LayoutDashboard }> = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'brain', label: 'AI Learning (Brain)', icon: Brain },
  { id: 'create', label: 'Create 2D Video', icon: PlusSquare },
  { id: 'design', label: 'AI Design Studio', icon: Palette },
  { id: 'idea-lab', label: 'AI Idea Lab', icon: Lightbulb },
  { id: 'series', label: 'Daily Series Creator', icon: Repeat2 },
  { id: 'projects', label: 'My Projects', icon: FolderOpen },
  { id: 'storyboard', label: 'Storyboard', icon: Clapperboard },
  { id: 'characters', label: 'Character Library', icon: Users },
  { id: 'voices', label: 'Voice Studio', icon: Mic },
  { id: 'editor', label: 'Video Editor', icon: Film },
  { id: 'exports', label: 'Exported Videos', icon: Download },
  { id: 'social', label: 'Social Automation Hub', icon: CalendarDays },
  { id: 'settings', label: 'AI Settings', icon: Settings },
  { id: 'connections', label: 'API Connections', icon: Plug },
  { id: 'guide', label: 'How to Use', icon: BookOpen },
];

const EMPTY_SCRIPT: ScriptSection = {
  openingHook: '',
  narration: '',
  characterDialogue: '',
  sceneDescriptions: '',
  visualInstructions: '',
  soundEffects: '',
  musicDirection: '',
  endingCta: '',
};

interface Toast {
  id: number;
  message: string;
  type: 'success' | 'error' | 'info';
}

export default function App() {
  const [page, setPage] = useState<NavPage>('dashboard');
  const [db, setDb] = useState<StudioDatabase | null>(null);
  const [adapters, setAdapters] = useState<AdapterConnectionInfo[]>([]);
  const [aiConfigured, setAiConfigured] = useState(false);
  const [voices, setVoices] = useState<VoicePreset[]>([]);
  const [musicTracks, setMusicTracks] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);
  const [cmdOpen, setCmdOpen] = useState(false);
  const [selectedSceneId, setSelectedSceneId] = useState<string | null>(null);
  const [designInitialPrompt, setDesignInitialPrompt] = useState('');
  const [toasts, setToasts] = useState<Toast[]>([]);

  // Undo / Redo stacks of project snapshots
  const [undoStack, setUndoStack] = useState<ReelProject[]>([]);
  const [redoStack, setRedoStack] = useState<ReelProject[]>([]);
  const syncTimerRef = useRef<number | null>(null);
  const hydratedRef = useRef(false);

  const notify = useCallback((message: string, type: Toast['type'] = 'success') => {
    const id = Date.now() + Math.floor(Math.random() * 1000);
    setToasts((prev) => [...prev.slice(-3), { id, message, type }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  }, []);

  const CACHE_KEY = 'chuskify_studio_boot_v1';

  const refreshAll = useCallback(async () => {
    try {
      const data = await studioApi.loadState();
      setDb(data.db);
      setAdapters(data.adapters);
      setAiConfigured(data.aiConfigured);
      setVoices(data.voices);
      setMusicTracks(data.musicTracks);
      setLoadError(null);
      hydratedRef.current = true;
      try {
        localStorage.setItem(CACHE_KEY, JSON.stringify({
          adapters: data.adapters,
          aiConfigured: data.aiConfigured,
          voices: data.voices,
          musicTracks: data.musicTracks,
          db: {
            ...data.db,
            // Trim chat image data URLs only in cache if huge
            exports: data.db.exports.slice(0, 12),
          },
        }));
      } catch {
        // Ignore quota errors
      }
    } catch (err) {
      setLoadError((prev) => prev || (err instanceof Error ? err.message : 'Unable to connect to studio backend.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // Instant first paint from cached snapshot while server state refreshes in background
    try {
      const raw = localStorage.getItem(CACHE_KEY);
      if (raw) {
        const cached = JSON.parse(raw);
        if (cached?.db?.projects) {
          setDb(cached.db);
          setAdapters(cached.adapters || []);
          setAiConfigured(Boolean(cached.aiConfigured));
          setVoices(cached.voices || []);
          setMusicTracks(cached.musicTracks || []);
          setLoading(false);
        }
      }
    } catch {
      // Ignore corrupt cache
    }
    refreshAll();
  }, [refreshAll]);

  // Dynamic canonical URL & og:url for SEO + Cmd/Ctrl+K Command Palette shortcut
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const url = `${window.location.origin}${window.location.pathname}`;
      let canonical = document.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
      if (!canonical) {
        canonical = document.createElement('link');
        canonical.rel = 'canonical';
        document.head.appendChild(canonical);
      }
      canonical.href = url;
      let ogUrl = document.querySelector('meta[property="og:url"]') as HTMLMetaElement | null;
      if (!ogUrl) {
        ogUrl = document.createElement('meta');
        ogUrl.setAttribute('property', 'og:url');
        document.head.appendChild(ogUrl);
      }
      ogUrl.setAttribute('content', url);
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCmdOpen((prev) => !prev);
      } else if (e.key === 'Escape') {
        setCmdOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Debounced autosave to server JSON repository
  useEffect(() => {
    if (!db || !hydratedRef.current || !db.settings.autosaveEnabled) return;
    if (syncTimerRef.current) window.clearTimeout(syncTimerRef.current);
    syncTimerRef.current = window.setTimeout(() => {
      studioApi.syncState(db).catch(() => {
        notify('Autosave failed — check server connection.', 'error');
      });
    }, 1200);
    return () => {
      if (syncTimerRef.current) window.clearTimeout(syncTimerRef.current);
    };
  }, [db, notify]);

  // Poll active background render jobs while running
  const hasRunningJob = useMemo(
    () => Boolean(db?.jobs.some((j) => j.status === 'running' || j.status === 'paused')),
    [db?.jobs]
  );

  useEffect(() => {
    if (!hasRunningJob) return;
    const interval = window.setInterval(async () => {
      try {
        const { jobs } = await studioApi.listJobs();
        setDb((prev) => (prev ? { ...prev, jobs } : prev));
      } catch {
        // Ignore transient poll errors
      }
    }, 1000);
    return () => window.clearInterval(interval);
  }, [hasRunningJob]);

  const activeProject = useMemo(() => {
    if (!db) return null;
    return (
      db.projects.find((p) => p.id === db.activeProjectId) ||
      db.projects.find((p) => p.status !== 'archived') ||
      db.projects[0] ||
      null
    );
  }, [db]);

  const activeJob = useMemo(() => {
    if (!db || !activeProject) return null;
    return db.jobs.find((j) => j.projectId === activeProject.id) || null;
  }, [db, activeProject]);

  const navigate = (nextPage: NavPage) => {
    setPage(nextPage);
    setMobileMenuOpen(false);
    if (nextPage === 'storyboard' && window.innerWidth >= 1280) {
      setChatOpen(true);
    }
  };

  const pushUndoSnapshot = (proj: ReelProject) => {
    setUndoStack((prev) => [...prev.slice(-19), structuredClone(proj)]);
    setRedoStack([]);
  };

  const mutateActiveProject = (
    updater: (project: ReelProject) => ReelProject,
    recordUndo = true
  ) => {
    setDb((prev) => {
      if (!prev || !activeProject) return prev;
      if (recordUndo) pushUndoSnapshot(activeProject);
      const now = new Date().toISOString();
      const updatedProject = { ...updater(activeProject), updatedAt: now };
      return {
        ...prev,
        projects: prev.projects.map((p) => (p.id === updatedProject.id ? updatedProject : p)),
      };
    });
  };

  const handleUndo = () => {
    if (!activeProject || undoStack.length === 0) return;
    const prevSnap = undoStack[undoStack.length - 1];
    setUndoStack((s) => s.slice(0, -1));
    setRedoStack((r) => [...r, structuredClone(activeProject)]);
    setDb((prev) =>
      prev
        ? {
            ...prev,
            projects: prev.projects.map((p) => (p.id === prevSnap.id ? prevSnap : p)),
          }
        : prev
    );
    notify('Reverted last change.', 'info');
  };

  const handleRedo = () => {
    if (!activeProject || redoStack.length === 0) return;
    const nextSnap = redoStack[redoStack.length - 1];
    setRedoStack((r) => r.slice(0, -1));
    setUndoStack((u) => [...u, structuredClone(activeProject)]);
    setDb((prev) =>
      prev
        ? {
            ...prev,
            projects: prev.projects.map((p) => (p.id === nextSnap.id ? nextSnap : p)),
          }
        : prev
    );
    notify('Reapplied change.', 'info');
  };

  const addVersionSnapshot = (proj: ReelProject, label: string): ProjectVersion => ({
    id: `ver-${Date.now()}`,
    timestamp: new Date().toISOString(),
    label,
    script: structuredClone(proj.script),
    scenes: structuredClone(proj.scenes),
    scriptApproved: proj.scriptApproved,
  });

  const handleCreateDraft = (values: CreateReelFormValues, script = EMPTY_SCRIPT) => {
    if (!db) return null;
    const now = new Date().toISOString();
    const defaultVoice =
      voices.find((v) => v.language === values.language) || voices[0];
    const newProj: ReelProject = {
      id: `proj-${Date.now()}`,
      name: values.name.trim(),
      topic: values.topic.trim() || values.name.trim(),
      objective: values.objective,
      targetAudience: values.targetAudience,
      language: values.language,
      duration: values.duration,
      aspectRatio: values.aspectRatio,
      style: values.style,
      tone: values.tone,
      characterStyle: values.characterStyle,
      status: script.openingHook ? 'script_review' : 'draft',
      thumbnailUrl: '/src/assets/images/chuskify_scene_hook_1798571259548.jpg',
      script,
      scriptApproved: false,
      scenes: [],
      audio: {
        voiceId: defaultVoice?.id || 'voice-aarav-hinglish',
        voiceName: defaultVoice?.name || 'Aarav — Witty Creator',
        language: values.language,
        gender: defaultVoice?.gender || 'Male',
        speed: defaultVoice?.defaultSpeed || 1.0,
        pitch: defaultVoice?.defaultPitch || 1.0,
        emotion: defaultVoice?.emotion || 'Energetic',
        voiceVolume: 0.95,
        musicTrack: musicTracks[0] || 'Minimal Lo-Fi Pulse (License-Free Synth)',
        musicVolume: 0.25,
        sfxEnabled: true,
        sfxVolume: 0.6,
      },
      subtitles: [],
      coverAndCaption: {
        coverTitle: values.name.toUpperCase().slice(0, 32),
        coverSubtitle: values.style,
        coverImageUrl: '/src/assets/images/cover_chai_reels_1798571261463.jpg',
        caption: script.openingHook || values.topic,
        hashtags: ['#ChuskifyAI', '#AnimatedExplainer'],
        cta: script.endingCta || 'Follow Chuskify AI Studio!',
        youtubeTitle: values.name,
        youtubeDescription: values.topic,
      },
      versions: [],
      chatHistory: [
        {
          id: `msg-${Date.now()}`,
          role: 'assistant',
          text: `Project "${values.name}" ready! Hindi, English, ya Hinglish mein edits bolo — apply karne se pehle preview dikhaya jayega.`,
          timestamp: now,
        },
      ],
      createdAt: now,
      updatedAt: now,
    };

    setDb((prev) =>
      prev
        ? {
            ...prev,
            projects: [newProj, ...prev.projects],
            activeProjectId: newProj.id,
          }
        : prev
    );
    return newProj;
  };

  const handleGenerateIdeasBatch = async (
    count: number,
    category: IdeaItem['category'],
    overrides?: Partial<CreateReelFormValues>
  ) => {
    try {
      const res = await studioApi.generateIdeas({
        count,
        category,
        topic: overrides?.topic,
        objective: overrides?.objective,
        audience: overrides?.targetAudience,
        language: overrides?.language,
        style: overrides?.style,
        tone: overrides?.tone,
      });
      const mapped: IdeaItem[] = res.ideas.map((i, idx) => ({
        ...i,
        id: `idea-${Date.now()}-${idx}`,
        createdAt: res.generatedAt,
        saved: false,
        isDemoSample: false,
      }));
      setDb((prev) => (prev ? { ...prev, ideas: [...mapped, ...prev.ideas] } : prev));
      notify(`Generated ${mapped.length} fresh ideas in AI Idea Lab!`);
      if (overrides) navigate('idea-lab');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not generate ideas.', 'error');
    }
  };

  const handleGenerateScriptFromForm = async (values: CreateReelFormValues) => {
    try {
      const { script } = await studioApi.generateScript({
        projectName: values.name,
        topic: values.topic,
        objective: values.objective,
        targetAudience: values.targetAudience,
        language: values.language,
        duration: values.duration,
        style: values.style,
        tone: values.tone,
        characterStyle: values.characterStyle,
      });
      handleCreateDraft(values, script);
      notify('Script generated! Review and approve it before building the storyboard.');
      navigate('storyboard');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Script generation failed.', 'error');
    }
  };

  const handleLoadTemplate = (template: HybridTemplate) => {
    const values: CreateReelFormValues = {
      name: template.name,
      topic: template.topic,
      objective: 'Educational',
      targetAudience: db?.settings.targetAudienceDefault || 'Indian founders, creators, and tech audience',
      language: template.language,
      duration: template.duration,
      customDuration: '',
      aspectRatio: template.aspectRatio,
      style: template.style,
      tone: template.tone,
      characterStyle: 'Orange Chuskify Cartoon Mascot + Animated UI',
    };
    const created = handleCreateDraft(values, template.script);
    if (!created) return;
    const hydratedScenes: SceneItem[] = template.scenes.map((s, idx) => ({
      ...s,
      id: `sc-${Date.now()}-${idx}`,
    }));
    setDb((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        projects: prev.projects.map((p) =>
          p.id === created.id
            ? {
                ...p,
                scriptApproved: true,
                scenes: hydratedScenes,
                status: 'approved',
                updatedAt: new Date().toISOString(),
              }
            : p
        ),
      };
    });
    notify(`Loaded "${template.name}" with live mascot animation & voiceover ready!`);
    navigate('editor');
  };

  const handleBuildManualStory = (values: CreateReelFormValues) => {
    const parsed = parseManualStoryExact(values.topic, {
      fallbackTitle: values.name,
      aspectRatio: values.aspectRatio,
      language: values.language,
    });
    const draftValues: CreateReelFormValues = {
      ...values,
      name: parsed.title,
      duration: parsed.totalDuration,
      aspectRatio: parsed.aspectRatio,
      language: parsed.language,
      style: 'Chuskify Hybrid Infographic',
    };
    const created = handleCreateDraft(draftValues, parsed.script);
    if (!created) return;
    setDb((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        projects: prev.projects.map((p) =>
          p.id === created.id
            ? {
                ...p,
                scriptApproved: true,
                scenes: parsed.scenes,
                status: 'approved',
                duration: parsed.totalDuration,
                updatedAt: new Date().toISOString(),
              }
            : p
        ),
      };
    });
    setSelectedSceneId(parsed.scenes[0]?.id ?? null);
    notify(
      `Built exact ${parsed.scenes.length}-scene 2D video (${parsed.totalDuration}s) with zero AI rewriting! Press Play for synced voice & captions.`
    );
    navigate('editor');
  };

  const handleAutoBuildVideo = async (values: CreateReelFormValues) => {
    try {
      const { script } = await studioApi.generateScript({
        projectName: values.name,
        topic: values.topic,
        objective: values.objective,
        targetAudience: values.targetAudience,
        language: values.language,
        duration: values.duration,
        style: values.style,
        tone: values.tone,
        characterStyle: values.characterStyle,
      });
      const created = handleCreateDraft(values, script);
      if (!created || !db) return;
      const readyProj: ReelProject = { ...created, scriptApproved: true };
      const { scenes } = await studioApi.generateStoryboard(readyProj);
      const hydrated: SceneItem[] = scenes.map((s, idx) => {
        const char = db.characters.find(
          (c) => c.id === s.characterId || c.name === s.characterName
        );
        const sfxEntry = SFX_LIBRARY[idx % SFX_LIBRARY.length];
        const transitions: SceneItem['transition'][] = ['zoom', 'slide', 'fade', 'glitch', 'cut'];
        return {
          ...s,
          id: `sc-${Date.now()}-${idx}`,
          approvalStatus: 'approved',
          isPreviewGenerated: true,
          backgroundPreset: s.backgroundPreset || BG_CYCLE[idx % BG_CYCLE.length],
          infographicWidget: s.infographicWidget || WIDGET_CYCLE[idx % WIDGET_CYCLE.length],
          mascotEnabled: values.style === 'Chuskify Hybrid Infographic' ? true : s.mascotEnabled,
          mascotSide: s.mascotSide || (idx % 2 === 0 ? 'left' : 'right'),
          sfxId: s.sfxId || sfxEntry?.id || 'pop',
          transition: s.transition || transitions[idx % transitions.length],
          previewImageUrl: char?.referenceImageUrl || created.thumbnailUrl,
        };
      });
      setDb((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          projects: prev.projects.map((p) =>
            p.id === created.id
              ? {
                  ...p,
                  scriptApproved: true,
                  scenes: hydrated,
                  status: 'approved',
                  updatedAt: new Date().toISOString(),
                }
              : p
          ),
        };
      });
      notify(`Auto-built "${values.name}" (${hydrated.length} scenes, ${values.duration}s)! Press Play for live voiceover.`);
      navigate('editor');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Auto-build failed.', 'error');
    }
  };

  const handleLaunchPromptToVideo = async (
    proposal: NonNullable<BrainMessage['videoProposal']>
  ) => {
    try {
      const { blueprint, duration } = await studioApi.generatePromptToVideo({
        prompt: proposal.prompt,
        language: proposal.language,
        duration: proposal.duration,
        aspectRatio: proposal.aspectRatio,
        style: proposal.style,
        visualCategory: '2d_animation',
        audience: proposal.audience,
      });

      const values: CreateReelFormValues = {
        name: blueprint.title,
        topic: proposal.prompt,
        objective: blueprint.genre.toLowerCase().includes('educat') ? 'Educational' : 'Storytelling',
        targetAudience: proposal.audience,
        language: proposal.language,
        duration,
        customDuration: '',
        aspectRatio: proposal.aspectRatio,
        style: blueprint.style,
        tone: (['Funny', 'Emotional', 'Professional', 'Energetic', 'Educational', 'Dramatic'].includes(
          blueprint.tone
        )
          ? blueprint.tone
          : 'Emotional') as CreateReelFormValues['tone'],
        characterStyle: `${blueprint.style} Consistent Characters`,
      };

      const created = handleCreateDraft(values, blueprint.script);
      if (!created) return;

      const now = new Date().toISOString();
      const newChars: CharacterProfile[] = blueprint.suggestedCharacters.map((c, idx) => ({
        id: `char-p2v-${Date.now()}-${idx}`,
        name: c.name,
        role: c.role,
        appearanceDescription: c.appearanceDescription,
        clothing: c.clothing,
        colors: c.colors,
        facialFeatures: c.facialFeatures,
        artStyle: blueprint.style,
        expressions: ['Happy', 'Sad', 'Suspense', 'Confident'],
        poses: ['Talking', 'Walking', 'Reacting', 'Explaining'],
        accentColor: c.accentColor || '#D4AF37',
        createdAt: now,
      }));

      setDb((prev) => {
        if (!prev) return prev;
        const existingNames = new Set(prev.characters.map((c) => c.name.toLowerCase()));
        const uniqueChars = newChars.filter((c) => !existingNames.has(c.name.toLowerCase()));
        return {
          ...prev,
          characters: [...uniqueChars, ...prev.characters],
          projects: prev.projects.map((p) =>
            p.id === created.id
              ? {
                  ...p,
                  scriptApproved: true,
                  scenes: blueprint.scenes,
                  status: 'approved',
                  duration: blueprint.scenes.reduce((sum, s) => sum + s.duration, 0) || duration,
                  audio: { ...p.audio, autoEmotionModulation: true },
                  updatedAt: now,
                }
              : p
          ),
        };
      });

      const passCount = blueprint.qualityChecks.filter((q) => q.status === 'pass').length;
      notify(
        `Produced "${blueprint.title}" — ${blueprint.scenes.length} emotion-aware 2D scenes (${passCount}/${blueprint.qualityChecks.length} quality checks passed)!`
      );
      navigate('editor');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Prompt-to-2D-Video generation failed.', 'error');
    }
  };

  const handleGenerateScriptFromIdea = async (idea: IdeaItem) => {
    try {
      const values: CreateReelFormValues = {
        name: idea.title,
        topic: `${idea.concept} Hook: ${idea.hook}`,
        objective: idea.category === 'promotional' ? 'Product Promotion' : 'Educational',
        targetAudience: idea.targetAudience,
        language: idea.language,
        duration: idea.duration,
        customDuration: '',
        aspectRatio: db?.settings.defaultAspectRatio || '9:16',
        style: idea.style,
        tone: db?.settings.defaultTone || 'Funny',
        characterStyle: 'Chuskify 2D Vector Cartoon',
      };
      if (aiConfigured) {
        await handleGenerateScriptFromForm(values);
      } else {
        // Transparent sample script starter if GEMINI_API_KEY is missing
        handleCreateDraft(values, {
          openingHook: idea.hook,
          narration: idea.description,
          characterDialogue: `Aarav: "${idea.hook}" Maya: "Chalo isko 30 second mein tod ke samajhte hain!"`,
          sceneDescriptions: `Sample draft created from "${idea.title}". Connect GEMINI_API_KEY for full AI scriptwriting.`,
          visualInstructions: `Use ${idea.style} dark teal-purple grid, bold kinetic headings, terminal typewriter captions.`,
          soundEffects: 'Ding, swoosh, subtle click',
          musicDirection: 'Light curious lo-fi pulse',
          endingCta: 'Follow Chuskify AI Studio for more smart animated reels!',
        });
        notify('Created draft from idea (demo template — add GEMINI_API_KEY for AI writing).', 'info');
        navigate('storyboard');
      }
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not create script.', 'error');
    }
  };

  const handleRefineScript = async (
    action:
      | 'regenerate'
      | 'improve_hook'
      | 'make_funnier'
      | 'more_engaging'
      | 'shorten'
      | 'expand'
      | 'change_language',
    targetLanguage?: ProjectLanguage
  ) => {
    if (!activeProject) return;
    try {
      const { script } = await studioApi.refineScript({
        action,
        targetLanguage,
        project: activeProject,
      });
      mutateActiveProject((p) => ({
        ...p,
        versions: [addVersionSnapshot(p, `Before script ${action}`), ...p.versions.slice(0, 14)],
        script,
        language: targetLanguage || p.language,
        scriptApproved: false,
        status: 'script_review',
      }));
      notify('Script updated! Please review and re-approve before storyboard generation.');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Script refinement failed.', 'error');
    }
  };

  const handleGenerateStoryboard = async () => {
    if (!activeProject || !db) return;
    try {
      const { scenes } = await studioApi.generateStoryboard(activeProject);
      const hydrated: SceneItem[] = scenes.map((s, idx) => {
        const char = db.characters.find((c) => c.id === s.characterId || c.name === s.characterName);
        return {
          ...s,
          id: `sc-${Date.now()}-${idx}`,
          previewImageUrl: char?.referenceImageUrl || activeProject.thumbnailUrl,
        };
      });
      mutateActiveProject((p) => ({
        ...p,
        scenes: hydrated,
        status: 'storyboard_review',
      }));
      notify(`Created ${hydrated.length} storyboard scenes. Review and approve each scene!`);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Storyboard generation failed.', 'error');
    }
  };

  const handleChatSend = async (instruction: string) => {
    if (!activeProject) return;
    const userMsg = {
      id: `msg-u-${Date.now()}`,
      role: 'user' as const,
      text: instruction,
      timestamp: new Date().toISOString(),
      selectedSceneId,
    };
    mutateActiveProject(
      (p) => ({ ...p, chatHistory: [...p.chatHistory, userMsg] }),
      false
    );

    try {
      const response = await studioApi.chatDirector({
        instruction,
        project: activeProject,
        selectedSceneId,
      });
      const assistantMsg = {
        id: `msg-a-${Date.now()}`,
        role: 'assistant' as const,
        text: response.reply,
        timestamp: new Date().toISOString(),
        proposedChange: response.proposedChange
          ? {
              ...response.proposedChange,
              id: `chg-${Date.now()}`,
              status: 'pending' as const,
            }
          : undefined,
      };
      mutateActiveProject(
        (p) => ({ ...p, chatHistory: [...p.chatHistory, assistantMsg] }),
        false
      );
    } catch (err) {
      const errText = err instanceof Error ? err.message : 'Chat request failed.';
      mutateActiveProject(
        (p) => ({
          ...p,
          chatHistory: [
            ...p.chatHistory,
            {
              id: `msg-e-${Date.now()}`,
              role: 'assistant',
              text: errText,
              timestamp: new Date().toISOString(),
              isError: true,
            },
          ],
        }),
        false
      );
      notify(errText, 'error');
    }
  };

  const handleGenerateChatImage = async (
    prompt: string,
    aspectRatio: string,
    refPaths: string[]
  ) => {
    if (!activeProject) {
      notify('Pehle koi project select ya create karo.', 'error');
      return;
    }
    const cleanPrompt = prompt.trim();
    if (!cleanPrompt) return;

    mutateActiveProject(
      (p) => ({
        ...p,
        chatHistory: [
          ...p.chatHistory,
          {
            id: `msg-img-u-${Date.now()}`,
            role: 'user',
            text: `Generate Image (${aspectRatio}): ${cleanPrompt}${
              refPaths.length ? ` • Refs: ${refPaths.length}` : ''
            }`,
            timestamp: new Date().toISOString(),
            selectedSceneId,
          },
        ],
      }),
      false
    );

    try {
      const res = await studioApi.generateBrandImage({
        prompt: cleanPrompt,
        aspectRatio,
        referenceAssetPaths: refPaths,
      });
      mutateActiveProject(
        (p) => ({
          ...p,
          chatHistory: [
            ...p.chatHistory,
            {
              id: `msg-img-a-${Date.now()}`,
              role: 'assistant',
              text: `Generated with ${res.model}${
                res.referencesUsed.length
                  ? ` using ${res.referencesUsed.length} Chuskify reference asset(s)`
                  : ''
              }. Click "Use on Scene" or "New Scene" below.`,
              timestamp: new Date().toISOString(),
              generatedImageUrl: res.imageUrl,
              generatedImagePrompt: res.prompt,
            },
          ],
        }),
        false
      );
      notify('AI image generated! Click "Use on Scene" or download PNG.');
    } catch (err) {
      const raw = err instanceof Error ? err.message : 'Image generation failed.';
      const needsKeyHint = /403|429|quota|billing|key|permission/i.test(raw)
        ? ' Tip: gemini-3.1-flash-lite-image requires a billing-enabled GEMINI_API_KEY in Settings > Secrets.'
        : '';
      const errText = `${raw}${needsKeyHint}`;
      mutateActiveProject(
        (p) => ({
          ...p,
          chatHistory: [
            ...p.chatHistory,
            {
              id: `msg-img-e-${Date.now()}`,
              role: 'assistant',
              text: errText,
              timestamp: new Date().toISOString(),
              isError: true,
            },
          ],
        }),
        false
      );
      notify(errText, 'error');
    }
  };

  const handleApplyImageToScene = (
    imageUrl: string,
    prompt: string,
    mode: 'replace' | 'new'
  ) => {
    if (!activeProject || !db) return;
    if (mode === 'replace' && activeProject.scenes.length > 0) {
      const targetId = selectedSceneId || activeProject.scenes[0]?.id;
      mutateActiveProject((p) => ({
        ...p,
        scenes: p.scenes.map((sc) =>
          sc.id === targetId
            ? { ...sc, customImageUrl: imageUrl, previewImageUrl: imageUrl, visualPrompt: prompt || sc.visualPrompt }
            : sc
        ),
      }));
      notify('Applied generated image to selected scene!');
      navigate('editor');
      return;
    }

    const newSc: SceneItem = {
      id: `sc-img-${Date.now()}`,
      order: activeProject.scenes.length + 1,
      title: (prompt || 'AI Generated Scene').slice(0, 36),
      duration: 6,
      dialogue: prompt || 'Chuskify AI visual scene',
      voiceover: prompt || 'Chuskify AI visual scene',
      characterId: db.characters[0]?.id || null,
      characterName: db.characters[0]?.name || 'Chuskify Boy',
      backgroundPreset: BG_CYCLE[activeProject.scenes.length % BG_CYCLE.length],
      backgroundLabel: 'AI Generated Artwork',
      cameraMovement: 'Slow zoom in',
      animationInstructions: 'Display generated Chuskify artwork with subtle zoom',
      soundEffects: 'Whoosh chime',
      sfxId: 'whoosh',
      visualPrompt: prompt,
      previewImageUrl: imageUrl,
      customImageUrl: imageUrl,
      transition: 'zoom',
      captionOverlay: (prompt || 'CHUSKIFY AI').toUpperCase().slice(0, 30),
      approvalStatus: 'approved',
      trimStart: 0,
      trimEnd: 6,
      isPreviewGenerated: true,
      mascotEnabled: false,
      mascotSide: activeProject.scenes.length % 2 === 0 ? 'left' : 'right',
    };
    mutateActiveProject((p) => ({
      ...p,
      scenes: [...p.scenes, newSc],
      duration: p.scenes.reduce((sum, s) => sum + s.duration, 0) + newSc.duration,
      status: 'approved',
    }));
    setSelectedSceneId(newSc.id);
    notify('Added new scene with generated AI image!');
    navigate('editor');
  };

  const handleApplyProposedChange = (messageId: string, change: ProposedChange) => {
    if (!activeProject || !db) return;
    mutateActiveProject((proj) => {
      const snapshot = addVersionSnapshot(proj, `Before AI Chat: ${change.summary}`);
      let next: ReelProject = {
        ...proj,
        versions: [snapshot, ...proj.versions.slice(0, 14)],
        chatHistory: proj.chatHistory.map((m) =>
          m.id === messageId && m.proposedChange
            ? { ...m, proposedChange: { ...m.proposedChange, status: 'applied' } }
            : m
        ),
      };

      const p = change.payload;
      if (change.target === 'script') {
        next.script = { ...next.script, ...(p as Partial<ScriptSection>) };
        next.scriptApproved = false;
      } else if (change.target === 'scene') {
        const targetId =
          change.sceneId ||
          (change.sceneNumber ? next.scenes[change.sceneNumber - 1]?.id : selectedSceneId) ||
          next.scenes[0]?.id;
        next.scenes = next.scenes.map((sc) => {
          if (sc.id !== targetId) return sc;
          const charName = typeof p.characterName === 'string' ? p.characterName : sc.characterName;
          const charObj = db.characters.find((c) => c.name.toLowerCase() === charName.toLowerCase());
          return {
            ...sc,
            title: typeof p.title === 'string' ? p.title : sc.title,
            dialogue: typeof p.dialogue === 'string' ? p.dialogue : sc.dialogue,
            voiceover: typeof p.voiceover === 'string' ? p.voiceover : sc.voiceover,
            backgroundPreset: (typeof p.backgroundPreset === 'string'
              ? p.backgroundPreset
              : sc.backgroundPreset) as BackgroundPreset,
            backgroundLabel:
              typeof p.backgroundLabel === 'string' ? p.backgroundLabel : sc.backgroundLabel,
            animationInstructions:
              typeof p.animationInstructions === 'string'
                ? p.animationInstructions
                : sc.animationInstructions,
            visualPrompt: typeof p.visualPrompt === 'string' ? p.visualPrompt : sc.visualPrompt,
            captionOverlay:
              typeof p.captionOverlay === 'string' ? p.captionOverlay : sc.captionOverlay,
            characterName: charName,
            characterId: charObj?.id ?? sc.characterId,
            previewImageUrl: charObj?.referenceImageUrl ?? sc.previewImageUrl,
            soundEffects: typeof p.soundEffects === 'string' ? p.soundEffects : sc.soundEffects,
            duration: typeof p.duration === 'number' ? p.duration : sc.duration,
            approvalStatus: 'pending',
          };
        });
      } else if (change.target === 'add_scene') {
        const matchedChar = db.characters.find((c) =>
          String(p.characterName || '').toLowerCase().includes(c.name.toLowerCase().split(' ')[0])
        );
        const newSc: SceneItem = {
          id: `sc-${Date.now()}`,
          order: next.scenes.length + 1,
          title: String(p.title || 'New AI Scene'),
          duration: Math.max(3, Number(p.duration) || 5),
          dialogue: String(p.dialogue || ''),
          voiceover: String(p.voiceover || p.dialogue || ''),
          characterId: matchedChar?.id || db.characters[0]?.id || null,
          characterName: String(p.characterName || matchedChar?.name || 'Inspector Sharma'),
          backgroundPreset: (String(p.backgroundPreset || 'chai-stall') as BackgroundPreset),
          backgroundLabel: String(p.backgroundLabel || 'Evening City Chai Grid'),
          cameraMovement: String(p.cameraMovement || 'Zoom in'),
          animationInstructions: String(p.animationInstructions || 'Expressive pop-in with terminal caption'),
          soundEffects: String(p.soundEffects || 'Comic chime'),
          visualPrompt: String(p.visualPrompt || p.title || ''),
          previewImageUrl:
            matchedChar?.referenceImageUrl ||
            (String(p.title || '').toLowerCase().includes('police')
              ? '/src/assets/images/chuskify_scene_police_1798571260088.jpg'
              : '/src/assets/images/chuskify_scene_hook_1798571259548.jpg'),
          transition: 'slide',
          captionOverlay: String(p.captionOverlay || p.title || 'PLOT TWIST'),
          approvalStatus: 'pending',
          trimStart: 0,
          trimEnd: Math.max(3, Number(p.duration) || 5),
          isPreviewGenerated: true,
        };
        next.scenes = [...next.scenes, newSc];
      } else if (change.target === 'remove_scene') {
        const targetId =
          change.sceneId ||
          (change.sceneNumber ? next.scenes[change.sceneNumber - 1]?.id : selectedSceneId);
        if (targetId) {
          next.scenes = next.scenes
            .filter((s) => s.id !== targetId)
            .map((s, i) => ({ ...s, order: i + 1 }));
        }
      } else if (change.target === 'voice') {
        const gender = p.gender === 'Female' ? 'Female' : p.gender === 'Male' ? 'Male' : next.audio.gender;
        const lang = (p.language as ProjectLanguage) || next.audio.language;
        const match =
          voices.find((v) => v.gender === gender && v.language === lang) ||
          voices.find((v) => v.gender === gender) ||
          voices[0];
        if (match) {
          next.audio = {
            ...next.audio,
            voiceId: match.id,
            voiceName: match.name,
            gender: match.gender,
            language: match.language,
            speed: match.defaultSpeed,
            pitch: match.defaultPitch,
            emotion: match.emotion,
          };
        }
      } else if (change.target === 'duration') {
        const targetDur = Math.max(10, Math.min(180, Number(p.duration) || 30));
        next.duration = targetDur;
        if (next.scenes.length > 0) {
          const per = Math.max(3, Math.round(targetDur / next.scenes.length));
          next.scenes = next.scenes.map((s) => ({ ...s, duration: per, trimEnd: per }));
        }
      } else if (change.target === 'ending_logo') {
        if (next.scenes.length > 0) {
          const lastIdx = next.scenes.length - 1;
          next.scenes = next.scenes.map((s, idx) =>
            idx === lastIdx ? { ...s, hasCustomLogo: true, approvalStatus: 'pending' } : s
          );
        }
      } else if (change.target === 'build_storyboard') {
        const rawScenes = Array.isArray(p.scenes) ? p.scenes : [];
        if (rawScenes.length > 0) {
          const hydrated: SceneItem[] = rawScenes.map((raw, idx) => {
            const item = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
            const dur = Math.max(4, Math.min(30, Number(item.duration) || 6));
            const charName = String(item.characterName || db.characters[0]?.name || 'Chuskify Boy');
            const charObj = db.characters.find((c) =>
              c.name.toLowerCase().includes(charName.toLowerCase().split(' ')[0] || '')
            );
            const rawBg = typeof item.backgroundPreset === 'string' ? item.backgroundPreset : '';
            const bgPreset = (rawBg || BG_CYCLE[idx % BG_CYCLE.length]) as BackgroundPreset;
            const rawWidget = typeof item.infographicWidget === 'string' ? item.infographicWidget : '';
            const widget = (rawWidget || WIDGET_CYCLE[idx % WIDGET_CYCLE.length]) as InfographicWidget;
            const itemsList = Array.isArray(item.infographicItems)
              ? item.infographicItems.map((x) => String(x)).filter(Boolean).slice(0, 6)
              : undefined;
            const title = String(item.title || `Scene ${idx + 1}`);
            const voiceover = String(item.voiceover || item.dialogue || title);
            const sfxEntry = SFX_LIBRARY[idx % SFX_LIBRARY.length];
            return {
              id: `sc-${Date.now()}-${idx}`,
              order: idx + 1,
              title,
              duration: dur,
              dialogue: String(item.dialogue || voiceover),
              voiceover,
              characterId: charObj?.id || db.characters[0]?.id || null,
              characterName: charName,
              backgroundPreset: bgPreset,
              backgroundLabel: String(item.backgroundLabel || title),
              cameraMovement: String(item.cameraMovement || 'Zoom in'),
              animationInstructions: String(
                item.animationInstructions || `Unique ${widget} 2D cartoon animation with mascot`
              ),
              soundEffects: String(item.soundEffects || sfxEntry?.label || 'Pop swoosh chime'),
              sfxId: sfxEntry?.id || 'pop',
              visualPrompt: String(item.visualPrompt || `${title} — ${widget} animated 2D scene`),
              previewImageUrl: charObj?.referenceImageUrl || next.thumbnailUrl,
              transition: (['fade', 'slide', 'zoom', 'glitch', 'cut'][idx % 5] || 'slide') as SceneItem['transition'],
              captionOverlay: String(item.captionOverlay || title.toUpperCase().slice(0, 32)),
              approvalStatus: 'approved',
              trimStart: 0,
              trimEnd: dur,
              isPreviewGenerated: true,
              infographicWidget: widget,
              infographicItems: itemsList,
              mascotEnabled: item.mascotEnabled !== false,
              mascotSide: idx % 2 === 0 ? 'left' : 'right',
            };
          });
          next.scenes = hydrated;
          next.scriptApproved = true;
          next.status = 'approved';
          next.duration = hydrated.reduce((sum, s) => sum + s.duration, 0);
        }
      }

      return next;
    });
    if (change.target === 'generate_image') {
      const p = change.payload || {};
      const imgPrompt = String(p.prompt || change.summary || 'Chuskify brand poster with mascot');
      const imgRatio = String(p.aspectRatio || activeProject.aspectRatio || '9:16');
      const imgRefs = Array.isArray(p.referenceAssetPaths)
        ? p.referenceAssetPaths.map((x) => String(x)).filter(Boolean).slice(0, 3)
        : [];
      void handleGenerateChatImage(imgPrompt, imgRatio, imgRefs);
    } else if (change.target === 'build_storyboard') {
      const count = Array.isArray(change.payload?.scenes) ? change.payload.scenes.length : 0;
      notify(
        count > 0
          ? `Built ${count} unique 2D cartoon scenes! Click "Preview Video" in chat to watch with voiceover.`
          : `Applied: ${change.summary}`
      );
    } else {
      notify(`Applied: ${change.summary}`);
    }
  };

  const handleCancelProposedChange = (messageId: string) => {
    mutateActiveProject(
      (p) => ({
        ...p,
        chatHistory: p.chatHistory.map((m) =>
          m.id === messageId && m.proposedChange
            ? { ...m, proposedChange: { ...m.proposedChange, status: 'cancelled' } }
            : m
        ),
      }),
      false
    );
    notify('Change cancelled — project untouched.', 'info');
  };

  const handleStartProduction = async () => {
    if (!activeProject) return;
    try {
      await studioApi.syncState(db!);
      const { job } = await studioApi.startRenderJob(activeProject.id);
      setDb((prev) =>
        prev
          ? {
              ...prev,
              jobs: [job, ...prev.jobs.filter((j) => j.id !== job.id)],
              projects: prev.projects.map((p) =>
                p.id === activeProject.id ? { ...p, status: 'rendering' } : p
              ),
            }
          : prev
      );
      notify('Production pipeline started!');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not start production.', 'error');
    }
  };

  const handleJobAction = async (jobId: string, action: 'pause' | 'resume' | 'cancel' | 'retry') => {
    try {
      const { job } = await studioApi.jobAction(jobId, action);
      setDb((prev) =>
        prev ? { ...prev, jobs: prev.jobs.map((j) => (j.id === job.id ? job : j)) } : prev
      );
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Job action failed.', 'error');
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#080B14] text-[#F1F5F9]">
        <div className="flex items-center gap-3 rounded-2xl border border-[#1F2A3E] bg-[#111827] px-6 py-4 text-sm font-medium text-[#00D4FF] shadow-[0_4px_20px_rgba(0,0,0,0.42)]">
          <Loader2 className="h-5 w-5 animate-spin" />
          Loading Chuskify AI Studio...
        </div>
      </div>
    );
  }

  if (loadError || !db) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#080B14] p-6 text-center">
        <div className="max-w-md rounded-2xl border border-[#1F2A3E] bg-[#111827] p-8 shadow-[0_4px_20px_rgba(0,0,0,0.42)]">
          <h1 className="text-xl font-bold text-[#F1F5F9]">Chuskify AI Studio</h1>
          <p className="mt-2 text-sm text-[#FB7185]">{loadError || 'Failed to load workspace.'}</p>
          <button
            type="button"
            onClick={refreshAll}
            className="btn-primary mt-5 inline-flex items-center justify-center px-5 py-2.5 text-sm"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  const currentNavLabel = NAV_ITEMS.find((n) => n.id === page)?.label || 'Studio';

  return (
    <div className="flex h-screen overflow-hidden bg-[#080B14] text-[#F1F5F9]">
      {/* Desktop Sidebar (250px fixed) */}
      <aside className="hidden w-[250px] shrink-0 flex-col border-r border-[#1F2A3E] bg-[#111827] lg:flex">
        <div className="flex h-[72px] items-center gap-2.5 border-b border-[#1F2A3E] px-5">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-gradient-to-br from-[#00D4FF] to-[#A855F7] text-white shadow-[0_6px_16px_-6px_rgba(0,212,255,0.28)]">
            <Sparkles className="h-4.5 w-4.5" />
          </span>
          <span className="brand-gradient-text font-display text-[15px] font-bold tracking-tight whitespace-nowrap">
            Chuskify Studio
          </span>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4" aria-label="Main navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = page === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => navigate(item.id)}
                className={`flex h-11 w-full items-center gap-3 whitespace-nowrap rounded-[10px] px-3.5 text-left text-[13.5px] font-medium transition-all duration-200 ${
                  active
                    ? 'bg-[#00D4FF]/12 text-[#00D4FF]'
                    : 'text-[#94A3B8] hover:bg-[#00D4FF]/10 hover:text-[#F1F5F9]'
                }`}
              >
                <Icon
                  className={`h-[18px] w-[18px] shrink-0 ${
                    active ? 'text-[#00D4FF]' : 'text-[#64748B]'
                  }`}
                />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="border-t border-[#1F2A3E] p-4">
          <div className="rounded-xl bg-[#080B14] px-3.5 py-2.5 text-xs">
            <p className="truncate font-semibold text-[#F1F5F9]">
              {activeProject?.name || 'No active project'}
            </p>
            <p className="mt-0.5 text-[#94A3B8]">
              {aiConfigured ? 'Gemini connected' : 'Local studio mode'}
            </p>
          </div>
        </div>
      </aside>

      {/* Mobile Sidebar Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/65 backdrop-blur-[2px]"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-10 flex w-[264px] flex-col border-r border-[#1F2A3E] bg-[#111827] shadow-2xl">
            <div className="flex h-[68px] items-center justify-between border-b border-[#1F2A3E] px-4">
              <div className="flex items-center gap-2">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-[#00D4FF] to-[#A855F7] text-white">
                  <Sparkles className="h-4 w-4" />
                </span>
                <span className="brand-gradient-text font-display text-sm font-bold">
                  Chuskify Studio
                </span>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close navigation"
                className="rounded-lg p-1.5 text-[#94A3B8] hover:bg-[#00D4FF]/12 hover:text-[#F1F5F9]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-3">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = page === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => navigate(item.id)}
                    className={`flex h-11 w-full items-center gap-3 rounded-[10px] px-3.5 text-left text-sm font-medium transition-colors ${
                      active
                        ? 'bg-[#00D4FF]/12 text-[#00D4FF]'
                        : 'text-[#94A3B8] hover:bg-[#00D4FF]/10 hover:text-[#F1F5F9]'
                    }`}
                  >
                    <Icon className={`h-4 w-4 shrink-0 ${active ? 'text-[#00D4FF]' : 'text-[#64748B]'}`} />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Clean 72px White Top Header */}
        <header className="flex h-[72px] shrink-0 items-center justify-between gap-4 border-b border-[#1F2A3E] bg-[#111827] px-4 lg:px-7">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation"
              className="rounded-[10px] p-2 text-[#94A3B8] hover:bg-[#00D4FF]/12 hover:text-[#00D4FF] lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="flex min-w-0 items-center gap-2 text-sm">
              <span className="truncate font-display text-[15px] font-semibold text-[#F1F5F9]">
                {currentNavLabel}
              </span>
              {activeProject && (
                <>
                  <span className="hidden text-[#475569] sm:inline">/</span>
                  <select
                    aria-label="Switch active project"
                    value={activeProject.id}
                    onChange={(e) =>
                      setDb((prev) =>
                        prev ? { ...prev, activeProjectId: e.target.value } : prev
                      )
                    }
                    className="hidden max-w-[220px] truncate rounded-[10px] border border-transparent bg-transparent py-1.5 pl-1 pr-2 text-[13.5px] font-medium text-[#94A3B8] hover:border-[#1F2A3E] hover:bg-[#080B14] hover:text-[#F1F5F9] focus:border-[#00D4FF] focus:bg-[#111827] sm:block"
                  >
                    {db.projects.map((p) => (
                      <option key={p.id} value={p.id} className="bg-[#111827] text-[#F1F5F9]">
                        {p.name}
                      </option>
                    ))}
                  </select>
                </>
              )}
            </div>
          </div>

          {/* Center Quick Search Trigger */}
          <button
            type="button"
            onClick={() => setCmdOpen(true)}
            className="hidden h-10 w-full max-w-xs items-center justify-between gap-2 rounded-[10px] border border-[#1F2A3E] bg-[#080B14] px-3.5 text-xs text-[#64748B] transition-colors hover:border-[#A855F7]/55 hover:bg-[#00D4FF]/10 md:flex"
          >
            <span className="inline-flex items-center gap-2 truncate">
              <Search className="h-3.5 w-3.5 text-[#00D4FF]" />
              Search pages, tools, templates...
            </span>
            <kbd className="shrink-0 font-mono text-[10px] text-[#94A3B8]">⌘K</kbd>
          </button>

          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() => navigate('guide')}
              title="How to use Chuskify AI Studio"
              aria-label="Open Help Guide"
              className="hidden h-10 w-10 items-center justify-center rounded-[10px] border border-[#1F2A3E] bg-[#111827] text-[#94A3B8] hover:border-[#A855F7]/55 hover:bg-[#00D4FF]/12 hover:text-[#00D4FF] sm:inline-flex"
            >
              <HelpCircle className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setChatOpen(!chatOpen)}
              className={`inline-flex h-10 items-center gap-2 whitespace-nowrap shrink-0 rounded-[10px] border px-4 text-xs font-semibold transition-all ${
                chatOpen
                  ? 'border-transparent bg-gradient-to-r from-[#00D4FF] to-[#A855F7] text-white shadow-[0_6px_18px_-6px_rgba(0,212,255,0.28)]'
                  : 'border-[#1F2A3E] bg-[#00D4FF]/12 text-[#00D4FF] hover:border-[#A855F7]/55 hover:bg-[#1E2B44]'
              }`}
            >
              <MessageSquare className="h-3.5 w-3.5" />
              AI Assistant
            </button>
          </div>
        </header>

        {/* Scrollable Workspace + Optional Docked AI Chat */}
        <div className="flex min-h-0 flex-1 overflow-hidden">
          <main
            key={page}
            className="page-enter min-w-0 flex-1 overflow-y-auto px-4 py-6 lg:px-8 lg:py-7"
          >
            {page === 'dashboard' && (
              <DashboardPage
                projects={db.projects}
                ideas={db.ideas}
                exportsList={db.exports}
                jobs={db.jobs}
                onNavigate={navigate}
                onOpenProject={(id, target = 'storyboard') => {
                  setDb((prev) => (prev ? { ...prev, activeProjectId: id } : prev));
                  navigate(target);
                }}
                onGenerateScriptFromIdea={handleGenerateScriptFromIdea}
                onToggleSaveIdea={(id) =>
                  setDb((prev) =>
                    prev
                      ? {
                          ...prev,
                          ideas: prev.ideas.map((i) =>
                            i.id === id ? { ...i, saved: !i.saved } : i
                          ),
                        }
                      : prev
                  )
                }
                onRejectIdea={(id) =>
                  setDb((prev) =>
                    prev
                      ? {
                          ...prev,
                          ideas: prev.ideas.map((i) =>
                            i.id === id ? { ...i, rejected: true } : i
                          ),
                        }
                      : prev
                  )
                }
              />
            )}

            {page === 'brain' && (
              <UniversalBrainPage
                defaultLanguage={db.settings.defaultLanguage}
                aiConfigured={aiConfigured}
                onLaunchPromptToVideo={handleLaunchPromptToVideo}
                onOpenDesignStudio={(initialPrompt) => {
                  setDesignInitialPrompt(initialPrompt || '');
                  navigate('design');
                }}
                onNotify={notify}
              />
            )}

            {page === 'design' && (
              <DesignStudioPage
                initialPrompt={designInitialPrompt}
                onApplyImageToScene={handleApplyImageToScene}
                onNotify={notify}
              />
            )}

            {page === 'create' && (
              <CreateReelPage
                settings={db.settings}
                onGenerateIdeas={(vals) => handleGenerateIdeasBatch(6, 'daily', vals)}
                onGenerateScript={handleGenerateScriptFromForm}
                onAutoBuildVideo={handleAutoBuildVideo}
                onBuildManualStory={handleBuildManualStory}
                onLoadTemplate={handleLoadTemplate}
                onSaveDraft={(vals) => {
                  handleCreateDraft(vals);
                  notify(`Saved draft "${vals.name}".`);
                  navigate('projects');
                }}
              />
            )}

            {page === 'idea-lab' && (
              <IdeaLabPage
                ideas={db.ideas}
                aiConfigured={aiConfigured}
                onGenerateBatch={(count, category) => handleGenerateIdeasBatch(count, category)}
                onSaveAllIdeas={() => {
                  setDb((prev) =>
                    prev
                      ? {
                          ...prev,
                          ideas: prev.ideas.map((i) => (i.rejected ? i : { ...i, saved: true })),
                        }
                      : prev
                  );
                  notify('Saved all active ideas.');
                }}
                onToggleSaveIdea={(id) =>
                  setDb((prev) =>
                    prev
                      ? {
                          ...prev,
                          ideas: prev.ideas.map((i) =>
                            i.id === id ? { ...i, saved: !i.saved } : i
                          ),
                        }
                      : prev
                  )
                }
                onRejectIdea={(id) =>
                  setDb((prev) =>
                    prev
                      ? {
                          ...prev,
                          ideas: prev.ideas.map((i) =>
                            i.id === id ? { ...i, rejected: true } : i
                          ),
                        }
                      : prev
                  )
                }
                onGenerateScriptFromIdea={handleGenerateScriptFromIdea}
              />
            )}

            {page === 'projects' && (
              <ProjectsPage
                projects={db.projects}
                onCreateNew={() => navigate('create')}
                onOpenProject={(id, target = 'storyboard') => {
                  setDb((prev) => (prev ? { ...prev, activeProjectId: id } : prev));
                  navigate(target);
                }}
                onRenameProject={(id, name) => {
                  setDb((prev) =>
                    prev
                      ? {
                          ...prev,
                          projects: prev.projects.map((p) =>
                            p.id === id ? { ...p, name, updatedAt: new Date().toISOString() } : p
                          ),
                        }
                      : prev
                  );
                  notify('Project renamed.');
                }}
                onDuplicateProject={(id) => {
                  const target = db.projects.find((p) => p.id === id);
                  if (!target) return;
                  const clone: ReelProject = {
                    ...structuredClone(target),
                    id: `proj-${Date.now()}`,
                    name: `${target.name} (Copy)`,
                    status: 'draft',
                    updatedAt: new Date().toISOString(),
                    createdAt: new Date().toISOString(),
                  };
                  setDb((prev) =>
                    prev ? { ...prev, projects: [clone, ...prev.projects] } : prev
                  );
                  notify('Project duplicated.');
                }}
                onDeleteProject={(id) => {
                  setDb((prev) =>
                    prev
                      ? {
                          ...prev,
                          projects: prev.projects.filter((p) => p.id !== id),
                          activeProjectId:
                            prev.activeProjectId === id
                              ? prev.projects.find((p) => p.id !== id)?.id || null
                              : prev.activeProjectId,
                        }
                      : prev
                  );
                  notify('Project deleted.', 'info');
                }}
                onToggleArchive={(id) => {
                  setDb((prev) =>
                    prev
                      ? {
                          ...prev,
                          projects: prev.projects.map((p) =>
                            p.id === id
                              ? {
                                  ...p,
                                  status: p.status === 'archived' ? 'draft' : 'archived',
                                  updatedAt: new Date().toISOString(),
                                }
                              : p
                          ),
                        }
                      : prev
                  );
                }}
                onRestoreVersion={(projectId, version) => {
                  setDb((prev) =>
                    prev
                      ? {
                          ...prev,
                          projects: prev.projects.map((p) =>
                            p.id === projectId
                              ? {
                                  ...p,
                                  script: structuredClone(version.script),
                                  scenes: version.scenes.length
                                    ? structuredClone(version.scenes)
                                    : p.scenes,
                                  scriptApproved: version.scriptApproved,
                                  updatedAt: new Date().toISOString(),
                                }
                              : p
                          ),
                        }
                      : prev
                  );
                  notify(`Restored snapshot "${version.label}".`);
                }}
              />
            )}

            {page === 'storyboard' && (
              <StoryboardWorkspacePage
                project={activeProject}
                characters={db.characters}
                activeJob={activeJob}
                strictApprovalGate={db.settings.strictApprovalGate}
                selectedSceneId={selectedSceneId}
                onSelectScene={setSelectedSceneId}
                onUpdateScript={(script) =>
                  mutateActiveProject((p) => ({
                    ...p,
                    script,
                    scriptApproved: false,
                    status: 'script_review',
                  }))
                }
                onRefineScript={handleRefineScript}
                onApproveScript={() => {
                  mutateActiveProject((p) => ({
                    ...p,
                    versions: [addVersionSnapshot(p, 'Approved script snapshot'), ...p.versions.slice(0, 14)],
                    scriptApproved: true,
                    status: p.scenes.length > 0 ? 'storyboard_review' : 'approved',
                  }));
                  notify('Script approved! You can now build or review the storyboard.');
                }}
                onGenerateStoryboard={handleGenerateStoryboard}
                onUpdateScenes={(scenes) =>
                  mutateActiveProject((p) => ({
                    ...p,
                    scenes,
                    status:
                      scenes.length > 0 && scenes.every((s) => s.approvalStatus === 'approved') && p.scriptApproved
                        ? 'approved'
                        : 'storyboard_review',
                  }))
                }
                onStartProduction={handleStartProduction}
                onJobAction={handleJobAction}
                onOpenEditor={() => navigate('editor')}
                onOpenExports={() => navigate('exports')}
                onNotify={notify}
              />
            )}

            {page === 'characters' && (
              <CharacterLibraryPage
                characters={db.characters}
                onSaveCharacter={(char) => {
                  setDb((prev) => {
                    if (!prev) return prev;
                    const exists = prev.characters.some((c) => c.id === char.id);
                    return {
                      ...prev,
                      characters: exists
                        ? prev.characters.map((c) => (c.id === char.id ? char : c))
                        : [char, ...prev.characters],
                    };
                  });
                  notify(`Saved character "${char.name}".`);
                }}
                onDeleteCharacter={(id) => {
                  setDb((prev) =>
                    prev ? { ...prev, characters: prev.characters.filter((c) => c.id !== id) } : prev
                  );
                  notify('Character removed.', 'info');
                }}
                onGenerateConcept={async (prompt, style) => {
                  const res = await studioApi.generateCharacterConcept(prompt, style);
                  notify('Generated consistent character sheet with AI!');
                  return res.character;
                }}
              />
            )}

            {page === 'voices' && (
              <VoiceLibraryPage
                voices={voices}
                musicTracks={musicTracks}
                project={activeProject}
                onUpdateAudio={(audio) => mutateActiveProject((p) => ({ ...p, audio }))}
                onNotify={notify}
              />
            )}

            {page === 'editor' && (
              <VideoEditorPage
                project={activeProject}
                characters={db.characters}
                canUndo={undoStack.length > 0}
                canRedo={redoStack.length > 0}
                onUndo={handleUndo}
                onRedo={handleRedo}
                onUpdateProject={(patch) => mutateActiveProject((p) => ({ ...p, ...patch }))}
                onOpenChat={() => setChatOpen(true)}
                onExportCompleted={(fileName, format, duration) => {
                  if (!activeProject) return;
                  const asset = {
                    id: `exp-${Date.now()}`,
                    projectId: activeProject.id,
                    projectName: activeProject.name,
                    resolution: (activeProject.aspectRatio === '16:9'
                      ? '1920x1080'
                      : activeProject.aspectRatio === '1:1'
                      ? '1080x1080'
                      : '1080x1920') as '1080x1920' | '1920x1080' | '1080x1080',
                    aspectRatio: activeProject.aspectRatio,
                    format,
                    duration,
                    fileName,
                    createdAt: new Date().toISOString(),
                    thumbnailUrl: activeProject.coverAndCaption.coverImageUrl || activeProject.thumbnailUrl,
                    notes: 'Exported via Chuskify Canvas/MediaRecorder engine',
                  };
                  setDb((prev) =>
                    prev
                      ? {
                          ...prev,
                          exports: [asset, ...prev.exports],
                          projects: prev.projects.map((p) =>
                            p.id === activeProject.id ? { ...p, status: 'exported' } : p
                          ),
                        }
                      : prev
                  );
                }}
                onOpenExports={() => navigate('exports')}
                onNotify={notify}
              />
            )}

            {page === 'exports' && (
              <ExportsPage
                project={activeProject}
                exportsList={db.exports}
                onGenerateCoverAndCaption={async () => {
                  if (!activeProject) return;
                  try {
                    const { coverAndCaption } = await studioApi.generateCoverAndCaption(activeProject);
                    mutateActiveProject((p) => ({ ...p, coverAndCaption }));
                    notify('Generated fresh cover copy, caption, hashtags, and YouTube metadata!');
                  } catch (err) {
                    notify(err instanceof Error ? err.message : 'Generation failed.', 'error');
                  }
                }}
                onUpdateCoverAndCaption={(coverAndCaption: CoverAndCaption) =>
                  mutateActiveProject((p) => ({ ...p, coverAndCaption }))
                }
                onExportRecorded={(resolution, fileName, format, duration) => {
                  if (!activeProject) return;
                  const asset = {
                    id: `exp-${Date.now()}`,
                    projectId: activeProject.id,
                    projectName: activeProject.name,
                    resolution,
                    aspectRatio: activeProject.aspectRatio,
                    format,
                    duration,
                    fileName,
                    createdAt: new Date().toISOString(),
                    thumbnailUrl: activeProject.coverAndCaption.coverImageUrl || activeProject.thumbnailUrl,
                    notes: 'Browser-captured animated explainer reel',
                  };
                  setDb((prev) =>
                    prev
                      ? {
                          ...prev,
                          exports: [asset, ...prev.exports],
                          projects: prev.projects.map((p) =>
                            p.id === activeProject.id ? { ...p, status: 'exported' } : p
                          ),
                        }
                      : prev
                  );
                }}
                onNotify={notify}
              />
            )}

            {page === 'settings' && (
              <SettingsPage
                settings={db.settings}
                onSaveSettings={(settings: StudioSettings) => {
                  setDb((prev) => (prev ? { ...prev, settings } : prev));
                  notify('AI Settings saved.');
                }}
                onResetWorkspace={async () => {
                  const res = await studioApi.resetState();
                  setDb(res.db);
                  setUndoStack([]);
                  setRedoStack([]);
                  notify('Workspace reset to starter sample data.');
                }}
              />
            )}

            {page === 'connections' && (
              <ConnectionsPage
                adapters={adapters}
                onTestGemini={() => studioApi.testAiConnection()}
                onRefreshStatus={async () => {
                  await refreshAll();
                  notify('Adapter statuses refreshed.');
                }}
              />
            )}

            {page === 'series' && (
              <DailySeriesPage
                seriesList={db.series || []}
                characters={db.characters}
                onSaveSeries={(updatedSeries) => {
                  setDb((prev) => {
                    if (!prev) return prev;
                    const exists = prev.series.some((s) => s.id === updatedSeries.id);
                    return {
                      ...prev,
                      series: exists
                        ? prev.series.map((s) => (s.id === updatedSeries.id ? updatedSeries : s))
                        : [updatedSeries, ...prev.series],
                    };
                  });
                }}
                onGenerateEpisode={async (targetSeries, dayNumber, userProgressUpdate) => {
                  try {
                    const { episode } = await studioApi.generateSeriesEpisode({
                      series: targetSeries,
                      dayNumber,
                      userProgressUpdate,
                    });
                    const created = {
                      ...episode,
                      id: `ep-${Date.now()}`,
                      date: new Date().toISOString(),
                      boardSnapshot: structuredClone(targetSeries.progressBoard),
                      approvalStatus: 'review' as const,
                    };
                    setDb((prev) => {
                      if (!prev) return prev;
                      return {
                        ...prev,
                        series: prev.series.map((s) =>
                          s.id === targetSeries.id
                            ? {
                                ...s,
                                currentDay: Math.max(s.currentDay, dayNumber),
                                episodes: [...s.episodes.filter((e) => e.dayNumber !== dayNumber), created].sort(
                                  (a, b) => a.dayNumber - b.dayNumber
                                ),
                                updatedAt: new Date().toISOString(),
                              }
                            : s
                        ),
                      };
                    });
                    notify(`Generated DAY ${String(dayNumber).padStart(2, '0')} episode! Review & approve before rendering.`);
                  } catch (err) {
                    notify(err instanceof Error ? err.message : 'Episode generation failed.', 'error');
                  }
                }}
                onOpenCharacters={() => navigate('characters')}
                onOpenChat={() => setChatOpen(true)}
                onNotify={notify}
              />
            )}

            {page === 'social' && (
              <SocialHubPage
                calendar={db.socialCalendar || []}
                metrics={db.socialMetrics || []}
                analysis={db.socialAnalysis ?? null}
                autoMode={db.autoMode}
                onUpdateCalendar={(socialCalendar) =>
                  setDb((prev) => (prev ? { ...prev, socialCalendar } : prev))
                }
                onUpdateMetrics={(socialMetrics) =>
                  setDb((prev) => (prev ? { ...prev, socialMetrics } : prev))
                }
                onUpdateAnalysis={(socialAnalysis) =>
                  setDb((prev) => (prev ? { ...prev, socialAnalysis } : prev))
                }
                onUpdateAutoMode={(autoMode) =>
                  setDb((prev) => (prev ? { ...prev, autoMode } : prev))
                }
                onOpenCreateReel={(item) => {
                  handleCreateDraft({
                    name: item.title,
                    topic: `${item.title} — Hook: ${item.hook}`,
                    objective: 'Educational',
                    targetAudience: db.settings.targetAudienceDefault,
                    language: db.settings.defaultLanguage,
                    duration: 30,
                    customDuration: '',
                    aspectRatio: item.format.includes('Video') ? '16:9' : '9:16',
                    style: db.settings.defaultStyle,
                    tone: db.settings.defaultTone,
                    characterStyle: 'Chuskify 2D Vector Cartoon',
                  });
                  navigate('storyboard');
                  notify(`Opened "${item.title}" in Storyboard Studio.`);
                }}
                onNotify={notify}
              />
            )}
            {page === 'guide' && (
              <HowToUsePage
                onNavigate={navigate}
                onOpenChat={() => setChatOpen(true)}
              />
            )}
          </main>

          {/* Permanent / Toggleable AI Chat Assistant Side Rail */}
          {chatOpen && (
            <div className="fixed inset-y-0 right-0 z-40 w-[340px] max-w-[92vw] shadow-2xl xl:static xl:z-auto xl:w-[360px] xl:shadow-none">
              <AiChatPanel
                project={activeProject}
                selectedSceneId={selectedSceneId}
                aiConfigured={aiConfigured}
                canUndo={undoStack.length > 0}
                canRedo={redoStack.length > 0}
                onSend={handleChatSend}
                onGenerateImage={handleGenerateChatImage}
                onApplyImageToScene={handleApplyImageToScene}
                onApplyChange={handleApplyProposedChange}
                onCancelChange={handleCancelProposedChange}
                onOpenEditor={() => navigate('editor')}
                onOpenGuide={() => navigate('guide')}
                onUndo={handleUndo}
                onRedo={handleRedo}
                onClose={() => setChatOpen(false)}
              />
            </div>
          )}
        </div>
      </div>

      {/* Command Palette (Cmd/Ctrl + K) */}
      <CommandPalette
        open={cmdOpen}
        onClose={() => setCmdOpen(false)}
        navItems={NAV_ITEMS.map(({ id, label }) => ({ id, label }))}
        onNavigate={navigate}
        onOpenChat={() => setChatOpen(true)}
        onLoadTemplate={(templateId) => {
          const found = HYBRID_TEMPLATES.find((t) => t.id === templateId);
          if (found) handleLoadTemplate(found);
        }}
      />

      {/* Toast Notifications */}
      <div className="fixed bottom-4 left-4 z-50 flex flex-col gap-2 sm:left-auto sm:right-4">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`toast-enter max-w-sm rounded-xl border px-4 py-3 text-sm font-medium shadow-[0_12px_30px_-10px_rgba(0,0,0,0.42)] ${
              t.type === 'error'
                ? 'border-[#F43F5E]/30 bg-[#F43F5E]/12 text-[#FB7185]'
                : t.type === 'info'
                ? 'border-[#1F2A3E] bg-[#111827] text-[#F1F5F9]'
                : 'border-[#2B3A55] bg-[#00D4FF]/12 text-[#C084FC]'
            }`}
          >
            {t.message}
          </div>
        ))}
      </div>
    </div>
  );
}
