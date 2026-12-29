import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Download,
  Loader2,
  Mic,
  Pause,
  Play,
  Redo2,
  Save,
  Undo2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { SceneCanvasPreview } from '../components/SceneCanvasPreview';
import type { AudioSettings, ReelProject, SceneItem, TransitionType } from '../types/studio';
import { downloadBlobFile, recordReelToVideoBlob } from '../utils/reelRenderer';
import {
  playSceneTransitionSfx,
  prefetchSceneVoice,
  setAmbientMusicPlaying,
  speakSceneVoice,
  stopAllVoice,
  type VoiceEngineMode,
} from '../utils/voiceEngine';

interface VideoEditorPageProps {
  project: ReelProject | null;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  onUpdateProject: (patch: Partial<ReelProject>) => void;
  onExportCompleted: (fileName: string, format: 'MP4' | 'WEBM', duration: number) => void;
  onOpenExports: () => void;
  onNotify: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

export function VideoEditorPage({
  project,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  onUpdateProject,
  onExportCompleted,
  onOpenExports,
  onNotify,
}: VideoEditorPageProps) {
  const [playing, setPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [selectedSceneId, setSelectedSceneId] = useState<string | null>(
    project?.scenes[0]?.id ?? null
  );
  const [showSubtitles, setShowSubtitles] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [exportPct, setExportPct] = useState(0);
  const [voiceMuted, setVoiceMuted] = useState(false);
  const [voiceEngine, setVoiceEngine] = useState<VoiceEngineMode>('auto');
  const [lastEngineUsed, setLastEngineUsed] = useState<'gemini-tts' | 'browser-tts' | null>(null);
  const [voiceLoading, setVoiceLoading] = useState(false);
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
    if (project && !voiceMuted) {
      setAmbientMusicPlaying(project.audio.musicVolume > 0.02, project.audio.musicVolume);
    }
    const interval = window.setInterval(() => {
      setCurrentTime((prev) => {
        if (!project || project.scenes.length === 0) return prev;
        // Find current scene index and its end time
        let sIdx = 0;
        let sceneEnd = totalDuration;
        for (let i = 0; i < project.scenes.length; i++) {
          const st = sceneStartTimes[i] ?? 0;
          const dur = Math.max(1, (project.scenes[i].trimEnd || project.scenes[i].duration) - (project.scenes[i].trimStart || 0));
          if (prev < st + dur || i === project.scenes.length - 1) {
            sIdx = i;
            sceneEnd = st + dur;
            break;
          }
        }
        const next = prev + 0.1;
        // Hold near the end of the current scene while voiceover is still speaking so narration NEVER cuts off!
        if (!voiceMuted && voiceSpeakingRef.current && !voiceFinishedRef.current && next >= sceneEnd - 0.15) {
          return Math.max(prev, sceneEnd - 0.15);
        }
        // If voice finished early on a long silent scene, smoothly advance to next scene
        if (next >= totalDuration) {
          if (!voiceMuted && voiceSpeakingRef.current && !voiceFinishedRef.current) {
            return totalDuration - 0.1;
          }
          setPlaying(false);
          stopAllVoice();
          setAmbientMusicPlaying(false);
          return 0;
        }
        // Keep last scene active cleanly
        void sIdx;
        return next;
      });
    }, 100);
    return () => window.clearInterval(interval);
  }, [playing, totalDuration, project, voiceMuted, sceneStartTimes]);

  useEffect(() => {
    return () => {
      stopAllVoice();
      setAmbientMusicPlaying(false);
    };
  }, []);

  // Locate active scene at playhead (computed unconditionally for hooks safety)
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
    if (!playing || !project || !activeScene || voiceMuted) return;
    if (spokenSceneIdRef.current === activeScene.id) return;
    spokenSceneIdRef.current = activeScene.id;
    voiceSpeakingRef.current = true;
    voiceFinishedRef.current = false;

    if (project.audio.sfxEnabled) {
      playSceneTransitionSfx(project.audio.sfxVolume);
    }

    // Prefetch NEXT scene voiceover in background for seamless zero-gap playback
    const nextScene = project.scenes[activeSceneIndex + 1];
    if (nextScene) {
      prefetchSceneVoice({
        text: nextScene.voiceover || nextScene.dialogue || nextScene.title,
        voice: project.audio.voiceName,
        gender: project.audio.gender,
        language: project.audio.language,
        mode: voiceEngine,
      });
    }

    const line = activeScene.voiceover || activeScene.dialogue || activeScene.title;
    speakSceneVoice({
      text: line,
      voice: project.audio.voiceName,
      gender: project.audio.gender,
      language: project.audio.language,
      speed: project.audio.speed,
      pitch: project.audio.pitch,
      volume: project.audio.voiceVolume,
      mode: voiceEngine,
      onLoading: (loading) => setVoiceLoading(loading),
      onEngineUsed: (eng) => setLastEngineUsed(eng),
      onEnded: () => {
        voiceSpeakingRef.current = false;
        voiceFinishedRef.current = true;
      },
      onError: (msg) => onNotify(msg, 'info'),
    });
  }, [playing, activeScene?.id, activeSceneIndex, voiceMuted, voiceEngine]);

  if (!project || project.scenes.length === 0 || !activeScene) {
    return (
      <div className="rounded-2xl border border-[#262626] bg-[#171717] p-10 text-center">
        <h2 className="text-lg font-semibold text-white">No storyboard scenes to edit yet</h2>
        <p className="mt-1 text-sm text-[#A1A1A1]">
          Approve a script and create storyboard scenes before opening the timeline editor.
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

  const updateAudio = (patch: Partial<AudioSettings>) => {
    onUpdateProject({
      audio: { ...project.audio, ...patch },
    });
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
      onNotify(`Exported ${fileName} successfully!`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Video export failed.', 'error');
    } finally {
      setExporting(false);
    }
  };

  const tracks = [
    { label: 'Video', color: 'bg-[#1f4d57] border-[#33808f]' },
    { label: 'Characters', color: 'bg-[#3c275e] border-[#664699]' },
    { label: 'Text', color: 'bg-[#4d3f16] border-[#D4AF37]/60' },
    { label: 'Voiceover', color: 'bg-[#1e3a2f] border-emerald-700/60' },
    { label: 'Music', color: 'bg-[#2a2a2a] border-[#454545]' },
    { label: 'SFX', color: 'bg-[#3d251b] border-[#8c5238]' },
    { label: 'Subtitles', color: 'bg-[#1d1d22] border-[#4c4c60]' },
  ];

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white">Video Editor</h1>
          <p className="text-xs text-[#A1A1A1]">
            {project.name} · <span className="tabular-nums">{totalDuration.toFixed(1)}s</span> · {project.aspectRatio}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onUndo}
            disabled={!canUndo}
            title="Undo"
            className="rounded-lg border border-[#2f2f2f] p-2 text-[#CCCCCC] hover:text-white disabled:opacity-30"
          >
            <Undo2 className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={onRedo}
            disabled={!canRedo}
            title="Redo"
            className="rounded-lg border border-[#2f2f2f] p-2 text-[#CCCCCC] hover:text-white disabled:opacity-30"
          >
            <Redo2 className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => onNotify('Timeline changes saved to project.')}
            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#333333] bg-[#171717] px-3 py-2 text-xs font-medium text-white hover:border-[#D4AF37]/50"
          >
            <Save className="h-3.5 w-3.5" />
            Save Changes
          </button>
          <button
            type="button"
            onClick={() => {
              setCurrentTime(0);
              setPlaying(true);
            }}
            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#333333] bg-[#171717] px-3 py-2 text-xs font-medium text-white hover:border-[#D4AF37]/50"
          >
            <Play className="h-3.5 w-3.5 text-[#D4AF37]" />
            Preview Full Video
          </button>
          <button
            type="button"
            disabled={exporting}
            onClick={handleExportVideo}
            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg bg-[#D4AF37] px-4 py-2 text-xs font-semibold text-[#050505] hover:bg-[#F2D98A] disabled:opacity-50"
          >
            {exporting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Download className="h-3.5 w-3.5" />}
            {exporting ? `Exporting ${exportPct}%` : 'Export MP4 / Video'}
          </button>
          <button
            type="button"
            onClick={onOpenExports}
            className="whitespace-nowrap rounded-lg border border-[#2f2f2f] px-3 py-2 text-xs font-medium text-[#F2D98A] hover:bg-[#1a1a1a]"
          >
            Cover &amp; Exports
          </button>
        </div>
      </div>

      {/* Preview + Inspector */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="flex flex-col items-center justify-between rounded-2xl border border-[#262626] bg-[#0e0e0e] p-5 lg:col-span-7">
          <SceneCanvasPreview
            project={project}
            scene={activeScene}
            sceneProgress={sceneProgress}
            globalProgress={currentTime / totalDuration}
            showSubtitles={showSubtitles}
            className={`border border-[#2e2e2e] shadow-xl ${
              project.aspectRatio === '9:16'
                ? 'h-[430px] w-auto'
                : project.aspectRatio === '1:1'
                ? 'h-[360px] w-auto'
                : 'w-full max-w-[560px] h-auto'
            }`}
          />

          {/* Transport Bar */}
          <div className="mt-4 flex w-full max-w-xl items-center gap-3">
            <button
              type="button"
              onClick={() => setPlaying(!playing)}
              aria-label={playing ? 'Pause preview' : 'Play preview'}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#D4AF37] text-[#050505] hover:bg-[#F2D98A]"
            >
              {playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4 pl-0.5" />}
            </button>
            <span className="w-12 font-mono text-xs tabular-nums text-[#F2D98A]">
              {currentTime.toFixed(1)}s
            </span>
            <input
              type="range"
              min={0}
              max={totalDuration}
              step={0.1}
              value={currentTime}
              onChange={(e) => {
                setPlaying(false);
                setCurrentTime(Number(e.target.value));
              }}
              aria-label="Timeline scrubber"
              className="flex-1 accent-[#D4AF37]"
            />
            <span className="w-12 text-right font-mono text-xs tabular-nums text-[#A1A1A1]">
              {totalDuration.toFixed(1)}s
            </span>
            <button
              type="button"
              onClick={() => {
                const next = !voiceMuted;
                setVoiceMuted(next);
                if (next) {
                  stopAllVoice();
                  setAmbientMusicPlaying(false);
                }
              }}
              title={voiceMuted ? 'Unmute preview audio' : 'Mute preview audio'}
              aria-label={voiceMuted ? 'Unmute preview audio' : 'Mute preview audio'}
              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full border ${
                voiceMuted
                  ? 'border-red-700/60 text-red-400'
                  : 'border-[#333333] text-[#F2D98A] hover:border-[#D4AF37]'
              }`}
            >
              {voiceMuted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={() => {
                const line = activeScene.voiceover || activeScene.dialogue || activeScene.title;
                speakSceneVoice({
                  text: line,
                  voice: project.audio.voiceName,
                  gender: project.audio.gender,
                  language: project.audio.language,
                  speed: project.audio.speed,
                  pitch: project.audio.pitch,
                  volume: project.audio.voiceVolume,
                  mode: voiceEngine,
                  onEngineUsed: (eng) => {
                    setLastEngineUsed(eng);
                    onNotify(
                      eng === 'gemini-tts'
                        ? 'Playing Gemini AI voiceover.'
                        : 'Playing instant browser voiceover.'
                    );
                  },
                  onError: (msg) => onNotify(msg, 'info'),
                });
              }}
              className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-lg border border-[#D4AF37]/40 px-2.5 py-2 text-xs font-medium text-[#F2D98A] hover:bg-[#D4AF37]/10"
            >
              <Mic className="h-3.5 w-3.5" />
              Test Voice
            </button>
          </div>
          <div className="mt-2.5 flex flex-wrap items-center justify-center gap-3 text-[11px] text-[#9E9E9E]">
            <label className="inline-flex items-center gap-1.5">
              <span>Voice Engine:</span>
              <select
                value={voiceEngine}
                onChange={(e) => setVoiceEngine(e.target.value as VoiceEngineMode)}
                className="rounded-md border border-[#2f2f2f] bg-[#141414] px-2 py-0.5 text-[11px] text-white"
              >
                <option value="auto">Auto (Gemini TTS → Browser)</option>
                <option value="gemini-tts">Gemini AI TTS</option>
                <option value="browser-tts">Instant Browser Voice</option>
              </select>
            </label>
            {voiceLoading && <span className="text-[#F2D98A]">Loading voice...</span>}
            {!voiceLoading && lastEngineUsed && (
              <span className="text-emerald-400">
                Active audio: {lastEngineUsed === 'gemini-tts' ? 'Gemini AI WAV' : 'Browser Speech'}
              </span>
            )}
          </div>
        </div>

        {/* Right Inspector */}
        <div className="space-y-4 rounded-2xl border border-[#262626] bg-[#171717] p-5 lg:col-span-5">
          <div>
            <p className="text-xs font-medium text-[#F2D98A]">
              Inspector · Scene {editingScene.order}
            </p>
            <h3 className="mt-0.5 text-base font-semibold text-white">{editingScene.title}</h3>
          </div>

          <div className="space-y-3">
            <div>
              <label className="text-xs text-[#B5B5B5]">Kinetic Heading Text</label>
              <input
                type="text"
                value={editingScene.captionOverlay}
                onChange={(e) => updateScene(editingScene.id, { captionOverlay: e.target.value })}
                className="mt-1 w-full rounded-xl border border-[#2e2e2e] bg-[#101010] px-3 py-2 text-sm text-white focus:border-[#D4AF37] focus:outline-none"
              />
            </div>
            <div>
              <label className="text-xs text-[#B5B5B5]">Subtitle / Dialogue</label>
              <textarea
                rows={2}
                value={editingScene.dialogue}
                onChange={(e) => updateScene(editingScene.id, { dialogue: e.target.value })}
                className="mt-1 w-full rounded-xl border border-[#2e2e2e] bg-[#101010] px-3 py-2 text-sm text-white focus:border-[#D4AF37] focus:outline-none"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs text-[#B5B5B5]">Trim End (sec)</label>
                <input
                  type="number"
                  min={2}
                  max={30}
                  value={editingScene.trimEnd || editingScene.duration}
                  onChange={(e) => {
                    const val = Math.max(2, Math.min(30, Number(e.target.value) || 4));
                    updateScene(editingScene.id, { trimEnd: val, duration: val });
                  }}
                  className="mt-1 w-full rounded-xl border border-[#2e2e2e] bg-[#101010] px-3 py-2 font-mono text-sm tabular-nums text-white focus:border-[#D4AF37] focus:outline-none"
                />
              </div>
              <div>
                <label className="text-xs text-[#B5B5B5]">Transition</label>
                <select
                  value={editingScene.transition}
                  onChange={(e) =>
                    updateScene(editingScene.id, { transition: e.target.value as TransitionType })
                  }
                  className="mt-1 w-full rounded-xl border border-[#2e2e2e] bg-[#101010] px-3 py-2 text-sm text-white focus:border-[#D4AF37] focus:outline-none"
                >
                  <option value="zoom">Zoom</option>
                  <option value="slide">Slide</option>
                  <option value="fade">Fade</option>
                  <option value="glitch">Glitch</option>
                  <option value="cut">Hard Cut</option>
                </select>
              </div>
            </div>

            <div className="border-t border-[#242424] pt-3">
              <div className="mb-2 flex items-center gap-2 text-xs font-semibold text-white">
                <Volume2 className="h-3.5 w-3.5 text-[#D4AF37]" />
                Audio Mix
              </div>
              <div className="space-y-2.5 text-xs text-[#A1A1A1]">
                <div>
                  <div className="flex justify-between">
                    <span>Voiceover Volume</span>
                    <span className="font-mono tabular-nums">{Math.round(project.audio.voiceVolume * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={project.audio.voiceVolume}
                    onChange={(e) => updateAudio({ voiceVolume: Number(e.target.value) })}
                    className="mt-1 w-full accent-[#D4AF37]"
                  />
                </div>
                <div>
                  <div className="flex justify-between">
                    <span>Music Volume</span>
                    <span className="font-mono tabular-nums">{Math.round(project.audio.musicVolume * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={project.audio.musicVolume}
                    onChange={(e) => updateAudio({ musicVolume: Number(e.target.value) })}
                    className="mt-1 w-full accent-[#D4AF37]"
                  />
                </div>
                <label className="flex items-center justify-between pt-1">
                  <span>Show Terminal Subtitles</span>
                  <input
                    type="checkbox"
                    checked={showSubtitles}
                    onChange={(e) => setShowSubtitles(e.target.checked)}
                    className="accent-[#D4AF37]"
                  />
                </label>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Multi-Track Timeline */}
      <div className="overflow-x-auto rounded-2xl border border-[#262626] bg-[#111111] p-4">
        <div className="min-w-[680px] space-y-2">
          {tracks.map((track) => (
            <div key={track.label} className="flex items-center gap-3">
              <div className="w-24 shrink-0 text-xs font-medium text-[#A1A1A1]">{track.label}</div>
              <div className="flex flex-1 gap-1.5">
                {track.label === 'Music' ? (
                  <div
                    className={`h-8 flex-1 truncate rounded-md border px-2.5 text-[11px] leading-8 text-[#D4D4D4] ${track.color}`}
                  >
                    {project.audio.musicTrack}
                  </div>
                ) : (
                  project.scenes.map((scene) => {
                    const dur = Math.max(1, (scene.trimEnd || scene.duration) - (scene.trimStart || 0));
                    const isActive = editingScene.id === scene.id;
                    return (
                      <button
                        key={`${track.label}-${scene.id}`}
                        type="button"
                        onClick={() => {
                          setSelectedSceneId(scene.id);
                          let startSec = 0;
                          for (const s of project.scenes) {
                            if (s.id === scene.id) break;
                            startSec += Math.max(1, (s.trimEnd || s.duration) - (s.trimStart || 0));
                          }
                          setCurrentTime(startSec + 0.1);
                        }}
                        style={{ flexGrow: dur }}
                        className={`h-8 min-w-[64px] truncate rounded-md border px-2 text-left text-[11px] font-medium text-white transition-opacity ${track.color} ${
                          isActive ? 'ring-1 ring-[#D4AF37]' : 'opacity-80 hover:opacity-100'
                        }`}
                      >
                        {track.label === 'Video' && `S${scene.order}: ${scene.title}`}
                        {track.label === 'Characters' && scene.characterName}
                        {track.label === 'Text' && (scene.captionOverlay || scene.title)}
                        {track.label === 'Voiceover' && project.audio.voiceName}
                        {track.label === 'SFX' && (scene.soundEffects || 'Cue')}
                        {track.label === 'Subtitles' && scene.dialogue}
                      </button>
                    );
                  })
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
