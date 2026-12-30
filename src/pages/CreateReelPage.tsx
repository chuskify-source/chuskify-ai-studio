import { useState } from 'react';
import { Check, Copy, FileText, Lightbulb, Loader2, RotateCcw, Save, Sparkles, Wand2, Zap } from 'lucide-react';
import { ANIMATION_STYLES } from '../data/editorPresets';
import {
  HYBRID_TEMPLATES,
  MASTER_VIDEO_PROMPTS,
  type HybridTemplate,
} from '../data/productionTemplates';
import { isStructuredManualStory } from '../utils/manualStoryParser';
import type {
  AspectRatio,
  ProjectLanguage,
  StudioSettings,
  VideoObjective,
  VideoStyle,
  VideoTone,
} from '../types/studio';

export interface CreateReelFormValues {
  name: string;
  topic: string;
  objective: VideoObjective;
  targetAudience: string;
  language: ProjectLanguage;
  duration: number;
  customDuration: string;
  aspectRatio: AspectRatio;
  style: VideoStyle;
  tone: VideoTone;
  characterStyle: string;
}

interface CreateReelPageProps {
  settings: StudioSettings;
  onGenerateIdeas: (values: CreateReelFormValues) => Promise<void>;
  onGenerateScript: (values: CreateReelFormValues) => Promise<void>;
  onAutoBuildVideo: (values: CreateReelFormValues) => Promise<void>;
  onBuildManualStory: (values: CreateReelFormValues) => void;
  onLoadTemplate: (template: HybridTemplate) => void;
  onSaveDraft: (values: CreateReelFormValues) => void;
}

const OBJECTIVES: VideoObjective[] = [
  'Brand Awareness',
  'Product Promotion',
  'Educational',
  'Storytelling',
  'Entertainment',
  'Sales Conversion',
];
const LANGUAGES: ProjectLanguage[] = ['Hindi', 'English', 'Hinglish'];
const DURATIONS = [
  { label: '30s', sec: 30 },
  { label: '60s', sec: 60 },
  { label: '80s', sec: 80 },
  { label: '2m', sec: 120 },
  { label: '5m', sec: 300 },
  { label: '8m', sec: 480 },
  { label: '12m', sec: 720 },
];
const RATIOS: AspectRatio[] = ['9:16', '16:9', '1:1'];
const STYLES: VideoStyle[] = [
  'Chuskify Hybrid Infographic',
  'Chuskify Animated Explainer',
  ...ANIMATION_STYLES.map((s) => s.id),
];
const TONES: VideoTone[] = [
  'Funny',
  'Emotional',
  'Professional',
  'Energetic',
  'Educational',
  'Dramatic',
];

export function CreateReelPage({
  settings,
  onGenerateIdeas,
  onGenerateScript,
  onAutoBuildVideo,
  onBuildManualStory,
  onLoadTemplate,
  onSaveDraft,
}: CreateReelPageProps) {
  const initialValues = (): CreateReelFormValues => ({
    name: '',
    topic: '',
    objective: 'Educational',
    targetAudience: settings.targetAudienceDefault,
    language: settings.defaultLanguage,
    duration: Math.max(30, settings.defaultDuration || 80),
    customDuration: '',
    aspectRatio: settings.defaultAspectRatio,
    style: 'Chuskify Hybrid Infographic',
    tone: settings.defaultTone,
    characterStyle: 'Orange Chuskify Cartoon Mascot + Animated UI',
  });

  const [form, setForm] = useState<CreateReelFormValues>(initialValues);
  const [useCustomDuration, setUseCustomDuration] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busyMode, setBusyMode] = useState<'ideas' | 'script' | 'auto' | null>(null);
  const [copiedPromptId, setCopiedPromptId] = useState<string | null>(null);
  const manualDetected = isStructuredManualStory(form.topic);

  const effectiveDuration = useCustomDuration
    ? Math.max(30, Math.min(720, Number(form.customDuration) || 60))
    : Math.max(30, Math.min(720, form.duration));

  const validate = (requireTopic: boolean) => {
    const next: Record<string, string> = {};
    if (!form.name.trim()) next.name = 'Project name is required.';
    if (requireTopic && !form.topic.trim()) {
      next.topic = 'Enter a video topic or click a template / prompt below.';
    }
    if (
      useCustomDuration &&
      (!form.customDuration ||
        Number(form.customDuration) < 30 ||
        Number(form.customDuration) > 720)
    ) {
      next.customDuration = 'Custom duration must be between 30 seconds and 12 minutes (720s).';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const payload = (): CreateReelFormValues => ({
    ...form,
    duration: effectiveDuration,
  });

  const handleGenerateScript = async () => {
    if (!validate(true)) return;
    setBusyMode('script');
    try {
      await onGenerateScript(payload());
    } finally {
      setBusyMode(null);
    }
  };

  const handleAutoBuild = async () => {
    if (!validate(true)) return;
    setBusyMode('auto');
    try {
      await onAutoBuildVideo(payload());
    } finally {
      setBusyMode(null);
    }
  };

  const handleBuildManualExact = () => {
    if (!form.topic.trim()) {
      setErrors({ topic: 'Paste your exact manual story or script first.' });
      return;
    }
    const nextName = form.name.trim() || 'CHUSKIFY – Manual 2D Story';
    onBuildManualStory({ ...payload(), name: nextName });
  };

  const handleGenerateIdeas = async () => {
    setBusyMode('ideas');
    try {
      await onGenerateIdeas(payload());
    } finally {
      setBusyMode(null);
    }
  };

  const handleSaveDraft = () => {
    if (!validate(false)) return;
    onSaveDraft(payload());
  };

  const handleReset = () => {
    setForm(initialValues());
    setUseCustomDuration(false);
    setErrors({});
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#F1F5F9]">Create New Reel</h1>
        <p className="mt-1 text-sm text-[#94A3B8]">
          Define your brief or let AI Idea Lab suggest angles. Default style uses the signature Chuskify Animated Explainer preset.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="space-y-5 rounded-2xl border border-[#1F2A3E] bg-[#080B14] p-6 lg:col-span-2">
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label htmlFor="project-name" className="block text-xs font-medium text-[#CBD5E1]">
                Project Name *
              </label>
              <input
                id="project-name"
                type="text"
                value={form.name}
                onChange={(e) => {
                  setForm({ ...form, name: e.target.value });
                  if (errors.name) setErrors({ ...errors, name: '' });
                }}
                placeholder="e.g., Why UPI Changed Street Business"
                className="mt-1.5 w-full rounded-xl border border-[#1F2A3E] bg-[#111827] px-3.5 py-2.5 text-sm text-[#F1F5F9] placeholder-[#64748B] focus:border-[#00D4FF] focus:outline-none"
              />
              {errors.name && <p className="mt-1 text-xs text-[#FB7185]">{errors.name}</p>}
            </div>

            <div className="sm:col-span-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label htmlFor="video-topic" className="block text-xs font-medium text-[#F1F5F9]">
                  Video Topic or Exact Manual Story / Script *
                </label>
                <button
                  type="button"
                  onClick={() => {
                    const teaser = HYBRID_TEMPLATES.find((t) => t.id === 'chuskify-indore-65s');
                    if (teaser) onLoadTemplate(teaser);
                  }}
                  className="text-[11px] font-semibold text-[#C084FC] underline-offset-4 hover:underline"
                >
                  Load Indore 65s Teaser →
                </button>
              </div>
              <textarea
                id="video-topic"
                rows={4}
                value={form.topic}
                onChange={(e) => {
                  setForm({ ...form, topic: e.target.value });
                  if (errors.topic) setErrors({ ...errors, topic: '' });
                }}
                placeholder="Paste your exact scene-by-scene story (SCENE 1, Narration:, Display:, dates...) to build a 2D animated video with zero AI rewriting — or describe an idea..."
                className="mt-1.5 w-full rounded-xl border border-[#1F2A3E] bg-[#080B14] px-3.5 py-2.5 text-sm text-[#F1F5F9] placeholder-[#6B7280] focus:border-[#00D4FF] focus:outline-none"
              />
              {manualDetected && (
                <div className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#A855F7]/55 bg-[#00D4FF]/12 px-3 py-2 text-xs text-[#C084FC]">
                  <span className="inline-flex items-center gap-1.5 font-medium">
                    <FileText className="h-3.5 w-3.5" />
                    Manual script detected — your exact words &amp; dates will be preserved 1:1 (NO 3D, NO AI rewriting).
                  </span>
                  <button
                    type="button"
                    onClick={handleBuildManualExact}
                    className="rounded-lg bg-[#00D4FF] px-3 py-1 text-[11px] font-bold text-[#080B14] hover:bg-[#33DDFF]"
                  >
                    Build Exact 2D Video
                  </button>
                </div>
              )}
              {errors.topic && <p className="mt-1 text-xs text-[#FB7185]">{errors.topic}</p>}
            </div>

            <div>
              <label htmlFor="objective" className="block text-xs font-medium text-[#CBD5E1]">
                Video Objective
              </label>
              <select
                id="objective"
                value={form.objective}
                onChange={(e) => setForm({ ...form, objective: e.target.value as VideoObjective })}
                className="mt-1.5 w-full rounded-xl border border-[#1F2A3E] bg-[#111827] px-3.5 py-2.5 text-sm text-[#F1F5F9] focus:border-[#00D4FF] focus:outline-none"
              >
                {OBJECTIVES.map((o) => (
                  <option key={o} value={o}>
                    {o}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="audience" className="block text-xs font-medium text-[#CBD5E1]">
                Target Audience
              </label>
              <input
                id="audience"
                type="text"
                value={form.targetAudience}
                onChange={(e) => setForm({ ...form, targetAudience: e.target.value })}
                className="mt-1.5 w-full rounded-xl border border-[#1F2A3E] bg-[#111827] px-3.5 py-2.5 text-sm text-[#F1F5F9] focus:border-[#00D4FF] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#CBD5E1]">Language</label>
              <div className="mt-1.5 grid grid-cols-3 gap-1.5 rounded-xl bg-[#111827] p-1">
                {LANGUAGES.map((lang) => (
                  <button
                    key={lang}
                    type="button"
                    onClick={() => setForm({ ...form, language: lang })}
                    className={`rounded-lg py-2 text-xs font-medium transition-colors ${
                      form.language === lang
                        ? 'bg-[#00D4FF] text-[#080B14]'
                        : 'text-[#94A3B8] hover:text-[#F1F5F9]'
                    }`}
                  >
                    {lang}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#CBD5E1]">Aspect Ratio</label>
              <div className="mt-1.5 grid grid-cols-3 gap-1.5 rounded-xl bg-[#111827] p-1">
                {RATIOS.map((ratio) => (
                  <button
                    key={ratio}
                    type="button"
                    onClick={() => setForm({ ...form, aspectRatio: ratio })}
                    className={`rounded-lg py-2 font-mono text-xs font-medium tabular-nums transition-colors ${
                      form.aspectRatio === ratio
                        ? 'bg-[#00D4FF] text-[#080B14]'
                        : 'text-[#94A3B8] hover:text-[#F1F5F9]'
                    }`}
                  >
                    {ratio}
                  </button>
                ))}
              </div>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-[#CBD5E1]">
                Video Duration (Min 30s – Max 12 min / 720s)
              </label>
              <div className="mt-1.5 flex flex-wrap items-center gap-2">
                {DURATIONS.map((d) => (
                  <button
                    key={d.sec}
                    type="button"
                    onClick={() => {
                      setUseCustomDuration(false);
                      setForm({ ...form, duration: d.sec });
                    }}
                    className={`rounded-lg border px-3 py-2 font-mono text-xs font-medium tabular-nums transition-colors ${
                      !useCustomDuration && form.duration === d.sec
                        ? 'border-[#00D4FF] bg-[#00D4FF]/12 text-[#C084FC]'
                        : 'border-[#1F2A3E] bg-[#111827] text-[#94A3B8] hover:text-[#F1F5F9]'
                    }`}
                  >
                    {d.label}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => setUseCustomDuration(true)}
                  className={`rounded-lg border px-3 py-2 text-xs font-medium transition-colors ${
                    useCustomDuration
                      ? 'border-[#00D4FF] bg-[#00D4FF]/12 text-[#C084FC]'
                      : 'border-[#1F2A3E] bg-[#111827] text-[#94A3B8] hover:text-[#F1F5F9]'
                  }`}
                >
                  Custom
                </button>
                {useCustomDuration && (
                  <input
                    type="number"
                    min={30}
                    max={720}
                    value={form.customDuration}
                    onChange={(e) => setForm({ ...form, customDuration: e.target.value })}
                    placeholder="30–720s"
                    className="w-28 rounded-lg border border-[#1F2A3E] bg-[#111827] px-3 py-2 font-mono text-xs tabular-nums text-[#F1F5F9] focus:border-[#00D4FF] focus:outline-none"
                  />
                )}
              </div>
              {errors.customDuration && (
                <p className="mt-1 text-xs text-[#FB7185]">{errors.customDuration}</p>
              )}
            </div>

            <div>
              <label htmlFor="video-style" className="block text-xs font-medium text-[#CBD5E1]">
                Video Style
              </label>
              <select
                id="video-style"
                value={form.style}
                onChange={(e) => setForm({ ...form, style: e.target.value as VideoStyle })}
                className="mt-1.5 w-full rounded-xl border border-[#1F2A3E] bg-[#111827] px-3.5 py-2.5 text-sm text-[#F1F5F9] focus:border-[#00D4FF] focus:outline-none"
              >
                {STYLES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="video-tone" className="block text-xs font-medium text-[#CBD5E1]">
                Tone
              </label>
              <select
                id="video-tone"
                value={form.tone}
                onChange={(e) => setForm({ ...form, tone: e.target.value as VideoTone })}
                className="mt-1.5 w-full rounded-xl border border-[#1F2A3E] bg-[#111827] px-3.5 py-2.5 text-sm text-[#F1F5F9] focus:border-[#00D4FF] focus:outline-none"
              >
                {TONES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="char-style" className="block text-xs font-medium text-[#CBD5E1]">
                Character Style
              </label>
              <input
                id="char-style"
                type="text"
                value={form.characterStyle}
                onChange={(e) => setForm({ ...form, characterStyle: e.target.value })}
                className="mt-1.5 w-full rounded-xl border border-[#1F2A3E] bg-[#111827] px-3.5 py-2.5 text-sm text-[#F1F5F9] focus:border-[#00D4FF] focus:outline-none"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 border-t border-[#1F2A3E] pt-5">
            <button
              type="button"
              disabled={busyMode !== null}
              onClick={handleBuildManualExact}
              className="inline-flex items-center gap-2 whitespace-nowrap shrink-0 rounded-lg bg-[#00D4FF] px-4 py-2.5 text-sm font-bold text-[#080B14] transition-colors hover:bg-[#33DDFF] disabled:opacity-50"
            >
              <FileText className="h-4 w-4" />
              Build Exact 2D Video (No Changes)
            </button>
            <button
              type="button"
              disabled={busyMode !== null}
              onClick={handleAutoBuild}
              className="inline-flex items-center gap-2 whitespace-nowrap shrink-0 rounded-lg border border-[#A855F7]/55 bg-[#00D4FF]/12 px-4 py-2.5 text-sm font-semibold text-[#C084FC] transition-colors hover:bg-[#00D4FF]/12 disabled:opacity-50"
            >
              {busyMode === 'auto' ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Zap className="h-4 w-4" />
              )}
              {busyMode === 'auto' ? 'Auto-Building Video...' : 'AI Auto-Build Video'}
            </button>
            <button
              type="button"
              disabled={busyMode !== null}
              onClick={handleGenerateScript}
              className="inline-flex items-center gap-2 whitespace-nowrap shrink-0 rounded-lg border border-[#A855F7]/55 bg-[#00D4FF]/12 px-4 py-2.5 text-sm font-semibold text-[#C084FC] transition-colors hover:bg-[#00D4FF]/12 disabled:opacity-50"
            >
              {busyMode === 'script' ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Wand2 className="h-4 w-4" />
              )}
              Generate Script Only
            </button>
            <button
              type="button"
              disabled={busyMode !== null}
              onClick={handleGenerateIdeas}
              className="inline-flex items-center gap-2 whitespace-nowrap shrink-0 rounded-lg border border-[#2B3A55] bg-[#111827] px-4 py-2.5 text-sm font-medium text-[#F1F5F9] transition-colors hover:border-[#A855F7]/55 hover:text-[#C084FC] disabled:opacity-50"
            >
              {busyMode === 'ideas' ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Lightbulb className="h-4 w-4 text-[#00D4FF]" />
              )}
              Generate Ideas
            </button>
            <button
              type="button"
              onClick={handleSaveDraft}
              className="inline-flex items-center gap-2 whitespace-nowrap shrink-0 rounded-lg border border-[#1F2A3E] px-4 py-2.5 text-sm font-medium text-[#CBD5E1] transition-colors hover:bg-[#00D4FF]/12 hover:text-[#F1F5F9]"
            >
              <Save className="h-4 w-4" />
              Save Draft
            </button>
            <button
              type="button"
              onClick={handleReset}
              className="ml-auto inline-flex items-center gap-2 whitespace-nowrap shrink-0 rounded-lg px-3 py-2.5 text-sm font-medium text-[#94A3B8] transition-colors hover:text-[#F1F5F9]"
            >
              <RotateCcw className="h-4 w-4" />
              Reset Form
            </button>
          </div>
        </div>

        {/* Style Reference Preview */}
        <div className="space-y-4 rounded-2xl border border-[#1F2A3E] bg-[#080B14] p-5">
          <div>
            <p className="text-xs font-medium text-[#C084FC]">Selected Preset</p>
            <h3 className="mt-1 text-base font-semibold text-[#F1F5F9]">{form.style}</h3>
          </div>
          <div className="overflow-hidden rounded-xl border border-[#1F2A3E]">
            <img loading="lazy" decoding="async"
              src="/src/assets/images/chuskify_scene_hook_1798571259548.jpg"
              alt="Chuskify Animated Explainer visual reference"
              referrerPolicy="no-referrer"
              className="h-48 w-full object-cover"
            />
          </div>
          <ul className="space-y-2 text-xs leading-relaxed text-[#94A3B8]">
            <li>· Dark teal &amp; purple blueprint grid backdrop</li>
            <li>· Consistent 2D cartoon characters with bold outlines</li>
            <li>· Terminal-style typewriter dialogue box</li>
            <li>· Kinetic gold/white headings &amp; progress bar</li>
          </ul>
          <div className="border-t border-[#1F2A3E] pt-3 text-xs text-[#94A3B8]">
            Workflow: Script approval is required before storyboard creation, and scene approval is required before final production.
          </div>
        </div>
      </div>

      {/* Hybrid Templates & Copyable 30s–12m Master Prompts */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-[#1F2A3E] bg-[#080B14] p-5 space-y-3">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-[#00D4FF]" />
            <h2 className="text-base font-semibold text-[#F1F5F9]">
              One-Click Hybrid Infographic Templates
            </h2>
          </div>
          <p className="text-xs text-[#94A3B8]">
            Opens directly inside the Video Editor with animated dark green/purple/red grid chapters, orange cartoon mascot, UI widgets, and live voiceover ready.
          </p>
          <div className="space-y-3">
            {HYBRID_TEMPLATES.map((tpl) => (
              <div
                key={tpl.id}
                className="flex flex-col justify-between gap-3 rounded-xl border border-[#1F2A3E] bg-[#111827] p-4 sm:flex-row sm:items-center"
              >
                <div className="min-w-0">
                  <p className="font-mono text-[11px] text-[#C084FC]">{tpl.badge}</p>
                  <p className="mt-0.5 text-sm font-semibold text-[#F1F5F9]">{tpl.name}</p>
                  <p className="mt-1 line-clamp-2 text-xs text-[#94A3B8]">{tpl.topic}</p>
                </div>
                <button
                  type="button"
                  onClick={() => onLoadTemplate(tpl)}
                  className="shrink-0 whitespace-nowrap rounded-lg bg-[#00D4FF] px-3.5 py-2 text-xs font-semibold text-[#080B14] hover:bg-[#33DDFF]"
                >
                  Open with Voice
                </button>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-[#1F2A3E] bg-[#080B14] p-5 space-y-3">
          <h2 className="text-base font-semibold text-[#F1F5F9]">
            Master Prompts (Min 30s – Max 12 Min)
          </h2>
          <p className="text-xs text-[#94A3B8]">
            Click Use in Form to auto-fill, or Copy to reuse anywhere.
          </p>
          <div className="space-y-3">
            {MASTER_VIDEO_PROMPTS.map((mp) => (
              <div key={mp.id} className="rounded-xl border border-[#1F2A3E] bg-[#111827] p-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#C084FC]">
                    {mp.label} · {mp.duration}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        const dur = mp.id === 'prompt-30s' ? 30 : mp.id === 'prompt-80s-prod' ? 80 : 720;
                        setUseCustomDuration(false);
                        setForm({
                          ...form,
                          name: mp.label,
                          topic: mp.prompt,
                          duration: dur,
                          style: 'Chuskify Hybrid Infographic',
                          aspectRatio: dur === 720 ? '16:9' : '9:16',
                        });
                      }}
                      className="rounded-md border border-[#A855F7]/55 px-2.5 py-1 text-[11px] font-medium text-[#C084FC] hover:bg-[#00D4FF]/12"
                    >
                      Use in Form
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard?.writeText(mp.prompt).catch(() => {});
                        setCopiedPromptId(mp.id);
                        window.setTimeout(() => setCopiedPromptId(null), 1800);
                      }}
                      className="inline-flex items-center gap-1 rounded-md border border-[#2B3A55] px-2 py-1 text-[11px] text-[#CBD5E1] hover:text-[#F1F5F9]"
                    >
                      {copiedPromptId === mp.id ? (
                        <Check className="h-3 w-3 text-[#10B981]" />
                      ) : (
                        <Copy className="h-3 w-3" />
                      )}
                      {copiedPromptId === mp.id ? 'Copied' : 'Copy'}
                    </button>
                  </div>
                </div>
                <p className="mt-2 line-clamp-3 text-xs leading-relaxed text-[#94A3B8]">
                  {mp.prompt}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
