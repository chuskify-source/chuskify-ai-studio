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

  if (!project) {
    return (
      <div className="rounded-2xl border border-[#262626] bg-[#171717] p-10 text-center">
        <h2 className="text-lg font-semibold text-white">No active project selected</h2>
        <p className="mt-1 text-sm text-[#A1A1A1]">Open a project from Dashboard or My Projects to edit scripts and storyboards.</p>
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
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#A1A1A1]">
            <span>{project.style}</span>
            <span aria-hidden="true">·</span>
            <span>{project.language}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{project.duration}s</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{project.aspectRatio}</span>
          </div>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-white">{project.name}</h1>
        </div>

        {/* Workflow Step Tabs */}
        <div className="flex gap-1 overflow-x-auto rounded-xl border border-[#262626] bg-[#101010] p-1">
          <button
            type="button"
            onClick={() => setTab('script')}
            className={`whitespace-nowrap shrink-0 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors ${
              tab === 'script' ? 'bg-[#D4AF37] text-[#050505]' : 'text-[#A1A1A1] hover:text-white'
            }`}
          >
            1. Script {project.scriptApproved ? '· Approved' : '· Review'}
          </button>
          <button
            type="button"
            onClick={() => setTab('storyboard')}
            className={`whitespace-nowrap shrink-0 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors ${
              tab === 'storyboard' ? 'bg-[#D4AF37] text-[#050505]' : 'text-[#A1A1A1] hover:text-white'
            }`}
          >
            2. Storyboard · {approvedCount}/{project.scenes.length}
          </button>
          <button
            type="button"
            onClick={() => setTab('production')}
            className={`inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors ${
              tab === 'production' ? 'bg-[#D4AF37] text-[#050505]' : 'text-[#A1A1A1] hover:text-white'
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
          <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-[#262626] bg-[#121212] p-3">
            <button
              type="button"
              disabled={busyScriptAction !== null}
              onClick={() => runScriptRefine('regenerate')}
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#2f2f2f] bg-[#181818] px-3 py-1.5 text-xs font-medium text-white hover:border-[#D4AF37]/40 hover:text-[#F2D98A] disabled:opacity-50"
            >
              {busyScriptAction === 'regenerate' ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <RefreshCw className="h-3.5 w-3.5" />}
              Regenerate Script
            </button>
            <button
              type="button"
              disabled={busyScriptAction !== null}
              onClick={() => runScriptRefine('improve_hook')}
              className="whitespace-nowrap rounded-lg border border-[#2f2f2f] bg-[#181818] px-3 py-1.5 text-xs font-medium text-white hover:border-[#D4AF37]/40 hover:text-[#F2D98A] disabled:opacity-50"
            >
              Improve Hook
            </button>
            <button
              type="button"
              disabled={busyScriptAction !== null}
              onClick={() => runScriptRefine('make_funnier')}
              className="whitespace-nowrap rounded-lg border border-[#2f2f2f] bg-[#181818] px-3 py-1.5 text-xs font-medium text-white hover:border-[#D4AF37]/40 hover:text-[#F2D98A] disabled:opacity-50"
            >
              Make It Funnier
            </button>
            <button
              type="button"
              disabled={busyScriptAction !== null}
              onClick={() => runScriptRefine('more_engaging')}
              className="whitespace-nowrap rounded-lg border border-[#2f2f2f] bg-[#181818] px-3 py-1.5 text-xs font-medium text-white hover:border-[#D4AF37]/40 hover:text-[#F2D98A] disabled:opacity-50"
            >
              Make It More Engaging
            </button>
            <button
              type="button"
              disabled={busyScriptAction !== null}
              onClick={() => runScriptRefine('shorten')}
              className="whitespace-nowrap rounded-lg border border-[#2f2f2f] bg-[#181818] px-3 py-1.5 text-xs font-medium text-white hover:border-[#D4AF37]/40 hover:text-[#F2D98A] disabled:opacity-50"
            >
              Shorten Script
            </button>
            <button
              type="button"
              disabled={busyScriptAction !== null}
              onClick={() => runScriptRefine('expand')}
              className="whitespace-nowrap rounded-lg border border-[#2f2f2f] bg-[#181818] px-3 py-1.5 text-xs font-medium text-white hover:border-[#D4AF37]/40 hover:text-[#F2D98A] disabled:opacity-50"
            >
              Expand Script
            </button>
            <div className="flex items-center gap-1.5">
              <select
                value={targetLang}
                onChange={(e) => setTargetLang(e.target.value as ProjectLanguage)}
                aria-label="Target script language"
                className="rounded-lg border border-[#2f2f2f] bg-[#181818] px-2.5 py-1.5 text-xs text-white focus:border-[#D4AF37] focus:outline-none"
              >
                <option value="Hinglish">Hinglish</option>
                <option value="Hindi">Hindi</option>
                <option value="English">English</option>
              </select>
              <button
                type="button"
                disabled={busyScriptAction !== null}
                onClick={() => runScriptRefine('change_language', targetLang)}
                className="whitespace-nowrap rounded-lg border border-[#2f2f2f] bg-[#181818] px-3 py-1.5 text-xs font-medium text-white hover:border-[#D4AF37]/40 hover:text-[#F2D98A] disabled:opacity-50"
              >
                Change Language
              </button>
            </div>
            <button
              type="button"
              onClick={() => setEditingManually(!editingManually)}
              className={`ml-auto inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border px-3 py-1.5 text-xs font-medium ${
                editingManually
                  ? 'border-[#D4AF37] bg-[#D4AF37]/15 text-[#F2D98A]'
                  : 'border-[#2f2f2f] text-[#C4C4C4] hover:text-white'
              }`}
            >
              <Edit3 className="h-3.5 w-3.5" />
              {editingManually ? 'Done Editing' : 'Edit Manually'}
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {SCRIPT_FIELDS.map(({ key, label, rows }) => (
              <div key={key} className="rounded-2xl border border-[#262626] bg-[#171717] p-4">
                <label className="text-xs font-semibold text-[#F2D98A]">{label}</label>
                {editingManually ? (
                  <textarea
                    rows={rows}
                    value={project.script[key]}
                    onChange={(e) => onUpdateScript({ ...project.script, [key]: e.target.value })}
                    className="mt-2 w-full rounded-xl border border-[#2e2e2e] bg-[#0f0f0f] px-3 py-2 text-sm leading-relaxed text-white focus:border-[#D4AF37] focus:outline-none"
                  />
                ) : (
                  <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-[#E2E2E2]">
                    {project.script[key] || 'Not drafted yet.'}
                  </p>
                )}
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#262626] bg-[#111111] p-4">
            <div className="text-sm text-[#A1A1A1]">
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
                    ? 'border border-[#D4AF37]/50 bg-[#D4AF37]/15 text-[#F2D98A]'
                    : 'bg-[#D4AF37] text-[#050505] hover:bg-[#F2D98A]'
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
                className="inline-flex items-center gap-2 whitespace-nowrap rounded-lg border border-[#3a3a3a] bg-[#171717] px-4 py-2 text-sm font-medium text-white hover:border-[#D4AF37]/50 hover:text-[#F2D98A] disabled:opacity-40"
              >
                {busyStoryboard ? <Loader2 className="h-4 w-4 animate-spin" /> : <Wand2 className="h-4 w-4 text-[#D4AF37]" />}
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
          <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-[#262626] bg-[#121212] p-3">
            <button
              type="button"
              onClick={addNewScene}
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg bg-[#D4AF37] px-3.5 py-2 text-xs font-semibold text-[#050505] hover:bg-[#F2D98A]"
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
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#2f2f2f] bg-[#181818] px-3 py-2 text-xs font-medium text-white hover:border-[#D4AF37]/40 hover:text-[#F2D98A] disabled:opacity-40"
            >
              {busyStoryboard ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Wand2 className="h-3.5 w-3.5 text-[#D4AF37]" />}
              AI Rebuild Storyboard
            </button>
            <button
              type="button"
              onClick={handleGenerateAllPreviews}
              className="whitespace-nowrap rounded-lg border border-[#2f2f2f] bg-[#181818] px-3 py-2 text-xs font-medium text-white hover:border-[#D4AF37]/40 hover:text-[#F2D98A]"
            >
              Generate All Previews
            </button>
            <button
              type="button"
              onClick={() => {
                onUpdateScenes(project.scenes.map((s) => ({ ...s, approvalStatus: 'approved' })));
                onNotify('All storyboard scenes approved.');
              }}
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#2f2f2f] bg-[#181818] px-3 py-2 text-xs font-medium text-emerald-300 hover:border-emerald-600/50"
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
              className="whitespace-nowrap rounded-lg border border-[#2f2f2f] bg-[#181818] px-3 py-2 text-xs font-medium text-[#C4C4C4] hover:border-red-900/60 hover:text-red-300"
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
              className="ml-auto inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg bg-[#D4AF37] px-4 py-2 text-xs font-semibold text-[#050505] hover:bg-[#F2D98A] disabled:opacity-40"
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
            <div className="rounded-xl border border-[#D4AF37]/30 bg-[#171308] px-4 py-3 text-xs text-[#F2D98A]">
              Production lock active: {project.scenes.length - approvedCount} scene(s) pending approval
              {!project.scriptApproved ? ' and script approval is still pending' : ''}. Drag scenes to reorder, use AI Chat to request edits, then approve every scene to unlock production.
            </div>
          )}

          {/* Scene Cards */}
          <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
            {project.scenes.map((scene, idx) => {
              const isSelected = selectedSceneId === scene.id;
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
                  className={`flex flex-col overflow-hidden rounded-2xl border bg-[#171717] transition-colors ${
                    isSelected ? 'border-[#D4AF37]/60 gold-glow' : 'border-[#262626] hover:border-[#3b3b3b]'
                  }`}
                >
                  {/* Card Top Bar */}
                  <div className="flex items-center justify-between gap-3 border-b border-[#242424] bg-[#131313] px-4 py-2.5">
                    <div className="flex min-w-0 items-center gap-2">
                      <GripVertical className="h-4 w-4 shrink-0 cursor-grab text-[#666666]" />
                      <span className="font-mono text-xs font-semibold tabular-nums text-[#F2D98A]">
                        Scene {String(scene.order).padStart(2, '0')}
                      </span>
                      <span className="text-[#555555]">·</span>
                      <h3 className="truncate text-sm font-semibold text-white">{scene.title}</h3>
                    </div>
                    <div className="flex shrink-0 items-center gap-1.5 text-xs">
                      <span className="font-mono tabular-nums text-[#A1A1A1]">{scene.duration}s</span>
                      <span className="text-[#555555]">·</span>
                      <span
                        className={
                          scene.approvalStatus === 'approved'
                            ? 'text-emerald-400 font-medium'
                            : scene.approvalStatus === 'needs_revision'
                            ? 'text-amber-400 font-medium'
                            : 'text-[#A1A1A1]'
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
                    <div className="flex flex-col items-center sm:col-span-5">
                      <SceneCanvasPreview
                        project={project}
                        scene={scene}
                        sceneProgress={0.78}
                        globalProgress={(idx + 1) / Math.max(1, project.scenes.length)}
                        className="h-auto w-full max-w-[200px] border border-[#2c2c2c]"
                      />
                    </div>

                    <div className="flex flex-col justify-between gap-3 sm:col-span-7">
                      <div className="space-y-2 text-xs">
                        <div>
                          <span className="text-[#7E7E7E]">Dialogue: </span>
                          <span className="text-[#EAEAEA]">{scene.dialogue}</span>
                        </div>
                        <div>
                          <span className="text-[#7E7E7E]">Voiceover: </span>
                          <span className="text-[#C9C9C9]">{scene.voiceover}</span>
                        </div>
                        <div>
                          <span className="text-[#7E7E7E]">Character: </span>
                          <span className="text-[#F2D98A]">{scene.characterName}</span>
                          <span className="mx-1.5 text-[#444444]">·</span>
                          <span className="text-[#7E7E7E]">BG: </span>
                          <span className="text-[#C9C9C9]">{scene.backgroundLabel}</span>
                        </div>
                        <div>
                          <span className="text-[#7E7E7E]">Camera: </span>
                          <span className="text-[#B8B8B8]">{scene.cameraMovement}</span>
                        </div>
                        <div>
                          <span className="text-[#7E7E7E]">Animation: </span>
                          <span className="text-[#B8B8B8]">{scene.animationInstructions}</span>
                        </div>
                        <div>
                          <span className="text-[#7E7E7E]">SFX: </span>
                          <span className="text-[#B8B8B8]">{scene.soundEffects}</span>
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
                          className="rounded-lg border border-[#2c2c2c] bg-[#101010] px-2 py-1.5 text-xs text-white focus:border-[#D4AF37] focus:outline-none"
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
                          className="rounded-lg border border-[#2c2c2c] bg-[#101010] px-2 py-1.5 text-xs text-white focus:border-[#D4AF37] focus:outline-none"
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
                  <div className="flex flex-wrap items-center gap-1.5 border-t border-[#242424] bg-[#131313] px-4 py-2.5">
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
                      className="rounded-lg border border-[#2e2e2e] px-2.5 py-1 text-xs text-[#E5E5E5] hover:border-[#D4AF37]/40 hover:text-[#F2D98A]"
                    >
                      Generate Preview
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setEditModalScene(scene);
                      }}
                      className="rounded-lg border border-[#2e2e2e] px-2.5 py-1 text-xs text-[#E5E5E5] hover:border-[#D4AF37]/40 hover:text-[#F2D98A]"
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
                      className="rounded-lg border border-[#2e2e2e] p-1.5 text-[#A1A1A1] hover:text-white"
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
                      className="rounded-lg border border-[#2e2e2e] p-1.5 text-[#A1A1A1] hover:text-white disabled:opacity-30"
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
                      className="rounded-lg border border-[#2e2e2e] p-1.5 text-[#A1A1A1] hover:text-white disabled:opacity-30"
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
                      className="rounded-lg border border-[#2e2e2e] p-1.5 text-[#A1A1A1] hover:border-red-900/60 hover:text-red-400"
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
                          ? 'border border-emerald-700/60 bg-emerald-950/40 text-emerald-300'
                          : 'bg-[#D4AF37] text-[#050505] hover:bg-[#F2D98A]'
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
            <div className="rounded-2xl border border-[#D4AF37]/30 bg-[#171308] p-8 text-center">
              <Lock className="mx-auto h-8 w-8 text-[#D4AF37]" />
              <h2 className="mt-3 text-lg font-semibold text-white">Storyboard Approval Required</h2>
              <p className="mx-auto mt-2 max-w-md text-sm text-[#C4C4C4]">
                To keep you in complete creative control, production stays locked until your script and every storyboard scene are approved.
              </p>
              <button
                type="button"
                onClick={() => setTab('storyboard')}
                className="mt-5 rounded-lg bg-[#D4AF37] px-4 py-2 text-sm font-semibold text-[#050505] hover:bg-[#F2D98A]"
              >
                Review Storyboard ({approvedCount}/{project.scenes.length} approved)
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
              <div className="space-y-5 rounded-2xl border border-[#262626] bg-[#171717] p-6 lg:col-span-2">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-semibold text-white">Production Render Queue</h2>
                    <p className="text-xs text-[#A1A1A1]">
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
                        className="inline-flex items-center gap-2 rounded-lg bg-[#D4AF37] px-4 py-2 text-sm font-semibold text-[#050505] hover:bg-[#F2D98A]"
                      >
                        <Play className="h-4 w-4" />
                        Start Production
                      </button>
                    ) : null}

                    {activeJob?.status === 'running' && (
                      <button
                        type="button"
                        onClick={() => onJobAction(activeJob.id, 'pause')}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-[#333333] px-3 py-2 text-xs font-medium text-white hover:bg-[#222222]"
                      >
                        <Pause className="h-3.5 w-3.5" />
                        Pause Rendering
                      </button>
                    )}

                    {activeJob?.status === 'paused' && (
                      <button
                        type="button"
                        onClick={() => onJobAction(activeJob.id, 'resume')}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-[#D4AF37] px-3 py-2 text-xs font-semibold text-[#050505] hover:bg-[#F2D98A]"
                      >
                        <Play className="h-3.5 w-3.5" />
                        Resume Rendering
                      </button>
                    )}

                    {activeJob && (activeJob.status === 'running' || activeJob.status === 'paused') && (
                      <button
                        type="button"
                        onClick={() => onJobAction(activeJob.id, 'cancel')}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-red-900/60 px-3 py-2 text-xs font-medium text-red-300 hover:bg-red-950/40"
                      >
                        <X className="h-3.5 w-3.5" />
                        Cancel Rendering
                      </button>
                    )}

                    {activeJob?.status === 'failed' && (
                      <button
                        type="button"
                        onClick={() => onJobAction(activeJob.id, 'retry')}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-[#D4AF37] px-3 py-2 text-xs font-semibold text-[#050505]"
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
                        <span className="font-medium text-[#F2D98A] capitalize">
                          Status: {activeJob.status}
                        </span>
                        <span className="font-mono tabular-nums text-white">
                          {activeJob.progress}%
                          {activeJob.estimatedSecondsLeft !== null && activeJob.status === 'running'
                            ? ` · ~${activeJob.estimatedSecondsLeft}s left`
                            : ''}
                        </span>
                      </div>
                      <div className="h-2.5 overflow-hidden rounded-full bg-[#242424]">
                        <div
                          className="h-full rounded-full bg-[#D4AF37] transition-all duration-300"
                          style={{ width: `${activeJob.progress}%` }}
                        />
                      </div>
                    </div>

                    <div className="space-y-2">
                      {activeJob.stages.map((st) => (
                        <div
                          key={st.id}
                          className="flex items-center justify-between rounded-xl border border-[#242424] bg-[#121212] px-4 py-2.5"
                        >
                          <div>
                            <p className="text-sm font-medium text-white">{st.label}</p>
                            <p className="text-xs text-[#8A8A8A]">{st.detail}</p>
                          </div>
                          <span
                            className={`text-xs font-medium capitalize ${
                              st.status === 'completed'
                                ? 'text-emerald-400'
                                : st.status === 'running'
                                ? 'text-[#F2D98A]'
                                : st.status === 'failed'
                                ? 'text-red-400'
                                : 'text-[#777777]'
                            }`}
                          >
                            {st.status}
                          </span>
                        </div>
                      ))}
                    </div>

                    {activeJob.status === 'completed' && (
                      <div className="flex flex-wrap items-center gap-3 border-t border-[#262626] pt-4">
                        <button
                          type="button"
                          onClick={onOpenEditor}
                          className="rounded-lg bg-[#D4AF37] px-4 py-2 text-sm font-semibold text-[#050505] hover:bg-[#F2D98A]"
                        >
                          Open Video Editor
                        </button>
                        <button
                          type="button"
                          onClick={onOpenExports}
                          className="rounded-lg border border-[#3a3a3a] px-4 py-2 text-sm font-medium text-white hover:border-[#D4AF37]/50 hover:text-[#F2D98A]"
                        >
                          Go to Export &amp; Cover
                        </button>
                      </div>
                    )}
                  </>
                ) : (
                  <p className="text-sm text-[#A1A1A1]">
                    Click Start Production to queue all {project.scenes.length} approved scenes through the composition pipeline.
                  </p>
                )}
              </div>

              {/* Scene Status Sidebar */}
              <div className="rounded-2xl border border-[#262626] bg-[#171717] p-5">
                <h3 className="text-sm font-semibold text-white">Approved Scenes</h3>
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
                      className="flex items-center justify-between rounded-xl border border-[#242424] bg-[#121212] px-3 py-2 text-xs"
                    >
                      <span className="truncate text-[#E2E2E2]">
                        <span className="font-mono text-[#F2D98A]">{String(sc.order).padStart(2, '0')}.</span>{' '}
                        {sc.title}
                      </span>
                      <span className="ml-2 shrink-0 capitalize text-[#9A9A9A]">{sc.status}</span>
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
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-[#262626] bg-[#171717] p-6">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold text-white">
                Edit Scene {editModalScene.order}
              </h3>
              <button
                type="button"
                onClick={() => setEditModalScene(null)}
                className="text-sm text-[#A1A1A1] hover:text-white"
              >
                Close
              </button>
            </div>
            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="text-xs font-medium text-[#D4D4D4]">Scene Title</label>
                <input
                  type="text"
                  value={editModalScene.title}
                  onChange={(e) => setEditModalScene({ ...editModalScene, title: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-[#2e2e2e] bg-[#101010] px-3 py-2 text-sm text-white focus:border-[#D4AF37] focus:outline-none"
                />
              </div>
              <div>
                <label className="text-xs font-medium text-[#D4D4D4]">Duration (seconds)</label>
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
                  className="mt-1 w-full rounded-xl border border-[#2e2e2e] bg-[#101010] px-3 py-2 font-mono text-sm tabular-nums text-white focus:border-[#D4AF37] focus:outline-none"
                />
              </div>
              <div>
                <label className="text-xs font-medium text-[#D4D4D4]">Transition</label>
                <select
                  value={editModalScene.transition}
                  onChange={(e) =>
                    setEditModalScene({ ...editModalScene, transition: e.target.value as TransitionType })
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
              <div className="sm:col-span-2">
                <label className="text-xs font-medium text-[#D4D4D4]">Kinetic Caption Overlay</label>
                <input
                  type="text"
                  value={editModalScene.captionOverlay}
                  onChange={(e) =>
                    setEditModalScene({ ...editModalScene, captionOverlay: e.target.value })
                  }
                  className="mt-1 w-full rounded-xl border border-[#2e2e2e] bg-[#101010] px-3 py-2 text-sm text-white focus:border-[#D4AF37] focus:outline-none"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="text-xs font-medium text-[#D4D4D4]">Dialogue</label>
                <textarea
                  rows={2}
                  value={editModalScene.dialogue}
                  onChange={(e) => setEditModalScene({ ...editModalScene, dialogue: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-[#2e2e2e] bg-[#101010] px-3 py-2 text-sm text-white focus:border-[#D4AF37] focus:outline-none"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="text-xs font-medium text-[#D4D4D4]">Voiceover</label>
                <textarea
                  rows={2}
                  value={editModalScene.voiceover}
                  onChange={(e) => setEditModalScene({ ...editModalScene, voiceover: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-[#2e2e2e] bg-[#101010] px-3 py-2 text-sm text-white focus:border-[#D4AF37] focus:outline-none"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="text-xs font-medium text-[#D4D4D4]">Animation Instructions</label>
                <textarea
                  rows={2}
                  value={editModalScene.animationInstructions}
                  onChange={(e) =>
                    setEditModalScene({ ...editModalScene, animationInstructions: e.target.value })
                  }
                  className="mt-1 w-full rounded-xl border border-[#2e2e2e] bg-[#101010] px-3 py-2 text-sm text-white focus:border-[#D4AF37] focus:outline-none"
                />
              </div>
              <div>
                <label className="text-xs font-medium text-[#D4D4D4]">Camera Movement</label>
                <input
                  type="text"
                  value={editModalScene.cameraMovement}
                  onChange={(e) =>
                    setEditModalScene({ ...editModalScene, cameraMovement: e.target.value })
                  }
                  className="mt-1 w-full rounded-xl border border-[#2e2e2e] bg-[#101010] px-3 py-2 text-sm text-white focus:border-[#D4AF37] focus:outline-none"
                />
              </div>
              <div>
                <label className="text-xs font-medium text-[#D4D4D4]">Sound Effects</label>
                <input
                  type="text"
                  value={editModalScene.soundEffects}
                  onChange={(e) =>
                    setEditModalScene({ ...editModalScene, soundEffects: e.target.value })
                  }
                  className="mt-1 w-full rounded-xl border border-[#2e2e2e] bg-[#101010] px-3 py-2 text-sm text-white focus:border-[#D4AF37] focus:outline-none"
                />
              </div>
              <label className="flex items-center gap-2 text-xs text-[#D4D4D4] sm:col-span-2">
                <input
                  type="checkbox"
                  checked={Boolean(editModalScene.hasCustomLogo)}
                  onChange={(e) =>
                    setEditModalScene({ ...editModalScene, hasCustomLogo: e.target.checked })
                  }
                  className="accent-[#D4AF37]"
                />
                Show Chuskify AI Studio ending logo badge on this scene
              </label>
            </div>
            <div className="mt-6 flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setEditModalScene(null)}
                className="rounded-lg border border-[#333333] px-4 py-2 text-sm text-[#CCCCCC] hover:text-white"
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
                className="rounded-lg bg-[#D4AF37] px-4 py-2 text-sm font-semibold text-[#050505] hover:bg-[#F2D98A]"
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
