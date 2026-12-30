import { useRef, useState } from 'react';
import {
  Check,
  Download,
  HelpCircle,
  ImagePlus,
  Loader2,
  Play,
  Plus,
  Redo2,
  Send,
  Sparkles,
  Undo2,
  X,
} from 'lucide-react';
import { CHUSKIFY_BRAND_ASSETS } from '../data/brandAssets';
import type { ChatMessage, ProposedChange, ReelProject } from '../types/studio';

interface AiChatPanelProps {
  project: ReelProject | null;
  selectedSceneId: string | null;
  aiConfigured: boolean;
  canUndo: boolean;
  canRedo: boolean;
  onSend: (instruction: string) => Promise<void>;
  onGenerateImage?: (prompt: string, aspectRatio: string, refPaths: string[]) => Promise<void>;
  onApplyImageToScene?: (imageUrl: string, prompt: string, mode: 'replace' | 'new') => void;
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
  'Chuskify Boy mascot ke sath night chai poster image banao',
  'Scene 2 mein Chai Preparation cartoon lagao',
  'Voice female kar do',
  'Ending mein Chuskify Coming Soon stamp lagao',
];

const REF_PICK_LIST = CHUSKIFY_BRAND_ASSETS.filter((a) =>
  ['asset-male-mascot', 'asset-female-mascot', 'asset-golden-logo', 'asset-coming-soon'].includes(
    a.id
  )
);

export function AiChatPanel({
  project,
  selectedSceneId,
  aiConfigured,
  canUndo,
  canRedo,
  onSend,
  onGenerateImage,
  onApplyImageToScene,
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
  const [mode, setMode] = useState<'chat' | 'image'>('chat');
  const [imgRatio, setImgRatio] = useState<'9:16' | '16:9' | '1:1' | '4:5'>('9:16');
  const [selectedRefs, setSelectedRefs] = useState<string[]>([
    '/assets/aistudio/male_mascot_e12a2248.jpeg',
  ]);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  const selectedScene = project?.scenes.find((s) => s.id === selectedSceneId);

  const toggleRef = (url: string) => {
    setSelectedRefs((prev) =>
      prev.includes(url) ? prev.filter((u) => u !== url) : [...prev.slice(-2), url]
    );
  };

  const handleSubmit = async (text?: string) => {
    const prompt = (text ?? input).trim();
    if (!prompt || busy || !project) return;
    setInput('');
    setBusy(true);
    try {
      if (mode === 'image' && onGenerateImage) {
        await onGenerateImage(prompt, imgRatio, selectedRefs);
      } else {
        await onSend(prompt);
      }
      setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: 'smooth' }), 90);
    } finally {
      setBusy(false);
    }
  };

  const handleDownloadDataUrl = (url: string, idx: number) => {
    const a = document.createElement('a');
    a.href = url;
    a.download = `chuskify-ai-image-${idx + 1}.png`;
    document.body.appendChild(a);
    a.click();
    a.remove();
  };

  return (
    <aside className="flex h-full w-full flex-col border-l border-[#1F2A3E] bg-[#111827]">
      <div className="flex items-center justify-between border-b border-[#1F2A3E] px-4 py-3.5">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#00D4FF]/12 text-[#00D4FF]">
              <Sparkles className="h-3.5 w-3.5" />
            </span>
            <h3 className="truncate font-display text-sm font-semibold text-[#F1F5F9]">
              AI Assistant
            </h3>
          </div>
          <p className="mt-0.5 truncate text-xs text-[#94A3B8]">
            {project
              ? selectedScene
                ? `Scene ${selectedScene.order}: ${selectedScene.title}`
                : project.name
              : 'Select a project'}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          {onOpenGuide && (
            <button
              type="button"
              onClick={onOpenGuide}
              title="How to use Chuskify AI Studio"
              className="rounded-lg p-1.5 text-[#94A3B8] hover:bg-[#00D4FF]/12 hover:text-[#00D4FF]"
            >
              <HelpCircle className="h-4 w-4" />
            </button>
          )}
          <button
            type="button"
            onClick={onUndo}
            disabled={!canUndo}
            title="Undo last applied edit"
            className="rounded-lg p-1.5 text-[#94A3B8] hover:bg-[#00D4FF]/12 hover:text-[#00D4FF] disabled:opacity-35"
          >
            <Undo2 className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={onRedo}
            disabled={!canRedo}
            title="Redo edit"
            className="rounded-lg p-1.5 text-[#94A3B8] hover:bg-[#00D4FF]/12 hover:text-[#00D4FF] disabled:opacity-35"
          >
            <Redo2 className="h-4 w-4" />
          </button>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              title="Close AI Assistant"
              className="rounded-lg p-1.5 text-[#94A3B8] hover:bg-[#00D4FF]/12 hover:text-[#F1F5F9]"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {/* Mode Switcher */}
      <div className="flex items-center gap-1 border-b border-[#1F2A3E] bg-[#080B14] p-1.5">
        <button
          type="button"
          onClick={() => setMode('chat')}
          className={`flex-1 whitespace-nowrap rounded-lg px-2.5 py-1.5 text-xs font-semibold ${
            mode === 'chat'
              ? 'bg-[#111827] text-[#00D4FF] shadow-[0_2px_8px_rgba(0,0,0,0.42)]'
              : 'text-[#94A3B8] hover:text-[#F1F5F9]'
          }`}
        >
          Chat &amp; Split Scenes
        </button>
        <button
          type="button"
          onClick={() => setMode('image')}
          className={`inline-flex flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 py-1.5 text-xs font-semibold ${
            mode === 'image'
              ? 'bg-[#111827] text-[#00D4FF] shadow-[0_2px_8px_rgba(0,0,0,0.42)]'
              : 'text-[#94A3B8] hover:text-[#F1F5F9]'
          }`}
        >
          <ImagePlus className="h-3.5 w-3.5" />
          Generate Image
        </button>
      </div>

      {!aiConfigured && (
        <div className="border-b border-[#1F2A3E] bg-[#00D4FF]/10 px-4 py-2 text-xs text-[#C084FC]">
          Connect GEMINI_API_KEY in Settings &gt; Secrets for live AI replies &amp; images.
        </div>
      )}

      <div className="flex-1 space-y-4 overflow-y-auto px-4 py-4">
        {!project ? (
          <div className="rounded-xl border border-[#1F2A3E] bg-[#080B14] p-4 text-sm text-[#94A3B8]">
            Open or create a project first — then split scripts into distinct 2D scenes or generate mascot posters here.
          </div>
        ) : (
          <>
            {project.chatHistory.map((msg: ChatMessage, msgIdx: number) => (
              <div
                key={msg.id}
                className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`max-w-[94%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed ${
                    msg.role === 'user'
                      ? 'bg-[#00D4FF]/12 font-medium text-[#F1F5F9]'
                      : msg.isError
                      ? 'border border-[#F43F5E]/30 bg-[#F43F5E]/12 text-[#FB7185]'
                      : 'border border-[#1F2A3E] bg-[#080B14] text-[#F1F5F9]'
                  }`}
                >
                  {msg.text}

                  {msg.generatedImageUrl && (
                    <div className="mt-2.5 overflow-hidden rounded-xl border border-[#1F2A3E] bg-[#111827]">
                      <img loading="lazy" decoding="async"
                        src={msg.generatedImageUrl}
                        alt={msg.generatedImagePrompt || 'Generated studio image'}
                        className="max-h-72 w-full bg-[#080B14] object-contain"
                      />
                      <div className="flex flex-wrap gap-1.5 border-t border-[#1F2A3E] bg-[#111827] p-2">
                        {onApplyImageToScene && (
                          <>
                            <button
                              type="button"
                              onClick={() =>
                                onApplyImageToScene(
                                  msg.generatedImageUrl!,
                                  msg.generatedImagePrompt || 'AI Scene Image',
                                  'replace'
                                )
                              }
                              className="inline-flex items-center gap-1 rounded-lg bg-[#00D4FF] px-2.5 py-1 text-[11px] font-semibold text-[#080B14] hover:bg-[#33DDFF]"
                            >
                              <Check className="h-3 w-3" /> Use on Scene
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                onApplyImageToScene(
                                  msg.generatedImageUrl!,
                                  msg.generatedImagePrompt || 'AI Scene Image',
                                  'new'
                                )
                              }
                              className="inline-flex items-center gap-1 rounded-lg bg-[#00D4FF]/12 px-2.5 py-1 text-[11px] font-semibold text-[#00D4FF] hover:bg-[#1E2B44]"
                            >
                              <Plus className="h-3 w-3" /> New Scene
                            </button>
                          </>
                        )}
                        <button
                          type="button"
                          onClick={() => handleDownloadDataUrl(msg.generatedImageUrl!, msgIdx)}
                          className="inline-flex items-center gap-1 rounded-lg border border-[#1F2A3E] px-2.5 py-1 text-[11px] font-medium text-[#F1F5F9] hover:bg-[#080B14]"
                        >
                          <Download className="h-3 w-3" /> PNG
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                {msg.proposedChange && (
                  <div className="mt-2 w-full rounded-2xl border border-[#2B3A55] bg-[#0D1322] p-3.5">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-xs font-semibold text-[#00D4FF]">
                          {msg.proposedChange.target === 'build_storyboard'
                            ? 'Multi-Scene 2D Cartoon Plan'
                            : msg.proposedChange.target === 'generate_image'
                            ? 'AI Image Prompt Preview'
                            : 'Proposed Change Preview'}
                        </p>
                        <p className="mt-0.5 text-sm font-semibold text-[#F1F5F9]">
                          {msg.proposedChange.summary}
                        </p>
                      </div>
                      <span className="shrink-0 text-xs capitalize text-[#94A3B8]">
                        {msg.proposedChange.status}
                      </span>
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-[#94A3B8]">
                      {msg.proposedChange.explanation}
                    </p>

                    {msg.proposedChange.target === 'build_storyboard' &&
                      Array.isArray(msg.proposedChange.payload?.scenes) && (
                        <div className="mt-2.5 space-y-1.5 rounded-xl border border-[#1F2A3E] bg-[#111827] p-2.5 text-[11px]">
                          {(
                            msg.proposedChange.payload.scenes as Array<{
                              title?: string;
                              duration?: number;
                              infographicWidget?: string;
                            }>
                          ).map((sc, idx) => (
                            <div
                              key={idx}
                              className="flex items-center justify-between gap-2 text-[#F1F5F9]"
                            >
                              <span className="truncate">
                                <span className="font-mono font-semibold text-[#00D4FF]">
                                  S{idx + 1}:
                                </span>{' '}
                                {sc.title || `Scene ${idx + 1}`}
                              </span>
                              <span className="shrink-0 font-mono text-[#94A3B8]">
                                {sc.infographicWidget || 'auto'} · {sc.duration || 6}s
                              </span>
                            </div>
                          ))}
                        </div>
                      )}

                    {msg.proposedChange.status === 'pending' ? (
                      <div className="mt-3 flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onApplyChange(msg.id, msg.proposedChange!)}
                          className="btn-primary inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 px-3 py-1.5 text-xs"
                        >
                          <Check className="h-3.5 w-3.5" />
                          {msg.proposedChange.target === 'build_storyboard'
                            ? 'Build All 2D Scenes'
                            : msg.proposedChange.target === 'generate_image'
                            ? 'Generate Image Now'
                            : 'Apply Change'}
                        </button>
                        <button
                          type="button"
                          onClick={() => onCancelChange(msg.id)}
                          className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-[10px] border border-[#1F2A3E] bg-[#111827] px-3 py-1.5 text-xs font-medium text-[#94A3B8] hover:bg-[#080B14] hover:text-[#F1F5F9]"
                        >
                          <X className="h-3.5 w-3.5" /> Cancel
                        </button>
                      </div>
                    ) : (
                      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
                        <p className="text-xs font-medium text-[#94A3B8]">
                          {msg.proposedChange.status === 'applied'
                            ? 'Applied! Undo snapshot saved.'
                            : 'Cancelled — no changes made.'}
                        </p>
                        {msg.proposedChange.status === 'applied' && onOpenEditor && (
                          <button
                            type="button"
                            onClick={onOpenEditor}
                            className="inline-flex items-center gap-1 rounded-lg border border-[#2B3A55] bg-[#111827] px-2.5 py-1 text-[11px] font-semibold text-[#00D4FF] hover:bg-[#00D4FF]/12"
                          >
                            <Play className="h-3 w-3" /> Preview Video
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                )}

                <span className="mt-1 px-1 text-[11px] tabular-nums text-[#64748B]">
                  {new Date(msg.timestamp).toLocaleTimeString([], {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </span>
              </div>
            ))}

            {busy && (
              <div className="flex items-center gap-2 rounded-2xl border border-[#2B3A55] bg-[#0D1322] px-3.5 py-2.5 text-sm font-medium text-[#00D4FF]">
                <Loader2 className="h-4 w-4 animate-spin" />
                {mode === 'image'
                  ? 'Creating professional image with mascot refs...'
                  : 'Prompt analyze karke plan bana rahe hain...'}
              </div>
            )}
            <div ref={bottomRef} />
          </>
        )}
      </div>

      {/* Image Reference Picker */}
      {mode === 'image' && (
        <div className="space-y-2 border-t border-[#1F2A3E] bg-[#080B14] px-3.5 py-2.5">
          <div className="flex items-center justify-between text-[11px]">
            <span className="font-semibold text-[#00D4FF]">Reference Mascot / Logo (max 3)</span>
            <select
              value={imgRatio}
              onChange={(e) => setImgRatio(e.target.value as '9:16' | '16:9' | '1:1' | '4:5')}
              className="rounded-lg border border-[#1F2A3E] bg-[#111827] px-2 py-0.5 text-[11px] text-[#F1F5F9]"
            >
              <option value="9:16">9:16 Reel</option>
              <option value="16:9">16:9 Banner</option>
              <option value="1:1">1:1 Post</option>
              <option value="4:5">4:5 Portrait</option>
            </select>
          </div>
          <div className="flex gap-1.5 overflow-x-auto pb-0.5">
            {REF_PICK_LIST.map((asset) => {
              const active = selectedRefs.includes(asset.url);
              return (
                <button
                  key={asset.id}
                  type="button"
                  onClick={() => toggleRef(asset.url)}
                  className={`flex shrink-0 items-center gap-1.5 rounded-lg border px-1.5 py-1 text-[10px] font-medium ${
                    active
                      ? 'border-[#00D4FF] bg-[#00D4FF]/12 text-[#00D4FF]'
                      : 'border-[#1F2A3E] bg-[#111827] text-[#94A3B8] hover:text-[#F1F5F9]'
                  }`}
                >
                  <img loading="lazy" decoding="async" src={asset.url} alt={asset.name} className="h-6 w-6 rounded object-cover" />
                  <span className="max-w-[72px] truncate">
                    {asset.name.replace('Chuskify ', '')}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      <div className="border-t border-[#1F2A3E] bg-[#111827] p-3">
        {mode === 'chat' && (
          <div className="mb-2 flex gap-1.5 overflow-x-auto pb-1">
            {QUICK_PROMPTS.map((q) => (
              <button
                key={q}
                type="button"
                disabled={!project || busy}
                onClick={() => handleSubmit(q)}
                className="whitespace-nowrap shrink-0 rounded-full border border-[#1F2A3E] bg-[#00D4FF]/12 px-3 py-1 text-[11px] font-medium text-[#C084FC] hover:border-[#A855F7]/55 hover:bg-[#1E2B44] disabled:opacity-40"
              >
                {q}
              </button>
            ))}
          </div>
        )}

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
            placeholder={
              mode === 'image'
                ? 'Describe poster/scene e.g. "Chuskify Boy holding kulhad on Indore rooftop"'
                : 'Script paste karo, scene edit bolo, ya image banana ke liye likho...'
            }
            className="flex-1 resize-none rounded-xl border border-[#1F2A3E] bg-[#111827] px-3 py-2 text-sm text-[#F1F5F9] placeholder-[#64748B] focus:border-[#00D4FF] disabled:opacity-50"
          />
          <button
            type="submit"
            disabled={!project || busy || !input.trim()}
            aria-label={mode === 'image' ? 'Generate image' : 'Send instruction'}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#00D4FF] to-[#A855F7] text-white shadow-[0_6px_16px_-6px_rgba(0,212,255,0.28)] hover:opacity-95 disabled:opacity-40"
          >
            {mode === 'image' ? <ImagePlus className="h-4 w-4" /> : <Send className="h-4 w-4" />}
          </button>
        </form>
      </div>
    </aside>
  );
}
