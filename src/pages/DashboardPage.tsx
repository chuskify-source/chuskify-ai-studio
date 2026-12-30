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
  const videosCreated = activeProjects.filter(
    (p) => p.status === 'exported' || p.status === 'approved'
  ).length;

  const recentProjects = [...activeProjects]
    .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
    .slice(0, 4);

  const visibleIdeas = ideas.filter((i) => !i.rejected).slice(0, 3);

  const metrics = [
    { label: 'Total projects', value: activeProjects.length },
    { label: 'Videos created', value: videosCreated },
    { label: 'Draft projects', value: draftCount },
    { label: 'Pending approvals', value: pendingApprovals },
    { label: 'Rendering', value: renderingCount },
    { label: 'Exported videos', value: exportsList.length },
  ];

  return (
    <div className="mx-auto max-w-[1320px] space-y-8">
      {/* Studio Hero Strip */}
      <section className="grid grid-cols-1 items-stretch gap-6 lg:grid-cols-12">
        <div className="hero-banner relative overflow-hidden rounded-[20px] p-7 lg:col-span-8 lg:p-9">
          <div className="relative z-10 flex h-full flex-col justify-between gap-6">
            <div>
              <p className="text-xs font-semibold text-[#00D4FF]">
                Chuskify Creative Workspace
              </p>
              <h1 className="mt-2 max-w-xl font-display text-[28px] font-bold leading-tight text-[#F1F5F9] lg:text-[34px]">
                Welcome to your studio. Create stories that move.
              </h1>
              <p className="mt-3 max-w-lg text-[15px] leading-relaxed text-[#94A3B8]">
                Turn ideas or exact scripts into 2D animated reels, review every scene with your AI Director, and export polished videos with synced Hindi voiceovers.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onNavigate('create')}
                className="btn-primary inline-flex h-11 items-center gap-2 whitespace-nowrap shrink-0 text-sm"
              >
                <Plus className="h-4 w-4" />
                Create New Reel
              </button>
              <button
                type="button"
                onClick={() => onNavigate('idea-lab')}
                className="btn-secondary inline-flex h-11 items-center gap-2 whitespace-nowrap shrink-0 text-sm"
              >
                <Lightbulb className="h-4 w-4" />
                Open AI Idea Lab
              </button>
            </div>
          </div>
          <div className="pointer-events-none absolute -bottom-20 -right-20 hidden h-64 w-64 rounded-full bg-gradient-to-br from-[#00D4FF]/20 to-[#A855F7]/20 blur-2xl sm:block" />
        </div>

        {/* Quick Actions Panel */}
        <div className="card flex flex-col justify-between p-6 lg:col-span-4">
          <div>
            <h2 className="font-display text-lg font-semibold text-[#F1F5F9]">Quick Actions</h2>
            <p className="mt-1 text-[13px] text-[#94A3B8]">
              Jump straight into your active studio workflow
            </p>
          </div>
          <div className="mt-5 grid grid-cols-1 gap-2">
            {[
              { page: 'create' as NavPage, label: 'Create New Reel', icon: Plus },
              { page: 'idea-lab' as NavPage, label: 'Generate Ideas', icon: Lightbulb },
              { page: 'projects' as NavPage, label: 'Open Projects', icon: FolderOpen },
              { page: 'editor' as NavPage, label: 'Open Video Editor', icon: Film },
            ].map((action) => {
              const Icon = action.icon;
              return (
                <button
                  key={action.page}
                  type="button"
                  onClick={() => onNavigate(action.page)}
                  className="flex h-11 items-center justify-between rounded-[10px] border border-[#1F2A3E] bg-[#080B14] px-4 text-left text-sm font-medium text-[#F1F5F9] transition-all hover:border-[#A855F7]/55 hover:bg-[#00D4FF]/12 hover:text-[#00D4FF]"
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className="h-4 w-4 text-[#00D4FF]" />
                    {action.label}
                  </span>
                  <ArrowRight className="h-4 w-4 text-[#64748B]" />
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Clean Hairline KPI Row */}
      <section className="grid grid-cols-2 divide-y divide-[#1F2A3E] overflow-hidden rounded-2xl border border-[#1F2A3E] bg-[#111827] shadow-[0_4px_20px_rgba(0,0,0,0.42)] sm:grid-cols-3 sm:divide-x lg:grid-cols-6 lg:divide-y-0">
        {metrics.map((m) => (
          <div key={m.label} className="px-5 py-4">
            <p className="text-xs font-medium text-[#94A3B8]">{m.label}</p>
            <p className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-[#F1F5F9]">
              {m.value}
            </p>
          </div>
        ))}
      </section>

      {/* Recent Projects */}
      <section>
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="font-display text-xl font-semibold text-[#F1F5F9]">Recent Projects</h2>
            <p className="mt-0.5 text-[13px] text-[#94A3B8]">
              Recently edited creative work in your workspace
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('projects')}
            className="whitespace-nowrap shrink-0 text-sm font-semibold text-[#00D4FF] hover:text-[#33DDFF]"
          >
            View all →
          </button>
        </div>

        {recentProjects.length === 0 ? (
          <div className="rounded-2xl border border-[#1F2A3E] bg-[#111827] p-10 text-center shadow-[0_4px_20px_rgba(0,0,0,0.42)]">
            <Clapperboard className="mx-auto h-8 w-8 text-[#A855F7]" />
            <p className="mt-3 text-base font-semibold text-[#F1F5F9]">No active projects yet</p>
            <p className="mt-1 text-sm text-[#94A3B8]">
              Start from a custom story or pick an AI Idea Lab concept.
            </p>
            <button
              type="button"
              onClick={() => onNavigate('create')}
              className="btn-primary mt-5 text-sm"
            >
              Create New Reel
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-4">
            {recentProjects.map((project) => (
              <div key={project.id} className="card flex flex-col overflow-hidden">
                <div className="relative h-36 bg-[#00D4FF]/12">
                  {project.thumbnailUrl ? (
                    <img loading="lazy" decoding="async"
                      src={project.thumbnailUrl}
                      alt={project.name}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="chuskify-grid-bg flex h-full items-center justify-center">
                      <Film className="h-8 w-8 text-[#00D4FF]/60" />
                    </div>
                  )}
                </div>
                <div className="flex flex-1 flex-col p-5">
                  <div className="flex items-center gap-2 text-xs text-[#94A3B8]">
                    <span className="font-medium text-[#00D4FF]">
                      {STATUS_LABEL[project.status]}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">{project.duration}s</span>
                    <span aria-hidden="true">·</span>
                    <span>{project.aspectRatio}</span>
                  </div>
                  <h3 className="mt-1.5 line-clamp-1 text-base font-semibold text-[#F1F5F9]">
                    {project.name}
                  </h3>
                  <p className="mt-1 text-xs tabular-nums text-[#94A3B8]">
                    Updated {new Date(project.updatedAt).toLocaleDateString()} · {project.language}
                  </p>
                  <button
                    type="button"
                    onClick={() => onOpenProject(project.id, 'storyboard')}
                    className="btn-secondary mt-auto w-full py-2 text-xs"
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
            <h2 className="font-display text-xl font-semibold text-[#F1F5F9]">AI Daily Ideas</h2>
            <p className="mt-0.5 text-[13px] text-[#94A3B8]">
              Fresh creative concepts ready to turn into approved scripts
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('idea-lab')}
            className="whitespace-nowrap shrink-0 text-sm font-semibold text-[#00D4FF] hover:text-[#33DDFF]"
          >
            Open Idea Lab →
          </button>
        </div>

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
          {visibleIdeas.map((idea) => (
            <div key={idea.id} className="card flex flex-col p-6">
              <div className="flex items-center gap-2 text-xs text-[#94A3B8]">
                <span className="tabular-nums">{idea.duration}s</span>
                <span aria-hidden="true">·</span>
                <span className="truncate">{idea.style}</span>
                {idea.isDemoSample && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="font-medium text-[#00D4FF]">Sample</span>
                  </>
                )}
              </div>
              <h3 className="mt-2 text-[17px] font-semibold text-[#F1F5F9]">{idea.title}</h3>
              <p className="mt-2 text-sm italic leading-relaxed text-[#C084FC]">
                “{idea.hook}”
              </p>
              <p className="mt-2 text-sm leading-relaxed text-[#94A3B8]">{idea.description}</p>
              <div className="mt-auto flex items-center gap-2 pt-5">
                <button
                  type="button"
                  onClick={() => onGenerateScriptFromIdea(idea)}
                  className="btn-primary flex-1 whitespace-nowrap px-3 py-2 text-xs"
                >
                  Generate Script
                </button>
                <button
                  type="button"
                  onClick={() => onToggleSaveIdea(idea.id)}
                  title={idea.saved ? 'Saved' : 'Save Idea'}
                  className={`inline-flex h-9 items-center gap-1 whitespace-nowrap shrink-0 rounded-[10px] border px-3 text-xs font-medium ${
                    idea.saved
                      ? 'border-[#A855F7]/55 bg-[#00D4FF]/12 text-[#00D4FF]'
                      : 'border-[#1F2A3E] bg-[#111827] text-[#94A3B8] hover:border-[#A855F7]/55 hover:text-[#F1F5F9]'
                  }`}
                >
                  <Bookmark className="h-3.5 w-3.5" />
                  {idea.saved ? 'Saved' : 'Save'}
                </button>
                <button
                  type="button"
                  onClick={() => onRejectIdea(idea.id)}
                  title="Dismiss Idea"
                  className="flex h-9 w-9 items-center justify-center rounded-[10px] border border-[#1F2A3E] bg-[#111827] text-[#94A3B8] hover:border-[#F43F5E]/30 hover:bg-[#F43F5E]/12 hover:text-[#FB7185]"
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
