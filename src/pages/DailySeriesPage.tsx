import { useEffect, useRef, useState } from 'react';
import {
  Check,
  History,
  Loader2,
  Lock,
  Pause,
  Play,
  Plus,
  Trash2,
  UserCheck,
  Video,
  Volume2,
  VolumeX,
  Wand2,
} from 'lucide-react';
import type {
  CharacterProfile,
  DailySeries,
  ProgressBoardItem,
  SeriesEpisode,
  SeriesScene,
} from '../types/studio';
import { downloadBlobFile } from '../utils/reelRenderer';
import {
  drawSeriesEpisodeFrame,
  loadImage,
  recordSeriesEpisodeToVideoBlob,
} from '../utils/seriesRenderer';
import {
  prefetchSceneVoice,
  setAmbientMusicPlaying,
  speakSceneVoice,
  stopAllVoice,
} from '../utils/voiceEngine';

interface DailySeriesPageProps {
  seriesList: DailySeries[];
  characters: CharacterProfile[];
  onSaveSeries: (series: DailySeries) => void;
  onGenerateEpisode: (
    series: DailySeries,
    dayNumber: number,
    userProgressUpdate: string
  ) => Promise<void>;
  onOpenCharacters: () => void;
  onOpenChat: () => void;
  onNotify: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

export function DailySeriesPage({
  seriesList,
  characters,
  onSaveSeries,
  onGenerateEpisode,
  onOpenCharacters,
  onOpenChat,
  onNotify,
}: DailySeriesPageProps) {
  const [activeSeriesId, setActiveSeriesId] = useState(seriesList[0]?.id || '');
  const activeSeries = seriesList.find((s) => s.id === activeSeriesId) || seriesList[0] || null;

  const [selectedEpisodeId, setSelectedEpisodeId] = useState(
    activeSeries?.episodes[activeSeries.episodes.length - 1]?.id || ''
  );
  const [selectedSceneIdx, setSelectedSceneIdx] = useState(0);
  const [progressInput, setProgressInput] = useState('');
  const [busyGen, setBusyGen] = useState(false);
  const [busyVideo, setBusyVideo] = useState(false);
  const [videoPct, setVideoPct] = useState(0);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showProgressModal, setShowProgressModal] = useState(false);
  const [showHistoryModal, setShowHistoryModal] = useState(false);
  const [draftTitle, setDraftTitle] = useState('');
  const [draftPremise, setDraftPremise] = useState('');
  const [draftTotalDays, setDraftTotalDays] = useState(60);
  const [draftHostId, setDraftHostId] = useState(characters[0]?.id || '');
  const [boardDraft, setBoardDraft] = useState<ProgressBoardItem[]>(
    activeSeries?.progressBoard || []
  );

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [hostImg, setHostImg] = useState<HTMLImageElement | null>(null);
  const [playingVoice, setPlayingVoice] = useState(false);
  const [muted, setMuted] = useState(false);

  const activeEpisode: SeriesEpisode | null =
    activeSeries?.episodes.find((e) => e.id === selectedEpisodeId) ||
    activeSeries?.episodes[activeSeries.episodes.length - 1] ||
    null;

  const hostChar = characters.find((c) => c.id === activeSeries?.hostCharacterId) || characters[0];
  const activeScene = activeEpisode?.scenes[selectedSceneIdx] || activeEpisode?.scenes[0];

  useEffect(() => {
    if (activeSeries && !activeSeries.episodes.some((e) => e.id === selectedEpisodeId)) {
      setSelectedEpisodeId(activeSeries.episodes[activeSeries.episodes.length - 1]?.id || '');
      setSelectedSceneIdx(0);
    }
  }, [activeSeries, selectedEpisodeId]);

  useEffect(() => {
    let alive = true;
    loadImage(hostChar?.referenceImageUrl).then((img) => {
      if (alive) setHostImg(img);
    });
    return () => {
      alive = false;
    };
  }, [hostChar?.referenceImageUrl]);

  useEffect(() => {
    if (!canvasRef.current || !activeSeries || !activeEpisode || !activeScene) return;
    const ctx = canvasRef.current.getContext('2d');
    if (!ctx) return;
    let raf = 0;
    const start = performance.now();
    const loop = (now: number) => {
      const t = ((now - start) / 4800) % 1;
      const g = (selectedSceneIdx + t) / Math.max(1, activeEpisode.scenes.length);
      drawSeriesEpisodeFrame(ctx, 405, 720, activeSeries, activeEpisode, activeScene, hostChar, t, g, hostImg);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [activeEpisode, activeScene, activeSeries, hostChar, hostImg, selectedSceneIdx]);

  useEffect(() => {
    return () => {
      stopAllVoice();
      setAmbientMusicPlaying(false);
    };
  }, []);

  useEffect(() => {
    if (!playingVoice || !activeEpisode || !activeScene || muted) return;
    setAmbientMusicPlaying(true, 0.14);

    // Prefetch next episode scene narration in the background
    const nextScene = activeEpisode.scenes[selectedSceneIdx + 1];
    if (nextScene) {
      prefetchSceneVoice({
        text: nextScene.dialogue,
        voice: activeSeries?.hostCharacterName || 'Aarav',
        language: activeSeries?.language || 'Hinglish',
        mode: 'auto',
      });
    }

    let cancelled = false;
    speakSceneVoice({
      text: activeScene.dialogue,
      voice: activeSeries?.hostCharacterName || 'Aarav',
      language: activeSeries?.language || 'Hinglish',
      volume: 0.95,
      mode: 'auto',
      onEnded: () => {
        if (cancelled) return;
        window.setTimeout(() => {
          if (cancelled) return;
          if (selectedSceneIdx < activeEpisode.scenes.length - 1) {
            setSelectedSceneIdx((i) => i + 1);
          } else {
            setPlayingVoice(false);
            stopAllVoice();
            setAmbientMusicPlaying(false);
          }
        }, 350);
      },
    });
    return () => {
      cancelled = true;
    };
  }, [playingVoice, activeEpisode?.id, activeScene?.id, activeSeries?.id, selectedSceneIdx, muted]);

  const handleCreateSeries = () => {
    if (!draftTitle.trim() || !draftPremise.trim()) {
      onNotify('Enter a series title and premise.', 'error');
      return;
    }
    const host = characters.find((c) => c.id === draftHostId) || characters[0];
    const newSeries: DailySeries = {
      id: `series-${Date.now()}`,
      title: draftTitle.trim(),
      premise: draftPremise.trim(),
      totalDays: Math.max(7, Math.min(365, draftTotalDays || 60)),
      currentDay: 1,
      language: 'Hinglish',
      hostCharacterId: host?.id || 'char-aarav',
      hostCharacterName: host?.name || 'Aarav',
      characterLocked: true,
      backgroundPreset: 'teal-purple-grid',
      backgroundLabel: 'Teal & Purple Blueprint Studio Room',
      floorTheme: 'Warm obsidian grid floor with subtle gold horizon line',
      musicTrack: 'Curious Explainer Pluck (Studio Built-in)',
      progressBoard: [
        { id: `pb-${Date.now()}-1`, label: 'Episodes Done', current: '0', target: String(draftTotalDays) },
        { id: `pb-${Date.now()}-2`, label: 'Current Goal', current: 'Update me', target: 'Real target' },
      ],
      episodes: [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    onSaveSeries(newSeries);
    setActiveSeriesId(newSeries.id);
    setShowCreateModal(false);
    setDraftTitle('');
    setDraftPremise('');
    onNotify(`Created series "${newSeries.title}".`);
  };

  const runEpisodeGen = async (dayNum: number) => {
    if (!activeSeries) return;
    if (!progressInput.trim()) {
      onNotify('Enter today’s real progress update first — AI never invents fake numbers.', 'error');
      return;
    }
    setBusyGen(true);
    try {
      await onGenerateEpisode(activeSeries, dayNum, progressInput.trim());
      setProgressInput('');
    } finally {
      setBusyGen(false);
    }
  };

  const updateEpisode = (patch: Partial<SeriesEpisode>) => {
    if (!activeSeries || !activeEpisode) return;
    onSaveSeries({
      ...activeSeries,
      episodes: activeSeries.episodes.map((e) =>
        e.id === activeEpisode.id ? { ...e, ...patch } : e
      ),
      updatedAt: new Date().toISOString(),
    });
  };

  const handleAddScene = () => {
    if (!activeEpisode) return;
    const nextNum = activeEpisode.scenes.length + 1;
    const newScene: SeriesScene = {
      id: `ss-${Date.now()}`,
      order: nextNum,
      title: `Scene ${nextNum}`,
      duration: 6,
      dialogue: 'Aaj ka ek aur zaroori point suno!',
      expression: 'Smiling & engaged',
      gesture: 'Hand gesture forward',
      graphicOverlay: `BEAT ${nextNum}`,
      highlightedKeywords: ['zaroori'],
      soundEffect: 'Subtle pop',
      backgroundNote: 'Same locked studio room',
      isPreviewGenerated: true,
    };
    updateEpisode({
      scenes: [...activeEpisode.scenes, newScene],
      approvalStatus: 'review',
    });
    setSelectedSceneIdx(activeEpisode.scenes.length);
  };

  const handleGenerateVideo = async () => {
    if (!activeSeries || !activeEpisode) return;
    if (activeEpisode.approvalStatus !== 'approved' && activeEpisode.approvalStatus !== 'rendered') {
      onNotify('Approve the episode before generating the final video.', 'error');
      return;
    }
    setBusyVideo(true);
    setVideoPct(0);
    try {
      const { blob, format } = await recordSeriesEpisodeToVideoBlob(
        activeSeries,
        activeEpisode,
        hostChar,
        (pct) => setVideoPct(pct)
      );
      const name = `${activeSeries.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-day-${String(activeEpisode.dayNumber).padStart(2, '0')}.${format.toLowerCase()}`;
      downloadBlobFile(blob, name);
      updateEpisode({ approvalStatus: 'rendered', renderedAt: new Date().toISOString() });
      onNotify(`Rendered and downloaded ${name}!`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Episode render failed.', 'error');
    } finally {
      setBusyVideo(false);
    }
  };

  const nextDayNum = activeSeries
    ? Math.min(activeSeries.totalDays, (activeSeries.episodes[activeSeries.episodes.length - 1]?.dayNumber || 0) + 1)
    : 1;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-xs font-medium text-[#C084FC]">Continuous 9:16 Storytelling Series</p>
          <h1 className="mt-0.5 text-2xl font-bold tracking-tight text-[#F1F5F9]">
            Daily Animated Series Creator
          </h1>
          <p className="mt-1 text-sm text-[#94A3B8]">
            One connected episode every day with a locked host, reusable room, previous-episode memory, and dynamic real-world Progress Board.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowCreateModal(true)}
            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#2B3A55] bg-[#080B14] px-3.5 py-2 text-xs font-medium text-[#F1F5F9] hover:border-[#A855F7]/55"
          >
            <Plus className="h-3.5 w-3.5 text-[#00D4FF]" />
            Create New Series
          </button>
          <button
            type="button"
            onClick={() => setShowHistoryModal(true)}
            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#2B3A55] bg-[#080B14] px-3.5 py-2 text-xs font-medium text-[#F1F5F9] hover:border-[#A855F7]/55"
          >
            <History className="h-3.5 w-3.5 text-[#00D4FF]" />
            View Episode History
          </button>
        </div>
      </div>

      {/* Series Selector + Locked Identity Bar */}
      {activeSeries && (
        <div className="grid grid-cols-1 gap-4 rounded-2xl border border-[#1F2A3E] bg-[#080B14] p-4 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-5">
            <label className="text-xs text-[#94A3B8]">Active Series</label>
            <select
              value={activeSeries.id}
              onChange={(e) => setActiveSeriesId(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[#1F2A3E] bg-[#111827] px-3 py-2 text-sm font-semibold text-[#F1F5F9] focus:border-[#00D4FF] focus:outline-none"
            >
              {seriesList.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.title} (DAY {String(s.currentDay).padStart(2, '0')}/{s.totalDays})
                </option>
              ))}
            </select>
          </div>
          <div className="flex flex-wrap items-center gap-4 text-xs text-[#CBD5E1] lg:col-span-5">
            <div>
              <span className="text-[#94A3B8]">Permanent Host: </span>
              <span className="font-semibold text-[#C084FC]">{activeSeries.hostCharacterName}</span>
            </div>
            <div>
              <span className="text-[#94A3B8]">Character Lock: </span>
              <span className="text-[#10B981] font-medium">
                {activeSeries.characterLocked ? 'Locked' : 'Unlocked'}
              </span>
            </div>
            <div className="truncate">
              <span className="text-[#94A3B8]">Room: </span>
              <span>{activeSeries.backgroundLabel}</span>
            </div>
          </div>
          <div className="flex items-center justify-end gap-2 lg:col-span-2">
            <button
              type="button"
              onClick={onOpenCharacters}
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#2B3A55] px-3 py-1.5 text-xs font-medium text-[#F1F5F9] hover:border-[#A855F7]/55"
            >
              <UserCheck className="h-3.5 w-3.5" />
              Edit Character
            </button>
          </div>
        </div>
      )}

      {/* Real Daily Progress Input + Episode Generation Controls */}
      {activeSeries && (
        <div className="rounded-2xl border border-[#1F2A3E] bg-[#080B14] p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-[#F1F5F9]">
                Generate Today&apos;s Connected Episode (DAY {String(nextDayNum).padStart(2, '0')}/{activeSeries.totalDays})
              </h2>
              <p className="text-xs text-[#94A3B8]">
                Share what REALLY happened today. AI connects this to the previous episode&apos;s ending without inventing numbers or fake events.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setBoardDraft(structuredClone(activeSeries.progressBoard));
                setShowProgressModal(true);
              }}
              className="whitespace-nowrap rounded-lg border border-[#A855F7]/55 px-3 py-1.5 text-xs font-medium text-[#C084FC] hover:bg-[#00D4FF]/12"
            >
              Update Progress
            </button>
          </div>

          <div className="mt-3 flex flex-col gap-3 lg:flex-row">
            <textarea
              rows={2}
              value={progressInput}
              onChange={(e) => setProgressInput(e.target.value)}
              placeholder='Real update likho — jaise: "Aaj humne character lock aur Progress Board complete kiya, par audio sync mein ek chhota bug aaya."'
              className="flex-1 rounded-xl border border-[#1F2A3E] bg-[#111827] px-3.5 py-2.5 text-sm text-[#F1F5F9] placeholder-[#64748B] focus:border-[#00D4FF] focus:outline-none"
            />
            <div className="flex shrink-0 flex-wrap items-center gap-2 lg:flex-col lg:items-stretch">
              <button
                type="button"
                disabled={busyGen}
                onClick={() => runEpisodeGen(activeSeries.episodes.length === 0 ? 1 : nextDayNum)}
                className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-[#00D4FF] px-4 py-2 text-xs font-semibold text-[#080B14] hover:bg-[#33DDFF] disabled:opacity-50"
              >
                {busyGen ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Wand2 className="h-3.5 w-3.5" />}
                {activeSeries.episodes.length === 0 ? "Generate Today's Episode" : 'Generate Next Episode'}
              </button>
              <button
                type="button"
                disabled={busyGen}
                onClick={() => runEpisodeGen(activeEpisode?.dayNumber || 1)}
                className="inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border border-[#2B3A55] px-4 py-2 text-xs font-medium text-[#F1F5F9] hover:border-[#A855F7]/55 disabled:opacity-50"
              >
                Generate Story
              </button>
            </div>
          </div>

          {activeEpisode && (
            <div className="mt-4 border-t border-[#1F2A3E] pt-3 text-xs text-[#94A3B8]">
              <span className="text-[#C084FC] font-medium">Continuity Memory: </span>
              {activeEpisode.previousEpisodeSummary}
            </div>
          )}
        </div>
      )}

      {/* Main Split: 9:16 Live Preview + Scene Breakdown & Approval */}
      {activeSeries && activeEpisode && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Vertical 9:16 Live Stage */}
          <div className="flex flex-col items-center rounded-2xl border border-[#1F2A3E] bg-[#111827] p-5 lg:col-span-5">
            <canvas
              ref={canvasRef}
              width={405}
              height={720}
              className="h-[520px] w-auto rounded-2xl border border-[#1F2A3E] shadow-2xl"
            />
            <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => {
                  if (playingVoice) {
                    setPlayingVoice(false);
                    stopAllVoice();
                    setAmbientMusicPlaying(false);
                  } else {
                    setPlayingVoice(true);
                  }
                }}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#00D4FF] px-3 py-1.5 text-xs font-semibold text-[#080B14] hover:bg-[#33DDFF]"
              >
                {playingVoice ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                {playingVoice ? 'Pause Voice Preview' : 'Play with Voice'}
              </button>
              <button
                type="button"
                onClick={() => {
                  const next = !muted;
                  setMuted(next);
                  if (next) {
                    stopAllVoice();
                    setAmbientMusicPlaying(false);
                  }
                }}
                aria-label={muted ? 'Unmute audio' : 'Mute audio'}
                className="rounded-lg border border-[#2B3A55] p-1.5 text-[#C084FC] hover:border-[#A855F7]/55"
              >
                {muted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
              </button>
              <button
                type="button"
                onClick={() => {
                  updateEpisode({
                    scenes: activeEpisode.scenes.map((s) => ({ ...s, isPreviewGenerated: true })),
                  });
                  onNotify('Refreshed all 9:16 animated scene previews.');
                }}
                className="rounded-lg border border-[#2B3A55] px-3 py-1.5 text-xs font-medium text-[#F1F5F9] hover:border-[#A855F7]/55"
              >
                Generate Scene Previews
              </button>
              <button
                type="button"
                onClick={onOpenChat}
                className="rounded-lg border border-[#2B3A55] px-3 py-1.5 text-xs font-medium text-[#C084FC] hover:border-[#A855F7]/55"
              >
                Edit via AI Chat
              </button>
            </div>
          </div>

          {/* Episode Script, Scenes & Approval Gate */}
          <div className="space-y-5 lg:col-span-7">
            <div className="rounded-2xl border border-[#1F2A3E] bg-[#080B14] p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2 text-xs text-[#94A3B8]">
                    <span className="font-mono font-semibold text-[#C084FC]">
                      DAY {String(activeEpisode.dayNumber).padStart(2, '0')}/{activeSeries.totalDays}
                    </span>
                    <span>·</span>
                    <span className="capitalize">
                      {activeEpisode.approvalStatus === 'rendered'
                        ? 'Rendered'
                        : activeEpisode.approvalStatus === 'approved'
                        ? 'Approved'
                        : 'Pending Approval'}
                    </span>
                    {activeEpisode.isDemoSample && (
                      <>
                        <span>·</span>
                        <span className="text-[#C084FC]">Sample Starter</span>
                      </>
                    )}
                  </div>
                  <h3 className="mt-1 text-lg font-semibold text-[#F1F5F9]">{activeEpisode.title}</h3>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      updateEpisode({ approvalStatus: 'approved' });
                      onNotify(`DAY ${String(activeEpisode.dayNumber).padStart(2, '0')} episode approved! Video rendering unlocked.`);
                    }}
                    className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg px-3.5 py-2 text-xs font-semibold ${
                      activeEpisode.approvalStatus === 'approved' || activeEpisode.approvalStatus === 'rendered'
                        ? 'border border-[#10B981]/30 bg-[#10B981]/12 text-[#34D399]'
                        : 'bg-[#00D4FF] text-[#080B14] hover:bg-[#33DDFF]'
                    }`}
                  >
                    <Check className="h-3.5 w-3.5" />
                    {activeEpisode.approvalStatus === 'approved' || activeEpisode.approvalStatus === 'rendered'
                      ? 'Episode Approved'
                      : 'Approve Episode'}
                  </button>
                  <button
                    type="button"
                    disabled={
                      busyVideo ||
                      (activeEpisode.approvalStatus !== 'approved' &&
                        activeEpisode.approvalStatus !== 'rendered')
                    }
                    onClick={handleGenerateVideo}
                    className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg bg-[#00D4FF] px-3.5 py-2 text-xs font-semibold text-[#080B14] hover:bg-[#33DDFF] disabled:opacity-40"
                  >
                    {busyVideo ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : activeEpisode.approvalStatus !== 'approved' &&
                      activeEpisode.approvalStatus !== 'rendered' ? (
                      <Lock className="h-3.5 w-3.5" />
                    ) : (
                      <Video className="h-3.5 w-3.5" />
                    )}
                    {busyVideo ? `Rendering ${videoPct}%` : 'Generate Video'}
                  </button>
                </div>
              </div>

              <div className="mt-4 space-y-2.5 text-sm">
                <div>
                  <span className="text-xs font-semibold text-[#C084FC]">Conversational Hindi/Hinglish Script</span>
                  <p className="mt-1 rounded-xl bg-[#111827] p-3 text-sm leading-relaxed text-[#F1F5F9]">
                    {activeEpisode.hindiScript}
                  </p>
                </div>
                <div>
                  <span className="text-xs font-semibold text-[#C084FC]">Next Episode Teaser</span>
                  <p className="mt-0.5 text-xs text-[#94A3B8]">{activeEpisode.nextEpisodeTeaser}</p>
                </div>
              </div>
            </div>

            {/* Scene Preview Cards */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-[#F1F5F9]">
                  Episode Scenes ({activeEpisode.scenes.length})
                </h3>
                <button
                  type="button"
                  onClick={handleAddScene}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#2B3A55] px-3 py-1.5 text-xs font-medium text-[#F1F5F9] hover:border-[#A855F7]/55"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add New Scene
                </button>
              </div>

              {activeEpisode.scenes.map((scene, idx) => (
                <div
                  key={scene.id}
                  onClick={() => setSelectedSceneIdx(idx)}
                  className={`cursor-pointer rounded-2xl border bg-[#080B14] p-4 transition-colors ${
                    selectedSceneIdx === idx
                      ? 'border-[#A855F7]/55'
                      : 'border-[#1F2A3E] hover:border-[#A855F7]/55'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-mono font-semibold text-[#C084FC]">
                      Scene {String(scene.order).padStart(2, '0')} · {scene.title}
                    </span>
                    <span className="font-mono tabular-nums text-[#94A3B8]">{scene.duration}s</span>
                  </div>
                  <textarea
                    rows={2}
                    value={scene.dialogue}
                    onClick={(e) => e.stopPropagation()}
                    onChange={(e) => {
                      const nextScenes = activeEpisode.scenes.map((s) =>
                        s.id === scene.id ? { ...s, dialogue: e.target.value } : s
                      );
                      updateEpisode({ scenes: nextScenes, approvalStatus: 'review' });
                    }}
                    className="mt-2 w-full rounded-xl border border-[#1F2A3E] bg-[#080B14] px-3 py-2 text-sm text-[#F1F5F9] focus:border-[#00D4FF] focus:outline-none"
                  />
                  <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#94A3B8]">
                    <span>Expression: {scene.expression}</span>
                    <span>Gesture: {scene.gesture}</span>
                    <span>SFX: {scene.soundEffect}</span>
                    <span className="text-[#C084FC]">
                      Keywords: {scene.highlightedKeywords.join(', ')}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Create New Series Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-[3px] p-4" role="dialog" aria-modal="true">
          <div className="w-full max-w-lg rounded-2xl border border-[#1F2A3E] bg-[#080B14] p-6">
            <h3 className="text-lg font-semibold text-[#F1F5F9]">Create New Animated Series</h3>
            <div className="mt-4 space-y-4">
              <div>
                <label className="text-xs font-medium text-[#CBD5E1]">Series Title</label>
                <input
                  type="text"
                  value={draftTitle}
                  onChange={(e) => setDraftTitle(e.target.value)}
                  placeholder="e.g., 60 Days to Build My Brand"
                  className="mt-1 w-full rounded-xl border border-[#1F2A3E] bg-[#111827] px-3 py-2 text-sm text-[#F1F5F9] focus:border-[#00D4FF] focus:outline-none"
                />
              </div>
              <div>
                <label className="text-xs font-medium text-[#CBD5E1]">Story Premise</label>
                <textarea
                  rows={3}
                  value={draftPremise}
                  onChange={(e) => setDraftPremise(e.target.value)}
                  placeholder="What real journey will the cartoon host share each day?"
                  className="mt-1 w-full rounded-xl border border-[#1F2A3E] bg-[#111827] px-3 py-2 text-sm text-[#F1F5F9] focus:border-[#00D4FF] focus:outline-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-medium text-[#CBD5E1]">Total Days</label>
                  <input
                    type="number"
                    min={7}
                    max={365}
                    value={draftTotalDays}
                    onChange={(e) => setDraftTotalDays(Number(e.target.value) || 60)}
                    className="mt-1 w-full rounded-xl border border-[#1F2A3E] bg-[#111827] px-3 py-2 font-mono text-sm tabular-nums text-[#F1F5F9] focus:border-[#00D4FF] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-[#CBD5E1]">Locked Host</label>
                  <select
                    value={draftHostId}
                    onChange={(e) => setDraftHostId(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-[#1F2A3E] bg-[#111827] px-3 py-2 text-sm text-[#F1F5F9] focus:border-[#00D4FF] focus:outline-none"
                  >
                    {characters.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
            <div className="mt-6 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="rounded-lg border border-[#2B3A55] px-4 py-2 text-sm text-[#CBD5E1]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleCreateSeries}
                className="rounded-lg bg-[#00D4FF] px-4 py-2 text-sm font-semibold text-[#080B14] hover:bg-[#33DDFF]"
              >
                Create Series
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Dynamic Progress Board Modal */}
      {showProgressModal && activeSeries && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-[3px] p-4" role="dialog" aria-modal="true">
          <div className="w-full max-w-xl rounded-2xl border border-[#1F2A3E] bg-[#080B14] p-6">
            <h3 className="text-lg font-semibold text-[#F1F5F9]">Update Real Progress Board</h3>
            <p className="mt-1 text-xs text-[#94A3B8]">
              Only enter verified real metrics or milestones. This board appears inside the studio room behind your host.
            </p>
            <div className="mt-4 space-y-2.5">
              {boardDraft.map((row, i) => (
                <div key={row.id} className="grid grid-cols-12 gap-2">
                  <input
                    value={row.label}
                    onChange={(e) =>
                      setBoardDraft(boardDraft.map((r, idx) => (idx === i ? { ...r, label: e.target.value } : r)))
                    }
                    placeholder="Metric label"
                    className="col-span-5 rounded-lg border border-[#1F2A3E] bg-[#111827] px-2.5 py-2 text-xs text-[#F1F5F9]"
                  />
                  <input
                    value={row.current}
                    onChange={(e) =>
                      setBoardDraft(boardDraft.map((r, idx) => (idx === i ? { ...r, current: e.target.value } : r)))
                    }
                    placeholder="Current"
                    className="col-span-3 rounded-lg border border-[#1F2A3E] bg-[#111827] px-2.5 py-2 font-mono text-xs text-[#F1F5F9]"
                  />
                  <input
                    value={row.target}
                    onChange={(e) =>
                      setBoardDraft(boardDraft.map((r, idx) => (idx === i ? { ...r, target: e.target.value } : r)))
                    }
                    placeholder="Target"
                    className="col-span-3 rounded-lg border border-[#1F2A3E] bg-[#111827] px-2.5 py-2 font-mono text-xs text-[#F1F5F9]"
                  />
                  <button
                    type="button"
                    onClick={() => setBoardDraft(boardDraft.filter((_, idx) => idx !== i))}
                    className="col-span-1 flex items-center justify-center rounded-lg border border-[#1F2A3E] text-[#94A3B8] hover:text-[#FB7185]"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
              <button
                type="button"
                onClick={() =>
                  setBoardDraft([
                    ...boardDraft,
                    { id: `pb-${Date.now()}`, label: '', current: '', target: '' },
                  ])
                }
                className="inline-flex items-center gap-1 text-xs font-medium text-[#C084FC]"
              >
                <Plus className="h-3.5 w-3.5" /> Add Row
              </button>
            </div>
            <div className="mt-6 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowProgressModal(false)}
                className="rounded-lg border border-[#2B3A55] px-4 py-2 text-sm text-[#CBD5E1]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  onSaveSeries({
                    ...activeSeries,
                    progressBoard: boardDraft,
                    episodes: activeEpisode
                      ? activeSeries.episodes.map((e) =>
                          e.id === activeEpisode.id ? { ...e, boardSnapshot: boardDraft } : e
                        )
                      : activeSeries.episodes,
                    updatedAt: new Date().toISOString(),
                  });
                  setShowProgressModal(false);
                  onNotify('Progress Board updated with real values.');
                }}
                className="rounded-lg bg-[#00D4FF] px-4 py-2 text-sm font-semibold text-[#080B14]"
              >
                Save Progress Board
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Episode History Modal */}
      {showHistoryModal && activeSeries && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-[3px] p-4" role="dialog" aria-modal="true">
          <div className="w-full max-w-xl rounded-2xl border border-[#1F2A3E] bg-[#080B14] p-6">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold text-[#F1F5F9]">Episode History · {activeSeries.title}</h3>
              <button
                type="button"
                onClick={() => setShowHistoryModal(false)}
                className="text-sm text-[#94A3B8] hover:text-[#F1F5F9]"
              >
                Close
              </button>
            </div>
            <div className="mt-4 max-h-96 space-y-2.5 overflow-y-auto">
              {activeSeries.episodes.length === 0 ? (
                <p className="text-sm text-[#94A3B8]">No episodes yet. Enter today&apos;s real progress update to create DAY 01.</p>
              ) : (
                activeSeries.episodes.map((ep) => (
                  <div
                    key={ep.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-[#1F2A3E] bg-[#111827] p-3.5"
                  >
                    <div className="min-w-0">
                      <p className="font-mono text-xs text-[#C084FC]">
                        DAY {String(ep.dayNumber).padStart(2, '0')}/{activeSeries.totalDays} · {ep.approvalStatus}
                      </p>
                      <p className="truncate text-sm font-semibold text-[#F1F5F9]">{ep.title}</p>
                      <p className="truncate text-xs text-[#94A3B8]">{ep.userProgressUpdate}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedEpisodeId(ep.id);
                        setShowHistoryModal(false);
                      }}
                      className="whitespace-nowrap rounded-lg border border-[#2B3A55] px-3 py-1.5 text-xs text-[#F1F5F9] hover:border-[#A855F7]/55"
                    >
                      Open
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
