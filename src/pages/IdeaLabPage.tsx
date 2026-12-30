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
          <h1 className="text-2xl font-bold tracking-tight text-[#F1F5F9]">AI Idea Lab</h1>
          <p className="mt-1 text-sm text-[#94A3B8]">
            Autonomous concept generator shaped by your brand identity, content pillars, and past project history.
          </p>
        </div>
        <button
          type="button"
          onClick={onSaveAllIdeas}
          className="inline-flex items-center gap-2 whitespace-nowrap shrink-0 rounded-lg border border-[#2B3A55] bg-[#080B14] px-4 py-2 text-sm font-medium text-[#F1F5F9] transition-colors hover:border-[#A855F7]/55 hover:text-[#C084FC]"
        >
          <BookmarkCheck className="h-4 w-4 text-[#00D4FF]" />
          Save All Ideas
        </button>
      </div>

      {/* Honest Trend Source Notice */}
      <div className="flex items-start gap-3 rounded-xl border border-[#1F2A3E] bg-[#111827] px-4 py-3 text-xs leading-relaxed text-[#94A3B8]">
        <TrendingUp className="mt-0.5 h-4 w-4 shrink-0 text-[#00D4FF]" />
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
                ? 'bg-[#00D4FF] text-[#080B14] hover:bg-[#33DDFF]'
                : 'border border-[#1F2A3E] bg-[#080B14] text-[#F1F5F9] hover:border-[#A855F7]/55 hover:text-[#C084FC]'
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
      <div className="flex gap-1 overflow-x-auto rounded-xl border border-[#1F2A3E] bg-[#111827] p-1">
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
                ? 'bg-[#00D4FF]/12 text-[#C084FC]'
                : 'text-[#94A3B8] hover:text-[#F1F5F9]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Idea Grid */}
      {visibleIdeas.length === 0 ? (
        <div className="rounded-2xl border border-[#1F2A3E] bg-[#080B14] p-10 text-center">
          <p className="text-sm font-medium text-[#F1F5F9]">No ideas match this filter yet.</p>
          <p className="mt-1 text-xs text-[#94A3B8]">
            Click any generation button above to brainstorm fresh concepts tailored to Chuskify AI Studio.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          {visibleIdeas.map((idea) => (
            <article
              key={idea.id}
              className="flex flex-col rounded-2xl border border-[#1F2A3E] bg-[#080B14] p-5"
            >
              <div className="flex flex-wrap items-center gap-2 text-xs text-[#94A3B8]">
                <span className="capitalize text-[#C084FC]">{idea.category}</span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">{idea.duration}s</span>
                <span aria-hidden="true">·</span>
                <span>{idea.style}</span>
                <span aria-hidden="true">·</span>
                <span>{idea.language}</span>
              </div>

              <h3 className="mt-2 text-lg font-semibold text-[#F1F5F9]">{idea.title}</h3>
              <p className="mt-2 text-sm font-medium italic text-[#C084FC]">“{idea.hook}”</p>
              <p className="mt-2 text-sm leading-relaxed text-[#CBD5E1]">{idea.concept}</p>

              <dl className="mt-4 space-y-1.5 border-t border-[#1F2A3E] pt-3.5 text-xs">
                <div className="flex gap-2">
                  <dt className="w-28 shrink-0 text-[#94A3B8]">Audience</dt>
                  <dd className="text-[#CBD5E1]">{idea.targetAudience}</dd>
                </div>
                <div className="flex gap-2">
                  <dt className="w-28 shrink-0 text-[#94A3B8]">Why this idea</dt>
                  <dd className="text-[#CBD5E1]">{idea.reason}</dd>
                </div>
                <div className="flex gap-2">
                  <dt className="w-28 shrink-0 text-[#94A3B8]">Source / Date</dt>
                  <dd className="tabular-nums text-[#8F8F8F]">
                    {idea.sourceNote} · {new Date(idea.createdAt).toLocaleDateString()}
                  </dd>
                </div>
              </dl>

              <div className="mt-auto flex items-center gap-2 pt-5">
                <button
                  type="button"
                  onClick={() => onGenerateScriptFromIdea(idea)}
                  className="flex-1 whitespace-nowrap rounded-lg bg-[#00D4FF] px-4 py-2 text-xs font-semibold text-[#080B14] transition-colors hover:bg-[#33DDFF]"
                >
                  Generate Script
                </button>
                <button
                  type="button"
                  onClick={() => onToggleSaveIdea(idea.id)}
                  className={`inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg border px-3 py-2 text-xs font-medium transition-colors ${
                    idea.saved
                      ? 'border-[#A855F7]/55 bg-[#00D4FF]/12 text-[#C084FC]'
                      : 'border-[#1F2A3E] text-[#CBD5E1] hover:text-[#F1F5F9]'
                  }`}
                >
                  <Bookmark className="h-3.5 w-3.5" />
                  {idea.saved ? 'Saved' : 'Save'}
                </button>
                <button
                  type="button"
                  onClick={() => onRejectIdea(idea.id)}
                  className="whitespace-nowrap shrink-0 rounded-lg border border-[#1F2A3E] px-3 py-2 text-xs font-medium text-[#94A3B8] transition-colors hover:border-[#F43F5E]/35 hover:text-[#FB7185]"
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
