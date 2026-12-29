import { useRef, useState } from 'react';
import {
  Check,
  HelpCircle,
  Loader2,
  MessageSquare,
  Play,
  Redo2,
  Send,
  Undo2,
  X,
} from 'lucide-react';
import type { ChatMessage, ProposedChange, ReelProject } from '../types/studio';

interface AiChatPanelProps {
  project: ReelProject | null;
  selectedSceneId: string | null;
  aiConfigured: boolean;
  canUndo: boolean;
  canRedo: boolean;
  onSend: (instruction: string) => Promise<void>;
  onApplyChange: (messageId: string, change: ProposedChange) => void;
  onCancelChange: (messageId: string) => void;
  onOpenEditor?: () => void;
  onOpenGuide?: () => void;
  onUndo: () => void;
  onRedo: () => void;
  onClose?: () => void;
}

const QUICK_PROMPTS = [
  'Is script ko alag-alag 2D cartoon scenes mein divide karo',
  'Isme ek Security Shield animation scene add karo',
  'Scene 2 mein Chai Preparation cartoon lagao',
  'Voice female kar do',
  'Ending mein Chuskify Coming Soon stamp lagao',
  'Hook aur powerful banao',
];

export function AiChatPanel({
  project,
  selectedSceneId,
  aiConfigured,
  canUndo,
  canRedo,
  onSend,
  onApplyChange,
  onCancelChange,
  onOpenEditor,
  onOpenGuide,
  onUndo,
  onRedo,
  onClose,
}: AiChatPanelProps) {
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  const selectedScene = project?.scenes.find((s) => s.id === selectedSceneId);

  const handleSubmit = async (text?: string) => {
    const prompt = (text ?? input).trim();
    if (!prompt || busy || !project) return;
    setInput('');
    setBusy(true);
    try {
      await onSend(prompt);
      setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: 'smooth' }), 80);
    } finally {
      setBusy(false);
    }
  };

  return (
    <aside className="flex h-full w-full flex-col border-l border-[#222222] bg-[#0D0D0D]">
      <div className="flex items-center justify-between border-b border-[#222222] px-4 py-3.5">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <MessageSquare className="h-4 w-4 shrink-0 text-[#D4AF37]" />
            <h3 className="truncate text-sm font-semibold text-white">AI Creative Director</h3>
          </div>
          <p className="mt-0.5 truncate text-xs text-[#A1A1A1]">
            {project
              ? selectedScene
                ? `Scene ${selectedScene.order}: ${selectedScene.title}`
                : project.name
              : 'Select a project'}
          </p>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          {onOpenGuide && (
            <button
              type="button"
              onClick={onOpenGuide}
              title="How to use Chuskify AI Studio"
              className="rounded-lg p-1.5 text-[#A1A1A1] transition-colors hover:bg-[#1b1b1b] hover:text-[#F2D98A]"
            >
              <HelpCircle className="h-4 w-4" />
            </button>
          )}
          <button
            type="button"
            onClick={onUndo}
            disabled={!canUndo}
            title="Undo last applied edit"
            className="rounded-lg p-1.5 text-[#A1A1A1] transition-colors hover:bg-[#1b1b1b] hover:text-white disabled:opacity-30"
          >
            <Undo2 className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={onRedo}
            disabled={!canRedo}
            title="Redo edit"
            className="rounded-lg p-1.5 text-[#A1A1A1] transition-colors hover:bg-[#1b1b1b] hover:text-white disabled:opacity-30"
          >
            <Redo2 className="h-4 w-4" />
          </button>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              title="Close AI Chat"
              className="rounded-lg p-1.5 text-[#A1A1A1] transition-colors hover:bg-[#1b1b1b] hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {/* Crystal-clear 3-step explanation of how chat works */}
      <div className="border-b border-[#1f1f1f] bg-[#121210] px-4 py-2 text-[11px] leading-relaxed text-[#B5B5B5]">
        <span className="font-semibold text-[#F2D98A]">Chat kaise kaam karti hai: </span>
        1) Script ya prompt likho · 2) AI usko alag-alag 2D cartoon scenes mein tod kar preview dikhayega · 3) <strong className="text-white">Apply Change</strong> dabate hi video editor update ho jaayega.
      </div>

      {!aiConfigured && (
        <div className="border-b border-[#262626] bg-[#16130a] px-4 py-2.5 text-xs text-[#F2D98A]">
          Gemini API key is not configured. Live AI replies require GEMINI_API_KEY in Settings &gt; Secrets.
        </div>
      )}

      <div className="flex-1 space-y-4 overflow-y-auto px-4 py-4">
        {!project ? (
          <div className="rounded-xl border border-[#222222] bg-[#141414] p-4 text-sm text-[#A1A1A1]">
            Open or create a project first — then paste any script or topic here and AI will split it into separate animated 2D scenes.
          </div>
        ) : (
          <>
            {project.chatHistory.length === 0 && (
              <div className="rounded-xl border border-[#222222] bg-[#141414] p-4 text-sm leading-relaxed text-[#A1A1A1]">
                Apna script ya scene idea Hindi, English ya Hinglish mein bhejo. Har scene ke liye alag 2D animation + preview banega — aap approve karne ke baad hi Apply hoga.
              </div>
            )}

            {project.chatHistory.map((msg: ChatMessage) => (
              <div
                key={msg.id}
                className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`max-w-[92%] rounded-xl px-3.5 py-2.5 text-sm leading-relaxed ${
                    msg.role === 'user'
                      ? 'bg-[#D4AF37] text-[#050505] font-medium'
                      : msg.isError
                      ? 'border border-red-900/60 bg-red-950/30 text-red-200'
                      : 'border border-[#262626] bg-[#171717] text-[#ECECEC]'
                  }`}
                >
                  {msg.text}
                </div>

                {msg.proposedChange && (
                  <div className="mt-2 w-full rounded-xl border border-[#D4AF37]/30 bg-[#14120b] p-3.5">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-xs font-medium text-[#F2D98A]">
                          {msg.proposedChange.target === 'build_storyboard'
                            ? 'Multi-Scene 2D Cartoon Plan'
                            : 'Proposed Change Preview'}
                        </p>
                        <p className="mt-0.5 text-sm font-semibold text-white">
                          {msg.proposedChange.summary}
                        </p>
                      </div>
                      <span className="shrink-0 text-xs text-[#A1A1A1] capitalize">
                        {msg.proposedChange.status}
                      </span>
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-[#C4C4C4]">
                      {msg.proposedChange.explanation}
                    </p>

                    {msg.proposedChange.target === 'build_storyboard' &&
                      Array.isArray(msg.proposedChange.payload?.scenes) && (
                        <div className="mt-2.5 space-y-1.5 rounded-lg bg-[#0d0d0d] p-2.5 text-[11px]">
                          {(msg.proposedChange.payload.scenes as Array<{ title?: string; duration?: number; infographicWidget?: string }>).map(
                            (sc, idx) => (
                              <div key={idx} className="flex items-center justify-between gap-2 text-[#E5E5E5]">
                                <span className="truncate">
                                  <span className="font-mono text-[#F2D98A]">S{idx + 1}:</span> {sc.title || `Scene ${idx + 1}`}
                                </span>
                                <span className="shrink-0 font-mono text-[#9E9E9E]">
                                  {sc.infographicWidget || 'auto'} · {sc.duration || 6}s
                                </span>
                              </div>
                            )
                          )}
                        </div>
                      )}

                    {msg.proposedChange.beforePreview && (
                      <div className="mt-2.5 rounded-lg bg-[#0d0d0d] px-2.5 py-1.5 text-xs text-[#A1A1A1]">
                        <span className="text-[#787878]">Before: </span>
                        {msg.proposedChange.beforePreview}
                      </div>
                    )}
                    {msg.proposedChange.afterPreview && (
                      <div className="mt-1.5 rounded-lg bg-[#0d1614] px-2.5 py-1.5 text-xs text-[#E8E2C8]">
                        <span className="text-[#D4AF37]">After: </span>
                        {msg.proposedChange.afterPreview}
                      </div>
                    )}

                    {msg.proposedChange.status === 'pending' ? (
                      <div className="mt-3 flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onApplyChange(msg.id, msg.proposedChange!)}
                          className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg bg-[#D4AF37] px-3 py-1.5 text-xs font-semibold text-[#050505] transition-colors hover:bg-[#F2D98A]"
                        >
                          <Check className="h-3.5 w-3.5" />
                          {msg.proposedChange.target === 'build_storyboard'
                            ? 'Build All 2D Scenes'
                            : 'Apply Change'}
                        </button>
                        <button
                          type="button"
                          onClick={() => onCancelChange(msg.id)}
                          className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg border border-[#2f2f2f] px-3 py-1.5 text-xs font-medium text-[#C4C4C4] transition-colors hover:bg-[#222222] hover:text-white"
                        >
                          <X className="h-3.5 w-3.5" />
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
                        <p className="text-xs font-medium text-[#A1A1A1]">
                          {msg.proposedChange.status === 'applied'
                            ? 'Applied! Undo snapshot saved.'
                            : 'Cancelled — no changes made.'}
                        </p>
                        {msg.proposedChange.status === 'applied' && onOpenEditor && (
                          <button
                            type="button"
                            onClick={onOpenEditor}
                            className="inline-flex items-center gap-1 rounded-md border border-[#D4AF37]/40 px-2 py-1 text-[11px] font-medium text-[#F2D98A] hover:bg-[#D4AF37]/10"
                          >
                            <Play className="h-3 w-3" />
                            Preview Video
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                )}

                <span className="mt-1 px-1 text-[11px] tabular-nums text-[#666666]">
                  {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </span>
              </div>
            ))}

            {busy && (
              <div className="flex items-center gap-2 rounded-xl border border-[#262626] bg-[#171717] px-3.5 py-2.5 text-sm text-[#A1A1A1]">
                <Loader2 className="h-4 w-4 animate-spin text-[#D4AF37]" />
                Prompt analyze karke scenes bana rahe hain...
              </div>
            )}
            <div ref={bottomRef} />
          </>
        )}
      </div>

      <div className="border-t border-[#222222] p-3.5">
        <div className="mb-2.5 flex gap-1.5 overflow-x-auto pb-1">
          {QUICK_PROMPTS.map((q) => (
            <button
              key={q}
              type="button"
              disabled={!project || busy}
              onClick={() => handleSubmit(q)}
              className="whitespace-nowrap shrink-0 rounded-lg border border-[#262626] bg-[#151515] px-2.5 py-1 text-[11px] text-[#C4C4C4] transition-colors hover:border-[#D4AF37]/40 hover:text-[#F2D98A] disabled:opacity-40"
            >
              {q}
            </button>
          ))}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSubmit();
          }}
          className="flex items-end gap-2"
        >
          <textarea
            rows={2}
            value={input}
            disabled={!project || busy}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                handleSubmit();
              }
            }}
            placeholder='Script paste karo ya likho: "is script ke alag-alag 2D cartoon scenes banao"...'
            className="flex-1 resize-none rounded-xl border border-[#2a2a2a] bg-[#141414] px-3 py-2 text-sm text-white placeholder-[#666666] focus:border-[#D4AF37] focus:outline-none disabled:opacity-50"
          />
          <button
            type="submit"
            disabled={!project || busy || !input.trim()}
            aria-label="Send instruction"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#D4AF37] text-[#050505] transition-colors hover:bg-[#F2D98A] disabled:opacity-40"
          >
            <Send className="h-4 w-4" />
          </button>
        </form>
      </div>
    </aside>
  );
}
