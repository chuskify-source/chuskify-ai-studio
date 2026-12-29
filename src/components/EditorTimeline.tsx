import { useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Copy,
  Eye,
  EyeOff,
  Lock,
  Plus,
  Scissors,
  Trash2,
  Unlock,
  Volume2,
  VolumeX,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { SFX_LIBRARY } from '../data/editorPresets';
import type { ReelProject, SceneItem } from '../types/studio';

export interface TrackState {
  id: 'video' | 'char' | 'text' | 'voice' | 'sfx' | 'music';
  label: string;
  color: string;
  locked: boolean;
  hidden: boolean;
  muted: boolean;
}

interface EditorTimelineProps {
  project: ReelProject;
  currentTime: number;
  totalDuration: number;
  sceneStartTimes: number[];
  selectedSceneId: string | null;
  tracks: TrackState[];
  onToggleTrackFlag: (id: TrackState['id'], flag: 'locked' | 'hidden' | 'muted') => void;
  onSeek: (timeSec: number) => void;
  onSelectScene: (id: string, seekTime: number) => void;
  onReorderScene: (fromIndex: number, toIndex: number) => void;
  onSplitScene: () => void;
  onDuplicateScene: (id: string) => void;
  onDeleteScene: (id: string) => void;
  onAddScene: () => void;
}

function fmtTime(sec: number): string {
  const s = Math.max(0, sec);
  const m = Math.floor(s / 60);
  const r = (s % 60).toFixed(1).padStart(4, '0');
  return `${String(m).padStart(2, '0')}:${r}`;
}

export function EditorTimeline({
  project,
  currentTime,
  totalDuration,
  sceneStartTimes,
  selectedSceneId,
  tracks,
  onToggleTrackFlag,
  onSeek,
  onSelectScene,
  onReorderScene,
  onSplitScene,
  onDuplicateScene,
  onDeleteScene,
  onAddScene,
}: EditorTimelineProps) {
  const [zoom, setZoom] = useState(1);
  const [dragFromIdx, setDragFromIdx] = useState<number | null>(null);
  const [dragOverIdx, setDragOverIdx] = useState<number | null>(null);

  const videoLocked = tracks.find((t) => t.id === 'video')?.locked ?? false;
  const pxPerSec = 26 * zoom;
  const timelineWidth = Math.max(760, Math.round(totalDuration * pxPerSec) + 120);
  const selectedIndex = project.scenes.findIndex((s) => s.id === selectedSceneId);

  const handleRulerClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const sec = Math.max(0, Math.min(totalDuration, x / pxPerSec));
    onSeek(sec);
  };

  return (
    <div className="flex flex-col overflow-hidden rounded-xl border border-[#2a2f3d] bg-[#0e1017]">
      {/* Timeline Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#222733] bg-[#131620] px-3 py-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={onAddScene}
            disabled={videoLocked}
            title="Add new scene"
            className="inline-flex items-center gap-1 rounded-md bg-[#14B8A6] px-2.5 py-1 text-[11px] font-semibold text-[#050505] hover:bg-[#2DD4BF] disabled:opacity-40"
          >
            <Plus className="h-3.5 w-3.5" /> Add Scene
          </button>
          <button
            type="button"
            onClick={onSplitScene}
            disabled={!selectedSceneId || videoLocked}
            title="Split selected scene at playhead (S)"
            className="inline-flex items-center gap-1 rounded-md border border-[#323846] bg-[#181c28] px-2.5 py-1 text-[11px] font-medium text-[#E5E7EB] hover:border-[#D4AF37] disabled:opacity-40"
          >
            <Scissors className="h-3 w-3 text-[#F59E0B]" /> Split (S)
          </button>
          <button
            type="button"
            onClick={() => selectedSceneId && onDuplicateScene(selectedSceneId)}
            disabled={!selectedSceneId || videoLocked}
            title="Duplicate scene (Ctrl+D)"
            className="inline-flex items-center gap-1 rounded-md border border-[#323846] bg-[#181c28] px-2.5 py-1 text-[11px] font-medium text-[#E5E7EB] hover:border-[#8B5CF6] disabled:opacity-40"
          >
            <Copy className="h-3 w-3 text-[#8B5CF6]" /> Duplicate
          </button>
          <button
            type="button"
            onClick={() =>
              selectedIndex > 0 && onReorderScene(selectedIndex, selectedIndex - 1)
            }
            disabled={selectedIndex <= 0 || videoLocked}
            title="Move scene left"
            className="rounded-md border border-[#323846] bg-[#181c28] p-1 text-[#cbd5e1] hover:border-[#D4AF37] disabled:opacity-35"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() =>
              selectedIndex >= 0 &&
              selectedIndex < project.scenes.length - 1 &&
              onReorderScene(selectedIndex, selectedIndex + 1)
            }
            disabled={
              selectedIndex < 0 ||
              selectedIndex >= project.scenes.length - 1 ||
              videoLocked
            }
            title="Move scene right"
            className="rounded-md border border-[#323846] bg-[#181c28] p-1 text-[#cbd5e1] hover:border-[#D4AF37] disabled:opacity-35"
          >
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => selectedSceneId && onDeleteScene(selectedSceneId)}
            disabled={!selectedSceneId || project.scenes.length <= 1 || videoLocked}
            title="Delete selected scene (Delete)"
            className="inline-flex items-center gap-1 rounded-md border border-rose-900/60 bg-rose-950/30 px-2 py-1 text-[11px] font-medium text-rose-300 hover:bg-rose-900/40 disabled:opacity-35"
          >
            <Trash2 className="h-3 w-3" /> Delete
          </button>
        </div>

        <div className="flex items-center gap-2 text-[11px] text-[#a1a7b5]">
          <span className="hidden font-mono tabular-nums text-[#F2D98A] sm:inline">
            Drag scenes left/right to reorder
          </span>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(0.5, Number((z - 0.25).toFixed(2))))}
            aria-label="Zoom out timeline"
            className="rounded p-1 hover:bg-[#1e2330] hover:text-white"
          >
            <ZoomOut className="h-3.5 w-3.5" />
          </button>
          <span className="w-10 text-center font-mono tabular-nums text-white">
            {Math.round(zoom * 100)}%
          </span>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(2.5, Number((z + 0.25).toFixed(2))))}
            aria-label="Zoom in timeline"
            className="rounded p-1 hover:bg-[#1e2330] hover:text-white"
          >
            <ZoomIn className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Track Headers + Scrollable Clips Area */}
      <div className="flex min-w-0 overflow-hidden">
        {/* Left Track Headers */}
        <div className="w-[128px] shrink-0 border-r border-[#222733] bg-[#11141c]">
          <div className="flex h-7 items-center border-b border-[#222733] px-2.5 font-mono text-[10px] tabular-nums text-[#F2D98A]">
            {fmtTime(currentTime)}
          </div>
          {tracks.map((tr) => (
            <div
              key={tr.id}
              className="flex h-9 items-center justify-between border-b border-[#1c212e] px-2 text-[11px]"
            >
              <span className="flex min-w-0 items-center gap-1.5 font-medium text-[#E2E8F0]">
                <span
                  className="h-2.5 w-1.5 shrink-0 rounded-sm"
                  style={{ backgroundColor: tr.color }}
                />
                <span className="truncate">{tr.label}</span>
              </span>
              <span className="flex shrink-0 items-center gap-0.5 text-[#7c8599]">
                <button
                  type="button"
                  onClick={() => onToggleTrackFlag(tr.id, 'locked')}
                  title={tr.locked ? 'Unlock track' : 'Lock track'}
                  className="rounded p-0.5 hover:text-white"
                >
                  {tr.locked ? (
                    <Lock className="h-2.5 w-2.5 text-[#F59E0B]" />
                  ) : (
                    <Unlock className="h-2.5 w-2.5" />
                  )}
                </button>
                {tr.id === 'voice' || tr.id === 'sfx' || tr.id === 'music' ? (
                  <button
                    type="button"
                    onClick={() => onToggleTrackFlag(tr.id, 'muted')}
                    title={tr.muted ? 'Unmute track' : 'Mute track'}
                    className="rounded p-0.5 hover:text-white"
                  >
                    {tr.muted ? (
                      <VolumeX className="h-2.5 w-2.5 text-rose-400" />
                    ) : (
                      <Volume2 className="h-2.5 w-2.5" />
                    )}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => onToggleTrackFlag(tr.id, 'hidden')}
                    title={tr.hidden ? 'Show track' : 'Hide track'}
                    className="rounded p-0.5 hover:text-white"
                  >
                    {tr.hidden ? (
                      <EyeOff className="h-2.5 w-2.5 text-rose-400" />
                    ) : (
                      <Eye className="h-2.5 w-2.5" />
                    )}
                  </button>
                )}
              </span>
            </div>
          ))}
        </div>

        {/* Scrollable Multi-Track Lane */}
        <div className="relative flex-1 overflow-x-auto bg-[#0b0d13]">
          <div style={{ width: timelineWidth }} className="relative">
            {/* Time Ruler */}
            <div
              onClick={handleRulerClick}
              className="relative flex h-7 cursor-pointer items-end border-b border-[#222733] bg-[#0f121a]"
            >
              {Array.from({ length: Math.ceil(totalDuration / 2) + 1 }).map((_, idx) => {
                const sec = idx * 2;
                return (
                  <div
                    key={sec}
                    style={{ left: sec * pxPerSec }}
                    className="pointer-events-none absolute bottom-0 flex flex-col items-start"
                  >
                    <span className="mb-0.5 font-mono text-[9px] tabular-nums text-[#7c8599]">
                      {sec}s
                    </span>
                    <span className="h-1.5 w-px bg-[#334155]" />
                  </div>
                );
              })}
            </div>

            {/* Playhead vertical line */}
            <div
              style={{ left: currentTime * pxPerSec }}
              className="pointer-events-none absolute bottom-0 top-0 z-20 w-[2px] bg-[#D4AF37]"
            >
              <div className="absolute -left-[4px] top-0 h-2.5 w-2.5 rounded-sm bg-[#D4AF37]" />
            </div>

            {/* Track Rows */}
            {tracks.map((tr) => {
              const dimmed = tr.hidden || tr.muted;
              return (
                <div
                  key={tr.id}
                  className={`relative flex h-9 items-center border-b border-[#181c26] ${
                    dimmed ? 'opacity-35' : ''
                  }`}
                >
                  {tr.id === 'music' ? (
                    <div
                      style={{ width: Math.max(80, totalDuration * pxPerSec) }}
                      className="mx-0.5 flex h-7 items-center overflow-hidden rounded-md border border-[#38BDF8]/40 bg-[#38BDF8]/15 px-2 text-[10px] font-medium text-[#7DD3FC]"
                    >
                      <span className="truncate">{project.audio.musicTrack}</span>
                    </div>
                  ) : (
                    project.scenes.map((scene: SceneItem, idx: number) => {
                      const start = sceneStartTimes[idx] ?? 0;
                      const dur = Math.max(
                        1,
                        (scene.trimEnd || scene.duration) - (scene.trimStart || 0)
                      );
                      const clipW = Math.max(38, dur * pxPerSec - 3);
                      const isSelected = scene.id === selectedSceneId;
                      const isDragOver = dragOverIdx === idx && dragFromIdx !== idx;
                      const sfxLabel =
                        SFX_LIBRARY.find((x) => x.id === scene.sfxId)?.label ||
                        (scene.soundEffects ? scene.soundEffects.split(' ')[0] : '—');

                      const clipContent =
                        tr.id === 'video'
                          ? `S${scene.order} · ${scene.title}`
                          : tr.id === 'char'
                          ? `${scene.characterName}${scene.mascotPose ? ` (${scene.mascotPose})` : ''}`
                          : tr.id === 'text'
                          ? scene.captionOverlay || scene.title
                          : tr.id === 'sfx'
                          ? sfxLabel
                          : scene.voiceover || scene.dialogue || scene.title;

                      return (
                        <div
                          key={`${tr.id}-${scene.id}`}
                          draggable={tr.id === 'video' && !tr.locked}
                          onDragStart={() => {
                            if (tr.id !== 'video' || tr.locked) return;
                            setDragFromIdx(idx);
                          }}
                          onDragOver={(e) => {
                            if (tr.id !== 'video' || tr.locked) return;
                            e.preventDefault();
                            setDragOverIdx(idx);
                          }}
                          onDragLeave={() => setDragOverIdx(null)}
                          onDrop={(e) => {
                            e.preventDefault();
                            if (dragFromIdx !== null && dragFromIdx !== idx) {
                              onReorderScene(dragFromIdx, idx);
                            }
                            setDragFromIdx(null);
                            setDragOverIdx(null);
                          }}
                          onDragEnd={() => {
                            setDragFromIdx(null);
                            setDragOverIdx(null);
                          }}
                          onClick={() => onSelectScene(scene.id, start)}
                          style={{
                            left: start * pxPerSec + 1,
                            width: clipW,
                            backgroundColor: `${tr.color}22`,
                            borderColor: isDragOver
                              ? '#F2D98A'
                              : isSelected
                              ? tr.color
                              : `${tr.color}55`,
                          }}
                          title={`${clipContent} (${dur.toFixed(1)}s)${tr.id === 'video' ? ' — Drag to reorder' : ''}`}
                          className={`absolute flex h-7 cursor-pointer items-center overflow-hidden rounded-md border px-1.5 text-[10px] font-medium text-white transition-colors ${
                            isSelected ? 'ring-1 ring-[#F2D98A]/60' : ''
                          } ${tr.id === 'video' && !tr.locked ? 'cursor-grab active:cursor-grabbing' : ''}`}
                        >
                          {tr.id === 'voice' ? (
                            <div className="flex w-full items-center gap-[2px] overflow-hidden">
                              {Array.from({ length: Math.max(6, Math.floor(clipW / 6)) }).map(
                                (_, bi) => {
                                  const h = 25 + Math.abs(Math.sin(bi * 1.4 + idx)) * 68;
                                  return (
                                    <span
                                      key={bi}
                                      style={{ height: `${h}%`, backgroundColor: tr.color }}
                                      className="w-[3px] shrink-0 rounded-full opacity-75"
                                    />
                                  );
                                }
                              )}
                            </div>
                          ) : (
                            <span className="truncate">{clipContent}</span>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
