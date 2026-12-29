import { useState } from 'react';
import {
  Archive,
  Copy,
  Edit3,
  History,
  Plus,
  RotateCcw,
  Search,
  Trash2,
} from 'lucide-react';
import { ConfirmDialog } from '../components/ConfirmDialog';
import type { NavPage, ProjectVersion, ReelProject } from '../types/studio';

interface ProjectsPageProps {
  projects: ReelProject[];
  onCreateNew: () => void;
  onOpenProject: (projectId: string, page?: NavPage) => void;
  onRenameProject: (projectId: string, name: string) => void;
  onDuplicateProject: (projectId: string) => void;
  onDeleteProject: (projectId: string) => void;
  onToggleArchive: (projectId: string) => void;
  onRestoreVersion: (projectId: string, version: ProjectVersion) => void;
}

const STATUS_TEXT: Record<ReelProject['status'], string> = {
  draft: 'Draft',
  script_review: 'Script review',
  storyboard_review: 'Pending approval',
  approved: 'Approved',
  rendering: 'Rendering',
  exported: 'Exported',
  archived: 'Archived',
};

export function ProjectsPage({
  projects,
  onCreateNew,
  onOpenProject,
  onRenameProject,
  onDuplicateProject,
  onDeleteProject,
  onToggleArchive,
  onRestoreVersion,
}: ProjectsPageProps) {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<'active' | 'draft' | 'review' | 'exported' | 'archived'>('active');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<ReelProject | null>(null);
  const [historyProject, setHistoryProject] = useState<ReelProject | null>(null);

  const filtered = projects.filter((p) => {
    const matchesQuery =
      !query.trim() ||
      p.name.toLowerCase().includes(query.toLowerCase()) ||
      p.topic.toLowerCase().includes(query.toLowerCase());
    if (!matchesQuery) return false;
    if (filter === 'active') return p.status !== 'archived';
    if (filter === 'draft') return p.status === 'draft';
    if (filter === 'review') return p.status === 'script_review' || p.status === 'storyboard_review';
    if (filter === 'exported') return p.status === 'exported' || p.status === 'approved';
    return p.status === 'archived';
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white">My Projects</h1>
          <p className="mt-1 text-sm text-[#A1A1A1]">
            Manage scripts, storyboard approvals, version snapshots, and archived reels.
          </p>
        </div>
        <button
          type="button"
          onClick={onCreateNew}
          className="inline-flex items-center gap-2 whitespace-nowrap shrink-0 rounded-lg bg-[#D4AF37] px-4 py-2 text-sm font-semibold text-[#050505] transition-colors hover:bg-[#F2D98A]"
        >
          <Plus className="h-4 w-4" />
          New Project
        </button>
      </div>

      {/* Toolbar */}
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div className="flex gap-1 overflow-x-auto rounded-xl border border-[#222222] bg-[#101010] p-1">
          {(
            [
              ['active', 'All Active'],
              ['draft', 'Drafts'],
              ['review', 'In Review'],
              ['exported', 'Ready / Exported'],
              ['archived', 'Archived'],
            ] as const
          ).map(([val, label]) => (
            <button
              key={val}
              type="button"
              onClick={() => setFilter(val)}
              className={`whitespace-nowrap shrink-0 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                filter === val ? 'bg-[#222222] text-[#F2D98A]' : 'text-[#A1A1A1] hover:text-white'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="relative w-full md:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#666666]" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search projects..."
            className="w-full rounded-xl border border-[#262626] bg-[#111111] py-2 pl-9 pr-3 text-sm text-white placeholder-[#666666] focus:border-[#D4AF37] focus:outline-none"
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-[#262626] bg-[#171717] p-10 text-center">
          <p className="text-sm font-medium text-white">No projects found in this view.</p>
          <p className="mt-1 text-xs text-[#A1A1A1]">Try clearing your search or create a new reel project.</p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-[#262626] bg-[#171717]">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[#242424] bg-[#121212] text-xs font-medium text-[#A1A1A1]">
              <tr>
                <th className="px-4 py-3">Project</th>
                <th className="px-4 py-3">Format</th>
                <th className="px-4 py-3">Scenes</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Updated</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#222222]">
              {filtered.map((proj) => {
                const approvedCount = proj.scenes.filter((s) => s.approvalStatus === 'approved').length;
                return (
                  <tr key={proj.id} className="transition-colors hover:bg-[#1d1d1d]">
                    <td className="px-4 py-3.5">
                      {editingId === proj.id ? (
                        <form
                          onSubmit={(e) => {
                            e.preventDefault();
                            if (editName.trim()) onRenameProject(proj.id, editName.trim());
                            setEditingId(null);
                          }}
                          className="flex items-center gap-2"
                        >
                          <input
                            type="text"
                            autoFocus
                            value={editName}
                            onChange={(e) => setEditName(e.target.value)}
                            className="rounded-lg border border-[#D4AF37] bg-[#0b0b0b] px-2.5 py-1 text-sm text-white focus:outline-none"
                          />
                          <button
                            type="submit"
                            className="rounded-lg bg-[#D4AF37] px-2.5 py-1 text-xs font-semibold text-[#050505]"
                          >
                            Save
                          </button>
                        </form>
                      ) : (
                        <div>
                          <button
                            type="button"
                            onClick={() => onOpenProject(proj.id, 'storyboard')}
                            className="text-left font-semibold text-white transition-colors hover:text-[#F2D98A]"
                          >
                            {proj.name}
                          </button>
                          <p className="mt-0.5 line-clamp-1 max-w-sm text-xs text-[#8E8E8E]">
                            {proj.topic}
                          </p>
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap text-xs text-[#C4C4C4]">
                      <span className="tabular-nums">{proj.duration}s</span> · {proj.aspectRatio} · {proj.language}
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap font-mono text-xs tabular-nums text-[#C4C4C4]">
                      {approvedCount}/{proj.scenes.length} approved
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap text-xs font-medium text-[#F2D98A]">
                      {STATUS_TEXT[proj.status]}
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap text-xs tabular-nums text-[#8E8E8E]">
                      {new Date(proj.updatedAt).toLocaleDateString()}
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => onOpenProject(proj.id, 'storyboard')}
                          className="whitespace-nowrap rounded-lg border border-[#333333] px-2.5 py-1 text-xs font-medium text-white hover:border-[#D4AF37]/50 hover:text-[#F2D98A]"
                        >
                          Open
                        </button>
                        <button
                          type="button"
                          title="Rename project"
                          onClick={() => {
                            setEditingId(proj.id);
                            setEditName(proj.name);
                          }}
                          className="rounded-lg p-1.5 text-[#A1A1A1] hover:bg-[#262626] hover:text-white"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          title="Duplicate project"
                          onClick={() => onDuplicateProject(proj.id)}
                          className="rounded-lg p-1.5 text-[#A1A1A1] hover:bg-[#262626] hover:text-white"
                        >
                          <Copy className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          title="Version history"
                          onClick={() => setHistoryProject(proj)}
                          className="rounded-lg p-1.5 text-[#A1A1A1] hover:bg-[#262626] hover:text-[#F2D98A]"
                        >
                          <History className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          title={proj.status === 'archived' ? 'Restore project' : 'Archive project'}
                          onClick={() => onToggleArchive(proj.id)}
                          className="rounded-lg p-1.5 text-[#A1A1A1] hover:bg-[#262626] hover:text-white"
                        >
                          {proj.status === 'archived' ? (
                            <RotateCcw className="h-3.5 w-3.5" />
                          ) : (
                            <Archive className="h-3.5 w-3.5" />
                          )}
                        </button>
                        <button
                          type="button"
                          title="Delete project"
                          onClick={() => setDeleteTarget(proj)}
                          className="rounded-lg p-1.5 text-[#A1A1A1] hover:bg-red-950/50 hover:text-red-400"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Version History Modal */}
      {historyProject && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-lg rounded-2xl border border-[#262626] bg-[#171717] p-6">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold text-white">
                Version History · {historyProject.name}
              </h3>
              <button
                type="button"
                onClick={() => setHistoryProject(null)}
                className="text-sm text-[#A1A1A1] hover:text-white"
              >
                Close
              </button>
            </div>
            <div className="mt-4 max-h-80 space-y-2.5 overflow-y-auto">
              {historyProject.versions.length === 0 ? (
                <p className="text-sm text-[#A1A1A1]">
                  No saved snapshots yet. Snapshots are created automatically whenever you approve a script or apply an AI Chat change.
                </p>
              ) : (
                historyProject.versions.map((ver) => (
                  <div
                    key={ver.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-[#262626] bg-[#111111] p-3.5"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-white">{ver.label}</p>
                      <p className="mt-0.5 text-xs tabular-nums text-[#888888]">
                        {new Date(ver.timestamp).toLocaleString()} · {ver.scenes.length} scenes
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        onRestoreVersion(historyProject.id, ver);
                        setHistoryProject(null);
                      }}
                      className="whitespace-nowrap shrink-0 rounded-lg border border-[#D4AF37]/50 px-3 py-1.5 text-xs font-medium text-[#F2D98A] hover:bg-[#D4AF37]/15"
                    >
                      Restore
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete project?"
        description={`"${deleteTarget?.name}" and its storyboard scenes will be permanently removed from your workspace.`}
        confirmLabel="Delete Project"
        danger
        onConfirm={() => {
          if (deleteTarget) onDeleteProject(deleteTarget.id);
          setDeleteTarget(null);
        }}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
