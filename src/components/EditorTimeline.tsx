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
    <div className="flex flex-col overflow-hidden rounded-2xl border border-[#1F2A3E] bg-[#111827] shadow-[0_4px_20px_rgba(0,0,0,0.42)]">
      {/* Timeline Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1F2A3E] bg-[#111827] px-3.5 py-2.5">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={onAddScene}
            disabled={videoLocked}
            title="Add new scene"
            className="inline-flex items-center gap-1 rounded-lg bg-[#00D4FF] px-3 py-1.5 text-[11px] font-semibold text-[#080B14] hover:bg-[#33DDFF] disabled:opacity-40"
          >
            <Plus className="h-3.5 w-3.5" /> Add Scene
          </button>
          <button
            type="button"
            onClick={onSplitScene}
            disabled={!selectedSceneId || videoLocked}
            title="Split selected scene at playhead (S)"
            className="inline-flex items-center gap-1 rounded-lg border border-[#1F2A3E] bg-[#080B14] px-2.5 py-1.5 text-[11px] font-medium text-[#F1F5F9] hover:border-[#A855F7]/55 hover:bg-[#00D4FF]/12 hover:text-[#00D4FF] disabled:opacity-40"
          >
            <Scissors className="h-3 w-3 text-[#00D4FF]" /> Split (S)
          </button>
          <button
            type="button"
            onClick={() => selectedSceneId && onDuplicateScene(selectedSceneId)}
            disabled={!selectedSceneId || videoLocked}
            title="Duplicate scene (Ctrl+D)"
            className="inline-flex items-center gap-1 rounded-lg border border-[#1F2A3E] bg-[#080B14] px-2.5 py-1.5 text-[11px] font-medium text-[#F1F5F9] hover:border-[#A855F7]/55 hover:bg-[#00D4FF]/12 hover:text-[#00D4FF] disabled:opacity-40"
          >
            <Copy className="h-3 w-3 text-[#00D4FF]" /> Duplicate
          </button>
          <button
            type="button"
            onClick={() =>
              selectedIndex > 0 && onReorderScene(selectedIndex, selectedIndex - 1)
            }
            disabled={selectedIndex <= 0 || videoLocked}
            title="Move scene left"
            className="rounded-lg border border-[#1F2A3E] bg-[#080B14] p-1.5 text-[#94A3B8] hover:border-[#A855F7]/55 hover:text-[#00D4FF] disabled:opacity-35"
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
            className="rounded-lg border border-[#1F2A3E] bg-[#080B14] p-1.5 text-[#94A3B8] hover:border-[#A855F7]/55 hover:text-[#00D4FF] disabled:opacity-35"
          >
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => selectedSceneId && onDeleteScene(selectedSceneId)}
            disabled={!selectedSceneId || project.scenes.length <= 1 || videoLocked}
            title="Delete selected scene (Delete)"
            className="inline-flex items-center gap-1 rounded-lg border border-[#F43F5E]/30 bg-[#F43F5E]/12 px-2.5 py-1.5 text-[11px] font-medium text-[#FB7185] hover:bg-[#F43F5E]/22 disabled:opacity-35"
          >
            <Trash2 className="h-3 w-3" /> Delete
          </button>
        </div>

        <div className="flex items-center gap-2 text-[11px] text-[#94A3B8]">
          <span className="hidden font-medium text-[#00D4FF] sm:inline">
            Drag scenes to reorder
          </span>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(0.5, Number((z - 0.25).toFixed(2))))}
            aria-label="Zoom out timeline"
            className="rounded-md p-1 hover:bg-[#00D4FF]/12 hover:text-[#00D4FF]"
          >
            <ZoomOut className="h-3.5 w-3.5" />
          </button>
          <span className="w-10 text-center font-mono font-medium tabular-nums text-[#F1F5F9]">
            {Math.round(zoom * 100)}%
          </span>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(2.5, Number((z + 0.25).toFixed(2))))}
            aria-label="Zoom in timeline"
            className="rounded-md p-1 hover:bg-[#00D4FF]/12 hover:text-[#00D4FF]"
          >
            <ZoomIn className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Track Headers + Scrollable Clips Area */}
      <div className="flex min-w-0 overflow-hidden">
        {/* Left Track Headers */}
        <div className="w-[132px] shrink-0 border-r border-[#1F2A3E] bg-[#111827]">
          <div className="flex h-7 items-center border-b border-[#1F2A3E] px-3 font-mono text-[10px] font-semibold tabular-nums text-[#00D4FF]">
            {fmtTime(currentTime)}
          </div>
          {tracks.map((tr) => (
            <div
              key={tr.id}
              className="flex h-9 items-center justify-between border-b border-[#1A2438] px-2.5 text-[11px]"
            >
              <span className="flex min-w-0 items-center gap-1.5 font-medium text-[#F1F5F9]">
                <span
                  className="h-2.5 w-1.5 shrink-0 rounded-sm"
                  style={{ backgroundColor: tr.color }}
                />
                <span className="truncate">{tr.label}</span>
              </span>
              <span className="flex shrink-0 items-center gap-0.5 text-[#64748B]">
                <button
                  type="button"
                  onClick={() => onToggleTrackFlag(tr.id, 'locked')}
                  title={tr.locked ? 'Unlock track' : 'Lock track'}
                  className="rounded p-0.5 hover:text-[#00D4FF]"
                >
                  {tr.locked ? (
                    <Lock className="h-2.5 w-2.5 text-[#FBBF24]" />
                  ) : (
                    <Unlock className="h-2.5 w-2.5" />
                  )}
                </button>
                {tr.id === 'voice' || tr.id === 'sfx' || tr.id === 'music' ? (
                  <button
                    type="button"
                    onClick={() => onToggleTrackFlag(tr.id, 'muted')}
                    title={tr.muted ? 'Unmute track' : 'Mute track'}
                    className="rounded p-0.5 hover:text-[#00D4FF]"
                  >
                    {tr.muted ? (
                      <VolumeX className="h-2.5 w-2.5 text-[#FB7185]" />
                    ) : (
                      <Volume2 className="h-2.5 w-2.5" />
                    )}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => onToggleTrackFlag(tr.id, 'hidden')}
                    title={tr.hidden ? 'Show track' : 'Hide track'}
                    className="rounded p-0.5 hover:text-[#00D4FF]"
                  >
                    {tr.hidden ? (
                      <EyeOff className="h-2.5 w-2.5 text-[#FB7185]" />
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
        <div className="relative flex-1 overflow-x-auto bg-[#0D1322]">
          <div style={{ width: timelineWidth }} className="relative">
            {/* Time Ruler */}
            <div
              onClick={handleRulerClick}
              className="relative flex h-7 cursor-pointer items-end border-b border-[#1F2A3E] bg-[#080B14]"
            >
              {Array.from({ length: Math.ceil(totalDuration / 2) + 1 }).map((_, idx) => {
                const sec = idx * 2;
                return (
                  <div
                    key={sec}
                    style={{ left: sec * pxPerSec }}
                    className="pointer-events-none absolute bottom-0 flex flex-col items-start"
                  >
                    <span className="mb-0.5 font-mono text-[9px] tabular-nums text-[#94A3B8]">
                      {sec}s
                    </span>
                    <span className="h-1.5 w-px bg-[#1F2A3E]" />
                  </div>
                );
              })}
            </div>

            {/* Playhead vertical line */}
            <div
              style={{ left: currentTime * pxPerSec }}
              className="pointer-events-none absolute bottom-0 top-0 z-20 w-[2px] bg-[#00D4FF]"
            >
              <div className="absolute -left-[4px] top-0 h-2.5 w-2.5 rounded-sm bg-[#00D4FF]" />
            </div>

            {/* Track Rows */}
            {tracks.map((tr) => {
              const dimmed = tr.hidden || tr.muted;
              return (
                <div
                  key={tr.id}
                  className={`relative flex h-9 items-center border-b border-[#1F2A3E] ${
                    dimmed ? 'opacity-35' : ''
                  }`}
                >
                  {tr.id === 'music' ? (
                    <div
                      style={{ width: Math.max(80, totalDuration * pxPerSec) }}
                      className="mx-0.5 flex h-7 items-center overflow-hidden rounded-md border border-[#38BDF8]/35 bg-[#38BDF8]/12 px-2 text-[10px] font-medium text-[#38BDF8]"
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
                            backgroundColor: isSelected ? 'rgba(0, 212, 255, 0.14)' : '#162033',
                            borderColor: isDragOver
                              ? '#A855F7'
                              : isSelected
                              ? '#00D4FF'
                              : `${tr.color}55`,
                          }}
                          title={`${clipContent} (${dur.toFixed(1)}s)${
                            tr.id === 'video' ? ' — Drag to reorder' : ''
                          }`}
                          className={`absolute flex h-7 cursor-pointer items-center overflow-hidden rounded-md border px-1.5 text-[10px] font-medium text-[#F1F5F9] shadow-[0_1px_2px_rgba(0,0,0,0.42)] transition-colors ${
                            isSelected ? 'ring-1 ring-[#00D4FF]/40' : ''
                          } ${
                            tr.id === 'video' && !tr.locked
                              ? 'cursor-grab active:cursor-grabbing'
                              : ''
                          }`}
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
                                      className="w-[3px] shrink-0 rounded-full opacity-80"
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
