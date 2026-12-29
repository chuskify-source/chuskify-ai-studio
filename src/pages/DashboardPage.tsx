import {
  ArrowRight,
  Bookmark,
  Clapperboard,
  Film,
  FolderOpen,
  Lightbulb,
  Plus,
  X,
} from 'lucide-react';
import type { ExportedAsset, IdeaItem, NavPage, ReelProject, RenderJob } from '../types/studio';

interface DashboardPageProps {
  projects: ReelProject[];
  ideas: IdeaItem[];
  exportsList: ExportedAsset[];
  jobs: RenderJob[];
  onNavigate: (page: NavPage) => void;
  onOpenProject: (projectId: string, page?: NavPage) => void;
  onGenerateScriptFromIdea: (idea: IdeaItem) => void;
  onToggleSaveIdea: (ideaId: string) => void;
  onRejectIdea: (ideaId: string) => void;
}

const STATUS_LABEL: Record<ReelProject['status'], string> = {
  draft: 'Draft',
  script_review: 'Script review',
  storyboard_review: 'Pending approval',
  approved: 'Ready to export',
  rendering: 'Rendering',
  exported: 'Exported',
  archived: 'Archived',
};

export function DashboardPage({
  projects,
  ideas,
  exportsList,
  jobs,
  onNavigate,
  onOpenProject,
  onGenerateScriptFromIdea,
  onToggleSaveIdea,
  onRejectIdea,
}: DashboardPageProps) {
  const activeProjects = projects.filter((p) => p.status !== 'archived');
  const draftCount = activeProjects.filter((p) => p.status === 'draft').length;
  const pendingApprovals = activeProjects.filter(
    (p) =>
      p.status === 'script_review' ||
      p.status === 'storyboard_review' ||
      p.scenes.some((s) => s.approvalStatus !== 'approved')
  ).length;
  const renderingCount =
    jobs.filter((j) => j.status === 'running' || j.status === 'paused').length ||
    activeProjects.filter((p) => p.status === 'rendering').length;
  const videosCreated = activeProjects.filter((p) => p.status === 'exported' || p.status === 'approved').length;

  const recentProjects = [...activeProjects]
    .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
    .slice(0, 4);

  const visibleIdeas = ideas.filter((i) => !i.rejected).slice(0, 3);

  const metrics = [
    { label: 'Total projects', value: activeProjects.length },
    { label: 'Videos created', value: videosCreated },
    { label: 'Draft projects', value: draftCount },
    { label: 'Pending approvals', value: pendingApprovals },
    { label: 'Rendering projects', value: renderingCount },
    { label: 'Exported videos', value: exportsList.length },
  ];

  return (
    <div className="space-y-8">
      {/* Studio Hero Strip */}
      <section className="grid grid-cols-1 items-stretch gap-6 lg:grid-cols-12">
        <div className="relative overflow-hidden rounded-2xl border border-[#262626] bg-[#111111] lg:col-span-8">
          <img
            src="/src/assets/images/chuskify_scene_studio_1798571259337.jpg"
            alt="Chuskify AI Studio dark obsidian and gold production stage"
            referrerPolicy="no-referrer"
            className="h-56 w-full object-cover opacity-55 lg:h-full lg:min-h-[260px]"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#050505] via-[#050505]/70 to-transparent" />
          <div className="relative flex h-full flex-col justify-end p-6 lg:absolute lg:inset-0 lg:p-8">
            <p className="text-xs font-medium text-[#F2D98A]">AI Reel Maker Workspace</p>
            <h1 className="mt-1.5 max-w-xl text-2xl font-bold tracking-tight text-white lg:text-3xl">
              Direct every reel from first spark to final MP4.
            </h1>
            <p className="mt-2 max-w-lg text-sm leading-relaxed text-[#C9C9C9]">
              Generate ideas, approve scripts, review every storyboard scene with AI Chat, and compose animated explainers under your creative control.
            </p>
            <div className="mt-5 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onNavigate('create')}
                className="inline-flex items-center gap-2 whitespace-nowrap shrink-0 rounded-lg bg-[#D4AF37] px-4 py-2.5 text-sm font-semibold text-[#050505] transition-colors hover:bg-[#F2D98A]"
              >
                <Plus className="h-4 w-4" />
                Create New Reel
              </button>
              <button
                type="button"
                onClick={() => onNavigate('idea-lab')}
                className="inline-flex items-center gap-2 whitespace-nowrap shrink-0 rounded-lg border border-[#3a3a3a] bg-[#141414]/90 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:border-[#D4AF37]/50 hover:text-[#F2D98A]"
              >
                <Lightbulb className="h-4 w-4" />
                Open AI Idea Lab
              </button>
            </div>
          </div>
        </div>

        {/* Quick Actions Panel */}
        <div className="flex flex-col justify-between rounded-2xl border border-[#262626] bg-[#171717] p-6 lg:col-span-4">
          <div>
            <h2 className="text-base font-semibold text-white">Quick Actions</h2>
            <p className="mt-1 text-xs text-[#A1A1A1]">Jump straight into your active studio flow</p>
          </div>
          <div className="mt-5 grid grid-cols-1 gap-2.5">
            <button
              type="button"
              onClick={() => onNavigate('create')}
              className="flex items-center justify-between rounded-xl border border-[#262626] bg-[#111111] px-4 py-3 text-left text-sm font-medium text-white transition-colors hover:border-[#D4AF37]/40 hover:bg-[#1a1a1a]"
            >
              <span className="flex items-center gap-2.5">
                <Plus className="h-4 w-4 text-[#D4AF37]" />
                Create New Reel
              </span>
              <ArrowRight className="h-4 w-4 text-[#777777]" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('idea-lab')}
              className="flex items-center justify-between rounded-xl border border-[#262626] bg-[#111111] px-4 py-3 text-left text-sm font-medium text-white transition-colors hover:border-[#D4AF37]/40 hover:bg-[#1a1a1a]"
            >
              <span className="flex items-center gap-2.5">
                <Lightbulb className="h-4 w-4 text-[#D4AF37]" />
                Generate Ideas
              </span>
              <ArrowRight className="h-4 w-4 text-[#777777]" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('projects')}
              className="flex items-center justify-between rounded-xl border border-[#262626] bg-[#111111] px-4 py-3 text-left text-sm font-medium text-white transition-colors hover:border-[#D4AF37]/40 hover:bg-[#1a1a1a]"
            >
              <span className="flex items-center gap-2.5">
                <FolderOpen className="h-4 w-4 text-[#D4AF37]" />
                Open Projects
              </span>
              <ArrowRight className="h-4 w-4 text-[#777777]" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('editor')}
              className="flex items-center justify-between rounded-xl border border-[#262626] bg-[#111111] px-4 py-3 text-left text-sm font-medium text-white transition-colors hover:border-[#D4AF37]/40 hover:bg-[#1a1a1a]"
            >
              <span className="flex items-center gap-2.5">
                <Film className="h-4 w-4 text-[#D4AF37]" />
                Open Video Editor
              </span>
              <ArrowRight className="h-4 w-4 text-[#777777]" />
            </button>
          </div>
        </div>
      </section>

      {/* Clean Hairline KPI Row */}
      <section className="grid grid-cols-2 divide-y divide-[#222222] overflow-hidden rounded-2xl border border-[#262626] bg-[#111111] sm:grid-cols-3 sm:divide-x lg:grid-cols-6 lg:divide-y-0">
        {metrics.map((m) => (
          <div key={m.label} className="px-5 py-4">
            <p className="text-xs text-[#A1A1A1]">{m.label}</p>
            <p className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-white">
              {m.value}
            </p>
          </div>
        ))}
      </section>

      {/* Continue Creating */}
      <section>
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold text-white">Continue Creating</h2>
            <p className="text-xs text-[#A1A1A1]">Recently edited projects in your workspace</p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('projects')}
            className="whitespace-nowrap shrink-0 text-sm font-medium text-[#D4AF37] transition-colors hover:text-[#F2D98A]"
          >
            View all
          </button>
        </div>

        {recentProjects.length === 0 ? (
          <div className="rounded-2xl border border-[#262626] bg-[#171717] p-8 text-center">
            <Clapperboard className="mx-auto h-7 w-7 text-[#666666]" />
            <p className="mt-3 text-sm font-medium text-white">No active projects yet</p>
            <p className="mt-1 text-xs text-[#A1A1A1]">Start from a custom topic or pick an AI Idea Lab concept.</p>
            <button
              type="button"
              onClick={() => onNavigate('create')}
              className="mt-4 rounded-lg bg-[#D4AF37] px-4 py-2 text-sm font-semibold text-[#050505] hover:bg-[#F2D98A]"
            >
              Create New Reel
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-4">
            {recentProjects.map((project) => (
              <div
                key={project.id}
                className="flex flex-col overflow-hidden rounded-2xl border border-[#262626] bg-[#171717] transition-colors hover:border-[#3b3b3b]"
              >
                <div className="relative h-36 bg-[#0b1b20]">
                  {project.thumbnailUrl ? (
                    <img
                      src={project.thumbnailUrl}
                      alt={project.name}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="chuskify-grid-bg flex h-full items-center justify-center">
                      <Film className="h-8 w-8 text-[#D4AF37]/70" />
                    </div>
                  )}
                </div>
                <div className="flex flex-1 flex-col p-4">
                  <div className="flex items-center gap-2 text-xs text-[#A1A1A1]">
                    <span className="text-[#F2D98A]">{STATUS_LABEL[project.status]}</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">{project.duration}s</span>
                    <span aria-hidden="true">·</span>
                    <span>{project.aspectRatio}</span>
                  </div>
                  <h3 className="mt-1.5 line-clamp-1 text-base font-semibold text-white">
                    {project.name}
                  </h3>
                  <p className="mt-1 text-xs tabular-nums text-[#888888]">
                    Updated {new Date(project.updatedAt).toLocaleDateString()} · {project.language}
                  </p>
                  <button
                    type="button"
                    onClick={() => onOpenProject(project.id, 'storyboard')}
                    className="mt-auto pt-4 inline-flex w-full items-center justify-center gap-2 rounded-lg border border-[#2f2f2f] bg-[#111111] px-3 py-2 text-sm font-medium text-white transition-colors hover:border-[#D4AF37]/50 hover:text-[#F2D98A]"
                  >
                    Open Project
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* AI Daily Ideas */}
      <section>
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold text-white">AI Daily Ideas</h2>
            <p className="text-xs text-[#A1A1A1]">
              Fresh studio concepts ready to turn into approved scripts
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('idea-lab')}
            className="whitespace-nowrap shrink-0 text-sm font-medium text-[#D4AF37] transition-colors hover:text-[#F2D98A]"
          >
            Open Idea Lab
          </button>
        </div>

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
          {visibleIdeas.map((idea) => (
            <div
              key={idea.id}
              className="flex flex-col rounded-2xl border border-[#262626] bg-[#171717] p-5"
            >
              <div className="flex items-center gap-2 text-xs text-[#A1A1A1]">
                <span className="tabular-nums">{idea.duration}s</span>
                <span aria-hidden="true">·</span>
                <span className="truncate">{idea.style}</span>
                {idea.isDemoSample && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="text-[#F2D98A]">Sample</span>
                  </>
                )}
              </div>
              <h3 className="mt-2 text-base font-semibold text-white">{idea.title}</h3>
              <p className="mt-2 text-sm italic leading-relaxed text-[#F2D98A]/90">
                “{idea.hook}”
              </p>
              <p className="mt-2 text-sm leading-relaxed text-[#A1A1A1]">{idea.description}</p>
              <div className="mt-auto flex items-center gap-2 pt-5">
                <button
                  type="button"
                  onClick={() => onGenerateScriptFromIdea(idea)}
                  className="flex-1 whitespace-nowrap rounded-lg bg-[#D4AF37] px-3 py-2 text-xs font-semibold text-[#050505] transition-colors hover:bg-[#F2D98A]"
                >
                  Generate Script
                </button>
                <button
                  type="button"
                  onClick={() => onToggleSaveIdea(idea.id)}
                  title={idea.saved ? 'Saved' : 'Save Idea'}
                  className={`inline-flex items-center gap-1 whitespace-nowrap shrink-0 rounded-lg border px-3 py-2 text-xs font-medium transition-colors ${
                    idea.saved
                      ? 'border-[#D4AF37]/50 bg-[#D4AF37]/15 text-[#F2D98A]'
                      : 'border-[#2f2f2f] text-[#C4C4C4] hover:border-[#444444] hover:text-white'
                  }`}
                >
                  <Bookmark className="h-3.5 w-3.5" />
                  {idea.saved ? 'Saved' : 'Save'}
                </button>
                <button
                  type="button"
                  onClick={() => onRejectIdea(idea.id)}
                  title="Reject Idea"
                  className="rounded-lg border border-[#2f2f2f] p-2 text-[#A1A1A1] transition-colors hover:border-red-800/60 hover:text-red-400"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
