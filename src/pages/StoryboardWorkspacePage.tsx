import { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  CheckCheck,
  Copy,
  Edit3,
  Film,
  GripVertical,
  Loader2,
  Lock,
  Pause,
  Play,
  Plus,
  RefreshCw,
  RotateCcw,
  Trash2,
  Wand2,
  X,
} from 'lucide-react';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { SceneCanvasPreview } from '../components/SceneCanvasPreview';
import { buildSceneVisualBreakdown } from '../utils/sceneBreakdown';
import type {
  BackgroundPreset,
  CharacterProfile,
  ProjectLanguage,
  ReelProject,
  RenderJob,
  SceneItem,
  ScriptSection,
  TransitionType,
} from '../types/studio';

interface StoryboardWorkspacePageProps {
  project: ReelProject | null;
  characters: CharacterProfile[];
  activeJob: RenderJob | null;
  strictApprovalGate: boolean;
  selectedSceneId: string | null;
  onSelectScene: (sceneId: string | null) => void;
  onUpdateScript: (script: ScriptSection) => void;
  onRefineScript: (
    action:
      | 'regenerate'
      | 'improve_hook'
      | 'make_funnier'
      | 'more_engaging'
      | 'shorten'
      | 'expand'
      | 'change_language',
    targetLanguage?: ProjectLanguage
  ) => Promise<void>;
  onApproveScript: () => void;
  onGenerateStoryboard: () => Promise<void>;
  onUpdateScenes: (scenes: SceneItem[]) => void;
  onStartProduction: () => Promise<void>;
  onJobAction: (jobId: string, action: 'pause' | 'resume' | 'cancel' | 'retry') => Promise<void>;
  onOpenEditor: () => void;
  onOpenExports: () => void;
  onNotify: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

const BACKGROUNDS: Array<{ value: BackgroundPreset; label: string }> = [
  { value: 'teal-purple-grid', label: 'Teal & Purple Blueprint Grid' },
  { value: 'obsidian-gold', label: 'Obsidian & Gold Studio Stage' },
  { value: 'chai-stall', label: 'Evening City Chai Grid' },
  { value: 'neon-terminal', label: 'Deep Purple Data Grid' },
  { value: 'mumbai-night', label: 'Mumbai Night Skyline Grid' },
  { value: 'courtroom-grid', label: 'Clean Editorial Slate Grid' },
];

const SCRIPT_FIELDS: Array<{ key: keyof ScriptSection; label: string; rows: number }> = [
  { key: 'openingHook', label: 'Opening Hook', rows: 2 },
  { key: 'narration', label: 'Narration', rows: 3 },
  { key: 'characterDialogue', label: 'Character Dialogue', rows: 3 },
  { key: 'sceneDescriptions', label: 'Scene Descriptions', rows: 3 },
  { key: 'visualInstructions', label: 'Visual Instructions', rows: 3 },
  { key: 'soundEffects', label: 'Sound Effects', rows: 2 },
  { key: 'musicDirection', label: 'Music Direction', rows: 2 },
  { key: 'endingCta', label: 'Ending CTA', rows: 2 },
];

export function StoryboardWorkspacePage({
  project,
  characters,
  activeJob,
  strictApprovalGate,
  selectedSceneId,
  onSelectScene,
  onUpdateScript,
  onRefineScript,
  onApproveScript,
  onGenerateStoryboard,
  onUpdateScenes,
  onStartProduction,
  onJobAction,
  onOpenEditor,
  onOpenExports,
  onNotify,
}: StoryboardWorkspacePageProps) {
  const [tab, setTab] = useState<'script' | 'storyboard' | 'production'>('storyboard');
  const [editingManually, setEditingManually] = useState(false);
  const [busyScriptAction, setBusyScriptAction] = useState<string | null>(null);
  const [busyStoryboard, setBusyStoryboard] = useState(false);
  const [busyJob, setBusyJob] = useState(false);
  const [editModalScene, setEditModalScene] = useState<SceneItem | null>(null);
  const [deleteSceneId, setDeleteSceneId] = useState<string | null>(null);
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [targetLang, setTargetLang] = useState<ProjectLanguage>(project?.language || 'Hinglish');
  const [playingSceneId, setPlayingSceneId] = useState<string | null>(null);

  if (!project) {
    return (
      <div className="rounded-2xl border border-[#1F2A3E] bg-[#080B14] p-10 text-center">
        <h2 className="text-lg font-semibold text-[#F1F5F9]">No active project selected</h2>
        <p className="mt-1 text-sm text-[#94A3B8]">Open a project from Dashboard or My Projects to edit scripts and storyboards.</p>
      </div>
    );
  }

  const approvedCount = project.scenes.filter((s) => s.approvalStatus === 'approved').length;
  const allApproved =
    project.scriptApproved &&
    project.scenes.length > 0 &&
    approvedCount === project.scenes.length;
  const productionUnlocked = !strictApprovalGate || allApproved;

  const runScriptRefine = async (
    action:
      | 'regenerate'
      | 'improve_hook'
      | 'make_funnier'
      | 'more_engaging'
      | 'shorten'
      | 'expand'
      | 'change_language',
    lang?: ProjectLanguage
  ) => {
    setBusyScriptAction(action);
    try {
      await onRefineScript(action, lang);
    } finally {
      setBusyScriptAction(null);
    }
  };

  const handleReorder = (fromIndex: number, toIndex: number) => {
    if (toIndex < 0 || toIndex >= project.scenes.length || fromIndex === toIndex) return;
    const next = [...project.scenes];
    const [moved] = next.splice(fromIndex, 1);
    next.splice(toIndex, 0, moved);
    onUpdateScenes(next.map((s, idx) => ({ ...s, order: idx + 1 })));
  };

  const updateScene = (id: string, patch: Partial<SceneItem>) => {
    onUpdateScenes(project.scenes.map((s) => (s.id === id ? { ...s, ...patch } : s)));
  };

  const addNewScene = () => {
    const defaultChar = characters[0];
    const nextNum = project.scenes.length + 1;
    const newScene: SceneItem = {
      id: `sc-${Date.now()}`,
      order: nextNum,
      title: `New Scene ${nextNum}`,
      duration: 5,
      dialogue: 'Add punchy dialogue here...',
      voiceover: 'Add narration cue here...',
      characterId: defaultChar?.id || null,
      characterName: defaultChar?.name || 'Aarav',
      backgroundPreset: 'teal-purple-grid',
      backgroundLabel: 'Teal & Purple Blueprint Grid',
      cameraMovement: 'Gentle zoom in',
      animationInstructions: 'Typewriter caption with gold accent reveal',
      soundEffects: 'Soft whoosh',
      visualPrompt: 'Character on dark teal-purple grid background',
      previewImageUrl: defaultChar?.referenceImageUrl,
      transition: 'slide',
      captionOverlay: `BEAT ${nextNum}`,
      approvalStatus: 'pending',
      trimStart: 0,
      trimEnd: 5,
      isPreviewGenerated: false,
    };
    onUpdateScenes([...project.scenes, newScene]);
    onSelectScene(newScene.id);
    setEditModalScene(newScene);
  };

  const duplicateScene = (scene: SceneItem) => {
    const clone: SceneItem = {
      ...scene,
      id: `sc-${Date.now()}`,
      title: `${scene.title} (Copy)`,
      approvalStatus: 'pending',
    };
    const idx = project.scenes.findIndex((s) => s.id === scene.id);
    const next = [...project.scenes];
    next.splice(idx + 1, 0, clone);
    onUpdateScenes(next.map((s, i) => ({ ...s, order: i + 1 })));
    onNotify('Scene duplicated.');
  };

  const handleGenerateAllPreviews = () => {
    onUpdateScenes(
      project.scenes.map((s) => {
        const matchedChar = characters.find((c) => c.id === s.characterId || c.name === s.characterName);
        return {
          ...s,
          isPreviewGenerated: true,
          previewImageUrl: s.previewImageUrl || matchedChar?.referenceImageUrl,
        };
      })
    );
    onNotify('Generated animated Chuskify canvas previews for all scenes.');
  };

  const handleStartProd = async () => {
    setBusyJob(true);
    try {
      await onStartProduction();
      setTab('production');
    } finally {
      setBusyJob(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#94A3B8]">
            <span>{project.style}</span>
            <span aria-hidden="true">·</span>
            <span>{project.language}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{project.duration}s</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{project.aspectRatio}</span>
          </div>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-[#F1F5F9]">{project.name}</h1>
        </div>

        {/* Workflow Step Tabs */}
        <div className="flex gap-1 overflow-x-auto rounded-xl border border-[#1F2A3E] bg-[#111827] p-1">
          <button
            type="button"
            onClick={() => setTab('script')}
            className={`whitespace-nowrap shrink-0 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors ${
              tab === 'script' ? 'bg-[#00D4FF] text-[#080B14]' : 'text-[#94A3B8] hover:text-[#F1F5F9]'
            }`}
          >
            1. Script {project.scriptApproved ? '· Approved' : '· Review'}
          </button>
          <button
            type="button"
            onClick={() => setTab('storyboard')}
            className={`whitespace-nowrap shrink-0 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors ${
              tab === 'storyboard' ? 'bg-[#00D4FF] text-[#080B14]' : 'text-[#94A3B8] hover:text-[#F1F5F9]'
            }`}
          >
            2. Storyboard · {approvedCount}/{project.scenes.length}
          </button>
          <button
            type="button"
            onClick={() => setTab('production')}
            className={`inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors ${
              tab === 'production' ? 'bg-[#00D4FF] text-[#080B14]' : 'text-[#94A3B8] hover:text-[#F1F5F9]'
            }`}
          >
            {!productionUnlocked && <Lock className="h-3.5 w-3.5" />}
            3. Production
          </button>
        </div>
      </div>

      {/* SCRIPT WRITER TAB */}
      {tab === 'script' && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-[#1F2A3E] bg-[#111827] p-3">
            <button
              type="button"
              disabled={busyScriptAction !== null}
              onClick={() => runScriptRefine('regenerate')}
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#1F2A3E] bg-[#080B14] px-3 py-1.5 text-xs font-medium text-[#F1F5F9] hover:border-[#A855F7]/55 hover:text-[#C084FC] disabled:opacity-50"
            >
              {busyScriptAction === 'regenerate' ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <RefreshCw className="h-3.5 w-3.5" />}
              Regenerate Script
            </button>
            <button
              type="button"
              disabled={busyScriptAction !== null}
              onClick={() => runScriptRefine('improve_hook')}
              className="whitespace-nowrap rounded-lg border border-[#1F2A3E] bg-[#080B14] px-3 py-1.5 text-xs font-medium text-[#F1F5F9] hover:border-[#A855F7]/55 hover:text-[#C084FC] disabled:opacity-50"
            >
              Improve Hook
            </button>
            <button
              type="button"
              disabled={busyScriptAction !== null}
              onClick={() => runScriptRefine('make_funnier')}
              className="whitespace-nowrap rounded-lg border border-[#1F2A3E] bg-[#080B14] px-3 py-1.5 text-xs font-medium text-[#F1F5F9] hover:border-[#A855F7]/55 hover:text-[#C084FC] disabled:opacity-50"
            >
              Make It Funnier
            </button>
            <button
              type="button"
              disabled={busyScriptAction !== null}
              onClick={() => runScriptRefine('more_engaging')}
              className="whitespace-nowrap rounded-lg border border-[#1F2A3E] bg-[#080B14] px-3 py-1.5 text-xs font-medium text-[#F1F5F9] hover:border-[#A855F7]/55 hover:text-[#C084FC] disabled:opacity-50"
            >
              Make It More Engaging
            </button>
            <button
              type="button"
              disabled={busyScriptAction !== null}
              onClick={() => runScriptRefine('shorten')}
              className="whitespace-nowrap rounded-lg border border-[#1F2A3E] bg-[#080B14] px-3 py-1.5 text-xs font-medium text-[#F1F5F9] hover:border-[#A855F7]/55 hover:text-[#C084FC] disabled:opacity-50"
            >
              Shorten Script
            </button>
            <button
              type="button"
              disabled={busyScriptAction !== null}
              onClick={() => runScriptRefine('expand')}
              className="whitespace-nowrap rounded-lg border border-[#1F2A3E] bg-[#080B14] px-3 py-1.5 text-xs font-medium text-[#F1F5F9] hover:border-[#A855F7]/55 hover:text-[#C084FC] disabled:opacity-50"
            >
              Expand Script
            </button>
            <div className="flex items-center gap-1.5">
              <select
                value={targetLang}
                onChange={(e) => setTargetLang(e.target.value as ProjectLanguage)}
                aria-label="Target script language"
                className="rounded-lg border border-[#1F2A3E] bg-[#080B14] px-2.5 py-1.5 text-xs text-[#F1F5F9] focus:border-[#00D4FF] focus:outline-none"
              >
                <option value="Hinglish">Hinglish</option>
                <option value="Hindi">Hindi</option>
                <option value="English">English</option>
              </select>
              <button
                type="button"
                disabled={busyScriptAction !== null}
                onClick={() => runScriptRefine('change_language', targetLang)}
                className="whitespace-nowrap rounded-lg border border-[#1F2A3E] bg-[#080B14] px-3 py-1.5 text-xs font-medium text-[#F1F5F9] hover:border-[#A855F7]/55 hover:text-[#C084FC] disabled:opacity-50"
              >
                Change Language
              </button>
            </div>
            <button
              type="button"
              onClick={() => setEditingManually(!editingManually)}
              className={`ml-auto inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border px-3 py-1.5 text-xs font-medium ${
                editingManually
                  ? 'border-[#00D4FF] bg-[#00D4FF]/12 text-[#C084FC]'
                  : 'border-[#1F2A3E] text-[#CBD5E1] hover:text-[#F1F5F9]'
              }`}
            >
              <Edit3 className="h-3.5 w-3.5" />
              {editingManually ? 'Done Editing' : 'Edit Manually'}
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {SCRIPT_FIELDS.map(({ key, label, rows }) => (
              <div key={key} className="rounded-2xl border border-[#1F2A3E] bg-[#080B14] p-4">
                <label className="text-xs font-semibold text-[#C084FC]">{label}</label>
                {editingManually ? (
                  <textarea
                    rows={rows}
                    value={project.script[key]}
                    onChange={(e) => onUpdateScript({ ...project.script, [key]: e.target.value })}
                    className="mt-2 w-full rounded-xl border border-[#1F2A3E] bg-[#080B14] px-3 py-2 text-sm leading-relaxed text-[#F1F5F9] focus:border-[#00D4FF] focus:outline-none"
                  />
                ) : (
                  <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-[#E2E8F0]">
                    {project.script[key] || 'Not drafted yet.'}
                  </p>
                )}
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#1F2A3E] bg-[#111827] p-4">
            <div className="text-sm text-[#94A3B8]">
              {project.scriptApproved
                ? 'Script approved. Ready to divide into storyboard scenes.'
                : 'Review and approve the script before generating the storyboard.'}
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={onApproveScript}
                className={`inline-flex items-center gap-2 whitespace-nowrap rounded-lg px-4 py-2 text-sm font-semibold transition-colors ${
                  project.scriptApproved
                    ? 'border border-[#A855F7]/55 bg-[#00D4FF]/12 text-[#C084FC]'
                    : 'bg-[#00D4FF] text-[#080B14] hover:bg-[#33DDFF]'
                }`}
              >
                <Check className="h-4 w-4" />
                {project.scriptApproved ? 'Script Approved' : 'Approve Script'}
              </button>
              <button
                type="button"
                disabled={!project.scriptApproved || busyStoryboard}
                onClick={async () => {
                  setTab('storyboard');
                  if (project.scenes.length === 0) {
                    setBusyStoryboard(true);
                    try {
                      await onGenerateStoryboard();
                    } finally {
                      setBusyStoryboard(false);
                    }
                  }
                }}
                className="inline-flex items-center gap-2 whitespace-nowrap rounded-lg border border-[#2B3A55] bg-[#080B14] px-4 py-2 text-sm font-medium text-[#F1F5F9] hover:border-[#A855F7]/55 hover:text-[#C084FC] disabled:opacity-40"
              >
                {busyStoryboard ? <Loader2 className="h-4 w-4 animate-spin" /> : <Wand2 className="h-4 w-4 text-[#00D4FF]" />}
                Continue to Storyboard
              </button>
            </div>
          </div>
        </div>
      )}

      {/* STORYBOARD TAB */}
      {tab === 'storyboard' && (
        <div className="space-y-5">
          {/* Global Storyboard Controls */}
          <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-[#1F2A3E] bg-[#111827] p-3">
            <button
              type="button"
              onClick={addNewScene}
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg bg-[#00D4FF] px-3.5 py-2 text-xs font-semibold text-[#080B14] hover:bg-[#33DDFF]"
            >
              <Plus className="h-3.5 w-3.5" />
              Add New Scene
            </button>
            <button
              type="button"
              disabled={!project.scriptApproved || busyStoryboard}
              onClick={async () => {
                setBusyStoryboard(true);
                try {
                  await onGenerateStoryboard();
                } finally {
                  setBusyStoryboard(false);
                }
              }}
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#1F2A3E] bg-[#080B14] px-3 py-2 text-xs font-medium text-[#F1F5F9] hover:border-[#A855F7]/55 hover:text-[#C084FC] disabled:opacity-40"
            >
              {busyStoryboard ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Wand2 className="h-3.5 w-3.5 text-[#00D4FF]" />}
              AI Rebuild Storyboard
            </button>
            <button
              type="button"
              onClick={handleGenerateAllPreviews}
              className="whitespace-nowrap rounded-lg border border-[#1F2A3E] bg-[#080B14] px-3 py-2 text-xs font-medium text-[#F1F5F9] hover:border-[#A855F7]/55 hover:text-[#C084FC]"
            >
              Generate All Previews
            </button>
            <button
              type="button"
              onClick={() => {
                onUpdateScenes(project.scenes.map((s) => ({ ...s, approvalStatus: 'approved' })));
                onNotify('All storyboard scenes approved.');
              }}
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#1F2A3E] bg-[#080B14] px-3 py-2 text-xs font-medium text-[#34D399] hover:border-emerald-600/50"
            >
              <CheckCheck className="h-3.5 w-3.5" />
              Approve All Scenes
            </button>
            <button
              type="button"
              onClick={() => {
                onUpdateScenes(project.scenes.map((s) => ({ ...s, approvalStatus: 'needs_revision' })));
                onNotify('Marked all scenes as needing revision.', 'info');
              }}
              className="whitespace-nowrap rounded-lg border border-[#1F2A3E] bg-[#080B14] px-3 py-2 text-xs font-medium text-[#CBD5E1] hover:border-[#F43F5E]/35 hover:text-[#FB7185]"
            >
              Reject All
            </button>

            <button
              type="button"
              disabled={!productionUnlocked || busyJob}
              onClick={handleStartProd}
              title={
                productionUnlocked
                  ? 'Start production pipeline'
                  : 'Approve script and all scenes before production'
              }
              className="ml-auto inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg bg-[#00D4FF] px-4 py-2 text-xs font-semibold text-[#080B14] hover:bg-[#33DDFF] disabled:opacity-40"
            >
              {!productionUnlocked ? (
                <Lock className="h-3.5 w-3.5" />
              ) : busyJob ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Film className="h-3.5 w-3.5" />
              )}
              Continue to Production
            </button>
          </div>

          {!productionUnlocked && (
            <div className="rounded-xl border border-[#A855F7]/55 bg-[#00D4FF]/12 px-4 py-3 text-xs text-[#C084FC]">
              Production lock active: {project.scenes.length - approvedCount} scene(s) pending approval
              {!project.scriptApproved ? ' and script approval is still pending' : ''}. Drag scenes to reorder, use AI Chat to request edits, then approve every scene to unlock production.
            </div>
          )}

          {/* Scene Cards */}
          <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
            {project.scenes.map((scene, idx) => {
              const isSelected = selectedSceneId === scene.id;
              const isPlayingCard = playingSceneId === scene.id;
              const startSec = project.scenes
                .slice(0, idx)
                .reduce((acc, s) => acc + Math.max(1, (s.trimEnd || s.duration) - (s.trimStart || 0)), 0);
              const breakdown = buildSceneVisualBreakdown(scene, startSec);

              return (
                <article
                  key={scene.id}
                  draggable
                  onDragStart={() => setDraggedId(scene.id)}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => {
                    if (!draggedId || draggedId === scene.id) return;
                    const fromIdx = project.scenes.findIndex((s) => s.id === draggedId);
                    handleReorder(fromIdx, idx);
                    setDraggedId(null);
                  }}
                  onClick={() => onSelectScene(scene.id)}
                  className={`flex flex-col overflow-hidden rounded-2xl border bg-[#111827] transition-colors ${
                    isSelected ? 'border-[#00D4FF] ring-2 ring-[#00D4FF]/30 shadow-lg' : 'border-[#1F2A3E] hover:border-[#A855F7]/55'
                  }`}
                >
                  {/* Card Top Bar */}
                  <div className="flex items-center justify-between gap-3 border-b border-[#1F2A3E] bg-[#0D1322] px-4 py-2.5">
                    <div className="flex min-w-0 items-center gap-2">
                      <GripVertical className="h-4 w-4 shrink-0 cursor-grab text-[#94A3B8]" />
                      <span className="font-mono text-xs font-bold tabular-nums text-[#00D4FF]">
                        Scene {String(scene.order).padStart(2, '0')}
                      </span>
                      <span className="text-[#475569]">·</span>
                      <h3 className="truncate text-sm font-semibold text-[#F1F5F9]">{scene.title}</h3>
                    </div>
                    <div className="flex shrink-0 items-center gap-2 text-xs">
                      <span className="rounded-md border border-[#1F2A3E] bg-[#080B14] px-1.5 py-0.5 font-mono text-[10px] tabular-nums text-[#CBD5E1]">
                        {breakdown.timecode}
                      </span>
                      <span
                        className={
                          scene.approvalStatus === 'approved'
                            ? 'text-[#10B981] font-semibold'
                            : scene.approvalStatus === 'needs_revision'
                            ? 'text-[#F59E0B] font-semibold'
                            : 'text-[#94A3B8]'
                        }
                      >
                        {scene.approvalStatus === 'approved'
                          ? 'Approved'
                          : scene.approvalStatus === 'needs_revision'
                          ? 'Revision'
                          : 'Pending'}
                      </span>
                    </div>
                  </div>

                  {/* Body */}
                  <div className="grid flex-1 grid-cols-1 gap-4 p-4 sm:grid-cols-12">
                    <div className="flex flex-col items-center gap-2 sm:col-span-5">
                      <div className="relative w-full max-w-[215px]">
                        <SceneCanvasPreview
                          project={project}
                          scene={scene}
                          animate={isPlayingCard}
                          sceneProgress={0.72}
                          globalProgress={(idx + 1) / Math.max(1, project.scenes.length)}
                          className="h-auto w-full border border-[#1F2A3E] shadow-md"
                        />
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setPlayingSceneId(isPlayingCard ? null : scene.id);
                          }}
                          className={`absolute bottom-2 right-2 inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[10px] font-bold shadow-lg transition-colors ${
                            isPlayingCard
                              ? 'bg-[#A855F7] text-white hover:bg-[#9333EA]'
                              : 'bg-[#00D4FF] text-[#080B14] hover:bg-[#33DDFF]'
                          }`}
                        >
                          {isPlayingCard ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
                          {isPlayingCard ? 'Pause 2D' : 'Play 2D'}
                        </button>
                      </div>
                      <p className="text-center font-mono text-[10px] text-[#94A3B8]">
                        {scene.duration}s · {breakdown.transitionLabel} CUT
                      </p>
                    </div>

                    <div className="flex flex-col justify-between gap-3 sm:col-span-7">
                      {/* Complete "Is Scene Mein Kya Hoga?" Breakdown */}
                      <div className="space-y-2.5 text-xs">
                        <div className="rounded-xl border border-[#1F2A3E] bg-[#080B14] p-2.5">
                          <p className="text-[10px] font-bold uppercase tracking-wider text-[#00D4FF]">
                            Is Scene Mein Kya Hoga?
                          </p>
                          <p className="mt-1 leading-relaxed text-[#CBD5E1]">{breakdown.environment}</p>
                          <div className="mt-2 flex flex-wrap gap-1">
                            {breakdown.props.map((prop) => (
                              <span
                                key={prop}
                                className="rounded-md border border-[#2B3A55] bg-[#111827] px-1.5 py-0.5 text-[10px] font-medium text-[#C084FC]"
                              >
                                {prop}
                              </span>
                            ))}
                          </div>
                        </div>

                        {/* Dialogue / Voiceover Synced */}
                        <div className="rounded-xl border border-[#1F2A3E] bg-[#0D1322] p-2.5">
                          <p className="text-[10px] font-semibold uppercase tracking-wider text-[#94A3B8]">
                            Bolna (Voiceover &amp; Captions)
                          </p>
                          <p className="mt-0.5 leading-relaxed text-[#F1F5F9]">“{breakdown.spokenLine}”</p>
                        </div>

                        {/* Character Action / Camera / SFX Summary */}
                        <div className="grid grid-cols-1 gap-1.5 text-[11px] sm:grid-cols-2">
                          <div className="rounded-lg border border-[#1F2A3E] bg-[#080B14] px-2.5 py-1.5">
                            <span className="text-[#94A3B8]">Character: </span>
                            <span className="font-medium text-[#F1F5F9]">{scene.characterName}</span>
                            <p className="mt-0.5 text-[10px] text-[#00D4FF]">
                              {breakdown.characterPose} · {breakdown.emotionLabel}
                            </p>
                          </div>
                          <div className="rounded-lg border border-[#1F2A3E] bg-[#080B14] px-2.5 py-1.5">
                            <span className="text-[#94A3B8]">Camera &amp; SFX: </span>
                            <p className="mt-0.5 font-medium text-[#F1F5F9]">{breakdown.cameraLabel}</p>
                            <p className="text-[10px] text-[#C084FC]">🔊 {breakdown.sfxLabel}</p>
                          </div>
                        </div>

                        {/* 4-Beat Second-by-Second Timeline */}
                        <div className="space-y-1 rounded-xl border border-[#1F2A3E] bg-[#080B14] p-2.5">
                          <p className="text-[10px] font-bold uppercase tracking-wider text-[#94A3B8]">
                            Action Beats (0% → 100%)
                          </p>
                          {breakdown.beats.map((b) => (
                            <div key={b.label} className="flex items-start gap-2 text-[11px] leading-snug">
                              <span className="w-[68px] shrink-0 font-mono text-[10px] text-[#00D4FF]">
                                {b.range}
                              </span>
                              <span className="min-w-0 flex-1 text-[#CBD5E1]">
                                <strong className="text-[#F1F5F9]">{b.label}:</strong> {b.detail}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Quick Inline Selectors */}
                      <div className="grid grid-cols-2 gap-2 pt-1">
                        <select
                          aria-label={`Change character for scene ${scene.order}`}
                          value={scene.characterName}
                          onChange={(e) => {
                            const char = characters.find((c) => c.name === e.target.value);
                            updateScene(scene.id, {
                              characterName: e.target.value,
                              characterId: char?.id || null,
                              previewImageUrl: char?.referenceImageUrl || scene.previewImageUrl,
                              approvalStatus: 'pending',
                            });
                          }}
                          className="rounded-lg border border-[#1F2A3E] bg-[#0D1322] px-2 py-1.5 text-xs text-[#F1F5F9] focus:border-[#00D4FF] focus:outline-none"
                        >
                          {characters.map((c) => (
                            <option key={c.id} value={c.name}>
                              {c.name}
                            </option>
                          ))}
                        </select>
                        <select
                          aria-label={`Change background for scene ${scene.order}`}
                          value={scene.backgroundPreset}
                          onChange={(e) => {
                            const preset = BACKGROUNDS.find((b) => b.value === e.target.value);
                            updateScene(scene.id, {
                              backgroundPreset: e.target.value as BackgroundPreset,
                              backgroundLabel: preset?.label || e.target.value,
                              approvalStatus: 'pending',
                            });
                          }}
                          className="rounded-lg border border-[#1F2A3E] bg-[#0D1322] px-2 py-1.5 text-xs text-[#F1F5F9] focus:border-[#00D4FF] focus:outline-none"
                        >
                          {BACKGROUNDS.map((b) => (
                            <option key={b.value} value={b.value}>
                              {b.label}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  </div>

                  {/* Scene Actions Footer */}
                  <div className="flex flex-wrap items-center gap-1.5 border-t border-[#1F2A3E] bg-[#080B14] px-4 py-2.5">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        updateScene(scene.id, {
                          isPreviewGenerated: true,
                          previewImageUrl:
                            scene.previewImageUrl ||
                            characters.find((c) => c.name === scene.characterName)?.referenceImageUrl,
                        });
                        onNotify(`Preview refreshed for Scene ${scene.order}.`);
                      }}
                      className="rounded-lg border border-[#1F2A3E] px-2.5 py-1 text-xs text-[#F1F5F9] hover:border-[#A855F7]/55 hover:text-[#C084FC]"
                    >
                      Generate Preview
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setEditModalScene(scene);
                      }}
                      className="rounded-lg border border-[#1F2A3E] px-2.5 py-1 text-xs text-[#F1F5F9] hover:border-[#A855F7]/55 hover:text-[#C084FC]"
                    >
                      Edit Scene
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        duplicateScene(scene);
                      }}
                      title="Duplicate Scene"
                      className="rounded-lg border border-[#1F2A3E] p-1.5 text-[#94A3B8] hover:text-[#F1F5F9]"
                    >
                      <Copy className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleReorder(idx, idx - 1);
                      }}
                      disabled={idx === 0}
                      title="Move Earlier"
                      className="rounded-lg border border-[#1F2A3E] p-1.5 text-[#94A3B8] hover:text-[#F1F5F9] disabled:opacity-30"
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleReorder(idx, idx + 1);
                      }}
                      disabled={idx === project.scenes.length - 1}
                      title="Move Later"
                      className="rounded-lg border border-[#1F2A3E] p-1.5 text-[#94A3B8] hover:text-[#F1F5F9] disabled:opacity-30"
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setDeleteSceneId(scene.id);
                      }}
                      title="Delete Scene"
                      className="rounded-lg border border-[#1F2A3E] p-1.5 text-[#94A3B8] hover:border-[#F43F5E]/35 hover:text-[#FB7185]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        updateScene(scene.id, {
                          approvalStatus: scene.approvalStatus === 'approved' ? 'pending' : 'approved',
                        });
                      }}
                      className={`ml-auto inline-flex items-center gap-1 whitespace-nowrap rounded-lg px-3 py-1 text-xs font-semibold transition-colors ${
                        scene.approvalStatus === 'approved'
                          ? 'border border-[#10B981]/30 bg-[#10B981]/12 text-[#34D399]'
                          : 'bg-[#00D4FF] text-[#080B14] hover:bg-[#33DDFF]'
                      }`}
                    >
                      <Check className="h-3.5 w-3.5" />
                      {scene.approvalStatus === 'approved' ? 'Approved' : 'Approve Scene'}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      )}

      {/* PRODUCTION PIPELINE TAB */}
      {tab === 'production' && (
        <div className="space-y-6">
          {!productionUnlocked ? (
            <div className="rounded-2xl border border-[#A855F7]/55 bg-[#00D4FF]/12 p-8 text-center">
              <Lock className="mx-auto h-8 w-8 text-[#00D4FF]" />
              <h2 className="mt-3 text-lg font-semibold text-[#F1F5F9]">Storyboard Approval Required</h2>
              <p className="mx-auto mt-2 max-w-md text-sm text-[#CBD5E1]">
                To keep you in complete creative control, production stays locked until your script and every storyboard scene are approved.
              </p>
              <button
                type="button"
                onClick={() => setTab('storyboard')}
                className="mt-5 rounded-lg bg-[#00D4FF] px-4 py-2 text-sm font-semibold text-[#080B14] hover:bg-[#33DDFF]"
              >
                Review Storyboard ({approvedCount}/{project.scenes.length} approved)
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
              <div className="space-y-5 rounded-2xl border border-[#1F2A3E] bg-[#080B14] p-6 lg:col-span-2">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-semibold text-[#F1F5F9]">Production Render Queue</h2>
                    <p className="text-xs text-[#94A3B8]">
                      {activeJob
                        ? `Mode: ${activeJob.mode === 'ffmpeg-remotion' ? 'Server FFmpeg + Remotion' : 'Canvas Composition Package'}`
                        : 'Ready to run approved reel composition'}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {!activeJob || activeJob.status === 'completed' || activeJob.status === 'cancelled' ? (
                      <button
                        type="button"
                        disabled={busyJob}
                        onClick={handleStartProd}
                        className="inline-flex items-center gap-2 rounded-lg bg-[#00D4FF] px-4 py-2 text-sm font-semibold text-[#080B14] hover:bg-[#33DDFF]"
                      >
                        <Play className="h-4 w-4" />
                        Start Production
                      </button>
                    ) : null}

                    {activeJob?.status === 'running' && (
                      <button
                        type="button"
                        onClick={() => onJobAction(activeJob.id, 'pause')}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-[#2B3A55] px-3 py-2 text-xs font-medium text-[#F1F5F9] hover:bg-[#00D4FF]/12"
                      >
                        <Pause className="h-3.5 w-3.5" />
                        Pause Rendering
                      </button>
                    )}

                    {activeJob?.status === 'paused' && (
                      <button
                        type="button"
                        onClick={() => onJobAction(activeJob.id, 'resume')}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-[#00D4FF] px-3 py-2 text-xs font-semibold text-[#080B14] hover:bg-[#33DDFF]"
                      >
                        <Play className="h-3.5 w-3.5" />
                        Resume Rendering
                      </button>
                    )}

                    {activeJob && (activeJob.status === 'running' || activeJob.status === 'paused') && (
                      <button
                        type="button"
                        onClick={() => onJobAction(activeJob.id, 'cancel')}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-[#F43F5E]/35 px-3 py-2 text-xs font-medium text-[#FB7185] hover:bg-[#F43F5E]/12"
                      >
                        <X className="h-3.5 w-3.5" />
                        Cancel Rendering
                      </button>
                    )}

                    {activeJob?.status === 'failed' && (
                      <button
                        type="button"
                        onClick={() => onJobAction(activeJob.id, 'retry')}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-[#00D4FF] px-3 py-2 text-xs font-semibold text-[#080B14]"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        Retry Failed Scene
                      </button>
                    )}
                  </div>
                </div>

                {activeJob ? (
                  <>
                    <div>
                      <div className="mb-2 flex items-center justify-between text-xs">
                        <span className="font-medium text-[#C084FC] capitalize">
                          Status: {activeJob.status}
                        </span>
                        <span className="font-mono tabular-nums text-[#F1F5F9]">
                          {activeJob.progress}%
                          {activeJob.estimatedSecondsLeft !== null && activeJob.status === 'running'
                            ? ` · ~${activeJob.estimatedSecondsLeft}s left`
                            : ''}
                        </span>
                      </div>
                      <div className="h-2.5 overflow-hidden rounded-full bg-[#00D4FF]/12">
                        <div
                          className="h-full rounded-full bg-[#00D4FF] transition-all duration-300"
                          style={{ width: `${activeJob.progress}%` }}
                        />
                      </div>
                    </div>

                    <div className="space-y-2">
                      {activeJob.stages.map((st) => (
                        <div
                          key={st.id}
                          className="flex items-center justify-between rounded-xl border border-[#1F2A3E] bg-[#111827] px-4 py-2.5"
                        >
                          <div>
                            <p className="text-sm font-medium text-[#F1F5F9]">{st.label}</p>
                            <p className="text-xs text-[#94A3B8]">{st.detail}</p>
                          </div>
                          <span
                            className={`text-xs font-medium capitalize ${
                              st.status === 'completed'
                                ? 'text-[#10B981]'
                                : st.status === 'running'
                                ? 'text-[#C084FC]'
                                : st.status === 'failed'
                                ? 'text-[#FB7185]'
                                : 'text-[#94A3B8]'
                            }`}
                          >
                            {st.status}
                          </span>
                        </div>
                      ))}
                    </div>

                    {activeJob.status === 'completed' && (
                      <div className="flex flex-wrap items-center gap-3 border-t border-[#1F2A3E] pt-4">
                        <button
                          type="button"
                          onClick={onOpenEditor}
                          className="rounded-lg bg-[#00D4FF] px-4 py-2 text-sm font-semibold text-[#080B14] hover:bg-[#33DDFF]"
                        >
                          Open Video Editor
                        </button>
                        <button
                          type="button"
                          onClick={onOpenExports}
                          className="rounded-lg border border-[#2B3A55] px-4 py-2 text-sm font-medium text-[#F1F5F9] hover:border-[#A855F7]/55 hover:text-[#C084FC]"
                        >
                          Go to Export &amp; Cover
                        </button>
                      </div>
                    )}
                  </>
                ) : (
                  <p className="text-sm text-[#94A3B8]">
                    Click Start Production to queue all {project.scenes.length} approved scenes through the composition pipeline.
                  </p>
                )}
              </div>

              {/* Scene Status Sidebar */}
              <div className="rounded-2xl border border-[#1F2A3E] bg-[#080B14] p-5">
                <h3 className="text-sm font-semibold text-[#F1F5F9]">Approved Scenes</h3>
                <div className="mt-3 space-y-2">
                  {(activeJob?.sceneStatuses ||
                    project.scenes.map((s) => ({
                      sceneId: s.id,
                      title: s.title,
                      order: s.order,
                      status: 'queued' as const,
                    }))
                  ).map((sc) => (
                    <div
                      key={sc.sceneId}
                      className="flex items-center justify-between rounded-xl border border-[#1F2A3E] bg-[#111827] px-3 py-2 text-xs"
                    >
                      <span className="truncate text-[#E2E8F0]">
                        <span className="font-mono text-[#C084FC]">{String(sc.order).padStart(2, '0')}.</span>{' '}
                        {sc.title}
                      </span>
                      <span className="ml-2 shrink-0 capitalize text-[#94A3B8]">{sc.status}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Scene Edit Modal */}
      {editModalScene && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-[3px] p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-[#1F2A3E] bg-[#080B14] p-6">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold text-[#F1F5F9]">
                Edit Scene {editModalScene.order}
              </h3>
              <button
                type="button"
                onClick={() => setEditModalScene(null)}
                className="text-sm text-[#94A3B8] hover:text-[#F1F5F9]"
              >
                Close
              </button>
            </div>
            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="text-xs font-medium text-[#CBD5E1]">Scene Title</label>
                <input
                  type="text"
                  value={editModalScene.title}
                  onChange={(e) => setEditModalScene({ ...editModalScene, title: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-[#1F2A3E] bg-[#111827] px-3 py-2 text-sm text-[#F1F5F9] focus:border-[#00D4FF] focus:outline-none"
                />
              </div>
              <div>
                <label className="text-xs font-medium text-[#CBD5E1]">Duration (seconds)</label>
                <input
                  type="number"
                  min={2}
                  max={30}
                  value={editModalScene.duration}
                  onChange={(e) =>
                    setEditModalScene({
                      ...editModalScene,
                      duration: Number(e.target.value) || 5,
                      trimEnd: Number(e.target.value) || 5,
                    })
                  }
                  className="mt-1 w-full rounded-xl border border-[#1F2A3E] bg-[#111827] px-3 py-2 font-mono text-sm tabular-nums text-[#F1F5F9] focus:border-[#00D4FF] focus:outline-none"
                />
              </div>
              <div>
                <label className="text-xs font-medium text-[#CBD5E1]">Transition</label>
                <select
                  value={editModalScene.transition}
                  onChange={(e) =>
                    setEditModalScene({ ...editModalScene, transition: e.target.value as TransitionType })
                  }
                  className="mt-1 w-full rounded-xl border border-[#1F2A3E] bg-[#111827] px-3 py-2 text-sm text-[#F1F5F9] focus:border-[#00D4FF] focus:outline-none"
                >
                  <option value="zoom">Zoom</option>
                  <option value="slide">Slide</option>
                  <option value="fade">Fade</option>
                  <option value="glitch">Glitch</option>
                  <option value="cut">Hard Cut</option>
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="text-xs font-medium text-[#CBD5E1]">Kinetic Caption Overlay</label>
                <input
                  type="text"
                  value={editModalScene.captionOverlay}
                  onChange={(e) =>
                    setEditModalScene({ ...editModalScene, captionOverlay: e.target.value })
                  }
                  className="mt-1 w-full rounded-xl border border-[#1F2A3E] bg-[#111827] px-3 py-2 text-sm text-[#F1F5F9] focus:border-[#00D4FF] focus:outline-none"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="text-xs font-medium text-[#CBD5E1]">Dialogue</label>
                <textarea
                  rows={2}
                  value={editModalScene.dialogue}
                  onChange={(e) => setEditModalScene({ ...editModalScene, dialogue: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-[#1F2A3E] bg-[#111827] px-3 py-2 text-sm text-[#F1F5F9] focus:border-[#00D4FF] focus:outline-none"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="text-xs font-medium text-[#CBD5E1]">Voiceover</label>
                <textarea
                  rows={2}
                  value={editModalScene.voiceover}
                  onChange={(e) => setEditModalScene({ ...editModalScene, voiceover: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-[#1F2A3E] bg-[#111827] px-3 py-2 text-sm text-[#F1F5F9] focus:border-[#00D4FF] focus:outline-none"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="text-xs font-medium text-[#CBD5E1]">Animation Instructions</label>
                <textarea
                  rows={2}
                  value={editModalScene.animationInstructions}
                  onChange={(e) =>
                    setEditModalScene({ ...editModalScene, animationInstructions: e.target.value })
                  }
                  className="mt-1 w-full rounded-xl border border-[#1F2A3E] bg-[#111827] px-3 py-2 text-sm text-[#F1F5F9] focus:border-[#00D4FF] focus:outline-none"
                />
              </div>
              <div>
                <label className="text-xs font-medium text-[#CBD5E1]">Camera Movement</label>
                <input
                  type="text"
                  value={editModalScene.cameraMovement}
                  onChange={(e) =>
                    setEditModalScene({ ...editModalScene, cameraMovement: e.target.value })
                  }
                  className="mt-1 w-full rounded-xl border border-[#1F2A3E] bg-[#111827] px-3 py-2 text-sm text-[#F1F5F9] focus:border-[#00D4FF] focus:outline-none"
                />
              </div>
              <div>
                <label className="text-xs font-medium text-[#CBD5E1]">Sound Effects</label>
                <input
                  type="text"
                  value={editModalScene.soundEffects}
                  onChange={(e) =>
                    setEditModalScene({ ...editModalScene, soundEffects: e.target.value })
                  }
                  className="mt-1 w-full rounded-xl border border-[#1F2A3E] bg-[#111827] px-3 py-2 text-sm text-[#F1F5F9] focus:border-[#00D4FF] focus:outline-none"
                />
              </div>
              <label className="flex items-center gap-2 text-xs text-[#CBD5E1] sm:col-span-2">
                <input
                  type="checkbox"
                  checked={Boolean(editModalScene.hasCustomLogo)}
                  onChange={(e) =>
                    setEditModalScene({ ...editModalScene, hasCustomLogo: e.target.checked })
                  }
                  className="accent-[#00D4FF]"
                />
                Show Chuskify AI Studio ending logo badge on this scene
              </label>
            </div>
            <div className="mt-6 flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setEditModalScene(null)}
                className="rounded-lg border border-[#2B3A55] px-4 py-2 text-sm text-[#CBD5E1] hover:text-[#F1F5F9]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  updateScene(editModalScene.id, { ...editModalScene, approvalStatus: 'pending' });
                  setEditModalScene(null);
                  onNotify(`Updated Scene ${editModalScene.order}. Please review & approve.`);
                }}
                className="rounded-lg bg-[#00D4FF] px-4 py-2 text-sm font-semibold text-[#080B14] hover:bg-[#33DDFF]"
              >
                Save Scene
              </button>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteSceneId)}
        title="Delete scene?"
        description="This scene will be removed from the storyboard and remaining scenes will be renumbered."
        confirmLabel="Delete Scene"
        danger
        onConfirm={() => {
          if (deleteSceneId) {
            const next = project.scenes
              .filter((s) => s.id !== deleteSceneId)
              .map((s, i) => ({ ...s, order: i + 1 }));
            onUpdateScenes(next);
            onNotify('Scene removed.');
          }
          setDeleteSceneId(null);
        }}
        onCancel={() => setDeleteSceneId(null)}
      />
    </div>
  );
}
