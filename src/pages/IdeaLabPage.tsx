import { useState } from 'react';
import { Bookmark, BookmarkCheck, Lightbulb, Loader2, RefreshCw, TrendingUp } from 'lucide-react';
import type { IdeaItem } from '../types/studio';

interface IdeaLabPageProps {
  ideas: IdeaItem[];
  aiConfigured: boolean;
  onGenerateBatch: (count: number, category: IdeaItem['category']) => Promise<void>;
  onSaveAllIdeas: () => void;
  onToggleSaveIdea: (ideaId: string) => void;
  onRejectIdea: (ideaId: string) => void;
  onGenerateScriptFromIdea: (idea: IdeaItem) => void;
}

export function IdeaLabPage({
  ideas,
  aiConfigured,
  onGenerateBatch,
  onSaveAllIdeas,
  onToggleSaveIdea,
  onRejectIdea,
  onGenerateScriptFromIdea,
}: IdeaLabPageProps) {
  const [filter, setFilter] = useState<'all' | 'saved' | IdeaItem['category']>('all');
  const [loadingCategory, setLoadingCategory] = useState<string | null>(null);

  const runBatch = async (key: string, count: number, category: IdeaItem['category']) => {
    setLoadingCategory(key);
    try {
      await onGenerateBatch(count, category);
    } finally {
      setLoadingCategory(null);
    }
  };

  const visibleIdeas = ideas.filter((idea) => {
    if (idea.rejected) return false;
    if (filter === 'all') return true;
    if (filter === 'saved') return idea.saved;
    return idea.category === filter;
  });

  const actionButtons: Array<{
    key: string;
    label: string;
    count: number;
    category: IdeaItem['category'];
    primary?: boolean;
  }> = [
    { key: '10', label: 'Generate 10 Ideas', count: 10, category: 'daily', primary: true },
    { key: 'fresh', label: 'Generate Fresh Ideas', count: 5, category: 'fresh' },
    { key: 'trending', label: 'Trending Ideas', count: 4, category: 'trending' },
    { key: 'educational', label: 'Educational Ideas', count: 4, category: 'educational' },
    { key: 'storytelling', label: 'Storytelling Ideas', count: 4, category: 'storytelling' },
    { key: 'promotional', label: 'Promotional Ideas', count: 4, category: 'promotional' },
    { key: 'competitor', label: 'Competitor Content Analysis', count: 4, category: 'competitor' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white">AI Idea Lab</h1>
          <p className="mt-1 text-sm text-[#A1A1A1]">
            Autonomous concept generator shaped by your brand identity, content pillars, and past project history.
          </p>
        </div>
        <button
          type="button"
          onClick={onSaveAllIdeas}
          className="inline-flex items-center gap-2 whitespace-nowrap shrink-0 rounded-lg border border-[#333333] bg-[#171717] px-4 py-2 text-sm font-medium text-white transition-colors hover:border-[#D4AF37]/50 hover:text-[#F2D98A]"
        >
          <BookmarkCheck className="h-4 w-4 text-[#D4AF37]" />
          Save All Ideas
        </button>
      </div>

      {/* Honest Trend Source Notice */}
      <div className="flex items-start gap-3 rounded-xl border border-[#262626] bg-[#121212] px-4 py-3 text-xs leading-relaxed text-[#A1A1A1]">
        <TrendingUp className="mt-0.5 h-4 w-4 shrink-0 text-[#D4AF37]" />
        <p>
          {aiConfigured
            ? 'Live AI generation is active using your studio brand profile and project library. External social-analytics and live trend feeds are not connected yet, so trend concepts are clearly marked as AI-synthesized rather than fabricated live statistics.'
            : 'GEMINI_API_KEY is not configured yet. Displaying clearly labeled sample concepts — connect your key in Settings > Secrets to generate fresh concepts on demand.'}
        </p>
      </div>

      {/* Generation Actions */}
      <div className="flex flex-wrap items-center gap-2.5">
        {actionButtons.map((btn) => (
          <button
            key={btn.key}
            type="button"
            disabled={loadingCategory !== null}
            onClick={() => runBatch(btn.key, btn.count, btn.category)}
            className={`inline-flex items-center gap-2 whitespace-nowrap shrink-0 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors disabled:opacity-50 ${
              btn.primary
                ? 'bg-[#D4AF37] text-[#050505] hover:bg-[#F2D98A]'
                : 'border border-[#2e2e2e] bg-[#171717] text-[#E5E5E5] hover:border-[#D4AF37]/40 hover:text-[#F2D98A]'
            }`}
          >
            {loadingCategory === btn.key ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : btn.key === 'fresh' ? (
              <RefreshCw className="h-3.5 w-3.5" />
            ) : (
              <Lightbulb className="h-3.5 w-3.5" />
            )}
            {btn.label}
          </button>
        ))}
      </div>

      {/* Filter Segmented Control */}
      <div className="flex gap-1 overflow-x-auto rounded-xl border border-[#222222] bg-[#101010] p-1">
        {(
          [
            ['all', 'All Ideas'],
            ['saved', 'Saved'],
            ['trending', 'Trending'],
            ['educational', 'Educational'],
            ['storytelling', 'Storytelling'],
            ['promotional', 'Promotional'],
            ['competitor', 'Content Gaps'],
          ] as const
        ).map(([val, label]) => (
          <button
            key={val}
            type="button"
            onClick={() => setFilter(val)}
            className={`whitespace-nowrap shrink-0 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
              filter === val
                ? 'bg-[#222222] text-[#F2D98A]'
                : 'text-[#A1A1A1] hover:text-white'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Idea Grid */}
      {visibleIdeas.length === 0 ? (
        <div className="rounded-2xl border border-[#262626] bg-[#171717] p-10 text-center">
          <p className="text-sm font-medium text-white">No ideas match this filter yet.</p>
          <p className="mt-1 text-xs text-[#A1A1A1]">
            Click any generation button above to brainstorm fresh concepts tailored to Chuskify AI Studio.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          {visibleIdeas.map((idea) => (
            <article
              key={idea.id}
              className="flex flex-col rounded-2xl border border-[#262626] bg-[#171717] p-5"
            >
              <div className="flex flex-wrap items-center gap-2 text-xs text-[#A1A1A1]">
                <span className="capitalize text-[#F2D98A]">{idea.category}</span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">{idea.duration}s</span>
                <span aria-hidden="true">·</span>
                <span>{idea.style}</span>
                <span aria-hidden="true">·</span>
                <span>{idea.language}</span>
              </div>

              <h3 className="mt-2 text-lg font-semibold text-white">{idea.title}</h3>
              <p className="mt-2 text-sm font-medium italic text-[#F2D98A]">“{idea.hook}”</p>
              <p className="mt-2 text-sm leading-relaxed text-[#CCCCCC]">{idea.concept}</p>

              <dl className="mt-4 space-y-1.5 border-t border-[#242424] pt-3.5 text-xs">
                <div className="flex gap-2">
                  <dt className="w-28 shrink-0 text-[#7A7A7A]">Audience</dt>
                  <dd className="text-[#C4C4C4]">{idea.targetAudience}</dd>
                </div>
                <div className="flex gap-2">
                  <dt className="w-28 shrink-0 text-[#7A7A7A]">Why this idea</dt>
                  <dd className="text-[#C4C4C4]">{idea.reason}</dd>
                </div>
                <div className="flex gap-2">
                  <dt className="w-28 shrink-0 text-[#7A7A7A]">Source / Date</dt>
                  <dd className="tabular-nums text-[#8F8F8F]">
                    {idea.sourceNote} · {new Date(idea.createdAt).toLocaleDateString()}
                  </dd>
                </div>
              </dl>

              <div className="mt-auto flex items-center gap-2 pt-5">
                <button
                  type="button"
                  onClick={() => onGenerateScriptFromIdea(idea)}
                  className="flex-1 whitespace-nowrap rounded-lg bg-[#D4AF37] px-4 py-2 text-xs font-semibold text-[#050505] transition-colors hover:bg-[#F2D98A]"
                >
                  Generate Script
                </button>
                <button
                  type="button"
                  onClick={() => onToggleSaveIdea(idea.id)}
                  className={`inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg border px-3 py-2 text-xs font-medium transition-colors ${
                    idea.saved
                      ? 'border-[#D4AF37]/50 bg-[#D4AF37]/15 text-[#F2D98A]'
                      : 'border-[#2e2e2e] text-[#CCCCCC] hover:text-white'
                  }`}
                >
                  <Bookmark className="h-3.5 w-3.5" />
                  {idea.saved ? 'Saved' : 'Save'}
                </button>
                <button
                  type="button"
                  onClick={() => onRejectIdea(idea.id)}
                  className="whitespace-nowrap shrink-0 rounded-lg border border-[#2e2e2e] px-3 py-2 text-xs font-medium text-[#A1A1A1] transition-colors hover:border-red-900/60 hover:text-red-400"
                >
                  Dismiss
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
