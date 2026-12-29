import { useState } from 'react';
import { Check, Copy, Lightbulb, Loader2, RotateCcw, Save, Sparkles, Wand2, Zap } from 'lucide-react';
import {
  HYBRID_TEMPLATES,
  MASTER_VIDEO_PROMPTS,
  type HybridTemplate,
} from '../data/productionTemplates';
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
  '2D Animated Explainer',
  '3D Animation',
  'Motion Graphics',
  'Whiteboard Animation',
  'Cinematic Animation',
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
        <h1 className="text-2xl font-bold tracking-tight text-white">Create New Reel</h1>
        <p className="mt-1 text-sm text-[#A1A1A1]">
          Define your brief or let AI Idea Lab suggest angles. Default style uses the signature Chuskify Animated Explainer preset.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="space-y-5 rounded-2xl border border-[#262626] bg-[#171717] p-6 lg:col-span-2">
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label htmlFor="project-name" className="block text-xs font-medium text-[#D4D4D4]">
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
                className="mt-1.5 w-full rounded-xl border border-[#2e2e2e] bg-[#101010] px-3.5 py-2.5 text-sm text-white placeholder-[#666666] focus:border-[#D4AF37] focus:outline-none"
              />
              {errors.name && <p className="mt-1 text-xs text-red-400">{errors.name}</p>}
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="video-topic" className="block text-xs font-medium text-[#D4D4D4]">
                Video Topic *
              </label>
              <textarea
                id="video-topic"
                rows={3}
                value={form.topic}
                onChange={(e) => {
                  setForm({ ...form, topic: e.target.value });
                  if (errors.topic) setErrors({ ...errors, topic: '' });
                }}
                placeholder="Describe the story, concept, or question your reel should answer..."
                className="mt-1.5 w-full rounded-xl border border-[#2e2e2e] bg-[#101010] px-3.5 py-2.5 text-sm text-white placeholder-[#666666] focus:border-[#D4AF37] focus:outline-none"
              />
              {errors.topic && <p className="mt-1 text-xs text-red-400">{errors.topic}</p>}
            </div>

            <div>
              <label htmlFor="objective" className="block text-xs font-medium text-[#D4D4D4]">
                Video Objective
              </label>
              <select
                id="objective"
                value={form.objective}
                onChange={(e) => setForm({ ...form, objective: e.target.value as VideoObjective })}
                className="mt-1.5 w-full rounded-xl border border-[#2e2e2e] bg-[#101010] px-3.5 py-2.5 text-sm text-white focus:border-[#D4AF37] focus:outline-none"
              >
                {OBJECTIVES.map((o) => (
                  <option key={o} value={o}>
                    {o}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="audience" className="block text-xs font-medium text-[#D4D4D4]">
                Target Audience
              </label>
              <input
                id="audience"
                type="text"
                value={form.targetAudience}
                onChange={(e) => setForm({ ...form, targetAudience: e.target.value })}
                className="mt-1.5 w-full rounded-xl border border-[#2e2e2e] bg-[#101010] px-3.5 py-2.5 text-sm text-white focus:border-[#D4AF37] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#D4D4D4]">Language</label>
              <div className="mt-1.5 grid grid-cols-3 gap-1.5 rounded-xl bg-[#101010] p-1">
                {LANGUAGES.map((lang) => (
                  <button
                    key={lang}
                    type="button"
                    onClick={() => setForm({ ...form, language: lang })}
                    className={`rounded-lg py-2 text-xs font-medium transition-colors ${
                      form.language === lang
                        ? 'bg-[#D4AF37] text-[#050505]'
                        : 'text-[#A1A1A1] hover:text-white'
                    }`}
                  >
                    {lang}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#D4D4D4]">Aspect Ratio</label>
              <div className="mt-1.5 grid grid-cols-3 gap-1.5 rounded-xl bg-[#101010] p-1">
                {RATIOS.map((ratio) => (
                  <button
                    key={ratio}
                    type="button"
                    onClick={() => setForm({ ...form, aspectRatio: ratio })}
                    className={`rounded-lg py-2 font-mono text-xs font-medium tabular-nums transition-colors ${
                      form.aspectRatio === ratio
                        ? 'bg-[#D4AF37] text-[#050505]'
                        : 'text-[#A1A1A1] hover:text-white'
                    }`}
                  >
                    {ratio}
                  </button>
                ))}
              </div>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-[#D4D4D4]">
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
                        ? 'border-[#D4AF37] bg-[#D4AF37]/15 text-[#F2D98A]'
                        : 'border-[#2e2e2e] bg-[#101010] text-[#A1A1A1] hover:text-white'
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
                      ? 'border-[#D4AF37] bg-[#D4AF37]/15 text-[#F2D98A]'
                      : 'border-[#2e2e2e] bg-[#101010] text-[#A1A1A1] hover:text-white'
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
                    className="w-28 rounded-lg border border-[#2e2e2e] bg-[#101010] px-3 py-2 font-mono text-xs tabular-nums text-white focus:border-[#D4AF37] focus:outline-none"
                  />
                )}
              </div>
              {errors.customDuration && (
                <p className="mt-1 text-xs text-red-400">{errors.customDuration}</p>
              )}
            </div>

            <div>
              <label htmlFor="video-style" className="block text-xs font-medium text-[#D4D4D4]">
                Video Style
              </label>
              <select
                id="video-style"
                value={form.style}
                onChange={(e) => setForm({ ...form, style: e.target.value as VideoStyle })}
                className="mt-1.5 w-full rounded-xl border border-[#2e2e2e] bg-[#101010] px-3.5 py-2.5 text-sm text-white focus:border-[#D4AF37] focus:outline-none"
              >
                {STYLES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="video-tone" className="block text-xs font-medium text-[#D4D4D4]">
                Tone
              </label>
              <select
                id="video-tone"
                value={form.tone}
                onChange={(e) => setForm({ ...form, tone: e.target.value as VideoTone })}
                className="mt-1.5 w-full rounded-xl border border-[#2e2e2e] bg-[#101010] px-3.5 py-2.5 text-sm text-white focus:border-[#D4AF37] focus:outline-none"
              >
                {TONES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="char-style" className="block text-xs font-medium text-[#D4D4D4]">
                Character Style
              </label>
              <input
                id="char-style"
                type="text"
                value={form.characterStyle}
                onChange={(e) => setForm({ ...form, characterStyle: e.target.value })}
                className="mt-1.5 w-full rounded-xl border border-[#2e2e2e] bg-[#101010] px-3.5 py-2.5 text-sm text-white focus:border-[#D4AF37] focus:outline-none"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 border-t border-[#262626] pt-5">
            <button
              type="button"
              disabled={busyMode !== null}
              onClick={handleAutoBuild}
              className="inline-flex items-center gap-2 whitespace-nowrap shrink-0 rounded-lg bg-[#D4AF37] px-5 py-2.5 text-sm font-semibold text-[#050505] transition-colors hover:bg-[#F2D98A] disabled:opacity-50"
            >
              {busyMode === 'auto' ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Zap className="h-4 w-4" />
              )}
              {busyMode === 'auto' ? 'Auto-Building Video...' : 'Auto-Build Full Video'}
            </button>
            <button
              type="button"
              disabled={busyMode !== null}
              onClick={handleGenerateScript}
              className="inline-flex items-center gap-2 whitespace-nowrap shrink-0 rounded-lg border border-[#D4AF37]/50 bg-[#D4AF37]/10 px-4 py-2.5 text-sm font-semibold text-[#F2D98A] transition-colors hover:bg-[#D4AF37]/20 disabled:opacity-50"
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
              className="inline-flex items-center gap-2 whitespace-nowrap shrink-0 rounded-lg border border-[#3a3a3a] bg-[#111111] px-4 py-2.5 text-sm font-medium text-white transition-colors hover:border-[#D4AF37]/50 hover:text-[#F2D98A] disabled:opacity-50"
            >
              {busyMode === 'ideas' ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Lightbulb className="h-4 w-4 text-[#D4AF37]" />
              )}
              Generate Ideas
            </button>
            <button
              type="button"
              onClick={handleSaveDraft}
              className="inline-flex items-center gap-2 whitespace-nowrap shrink-0 rounded-lg border border-[#2f2f2f] px-4 py-2.5 text-sm font-medium text-[#D4D4D4] transition-colors hover:bg-[#222222] hover:text-white"
            >
              <Save className="h-4 w-4" />
              Save Draft
            </button>
            <button
              type="button"
              onClick={handleReset}
              className="ml-auto inline-flex items-center gap-2 whitespace-nowrap shrink-0 rounded-lg px-3 py-2.5 text-sm font-medium text-[#A1A1A1] transition-colors hover:text-white"
            >
              <RotateCcw className="h-4 w-4" />
              Reset Form
            </button>
          </div>
        </div>

        {/* Style Reference Preview */}
        <div className="space-y-4 rounded-2xl border border-[#262626] bg-[#171717] p-5">
          <div>
            <p className="text-xs font-medium text-[#F2D98A]">Selected Preset</p>
            <h3 className="mt-1 text-base font-semibold text-white">{form.style}</h3>
          </div>
          <div className="overflow-hidden rounded-xl border border-[#2c2c2c]">
            <img
              src="/src/assets/images/chuskify_scene_hook_1798571259548.jpg"
              alt="Chuskify Animated Explainer visual reference"
              referrerPolicy="no-referrer"
              className="h-48 w-full object-cover"
            />
          </div>
          <ul className="space-y-2 text-xs leading-relaxed text-[#A1A1A1]">
            <li>· Dark teal &amp; purple blueprint grid backdrop</li>
            <li>· Consistent 2D cartoon characters with bold outlines</li>
            <li>· Terminal-style typewriter dialogue box</li>
            <li>· Kinetic gold/white headings &amp; progress bar</li>
          </ul>
          <div className="border-t border-[#262626] pt-3 text-xs text-[#888888]">
            Workflow: Script approval is required before storyboard creation, and scene approval is required before final production.
          </div>
        </div>
      </div>

      {/* Hybrid Templates & Copyable 30s–12m Master Prompts */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-[#262626] bg-[#171717] p-5 space-y-3">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-[#D4AF37]" />
            <h2 className="text-base font-semibold text-white">
              One-Click Hybrid Infographic Templates
            </h2>
          </div>
          <p className="text-xs text-[#A1A1A1]">
            Opens directly inside the Video Editor with animated dark green/purple/red grid chapters, orange cartoon mascot, UI widgets, and live voiceover ready.
          </p>
          <div className="space-y-3">
            {HYBRID_TEMPLATES.map((tpl) => (
              <div
                key={tpl.id}
                className="flex flex-col justify-between gap-3 rounded-xl border border-[#2b2b2b] bg-[#111111] p-4 sm:flex-row sm:items-center"
              >
                <div className="min-w-0">
                  <p className="font-mono text-[11px] text-[#F2D98A]">{tpl.badge}</p>
                  <p className="mt-0.5 text-sm font-semibold text-white">{tpl.name}</p>
                  <p className="mt-1 line-clamp-2 text-xs text-[#9E9E9E]">{tpl.topic}</p>
                </div>
                <button
                  type="button"
                  onClick={() => onLoadTemplate(tpl)}
                  className="shrink-0 whitespace-nowrap rounded-lg bg-[#D4AF37] px-3.5 py-2 text-xs font-semibold text-[#050505] hover:bg-[#F2D98A]"
                >
                  Open with Voice
                </button>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-[#262626] bg-[#171717] p-5 space-y-3">
          <h2 className="text-base font-semibold text-white">
            Master Prompts (Min 30s – Max 12 Min)
          </h2>
          <p className="text-xs text-[#A1A1A1]">
            Click Use in Form to auto-fill, or Copy to reuse anywhere.
          </p>
          <div className="space-y-3">
            {MASTER_VIDEO_PROMPTS.map((mp) => (
              <div key={mp.id} className="rounded-xl border border-[#2b2b2b] bg-[#111111] p-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#F2D98A]">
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
                      className="rounded-md border border-[#D4AF37]/40 px-2.5 py-1 text-[11px] font-medium text-[#F2D98A] hover:bg-[#D4AF37]/10"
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
                      className="inline-flex items-center gap-1 rounded-md border border-[#333333] px-2 py-1 text-[11px] text-[#CCCCCC] hover:text-white"
                    >
                      {copiedPromptId === mp.id ? (
                        <Check className="h-3 w-3 text-emerald-400" />
                      ) : (
                        <Copy className="h-3 w-3" />
                      )}
                      {copiedPromptId === mp.id ? 'Copied' : 'Copy'}
                    </button>
                  </div>
                </div>
                <p className="mt-2 line-clamp-3 text-xs leading-relaxed text-[#A1A1A1]">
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
