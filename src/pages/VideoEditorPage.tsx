import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Download,
  FlipHorizontal,
  Grid,
  Image as ImageIcon,
  KeyRound,
  Layers,
  Loader2,
  Mic,
  Move,
  Palette,
  Pause,
  Play,
  Redo2,
  RotateCcw,
  Save,
  SkipBack,
  SkipForward,
  Sliders,
  Sparkles,
  Type,
  Undo2,
  Upload,
  Users,
  Volume2,
  VolumeX,
  Wand2,
  X,
} from 'lucide-react';
import { EditorTimeline, type TrackState } from '../components/EditorTimeline';
import { SceneCanvasPreview } from '../components/SceneCanvasPreview';
import { CHUSKIFY_BRAND_ASSETS } from '../data/brandAssets';
import {
  ASPECT_RATIO_OPTIONS,
  BG_PALETTES,
  EFFECT_PRESETS,
  EMOTION_PROFILES,
  FRAME_STYLES,
  SFX_LIBRARY,
  TEXT_COLOR_PRESETS,
  WIDGET_CYCLE,
} from '../data/editorPresets';
import type {
  AspectRatio,
  AudioSettings,
  BackgroundPreset,
  CharacterProfile,
  InfographicWidget,
  MascotPose,
  ReelProject,
  SceneEffects,
  SceneItem,
  SceneKeyframe,
  TransitionType,
  VideoFrameStyle,
  VoiceEmotion,
} from '../types/studio';
import { getSceneSpokenText } from '../utils/manualStoryParser';
import { buildSceneVisualBreakdown } from '../utils/sceneBreakdown';
import { downloadBlobFile, recordReelToVideoBlob } from '../utils/reelRenderer';
import {
  playSfxById,
  prefetchSceneVoice,
  setAmbientMusicPlaying,
  speakSceneVoice,
  stopAllVoice,
  type VoiceEngineMode,
} from '../utils/voiceEngine';

interface VideoEditorPageProps {
  project: ReelProject | null;
  characters?: CharacterProfile[];
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  onUpdateProject: (patch: Partial<ReelProject>) => void;
  onOpenChat?: () => void;
  onExportCompleted: (fileName: string, format: 'MP4' | 'WEBM', duration: number) => void;
  onOpenExports: () => void;
  onNotify: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

type LeftTab = 'brand' | 'characters' | 'media' | 'audio' | 'bg' | 'effects' | 'transitions' | 'ai';
type InspectorTab = 'transform' | 'character' | 'audio' | 'text' | 'keyframes';

function fmtTime(sec: number): string {
  const s = Math.max(0, sec);
  const m = Math.floor(s / 60);
  const r = (s % 60).toFixed(1).padStart(4, '0');
  return `${String(m).padStart(2, '0')}:${r}`;
}

const DEFAULT_TRACKS: TrackState[] = [
  { id: 'video', label: 'V1 Scenes', color: '#14B8A6', locked: false, hidden: false, muted: false },
  { id: 'char', label: 'C1 Character', color: '#8B5CF6', locked: false, hidden: false, muted: false },
  { id: 'text', label: 'T1 Subtitles', color: '#F59E0B', locked: false, hidden: false, muted: false },
  { id: 'voice', label: 'A1 Voiceover', color: '#10B981', locked: false, hidden: false, muted: false },
  { id: 'sfx', label: 'A2 SFX', color: '#F43F5E', locked: false, hidden: false, muted: false },
  { id: 'music', label: 'A3 Music', color: '#0284C7', locked: false, hidden: false, muted: false },
];

export function VideoEditorPage({
  project,
  characters = [],
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  onUpdateProject,
  onOpenChat,
  onExportCompleted,
  onOpenExports,
  onNotify,
}: VideoEditorPageProps) {
  const [playing, setPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [selectedSceneId, setSelectedSceneId] = useState<string | null>(
    project?.scenes[0]?.id ?? null
  );
  const [leftTab, setLeftTab] = useState<LeftTab>('brand');
  const [inspectorTab, setInspectorTab] = useState<InspectorTab>('character');
  const [leftOpen, setLeftOpen] = useState(false);
  const [leftPinned, setLeftPinned] = useState(false);
  const [rightOpen, setRightOpen] = useState(false);
  const [rightPinned, setRightPinned] = useState(false);
  const leftDockRef = useRef<HTMLDivElement | null>(null);
  const rightDockRef = useRef<HTMLDivElement | null>(null);
  const [brandFilter, setBrandFilter] = useState<'all' | 'mascot' | 'logo' | 'banner' | 'offer' | 'packaging'>('all');
  const [showSubtitles, setShowSubtitles] = useState(true);
  const [showSafeGuides, setShowSafeGuides] = useState(false);
  const [frameStyle, setFrameStyle] = useState<VideoFrameStyle>('clean');
  const [exporting, setExporting] = useState(false);
  const [exportPct, setExportPct] = useState(0);
  const [voiceMuted, setVoiceMuted] = useState(false);
  // Default 'fast' = 0ms instant voiceover start! Zero waiting lag.
  const [voiceEngine, setVoiceEngine] = useState<VoiceEngineMode>('fast');
  const [lastEngineUsed, setLastEngineUsed] = useState<'gemini-tts' | 'browser-tts' | null>(null);
  const [voiceLoading, setVoiceLoading] = useState(false);
  const [tracks, setTracks] = useState<TrackState[]>(DEFAULT_TRACKS);
  const [importedMedia, setImportedMedia] = useState<Array<{ id: string; name: string; url: string }>>([]);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const spokenSceneIdRef = useRef<string | null>(null);
  const voiceSpeakingRef = useRef<boolean>(false);
  const voiceFinishedRef = useRef<boolean>(false);

  const sceneStartTimes = useMemo(() => {
    const starts: number[] = [];
    let cursor = 0;
    if (project) {
      for (const s of project.scenes) {
        starts.push(cursor);
        cursor += Math.max(1, (s.trimEnd || s.duration) - (s.trimStart || 0));
      }
    }
    return starts;
  }, [project]);

  const totalDuration = useMemo(() => {
    if (!project) return 0;
    return Math.max(
      1,
      project.scenes.reduce(
        (acc, s) => acc + Math.max(1, (s.trimEnd || s.duration) - (s.trimStart || 0)),
        0
      )
    );
  }, [project]);

  const voiceTrackMuted = voiceMuted || (tracks.find((t) => t.id === 'voice')?.muted ?? false);
  const sfxTrackMuted = tracks.find((t) => t.id === 'sfx')?.muted ?? false;
  const musicTrackMuted = voiceMuted || (tracks.find((t) => t.id === 'music')?.muted ?? false);
  const textTrackHidden = !showSubtitles || (tracks.find((t) => t.id === 'text')?.hidden ?? false);

  useEffect(() => {
    if (!project) return;
    if (!selectedSceneId || !project.scenes.some((s) => s.id === selectedSceneId)) {
      setSelectedSceneId(project.scenes[0]?.id ?? null);
    }
  }, [project, selectedSceneId]);

  useEffect(() => {
    if (!playing) {
      stopAllVoice();
      setAmbientMusicPlaying(false);
      spokenSceneIdRef.current = null;
      voiceSpeakingRef.current = false;
      voiceFinishedRef.current = false;
      setVoiceLoading(false);
      return;
    }
    if (project && !musicTrackMuted) {
      setAmbientMusicPlaying(project.audio.musicVolume > 0.02, project.audio.musicVolume);
    } else {
      setAmbientMusicPlaying(false);
    }
    const interval = window.setInterval(() => {
      setCurrentTime((prev) => {
        if (!project || project.scenes.length === 0) return prev;
        let sceneEnd = totalDuration;
        for (let i = 0; i < project.scenes.length; i++) {
          const st = sceneStartTimes[i] ?? 0;
          const dur = Math.max(
            1,
            (project.scenes[i].trimEnd || project.scenes[i].duration) - (project.scenes[i].trimStart || 0)
          );
          if (prev < st + dur || i === project.scenes.length - 1) {
            sceneEnd = st + dur;
            break;
          }
        }
        const next = prev + 0.1;
        if (!voiceTrackMuted && voiceSpeakingRef.current && !voiceFinishedRef.current && next >= sceneEnd - 0.15) {
          return Math.max(prev, sceneEnd - 0.15);
        }
        if (next >= totalDuration) {
          if (!voiceTrackMuted && voiceSpeakingRef.current && !voiceFinishedRef.current) {
            return totalDuration - 0.1;
          }
          setPlaying(false);
          stopAllVoice();
          setAmbientMusicPlaying(false);
          return 0;
        }
        return next;
      });
    }, 100);
    return () => window.clearInterval(interval);
  }, [playing, totalDuration, project, voiceTrackMuted, musicTrackMuted, sceneStartTimes]);

  useEffect(() => {
    return () => {
      stopAllVoice();
      setAmbientMusicPlaying(false);
    };
  }, []);

  // Locate active scene unconditionally (Rules of Hooks safe)
  let acc = 0;
  let activeSceneIndex = 0;
  let activeScene = project?.scenes[0] ?? null;
  let sceneProgress = 0;
  if (project && project.scenes.length > 0) {
    for (let i = 0; i < project.scenes.length; i++) {
      const s = project.scenes[i];
      const dur = Math.max(1, (s.trimEnd || s.duration) - (s.trimStart || 0));
      if (currentTime <= acc + dur || i === project.scenes.length - 1) {
        activeSceneIndex = i;
        activeScene = s;
        sceneProgress = Math.max(0, Math.min(1, (currentTime - acc) / dur));
        break;
      }
      acc += dur;
    }
  }

  useEffect(() => {
    if (!playing || !project || !activeScene) return;
    if (spokenSceneIdRef.current === activeScene.id) return;
    spokenSceneIdRef.current = activeScene.id;

    // Trigger real scene SFX when entering scene
    if (!sfxTrackMuted && project.audio.sfxEnabled) {
      playSfxById(activeScene.sfxId || 'whoosh', activeScene.sfxVolume ?? project.audio.sfxVolume);
    }

    if (voiceTrackMuted) {
      voiceSpeakingRef.current = false;
      voiceFinishedRef.current = true;
      return;
    }

    voiceSpeakingRef.current = true;
    voiceFinishedRef.current = false;

    // Prefetch next 2 scenes if using Gemini HD
    [project.scenes[activeSceneIndex + 1], project.scenes[activeSceneIndex + 2]].forEach((ns) => {
      if (ns) {
        prefetchSceneVoice({
          text: getSceneSpokenText(ns),
          voice: project.audio.voiceName,
          gender: project.audio.gender,
          language: project.audio.language,
          emotion: ns.emotion,
          mode: voiceEngine,
        });
      }
    });

    speakSceneVoice({
      text: getSceneSpokenText(activeScene),
      voice: project.audio.voiceName,
      gender: project.audio.gender,
      language: project.audio.language,
      speed: project.audio.speed,
      pitch: project.audio.pitch,
      volume: project.audio.voiceVolume,
      emotion: activeScene.emotion,
      mode: voiceEngine,
      onLoading: setVoiceLoading,
      onEngineUsed: setLastEngineUsed,
      onEnded: () => {
        voiceSpeakingRef.current = false;
        voiceFinishedRef.current = true;
      },
      onError: (msg) => onNotify(msg, 'info'),
    });
  }, [playing, activeScene?.id, activeSceneIndex, voiceTrackMuted, sfxTrackMuted, voiceEngine]);

  // Keyboard shortcuts (ignored when typing inside inputs/textareas!)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
      if (!project || project.scenes.length === 0) return;

      if (e.code === 'Space') {
        e.preventDefault();
        setPlaying((p) => !p);
      } else if (e.key.toLowerCase() === 's' && !e.metaKey && !e.ctrlKey) {
        e.preventDefault();
        handleSplitScene();
      } else if (e.key === 'Delete' || e.key === 'Backspace') {
        if (selectedSceneId && project.scenes.length > 1) {
          e.preventDefault();
          handleDeleteScene(selectedSceneId);
        }
      } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'd') {
        e.preventDefault();
        if (selectedSceneId) handleDuplicateScene(selectedSceneId);
      } else if (e.key === 'Escape') {
        setLeftOpen(false);
        setLeftPinned(false);
        setRightOpen(false);
        setRightPinned(false);
      } else if (e.key === 'ArrowLeft') {
        setCurrentTime((t) => Math.max(0, t - 0.5));
      } else if (e.key === 'ArrowRight') {
        setCurrentTime((t) => Math.min(totalDuration, t + 0.5));
      }
    };
    const onPointerDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (leftDockRef.current && !leftDockRef.current.contains(target)) {
        setLeftOpen(false);
        setLeftPinned(false);
      }
      if (rightDockRef.current && !rightDockRef.current.contains(target)) {
        setRightOpen(false);
        setRightPinned(false);
      }
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener('mousedown', onPointerDown);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('mousedown', onPointerDown);
    };
  });

  if (!project || project.scenes.length === 0 || !activeScene) {
    return (
      <div className="rounded-2xl border border-[#1F2A3E] bg-[#111827] p-10 text-center">
        <h2 className="text-lg font-semibold text-[#F1F5F9]">No storyboard scenes to edit yet</h2>
        <p className="mt-1 text-sm text-[#94A3B8]">
          Create or auto-build a reel first — or ask AI Chat to split any script into distinct 2D cartoon scenes.
        </p>
      </div>
    );
  }

  const editingScene = project.scenes.find((s) => s.id === selectedSceneId) || activeScene;

  const updateScene = (id: string, patch: Partial<SceneItem>) => {
    onUpdateProject({
      scenes: project.scenes.map((s) => (s.id === id ? { ...s, ...patch } : s)),
    });
  };

  const updateEffect = (patch: Partial<SceneEffects>) => {
    updateScene(editingScene.id, {
      effects: {
        brightness: editingScene.effects?.brightness ?? 100,
        contrast: editingScene.effects?.contrast ?? 100,
        saturation: editingScene.effects?.saturation ?? 100,
        blur: editingScene.effects?.blur ?? 0,
        vignette: editingScene.effects?.vignette ?? 0,
        grain: editingScene.effects?.grain ?? 0,
        sepia: editingScene.effects?.sepia ?? 0,
        ...patch,
      },
    });
  };

  const updateAudio = (patch: Partial<AudioSettings>) => {
    onUpdateProject({ audio: { ...project.audio, ...patch } });
  };

  const handleReorderScene = (fromIdx: number, toIdx: number) => {
    const next = [...project.scenes];
    const [moved] = next.splice(fromIdx, 1);
    next.splice(toIdx, 0, moved);
    onUpdateProject({ scenes: next.map((s, i) => ({ ...s, order: i + 1 })) });
    onNotify(`Moved scene to position ${toIdx + 1}.`);
  };

  const handleSplitScene = () => {
    const idx = project.scenes.findIndex((s) => s.id === editingScene.id);
    if (idx < 0) return;
    const dur = Math.max(2, editingScene.duration);
    const halfA = Math.max(1, Math.floor(dur / 2));
    const halfB = Math.max(1, dur - halfA);
    const copy: SceneItem = {
      ...structuredClone(editingScene),
      id: `sc-${Date.now()}`,
      title: `${editingScene.title} (Part 2)`,
      duration: halfB,
      trimStart: 0,
      trimEnd: halfB,
    };
    const next = [...project.scenes];
    next[idx] = { ...editingScene, duration: halfA, trimStart: 0, trimEnd: halfA };
    next.splice(idx + 1, 0, copy);
    onUpdateProject({ scenes: next.map((s, i) => ({ ...s, order: i + 1 })) });
    setSelectedSceneId(copy.id);
    onNotify('Split scene at midpoint!');
  };

  const handleDuplicateScene = (id: string) => {
    const idx = project.scenes.findIndex((s) => s.id === id);
    if (idx < 0) return;
    const src = project.scenes[idx];
    const dup: SceneItem = {
      ...structuredClone(src),
      id: `sc-${Date.now()}`,
      title: `${src.title} (Copy)`,
    };
    const next = [...project.scenes];
    next.splice(idx + 1, 0, dup);
    onUpdateProject({ scenes: next.map((s, i) => ({ ...s, order: i + 1 })) });
    setSelectedSceneId(dup.id);
    onNotify('Duplicated scene.');
  };

  const handleDeleteScene = (id: string) => {
    if (project.scenes.length <= 1) {
      onNotify('Keep at least 1 scene in the project.', 'info');
      return;
    }
    const next = project.scenes
      .filter((s) => s.id !== id)
      .map((s, i) => ({ ...s, order: i + 1 }));
    onUpdateProject({ scenes: next });
    setSelectedSceneId(next[0]?.id ?? null);
    setCurrentTime(0);
    onNotify('Deleted scene.');
  };

  const handleAddScene = (customAsset?: { name: string; url: string }) => {
    const n = project.scenes.length + 1;
    const newScene: SceneItem = {
      id: `sc-${Date.now()}`,
      order: n,
      title: customAsset ? customAsset.name : `New Scene ${n}`,
      duration: 5,
      dialogue: customAsset
        ? `${customAsset.name} — Chuskify ke sath har sip special hai!`
        : 'Naya scene dialogue yahan likho.',
      voiceover: customAsset
        ? `${customAsset.name} — Chuskify ke sath har sip special hai!`
        : 'Naya scene voiceover yahan likho.',
      characterId: characters[0]?.id || null,
      characterName: characters[0]?.name || 'Chuskify Boy',
      backgroundPreset: 'teal-purple-grid',
      backgroundLabel: 'Studio Grid',
      cameraMovement: 'Zoom in',
      animationInstructions: 'Animated pop-in entrance',
      soundEffects: 'Pop',
      sfxId: 'pop',
      sfxVolume: 0.6,
      visualPrompt: customAsset?.name || `Scene ${n}`,
      previewImageUrl: characters[0]?.referenceImageUrl || '/assets/aistudio/male_mascot_e12a2248.jpeg',
      customImageUrl: customAsset?.url,
      transition: 'slide',
      captionOverlay: customAsset ? customAsset.name.toUpperCase().slice(0, 28) : `SCENE ${n}`,
      approvalStatus: 'approved',
      trimStart: 0,
      trimEnd: 5,
      isPreviewGenerated: true,
      infographicWidget: WIDGET_CYCLE[(n - 1) % WIDGET_CYCLE.length],
      mascotEnabled: true,
      mascotPose: 'wave',
      mascotSide: n % 2 === 0 ? 'right' : 'left',
      frameStyle,
    };
    onUpdateProject({ scenes: [...project.scenes, newScene] });
    setSelectedSceneId(newScene.id);
    onNotify(`Added "${newScene.title}" to timeline.`);
  };

  const handleImportFiles = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    files.forEach((file) => {
      if (file.type.startsWith('image/')) {
        const reader = new FileReader();
        reader.onload = () => {
          const url = String(reader.result || '');
          setImportedMedia((prev) => [{ id: `m-${Date.now()}-${Math.random()}`, name: file.name, url }, ...prev]);
          onNotify(`Imported "${file.name}" into Media Bin.`);
        };
        reader.readAsDataURL(file);
      } else {
        onNotify(`Selected "${file.name}" (${file.type || 'media'}). Use image assets for live Canvas layers.`, 'info');
      }
    });
    e.target.value = '';
  };

  const handleExportVideo = async () => {
    setExporting(true);
    setExportPct(0);
    try {
      const { blob, format } = await recordReelToVideoBlob(project, (pct) => setExportPct(pct));
      const slug = project.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 32) || 'chuskify-reel';
      const fileName = `${slug}.${format.toLowerCase()}`;
      downloadBlobFile(blob, fileName);
      onExportCompleted(fileName, format, Math.round(totalDuration));
      onNotify(`Exported ${fileName} matching full timeline composition!`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Video export failed.', 'error');
    } finally {
      setExporting(false);
    }
  };

  const addKeyframePair = () => {
    const kfs: SceneKeyframe[] = [
      {
        id: `kf-${Date.now()}-a`,
        at: 0,
        scale: 0.9,
        offsetX: -28,
        offsetY: 16,
        rotation: -3,
        opacity: 0.85,
        easing: 'ease-out',
      },
      {
        id: `kf-${Date.now()}-b`,
        at: 1,
        scale: 1.12,
        offsetX: 16,
        offsetY: -8,
        rotation: 2,
        opacity: 1,
        easing: 'ease-in-out',
      },
    ];
    updateScene(editingScene.id, { keyframes: kfs, useRealMascotPhoto: true });
    onNotify('Added Start → End zoom/motion keyframes!');
  };

  const filteredBrandAssets =
    brandFilter === 'all'
      ? CHUSKIFY_BRAND_ASSETS
      : CHUSKIFY_BRAND_ASSETS.filter((a) => a.category === brandFilter);

  const LEFT_TABS: Array<{ id: LeftTab; label: string; hint: string; icon: typeof ImageIcon; color: string }> = [
    { id: 'brand', label: 'Brand', hint: '15 Chuskify logos, cups & banners', icon: ImageIcon, color: '#00D4FF' },
    { id: 'characters', label: 'Chars', hint: 'Lock Chuskify Boy & Girl cast', icon: Users, color: '#A855F7' },
    { id: 'media', label: 'Import', hint: 'Upload local images & audio', icon: Upload, color: '#22D3EE' },
    { id: 'audio', label: 'SFX', hint: '8 instant synthesized sound FX', icon: Volume2, color: '#FB7185' },
    { id: 'bg', label: 'BG', hint: 'Obsidian, Chai & Studio grids', icon: Palette, color: '#38BDF8' },
    { id: 'effects', label: 'FX', hint: 'Color grading & cinema presets', icon: Sliders, color: '#FBBF24' },
    { id: 'transitions', label: 'Trans', hint: 'Zoom, slide, fade & glitch cuts', icon: Layers, color: '#34D399' },
    { id: 'ai', label: 'AI Art', hint: 'AI Director & Image Studio', icon: Sparkles, color: '#C084FC' },
  ];

  const RIGHT_TABS: Array<{ id: InspectorTab; label: string; hint: string; icon: typeof Users; color: string }> = [
    { id: 'character', label: 'Char', hint: '2D scene type, pose & mascot', icon: Users, color: '#A855F7' },
    { id: 'transform', label: 'Move', hint: 'Position, scale, rotation & duration', icon: Move, color: '#00D4FF' },
    { id: 'audio', label: 'Audio', hint: 'Voiceover line, emotion & SFX', icon: Mic, color: '#FB7185' },
    { id: 'text', label: 'Text', hint: 'Headline overlay, color & grading', icon: Type, color: '#FBBF24' },
    { id: 'keyframes', label: 'Key', hint: 'Start → End smooth motion paths', icon: KeyRound, color: '#38BDF8' },
  ];

  const charHidden = tracks.find((t) => t.id === 'char')?.hidden ?? false;

  return (
    <div className="space-y-3">
      {/* Top Studio Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#1F2A3E] bg-[#111827] px-3.5 py-2.5">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="min-w-0">
            <h1 className="truncate text-sm font-bold text-[#F1F5F9]">{project.name}</h1>
            <p className="text-[11px] tabular-nums text-[#94A3B8]">
              {project.scenes.length} scenes · {totalDuration.toFixed(1)}s · {project.aspectRatio}
            </p>
          </div>
          <select
            aria-label="Aspect ratio frame"
            value={project.aspectRatio}
            onChange={(e) => onUpdateProject({ aspectRatio: e.target.value as AspectRatio })}
            className="rounded-lg border border-[#1F2A3E] bg-[#080B14] px-2 py-1.5 text-[11px] font-medium text-[#00D4FF]"
          >
            {ASPECT_RATIO_OPTIONS.map((r) => (
              <option key={r.id} value={r.id}>
                {r.label} ({r.use})
              </option>
            ))}
          </select>
          <select
            aria-label="Visual frame overlay style"
            value={frameStyle}
            onChange={(e) => {
              const next = e.target.value as VideoFrameStyle;
              setFrameStyle(next);
              updateScene(editingScene.id, { frameStyle: next });
            }}
            className="rounded-lg border border-[#1F2A3E] bg-[#080B14] px-2 py-1.5 text-[11px] font-medium text-[#C084FC]"
          >
            {FRAME_STYLES.map((f) => (
              <option key={f.id} value={f.id}>
                Frame: {f.label}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => setShowSafeGuides((v) => !v)}
            title="Toggle rule-of-thirds & safe area guides"
            className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1.5 text-[11px] font-medium ${
              showSafeGuides
                ? 'border-[#7DD3FC] bg-[#38BDF8]/12 text-[#38BDF8]'
                : 'border-[#1F2A3E] bg-[#080B14] text-[#94A3B8] hover:text-[#F1F5F9]'
            }`}
          >
            <Grid className="h-3.5 w-3.5" /> Guides
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={onUndo}
            disabled={!canUndo}
            title="Undo (Ctrl+Z)"
            className="rounded-lg border border-[#1F2A3E] bg-[#080B14] p-1.5 text-[#CBD5E1] hover:text-[#F1F5F9] disabled:opacity-35"
          >
            <Undo2 className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={onRedo}
            disabled={!canRedo}
            title="Redo (Ctrl+Shift+Z)"
            className="rounded-lg border border-[#1F2A3E] bg-[#080B14] p-1.5 text-[#CBD5E1] hover:text-[#F1F5F9] disabled:opacity-35"
          >
            <Redo2 className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#00D4FF]/35 bg-[#00D4FF]/10 px-2.5 py-1.5 text-[11px] font-semibold text-[#00D4FF] hover:bg-[#00D4FF]/10"
          >
            <Upload className="h-3.5 w-3.5" /> Import
          </button>
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept="image/*,video/*,audio/*"
            onChange={handleImportFiles}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => onNotify('Project saved to workspace!')}
            className="inline-flex items-center gap-1 rounded-lg border border-[#1F2A3E] bg-[#080B14] px-2.5 py-1.5 text-[11px] font-medium text-[#F1F5F9] hover:border-[#00D4FF]"
          >
            <Save className="h-3.5 w-3.5 text-[#34D399]" /> Save
          </button>
          <button
            type="button"
            onClick={handleExportVideo}
            disabled={exporting}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#00D4FF] px-3 py-1.5 text-[11px] font-bold text-[#080B14] hover:bg-[#33DDFF] disabled:opacity-50"
          >
            {exporting ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" /> {exportPct}%
              </>
            ) : (
              <>
                <Download className="h-3.5 w-3.5" /> Export Video
              </>
            )}
          </button>
          <button
            type="button"
            onClick={onOpenExports}
            className="rounded-lg border border-[#1F2A3E] px-2.5 py-1.5 text-[11px] font-medium text-[#94A3B8] hover:text-[#F1F5F9]"
          >
            Exports
          </button>
        </div>
      </div>

      {/* Pro Studio Workspace: Slim Hover/Click Icon Rail | Wide Monitor | Slim Inspector Rail */}
      <div className="relative flex flex-col gap-3 lg:flex-row">
        {/* LEFT ICON DOCK WITH FLOATING HOVER/CLICK DROPDOWN */}
        <div
          ref={leftDockRef}
          onMouseLeave={() => {
            if (!leftPinned) setLeftOpen(false);
          }}
          className="relative z-30 flex shrink-0 flex-row gap-1 rounded-xl border border-[#1F2A3E] bg-[#111827] p-1.5 lg:h-[560px] lg:w-[62px] lg:flex-col lg:items-center lg:overflow-visible overflow-x-auto"
        >
          {LEFT_TABS.map((tab) => {
            const Icon = tab.icon;
            const active = leftOpen && leftTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                title={`${tab.label} — ${tab.hint}`}
                onMouseEnter={() => {
                  setLeftTab(tab.id);
                  setLeftOpen(true);
                }}
                onClick={() => {
                  if (leftTab === tab.id && leftPinned) {
                    setLeftPinned(false);
                    setLeftOpen(false);
                  } else {
                    setLeftTab(tab.id);
                    setLeftOpen(true);
                    setLeftPinned(true);
                  }
                }}
                className={`group flex min-w-[46px] flex-col items-center gap-0.5 rounded-lg px-1.5 py-2 text-[9px] font-semibold transition-all lg:w-full ${
                  active
                    ? 'bg-[#00D4FF]/12 text-[#C084FC] ring-1 ring-[#00D4FF]/35'
                    : 'text-[#94A3B8] hover:bg-[#00D4FF]/12 hover:text-[#F1F5F9]'
                }`}
              >
                <Icon className="h-4 w-4" style={{ color: active ? tab.color : undefined }} />
                <span>{tab.label}</span>
              </button>
            );
          })}

          {leftOpen && (
            <div className="editor-popover fixed inset-x-3 bottom-24 z-50 flex max-h-[65vh] flex-col overflow-hidden rounded-2xl lg:absolute lg:inset-x-auto lg:bottom-auto lg:left-[68px] lg:top-0 lg:h-[560px] lg:max-h-none lg:w-[300px]">
              <div className="flex items-center justify-between border-b border-[#1F2A3E] px-3.5 py-2.5">
                <div className="min-w-0">
                  <p className="text-xs font-bold text-[#C084FC]">
                    {LEFT_TABS.find((t) => t.id === leftTab)?.label}
                  </p>
                  <p className="truncate text-[10px] text-[#94A3B8]">
                    {LEFT_TABS.find((t) => t.id === leftTab)?.hint}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setLeftPinned(false);
                    setLeftOpen(false);
                  }}
                  aria-label="Close panel"
                  className="rounded-md p-1 text-[#94A3B8] hover:bg-[#00D4FF]/12 hover:text-[#F1F5F9]"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>

              <div className="flex-1 space-y-3 overflow-y-auto p-3 text-xs">
            {leftTab === 'brand' && (
              <>
                <div className="flex flex-wrap gap-1">
                  {(['all', 'mascot', 'logo', 'banner', 'offer', 'packaging'] as const).map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setBrandFilter(cat)}
                      className={`rounded-md px-2 py-1 text-[10px] font-medium capitalize ${
                        brandFilter === cat
                          ? 'bg-[#00D4FF] text-[#080B14]'
                          : 'bg-[#0D1322] text-[#94A3B8] hover:text-[#F1F5F9]'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {filteredBrandAssets.map((asset) => (
                    <div
                      key={asset.id}
                      className="group overflow-hidden rounded-lg border border-[#1F2A3E] bg-[#080B14]"
                    >
                      <img loading="lazy" decoding="async"
                        src={asset.url}
                        alt={asset.name}
                        className="h-20 w-full bg-[#0D1322] object-cover"
                      />
                      <div className="p-1.5">
                        <p className="truncate text-[10px] font-semibold text-[#F1F5F9]">{asset.name}</p>
                        <div className="mt-1 flex gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              updateScene(editingScene.id, {
                                customImageUrl: asset.url,
                                mascotEnabled: asset.category === 'mascot',
                                useRealMascotPhoto: asset.category === 'mascot',
                                previewImageUrl:
                                  asset.category === 'mascot'
                                    ? asset.url
                                    : editingScene.previewImageUrl,
                              });
                              onNotify(`Applied "${asset.name}" to Scene ${editingScene.order}.`);
                            }}
                            className="flex-1 rounded bg-[#00D4FF]/12 py-0.5 text-[9px] font-semibold text-[#C084FC] hover:bg-[#00D4FF]/12"
                          >
                            Apply
                          </button>
                          <button
                            type="button"
                            onClick={() => handleAddScene({ name: asset.name, url: asset.url })}
                            className="rounded bg-[#00D4FF]/10 px-1.5 py-0.5 text-[9px] font-semibold text-[#00D4FF] hover:bg-[#00D4FF]/10"
                          >
                            +New
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}

            {leftTab === 'characters' && (
              <div className="space-y-2">
                <p className="text-[11px] text-[#94A3B8]">
                  Click a character to lock onto Scene {editingScene.order}. Use Inspector &gt; Character to move, flip, or pose.
                </p>
                {characters.map((c) => {
                  const selected = editingScene.characterName === c.name;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => {
                        updateScene(editingScene.id, {
                          characterId: c.id,
                          characterName: c.name,
                          previewImageUrl: c.referenceImageUrl,
                          useRealMascotPhoto: true,
                          mascotEnabled: true,
                        });
                        onNotify(`Assigned ${c.name} to Scene ${editingScene.order}.`);
                      }}
                      className={`flex w-full items-center gap-2.5 rounded-lg border p-2 text-left transition-colors ${
                        selected
                          ? 'border-[#A855F7] bg-[#00D4FF]/12'
                          : 'border-[#1F2A3E] bg-[#080B14] hover:border-[#2B3A55]'
                      }`}
                    >
                      {c.referenceImageUrl ? (
                        <img loading="lazy" decoding="async"
                          src={c.referenceImageUrl}
                          alt={c.name}
                          className="h-11 w-11 shrink-0 rounded-lg object-cover"
                        />
                      ) : (
                        <div className="h-11 w-11 shrink-0 rounded-lg bg-[#00D4FF]/12" />
                      )}
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-[#F1F5F9]">{c.name}</p>
                        <p className="truncate text-[10px] text-[#94A3B8]">{c.role}</p>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}

            {leftTab === 'media' && (
              <div className="space-y-2.5">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="flex w-full flex-col items-center gap-1.5 rounded-xl border border-dashed border-[#00D4FF]/35 bg-[#00D4FF]/10 p-5 text-center text-[#00D4FF] hover:bg-[#00D4FF]/10"
                >
                  <Upload className="h-5 w-5" />
                  <span className="font-semibold">Import Images / Audio / Video</span>
                  <span className="text-[10px] text-[#94A3B8]">Select from your computer</span>
                </button>
                {importedMedia.length === 0 ? (
                  <p className="text-center text-[11px] text-[#94A3B8]">
                    No local uploads yet — your 15 Chuskify brand assets are ready in the Brand tab.
                  </p>
                ) : (
                  <div className="grid grid-cols-2 gap-2">
                    {importedMedia.map((m) => (
                      <div key={m.id} className="overflow-hidden rounded-lg border border-[#1F2A3E] bg-[#080B14]">
                        <img loading="lazy" decoding="async" src={m.url} alt={m.name} className="h-20 w-full object-cover" />
                        <div className="p-1.5">
                          <p className="truncate text-[10px] text-[#F1F5F9]">{m.name}</p>
                          <button
                            type="button"
                            onClick={() => updateScene(editingScene.id, { customImageUrl: m.url })}
                            className="mt-1 w-full rounded bg-[#00D4FF]/10 py-0.5 text-[9px] font-semibold text-[#00D4FF]"
                          >
                            Apply to Scene
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {leftTab === 'audio' && (
              <div className="space-y-2">
                <p className="text-[11px] font-semibold text-[#FB7185]">8 Built-in SFX (Instant ₹0 Audio)</p>
                {SFX_LIBRARY.map((sfx) => {
                  const active = (editingScene.sfxId || 'none') === sfx.id;
                  return (
                    <div
                      key={sfx.id}
                      className={`flex items-center justify-between rounded-lg border px-2.5 py-1.5 ${
                        active
                          ? 'border-[#F43F5E] bg-[#F43F5E]/12'
                          : 'border-[#1F2A3E] bg-[#080B14]'
                      }`}
                    >
                      <span className="flex items-center gap-2 text-[#F1F5F9]">
                        <span className="h-2 w-2 rounded-full" style={{ backgroundColor: sfx.color }} />
                        {sfx.label}
                      </span>
                      <div className="flex items-center gap-1">
                        {sfx.id !== 'none' && (
                          <button
                            type="button"
                            onClick={() => playSfxById(sfx.id, 0.7)}
                            className="rounded bg-[#00D4FF]/12 px-1.5 py-0.5 text-[10px] text-[#F1F5F9] hover:bg-[#00D4FF]/20"
                          >
                            Play
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            updateScene(editingScene.id, { sfxId: sfx.id, soundEffects: sfx.label });
                            if (sfx.id !== 'none') playSfxById(sfx.id, 0.6);
                            onNotify(`Assigned "${sfx.label}" to Scene ${editingScene.order}.`);
                          }}
                          className="rounded bg-[#F43F5E]/12 px-1.5 py-0.5 text-[10px] font-semibold text-[#FB7185] hover:bg-[#F43F5E]/12"
                        >
                          Use
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {leftTab === 'bg' && (
              <div className="grid grid-cols-2 gap-2">
                {(Object.keys(BG_PALETTES) as BackgroundPreset[]).map((key) => {
                  const p = BG_PALETTES[key];
                  const active = editingScene.backgroundPreset === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() =>
                        updateScene(editingScene.id, {
                          backgroundPreset: key,
                          backgroundLabel: p.label,
                          customImageUrl: undefined,
                        })
                      }
                      className={`overflow-hidden rounded-lg border text-left ${
                        active ? 'border-[#7DD3FC] ring-1 ring-[#7DD3FC]/60' : 'border-[#1F2A3E]'
                      }`}
                    >
                      <div className="h-12 w-full" style={{ background: p.swatch }} />
                      <p className="truncate bg-[#080B14] px-2 py-1 text-[10px] text-[#F1F5F9]">{p.label}</p>
                    </button>
                  );
                })}
              </div>
            )}

            {leftTab === 'effects' && (
              <div className="space-y-2.5">
                <p className="text-[11px] font-semibold text-[#FBBF24]">Color Grading Presets</p>
                <div className="grid grid-cols-2 gap-1.5">
                  {EFFECT_PRESETS.map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => {
                        updateScene(editingScene.id, { effects: preset.effects });
                        onNotify(`Applied "${preset.label}" color grade.`);
                      }}
                      className="rounded-lg border border-[#1F2A3E] bg-[#080B14] px-2 py-2 text-[11px] font-medium text-[#F1F5F9] hover:border-[#F59E0B]"
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => updateScene(editingScene.id, { effects: undefined })}
                  className="w-full rounded-lg border border-[#1F2A3E] py-1.5 text-[11px] text-[#94A3B8] hover:text-[#F1F5F9]"
                >
                  Reset All Effects
                </button>
              </div>
            )}

            {leftTab === 'transitions' && (
              <div className="space-y-2">
                {(['zoom', 'slide', 'fade', 'glitch', 'cut'] as TransitionType[]).map((tr) => (
                  <button
                    key={tr}
                    type="button"
                    onClick={() => {
                      updateScene(editingScene.id, { transition: tr });
                      onNotify(`Set transition to "${tr}".`);
                    }}
                    className={`flex w-full items-center justify-between rounded-lg border px-3 py-2.5 capitalize ${
                      editingScene.transition === tr
                        ? 'border-[#22A06B] bg-[#10B981]/12 text-[#34D399]'
                        : 'border-[#1F2A3E] bg-[#080B14] text-[#F1F5F9] hover:border-[#10B981]/30'
                    }`}
                  >
                    <span className="font-semibold">{tr}</span>
                    <span className="text-[10px] text-[#94A3B8]">Apply to S{editingScene.order}</span>
                  </button>
                ))}
              </div>
            )}

            {leftTab === 'ai' && (
              <div className="space-y-3">
                <div className="rounded-xl border border-[#2B3A55] bg-[#00D4FF]/12 p-3">
                  <p className="font-semibold text-[#C084FC]">AI Director & Image Studio</p>
                  <p className="mt-1 text-[11px] leading-relaxed text-[#CBD5E1]">
                    Paste any script in AI Chat to split it into unique 2D cartoon scenes, or switch to the{' '}
                    <strong>Generate Image</strong> tab to create posters with your official Chuskify Boy &amp; Girl mascots!
                  </p>
                  {onOpenChat && (
                    <button
                      type="button"
                      onClick={onOpenChat}
                      className="mt-2.5 inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#A855F7] px-3 py-2 text-xs font-semibold text-white hover:bg-[#9333EA]"
                    >
                      <Wand2 className="h-3.5 w-3.5" /> Open AI Chat &amp; Image Studio
                    </button>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onUpdateProject({
                      scenes: project.scenes.map((s, idx) => ({
                        ...s,
                        infographicWidget: WIDGET_CYCLE[idx % WIDGET_CYCLE.length],
                        backgroundPreset: (Object.keys(BG_PALETTES) as BackgroundPreset[])[idx % 8],
                        mascotSide: idx % 2 === 0 ? 'left' : 'right',
                        customImageUrl: undefined,
                      })),
                    });
                    onNotify('Diversified all scenes with unique backgrounds & 2D animations!');
                  }}
                  className="w-full rounded-lg border border-[#00D4FF]/35 bg-[#00D4FF]/10 px-3 py-2 text-[11px] font-semibold text-[#00D4FF] hover:bg-[#00D4FF]/10"
                >
                  Make Every Scene Unique (Auto-Mix)
                </button>
              </div>
            )}
              </div>
            </div>
          )}
        </div>

        {/* CENTER WIDE PREVIEW MONITOR */}
        <div className="flex h-[560px] min-w-0 flex-1 flex-col overflow-hidden rounded-xl border border-[#1F2A3E] bg-[#080B14]">
          <div className="editor-checker relative flex min-h-0 flex-1 items-center justify-center p-3">
            <SceneCanvasPreview
              project={project}
              scene={playing ? activeScene : editingScene}
              sceneProgress={playing ? sceneProgress : 0.6}
              globalProgress={Math.max(0.02, Math.min(1, currentTime / Math.max(1, totalDuration)))}
              showSubtitles={!textTrackHidden}
              frameStyleOverride={frameStyle}
              showSafeGuides={showSafeGuides}
              showSelectionBox={!playing && Boolean(editingScene.useRealMascotPhoto || editingScene.customImageUrl)}
              draggable={!playing && !charHidden}
              onDragOffsetChange={(offsetX, offsetY) =>
                updateScene(editingScene.id, { mascotOffsetX: offsetX, mascotOffsetY: offsetY })
              }
              className="max-h-full max-w-full shadow-[0_18px_44px_rgba(0,0,0,0.6)] ring-1 ring-[#1F2A3E]"
            />
            {voiceLoading && (
              <div className="absolute right-4 top-4 inline-flex items-center gap-1.5 rounded-lg border border-[#2B3A55] bg-[#111827]/95 px-2.5 py-1 text-[11px] font-medium text-[#C084FC] shadow-sm">
                <Loader2 className="h-3 w-3 animate-spin" /> Loading HD voice...
              </div>
            )}
          </div>

          {/* Transport Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#1F2A3E] bg-[#111827] px-3 py-2">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setCurrentTime((t) => Math.max(0, t - 1))}
                aria-label="Step back"
                className="rounded-lg border border-[#1F2A3E] p-1.5 text-[#CBD5E1] hover:text-[#F1F5F9]"
              >
                <SkipBack className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => {
                  if (!playing && currentTime >= totalDuration - 0.1) setCurrentTime(0);
                  setPlaying((p) => !p);
                }}
                aria-label={playing ? 'Pause' : 'Play'}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#00D4FF] text-[#080B14] hover:bg-[#33DDFF]"
              >
                {playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
              </button>
              <button
                type="button"
                onClick={() => setCurrentTime((t) => Math.min(totalDuration, t + 1))}
                aria-label="Step forward"
                className="rounded-lg border border-[#1F2A3E] p-1.5 text-[#CBD5E1] hover:text-[#F1F5F9]"
              >
                <SkipForward className="h-3.5 w-3.5" />
              </button>
              <span className="ml-1 font-mono text-xs tabular-nums text-[#C084FC]">
                {fmtTime(currentTime)} <span className="text-[#64748b]">/ {fmtTime(totalDuration)}</span>
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <select
                aria-label="Voice engine mode"
                value={voiceEngine}
                onChange={(e) => setVoiceEngine(e.target.value as VoiceEngineMode)}
                className="rounded-lg border border-[#1F2A3E] bg-[#080B14] px-2 py-1 text-[11px] font-medium text-[#34D399]"
              >
                <option value="fast">Voice: Instant (0ms)</option>
                <option value="auto">Voice: Smart Auto (1.8s cap)</option>
                <option value="gemini-tts">Voice: Studio HD (Gemini)</option>
                <option value="browser-tts">Voice: Browser Only</option>
              </select>
              <button
                type="button"
                onClick={() => setShowSubtitles((v) => !v)}
                className={`rounded-lg border px-2 py-1 text-[11px] font-medium ${
                  showSubtitles
                    ? 'border-[#F59E0B]/35 bg-[#F59E0B]/12 text-[#FBBF24]'
                    : 'border-[#1F2A3E] text-[#94A3B8]'
                }`}
              >
                CC
              </button>
              <button
                type="button"
                onClick={() => setVoiceMuted((v) => !v)}
                className={`rounded-lg border p-1.5 ${
                  voiceMuted
                    ? 'border-[#F43F5E]/35 bg-[#F43F5E]/12 text-[#FB7185]'
                    : 'border-[#1F2A3E] text-[#CBD5E1] hover:text-[#F1F5F9]'
                }`}
              >
                {voiceMuted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
              </button>
              {lastEngineUsed && (
                <span className="hidden font-mono text-[10px] text-[#94A3B8] sm:inline">
                  {lastEngineUsed === 'gemini-tts' ? 'HD' : 'Fast'}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* RIGHT INSPECTOR ICON DOCK WITH FLOATING HOVER/CLICK DROPDOWN */}
        <div
          ref={rightDockRef}
          onMouseLeave={() => {
            if (!rightPinned) setRightOpen(false);
          }}
          className="relative z-30 flex shrink-0 flex-row gap-1 rounded-xl border border-[#1F2A3E] bg-[#111827] p-1.5 lg:h-[560px] lg:w-[62px] lg:flex-col lg:items-center lg:overflow-visible overflow-x-auto"
        >
          {RIGHT_TABS.map((t) => {
            const Icon = t.icon;
            const active = rightOpen && inspectorTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                title={`${t.label} — ${t.hint}`}
                onMouseEnter={() => {
                  setInspectorTab(t.id);
                  setRightOpen(true);
                }}
                onClick={() => {
                  if (inspectorTab === t.id && rightPinned) {
                    setRightPinned(false);
                    setRightOpen(false);
                  } else {
                    setInspectorTab(t.id);
                    setRightOpen(true);
                    setRightPinned(true);
                  }
                }}
                className={`flex min-w-[46px] flex-col items-center gap-0.5 rounded-lg px-1.5 py-2 text-[9px] font-semibold transition-all lg:w-full ${
                  active
                    ? 'bg-[#00D4FF]/12 text-[#C084FC] ring-1 ring-[#00D4FF]/35'
                    : 'text-[#94A3B8] hover:bg-[#00D4FF]/12 hover:text-[#F1F5F9]'
                }`}
              >
                <Icon className="h-4 w-4" style={{ color: active ? t.color : undefined }} />
                <span>{t.label}</span>
              </button>
            );
          })}

          {rightOpen && (
            <div className="editor-popover fixed inset-x-3 bottom-24 z-50 flex max-h-[65vh] flex-col overflow-hidden rounded-2xl lg:absolute lg:inset-x-auto lg:bottom-auto lg:right-[68px] lg:top-0 lg:h-[560px] lg:max-h-none lg:w-[310px]">
              <div className="flex items-center justify-between border-b border-[#1F2A3E] px-3.5 py-2.5">
                <div className="min-w-0">
                  <p className="text-xs font-bold text-[#C084FC]">
                    {RIGHT_TABS.find((t) => t.id === inspectorTab)?.label} · Scene {editingScene.order}
                  </p>
                  <p className="truncate text-[10px] text-[#94A3B8]">
                    {RIGHT_TABS.find((t) => t.id === inspectorTab)?.hint}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setRightPinned(false);
                    setRightOpen(false);
                  }}
                  aria-label="Close inspector"
                  className="rounded-md p-1 text-[#94A3B8] hover:bg-[#00D4FF]/12 hover:text-[#F1F5F9]"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>

              <div className="flex-1 space-y-3 overflow-y-auto p-3 text-xs">
            <div className="space-y-2 border-b border-[#1F2A3E] pb-2.5">
              <div className="flex items-center justify-between">
                <span className="truncate font-bold text-[#F1F5F9]">
                  S{editingScene.order}: {editingScene.title}
                </span>
                <span className="shrink-0 font-mono text-[10px] text-[#00D4FF]">
                  {editingScene.duration}s
                </span>
              </div>
              {(() => {
                const startSec = sceneStartTimes[Math.max(0, editingScene.order - 1)] ?? 0;
                const info = buildSceneVisualBreakdown(editingScene, startSec);
                return (
                  <div className="rounded-lg border border-[#1F2A3E] bg-[#080B14] p-2 text-[10px] leading-relaxed">
                    <p className="font-semibold text-[#00D4FF]">
                      {info.timecode} · {info.characterPose} ({info.emotionLabel})
                    </p>
                    <p className="mt-0.5 text-[#CBD5E1]">{info.environment}</p>
                    <div className="mt-1.5 flex flex-wrap gap-1">
                      {info.props.map((prop) => (
                        <span
                          key={prop}
                          className="rounded border border-[#2B3A55] bg-[#111827] px-1.5 py-0.5 text-[9px] text-[#C084FC]"
                        >
                          {prop}
                        </span>
                      ))}
                    </div>
                  </div>
                );
              })()}
            </div>

            {inspectorTab === 'character' && (
              <div className="space-y-3">
                <label className="block">
                  <span className="text-[11px] text-[#94A3B8]">Active Character</span>
                  <select
                    value={editingScene.characterName}
                    onChange={(e) => {
                      const c = characters.find((ch) => ch.name === e.target.value);
                      updateScene(editingScene.id, {
                        characterId: c?.id ?? null,
                        characterName: e.target.value,
                        previewImageUrl: c?.referenceImageUrl ?? editingScene.previewImageUrl,
                      });
                    }}
                    className="mt-1 w-full rounded-lg border border-[#1F2A3E] bg-[#080B14] px-2.5 py-1.5 text-[#F1F5F9]"
                  >
                    {characters.map((c) => (
                      <option key={c.id} value={c.name}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </label>

                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => updateScene(editingScene.id, { mascotEnabled: !(editingScene.mascotEnabled !== false) })}
                    className={`rounded-lg border py-1.5 text-[11px] font-medium ${
                      editingScene.mascotEnabled !== false
                        ? 'border-[#A855F7] bg-[#00D4FF]/12 text-[#C084FC]'
                        : 'border-[#1F2A3E] text-[#94A3B8]'
                    }`}
                  >
                    {editingScene.mascotEnabled !== false ? 'Mascot ON' : 'Mascot OFF'}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      updateScene(editingScene.id, {
                        useRealMascotPhoto: !editingScene.useRealMascotPhoto,
                      })
                    }
                    className={`rounded-lg border py-1.5 text-[11px] font-medium ${
                      editingScene.useRealMascotPhoto
                        ? 'border-[#00D4FF] bg-[#00D4FF]/12 text-[#C084FC]'
                        : 'border-[#1F2A3E] text-[#94A3B8]'
                    }`}
                  >
                    {editingScene.useRealMascotPhoto ? 'Photo Mascot' : '2D Vector'}
                  </button>
                </div>

                <label className="block">
                  <span className="text-[11px] text-[#94A3B8]">2D Animation Scene Type</span>
                  <select
                    value={editingScene.infographicWidget || 'chai-prep'}
                    onChange={(e) =>
                      updateScene(editingScene.id, {
                        infographicWidget: e.target.value as InfographicWidget,
                        customImageUrl: undefined,
                      })
                    }
                    className="mt-1 w-full rounded-lg border border-[#1F2A3E] bg-[#080B14] px-2.5 py-1.5 text-[#F1F5F9] capitalize"
                  >
                    {[
                      'indore-intro',
                      'brand-reveal',
                      'confusion-problem',
                      'calendar-voting',
                      'emotional-kitchen',
                      'final-ending',
                      ...WIDGET_CYCLE,
                    ].map((w) => (
                      <option key={w} value={w}>
                        {w}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block">
                  <span className="text-[11px] text-[#94A3B8]">Mascot Pose</span>
                  <select
                    value={editingScene.mascotPose || 'wave'}
                    onChange={(e) =>
                      updateScene(editingScene.id, { mascotPose: e.target.value as MascotPose })
                    }
                    className="mt-1 w-full rounded-lg border border-[#1F2A3E] bg-[#080B14] px-2.5 py-1.5 text-[#F1F5F9] capitalize"
                  >
                    {(['wave', 'point', 'shield', 'serve', 'cheer'] as MascotPose[]).map((pose) => (
                      <option key={pose} value={pose}>
                        {pose}
                      </option>
                    ))}
                  </select>
                </label>

                <div>
                  <span className="text-[11px] text-[#94A3B8]">Position Side</span>
                  <div className="mt-1 grid grid-cols-3 gap-1">
                    {(['left', 'center', 'right'] as const).map((side) => (
                      <button
                        key={side}
                        type="button"
                        onClick={() => updateScene(editingScene.id, { mascotSide: side })}
                        className={`rounded-md border py-1 text-[11px] capitalize ${
                          (editingScene.mascotSide || 'right') === side
                            ? 'border-[#0F766E] bg-[#00D4FF]/10 text-[#00D4FF]'
                            : 'border-[#1F2A3E] text-[#94A3B8]'
                        }`}
                      >
                        {side}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {inspectorTab === 'transform' && (
              <div className="space-y-2.5">
                <p className="text-[10px] text-[#94A3B8]">
                  Tip: Switch Character to <strong>Photo Mascot</strong> then drag directly on the preview canvas!
                </p>
                <label className="block">
                  <span className="flex justify-between text-[11px] text-[#94A3B8]">
                    <span>Offset X</span>
                    <span className="font-mono text-[#F1F5F9]">{editingScene.mascotOffsetX ?? 0}px</span>
                  </span>
                  <input
                    type="range"
                    min={-200}
                    max={200}
                    value={editingScene.mascotOffsetX ?? 0}
                    onChange={(e) => updateScene(editingScene.id, { mascotOffsetX: Number(e.target.value) })}
                    className="mt-1 w-full"
                  />
                </label>
                <label className="block">
                  <span className="flex justify-between text-[11px] text-[#94A3B8]">
                    <span>Offset Y</span>
                    <span className="font-mono text-[#F1F5F9]">{editingScene.mascotOffsetY ?? 0}px</span>
                  </span>
                  <input
                    type="range"
                    min={-200}
                    max={200}
                    value={editingScene.mascotOffsetY ?? 0}
                    onChange={(e) => updateScene(editingScene.id, { mascotOffsetY: Number(e.target.value) })}
                    className="mt-1 w-full"
                  />
                </label>
                <label className="block">
                  <span className="flex justify-between text-[11px] text-[#94A3B8]">
                    <span>Scale</span>
                    <span className="font-mono text-[#F1F5F9]">{(editingScene.mascotScale ?? 1).toFixed(2)}x</span>
                  </span>
                  <input
                    type="range"
                    min={0.5}
                    max={1.8}
                    step={0.05}
                    value={editingScene.mascotScale ?? 1}
                    onChange={(e) => updateScene(editingScene.id, { mascotScale: Number(e.target.value) })}
                    className="mt-1 w-full"
                  />
                </label>
                <label className="block">
                  <span className="flex justify-between text-[11px] text-[#94A3B8]">
                    <span>Rotation</span>
                    <span className="font-mono text-[#F1F5F9]">{editingScene.mascotRotation ?? 0}°</span>
                  </span>
                  <input
                    type="range"
                    min={-45}
                    max={45}
                    value={editingScene.mascotRotation ?? 0}
                    onChange={(e) => updateScene(editingScene.id, { mascotRotation: Number(e.target.value) })}
                    className="mt-1 w-full"
                  />
                </label>
                <label className="block">
                  <span className="flex justify-between text-[11px] text-[#94A3B8]">
                    <span>Opacity</span>
                    <span className="font-mono text-[#F1F5F9]">{Math.round((editingScene.mascotOpacity ?? 1) * 100)}%</span>
                  </span>
                  <input
                    type="range"
                    min={0.1}
                    max={1}
                    step={0.05}
                    value={editingScene.mascotOpacity ?? 1}
                    onChange={(e) => updateScene(editingScene.id, { mascotOpacity: Number(e.target.value) })}
                    className="mt-1 w-full"
                  />
                </label>
                <label className="block">
                  <span className="flex justify-between text-[11px] text-[#94A3B8]">
                    <span>Scene Duration</span>
                    <span className="font-mono text-[#F1F5F9]">{editingScene.duration}s</span>
                  </span>
                  <input
                    type="range"
                    min={2}
                    max={30}
                    value={editingScene.duration}
                    onChange={(e) => {
                      const d = Number(e.target.value);
                      updateScene(editingScene.id, { duration: d, trimEnd: d });
                    }}
                    className="mt-1 w-full"
                  />
                </label>
                <div className="flex gap-1.5 pt-1">
                  <button
                    type="button"
                    onClick={() => updateScene(editingScene.id, { mascotFlipX: !editingScene.mascotFlipX })}
                    className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg border border-[#1F2A3E] py-1.5 text-[11px] text-[#F1F5F9] hover:border-[#0F766E]"
                  >
                    <FlipHorizontal className="h-3.5 w-3.5" /> Flip
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      updateScene(editingScene.id, {
                        mascotOffsetX: 0,
                        mascotOffsetY: 0,
                        mascotScale: 1,
                        mascotRotation: 0,
                        mascotOpacity: 1,
                        mascotFlipX: false,
                      })
                    }
                    className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg border border-[#1F2A3E] py-1.5 text-[11px] text-[#94A3B8] hover:text-[#F1F5F9]"
                  >
                    <RotateCcw className="h-3.5 w-3.5" /> Reset
                  </button>
                </div>
              </div>
            )}

            {inspectorTab === 'audio' && (
              <div className="space-y-3">
                <label className="block">
                  <span className="inline-flex items-center gap-1 text-[11px] text-[#34D399]">
                    <Mic className="h-3 w-3" /> Scene Voiceover Line
                  </span>
                  <textarea
                    rows={3}
                    value={editingScene.voiceover}
                    onChange={(e) =>
                      updateScene(editingScene.id, {
                        voiceover: e.target.value,
                        dialogue: e.target.value,
                      })
                    }
                    className="mt-1 w-full rounded-lg border border-[#1F2A3E] bg-[#080B14] p-2 text-xs text-[#F1F5F9]"
                  />
                </label>

                <label className="block">
                  <span className="text-[11px] text-[#C084FC]">
                    Voice Emotion &amp; Expression
                  </span>
                  <select
                    value={editingScene.emotion || 'neutral'}
                    onChange={(e) => {
                      const nextEmo = e.target.value as VoiceEmotion;
                      updateScene(editingScene.id, {
                        emotion: nextEmo,
                        expressionNote: EMOTION_PROFILES[nextEmo]?.facialExpression,
                      });
                    }}
                    className="mt-1 w-full rounded-lg border border-[#1F2A3E] bg-[#080B14] px-2 py-1.5 text-[#F1F5F9]"
                  >
                    {Object.values(EMOTION_PROFILES).map((em) => (
                      <option key={em.id} value={em.id}>
                        {em.label}
                      </option>
                    ))}
                  </select>
                  <p className="mt-1 text-[10px] text-[#8d94a5]">
                    {EMOTION_PROFILES[editingScene.emotion || 'neutral'].ttsStyle} ·{' '}
                    {EMOTION_PROFILES[editingScene.emotion || 'neutral'].facialExpression}
                  </p>
                </label>

                <label className="block">
                  <span className="text-[11px] text-[#FB7185]">Manual Scene SFX</span>
                  <div className="mt-1 flex gap-1.5">
                    <select
                      value={editingScene.sfxId || 'none'}
                      onChange={(e) => updateScene(editingScene.id, { sfxId: e.target.value })}
                      className="flex-1 rounded-lg border border-[#1F2A3E] bg-[#080B14] px-2 py-1.5 text-[#F1F5F9]"
                    >
                      {SFX_LIBRARY.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.label}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() => playSfxById(editingScene.sfxId || 'pop', editingScene.sfxVolume ?? 0.6)}
                      className="rounded-lg bg-[#F43F5E]/12 px-2.5 text-[11px] font-semibold text-[#FB7185] hover:bg-[#F43F5E]/12"
                    >
                      Test
                    </button>
                  </div>
                </label>

                <label className="block">
                  <span className="flex justify-between text-[11px] text-[#94A3B8]">
                    <span>SFX Volume</span>
                    <span className="font-mono text-[#F1F5F9]">
                      {Math.round((editingScene.sfxVolume ?? project.audio.sfxVolume) * 100)}%
                    </span>
                  </span>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={editingScene.sfxVolume ?? project.audio.sfxVolume}
                    onChange={(e) => updateScene(editingScene.id, { sfxVolume: Number(e.target.value) })}
                    className="mt-1 w-full"
                  />
                </label>

                <label className="block">
                  <span className="flex justify-between text-[11px] text-[#94A3B8]">
                    <span>Voice Speed</span>
                    <span className="font-mono text-[#F1F5F9]">{project.audio.speed.toFixed(2)}x</span>
                  </span>
                  <input
                    type="range"
                    min={0.75}
                    max={1.35}
                    step={0.05}
                    value={project.audio.speed}
                    onChange={(e) => updateAudio({ speed: Number(e.target.value) })}
                    className="mt-1 w-full"
                  />
                </label>

                <label className="block">
                  <span className="flex justify-between text-[11px] text-[#94A3B8]">
                    <span>Music Bed Volume</span>
                    <span className="font-mono text-[#F1F5F9]">{Math.round(project.audio.musicVolume * 100)}%</span>
                  </span>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={project.audio.musicVolume}
                    onChange={(e) => updateAudio({ musicVolume: Number(e.target.value) })}
                    className="mt-1 w-full"
                  />
                </label>
              </div>
            )}

            {inspectorTab === 'text' && (
              <div className="space-y-3">
                <label className="block">
                  <span className="inline-flex items-center gap-1 text-[11px] text-[#FBBF24]">
                    <Type className="h-3 w-3" /> Heading Overlay
                  </span>
                  <input
                    type="text"
                    value={editingScene.captionOverlay}
                    onChange={(e) => updateScene(editingScene.id, { captionOverlay: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-[#1F2A3E] bg-[#080B14] px-2.5 py-1.5 text-[#F1F5F9]"
                  />
                </label>

                <div>
                  <span className="text-[11px] text-[#94A3B8]">Text Color</span>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {TEXT_COLOR_PRESETS.map((hex) => (
                      <button
                        key={hex}
                        type="button"
                        onClick={() => updateScene(editingScene.id, { textColor: hex })}
                        style={{ backgroundColor: hex }}
                        className={`h-6 w-6 rounded-md border ${
                          (editingScene.textColor || '#FFFFFF') === hex
                            ? 'scale-110 border-[#00D4FF] ring-2 ring-[#00D4FF]'
                            : 'border-black/40'
                        }`}
                      />
                    ))}
                  </div>
                </div>

                <label className="block">
                  <span className="flex justify-between text-[11px] text-[#94A3B8]">
                    <span>Text Size</span>
                    <span className="font-mono text-[#F1F5F9]">{(editingScene.textSize ?? 1).toFixed(2)}x</span>
                  </span>
                  <input
                    type="range"
                    min={0.7}
                    max={1.5}
                    step={0.05}
                    value={editingScene.textSize ?? 1}
                    onChange={(e) => updateScene(editingScene.id, { textSize: Number(e.target.value) })}
                    className="mt-1 w-full"
                  />
                </label>

                <div className="border-t border-[#1F2A3E] pt-2.5 space-y-2">
                  <span className="text-[11px] font-semibold text-[#FBBF24]">Color Grading</span>
                  {(
                    [
                      { key: 'brightness', label: 'Brightness', min: 50, max: 150, def: 100 },
                      { key: 'contrast', label: 'Contrast', min: 50, max: 160, def: 100 },
                      { key: 'saturation', label: 'Saturation', min: 0, max: 200, def: 100 },
                      { key: 'vignette', label: 'Vignette', min: 0, max: 100, def: 0 },
                      { key: 'grain', label: 'Film Grain', min: 0, max: 60, def: 0 },
                    ] as const
                  ).map((fx) => (
                    <label key={fx.key} className="block">
                      <span className="flex justify-between text-[10px] text-[#94A3B8]">
                        <span>{fx.label}</span>
                        <span className="font-mono text-[#F1F5F9]">
                          {editingScene.effects?.[fx.key] ?? fx.def}
                        </span>
                      </span>
                      <input
                        type="range"
                        min={fx.min}
                        max={fx.max}
                        value={editingScene.effects?.[fx.key] ?? fx.def}
                        onChange={(e) => updateEffect({ [fx.key]: Number(e.target.value) })}
                        className="w-full"
                      />
                    </label>
                  ))}
                </div>
              </div>
            )}

            {inspectorTab === 'keyframes' && (
              <div className="space-y-2.5">
                <p className="text-[11px] text-[#94A3B8]">
                  Animate character zoom, slide, rotation, and opacity smoothly across the scene duration.
                </p>
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={addKeyframePair}
                    className="flex-1 rounded-lg bg-[#00D4FF] py-1.5 text-[11px] font-semibold text-[#080B14] hover:bg-[#33DDFF]"
                  >
                    Add Zoom Motion
                  </button>
                  <button
                    type="button"
                    onClick={() => updateScene(editingScene.id, { keyframes: undefined })}
                    className="rounded-lg border border-[#1F2A3E] px-2.5 py-1.5 text-[11px] text-[#94A3B8] hover:text-[#F1F5F9]"
                  >
                    Clear
                  </button>
                </div>

                {(editingScene.keyframes || []).map((kf, i) => (
                  <div key={kf.id} className="space-y-1.5 rounded-lg border border-[#1F2A3E] bg-[#080B14] p-2.5">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-semibold text-[#38BDF8]">
                        {i === 0 ? 'Start (0%)' : 'End (100%)'}
                      </span>
                      <select
                        value={kf.easing}
                        onChange={(e) => {
                          const next = (editingScene.keyframes || []).map((item) =>
                            item.id === kf.id
                              ? { ...item, easing: e.target.value as SceneKeyframe['easing'] }
                              : item
                          );
                          updateScene(editingScene.id, { keyframes: next });
                        }}
                        className="rounded border border-[#1F2A3E] bg-[#080B14] px-1.5 py-0.5 text-[10px] text-[#F1F5F9]"
                      >
                        <option value="linear">linear</option>
                        <option value="ease-in">ease-in</option>
                        <option value="ease-out">ease-out</option>
                        <option value="ease-in-out">ease-in-out</option>
                      </select>
                    </div>
                    <div className="grid grid-cols-2 gap-2 text-[10px]">
                      <label>
                        Scale: {kf.scale.toFixed(2)}x
                        <input
                          type="range"
                          min={0.5}
                          max={1.8}
                          step={0.05}
                          value={kf.scale}
                          onChange={(e) => {
                            const next = (editingScene.keyframes || []).map((item) =>
                              item.id === kf.id ? { ...item, scale: Number(e.target.value) } : item
                            );
                            updateScene(editingScene.id, { keyframes: next });
                          }}
                          className="w-full"
                        />
                      </label>
                      <label>
                        X: {kf.offsetX}px
                        <input
                          type="range"
                          min={-180}
                          max={180}
                          value={kf.offsetX}
                          onChange={(e) => {
                            const next = (editingScene.keyframes || []).map((item) =>
                              item.id === kf.id ? { ...item, offsetX: Number(e.target.value) } : item
                            );
                            updateScene(editingScene.id, { keyframes: next });
                          }}
                          className="w-full"
                        />
                      </label>
                    </div>
                  </div>
                ))}
              </div>
            )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* BOTTOM MULTI-TRACK DRAG-AND-DROP TIMELINE */}
      <EditorTimeline
        project={project}
        currentTime={currentTime}
        totalDuration={totalDuration}
        sceneStartTimes={sceneStartTimes}
        selectedSceneId={selectedSceneId}
        tracks={tracks}
        onToggleTrackFlag={(id, flag) =>
          setTracks((prev) => prev.map((t) => (t.id === id ? { ...t, [flag]: !t[flag] } : t)))
        }
        onSeek={(sec) => {
          setCurrentTime(sec);
          spokenSceneIdRef.current = null;
        }}
        onSelectScene={(id, seekTime) => {
          setSelectedSceneId(id);
          setCurrentTime(seekTime);
          spokenSceneIdRef.current = null;
        }}
        onReorderScene={handleReorderScene}
        onSplitScene={handleSplitScene}
        onDuplicateScene={handleDuplicateScene}
        onDeleteScene={handleDeleteScene}
        onAddScene={() => handleAddScene()}
      />
    </div>
  );
}
