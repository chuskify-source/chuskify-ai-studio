import { useState } from 'react';
import {
  Download,
  Film,
  ImagePlus,
  Loader2,
  Palette,
  Plus,
  Sparkles,
  Wand2,
} from 'lucide-react';
import { CHUSKIFY_BRAND_ASSETS } from '../data/brandAssets';
import { ASPECT_RATIO_OPTIONS, VISUAL_CATEGORIES } from '../data/editorPresets';
import { studioApi } from '../services/studioApi';
import type { AspectRatio, VisualCategory } from '../types/studio';

interface DesignStudioPageProps {
  initialPrompt?: string;
  onApplyImageToScene: (imageUrl: string, prompt: string, mode: 'replace' | 'new') => void;
  onNotify: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

interface GeneratedItem {
  id: string;
  imageUrl: string;
  prompt: string;
  aspectRatio: AspectRatio;
  preset: string;
  category: VisualCategory;
  createdAt: string;
}

const DESIGN_PRESETS = [
  { id: 'poster', label: 'Poster Design', hint: 'bold title layout, dramatic lighting, print-ready composition' },
  { id: 'thumbnail', label: 'YouTube Thumbnail', hint: 'high-contrast expressive subject, clean focal space for headline text' },
  { id: 'character', label: 'Character Sheet', hint: 'consistent 2D character model sheet showing front, side, and 4 expressions' },
  { id: 'expression', label: 'Emotion Expressions', hint: '2D expression grid: happy, sad, angry, surprised, suspenseful, confident' },
  { id: 'social', label: 'Social Graphic', hint: 'modern square social media post aesthetic, clean negative space' },
  { id: 'ad', label: 'Product Ad', hint: 'premium commercial hero composition showcasing product clearly' },
];

const ART_STYLES_BY_CAT: Record<VisualCategory, string[]> = {
  '2d_animation': [
    '2D Cartoon Animation',
    '2D Anime (Makoto Shinkai vibe)',
    'Comic Style',
    'Flat Illustration',
    '2D Cinematic Storytelling',
    'Paper-Cut Animation',
    'Pixel-Art',
  ],
  motion_graphics: [
    'Clean Motion Graphics',
    'Whiteboard Sketch',
    'Isometric 2D Vector',
    'Minimalist Infographic',
    'Editorial Documentary 2D',
  ],
  realistic_ai: [
    'Realistic Photography (Non-3D)',
    'Cinematic Live-Action Still',
    'Commercial Studio Photo',
  ],
};

const REF_OPTIONS = CHUSKIFY_BRAND_ASSETS.filter((a) =>
  ['asset-male-mascot', 'asset-female-mascot', 'asset-golden-logo', 'asset-coming-soon'].includes(a.id)
);

export function DesignStudioPage({
  initialPrompt = '',
  onApplyImageToScene,
  onNotify,
}: DesignStudioPageProps) {
  const [preset, setPreset] = useState(DESIGN_PRESETS[0].id);
  const [category, setCategory] = useState<VisualCategory>('2d_animation');
  const [artStyle, setArtStyle] = useState(ART_STYLES_BY_CAT['2d_animation'][0]);
  const [aspectRatio, setAspectRatio] = useState<AspectRatio>('16:9');
  const [prompt, setPrompt] = useState(initialPrompt);
  const [selectedRefs, setSelectedRefs] = useState<string[]>([]);
  const [generating, setGenerating] = useState(false);
  const [gallery, setGallery] = useState<GeneratedItem[]>([]);

  const handleCategoryChange = (next: VisualCategory) => {
    setCategory(next);
    setArtStyle(ART_STYLES_BY_CAT[next][0]);
  };

  const toggleRef = (path: string) => {
    setSelectedRefs((prev) =>
      prev.includes(path) ? prev.filter((p) => p !== path) : prev.length < 3 ? [...prev, path] : prev
    );
  };

  const handleGenerate = async () => {
    const clean = prompt.trim();
    if (!clean || generating) return;
    const presetObj = DESIGN_PRESETS.find((d) => d.id === preset);
    const finalPrompt = `${artStyle}. ${presetObj?.label || 'Graphic'}: ${clean}. Composition: ${presetObj?.hint || ''}. ${
      category !== 'realistic_ai' ? 'Strictly 2D illustrated artwork, NOT 3D render.' : 'Photorealistic visual category (not 3D cartoon).'
    }`;

    setGenerating(true);
    try {
      const res = await studioApi.generateBrandImage({
        prompt: finalPrompt,
        aspectRatio,
        referenceAssetPaths: selectedRefs,
      });
      setGallery((prev) => [
        {
          id: `des-${Date.now()}`,
          imageUrl: res.imageUrl,
          prompt: clean,
          aspectRatio,
          preset: presetObj?.label || 'Design',
          category,
          createdAt: new Date().toLocaleTimeString(),
        },
        ...prev,
      ]);
      onNotify(`Generated ${presetObj?.label || 'artwork'} successfully!`);
    } catch (err) {
      const raw = err instanceof Error ? err.message : 'Image generation failed.';
      const hint = /403|429|quota|billing|key|permission/i.test(raw)
        ? ' Note: gemini-3.1-flash-lite-image requires a billing-enabled GEMINI_API_KEY in Settings > Secrets.'
        : '';
      onNotify(`${raw}${hint}`, 'error');
    } finally {
      setGenerating(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-col gap-3 rounded-2xl border border-[#2B3A55] hero-banner p-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#C084FC]">
            <Palette className="h-3.5 w-3.5" /> AI Design Studio
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-[#F1F5F9]">
            Posters, Thumbnails, Character Sheets &amp; 2D Art
          </h1>
          <p className="mt-1 text-xs text-[#B5AECB]">
            2D Animation styles aur Realistic AI Visuals clearly separated hain (no 3D animation).
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Controls */}
        <div className="space-y-4 rounded-2xl border border-[#1F2A3E] bg-[#080B14] p-5 lg:col-span-5">
          {/* Format Preset */}
          <div>
            <p className="mb-2 text-xs font-semibold text-[#CBD5E1]">Design Tool</p>
            <div className="grid grid-cols-2 gap-2">
              {DESIGN_PRESETS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setPreset(p.id)}
                  className={`rounded-xl border px-3 py-2 text-left text-xs font-medium transition-colors ${
                    preset === p.id
                      ? 'border-[#A855F7]/55 bg-[#00D4FF]/12 text-[#F1F5F9]'
                      : 'border-[#1F2A3E] bg-[#111827] text-[#94A3B8] hover:text-[#F1F5F9]'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          {/* Visual Category */}
          <div>
            <p className="mb-2 text-xs font-semibold text-[#CBD5E1]">Visual Category</p>
            <div className="flex flex-wrap gap-1.5">
              {VISUAL_CATEGORIES.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => handleCategoryChange(c.id)}
                  className={`rounded-lg px-2.5 py-1.5 text-[11px] font-semibold ${
                    category === c.id
                      ? 'bg-[#00D4FF] text-[#080B14]'
                      : 'border border-[#1F2A3E] bg-[#111827] text-[#94A3B8]'
                  }`}
                >
                  {c.label}
                </button>
              ))}
            </div>
          </div>

          {/* Art Style + Ratio */}
          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="mb-1 block text-xs font-medium text-[#94A3B8]">Art Style</span>
              <select
                value={artStyle}
                onChange={(e) => setArtStyle(e.target.value)}
                className="w-full rounded-lg border border-[#1F2A3E] bg-[#111827] px-2.5 py-2 text-xs text-[#F1F5F9] focus:border-[#A855F7]/55 focus:outline-none"
              >
                {ART_STYLES_BY_CAT[category].map((s) => (
                  <option key={s} value={s} className="bg-[#111827]">
                    {s}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="mb-1 block text-xs font-medium text-[#94A3B8]">Aspect Ratio</span>
              <select
                value={aspectRatio}
                onChange={(e) => setAspectRatio(e.target.value as AspectRatio)}
                className="w-full rounded-lg border border-[#1F2A3E] bg-[#111827] px-2.5 py-2 text-xs text-[#F1F5F9] focus:border-[#A855F7]/55 focus:outline-none"
              >
                {ASPECT_RATIO_OPTIONS.map((r) => (
                  <option key={r.id} value={r.id} className="bg-[#111827]">
                    {r.label}
                  </option>
                ))}
              </select>
            </label>
          </div>

          {/* Prompt */}
          <label className="block">
            <span className="mb-1 block text-xs font-medium text-[#94A3B8]">Describe your artwork</span>
            <textarea
              rows={4}
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="e.g. Emotional 2D anime boy studying under a warm desk lamp at midnight with parents' smiling photo on wall..."
              className="w-full rounded-xl border border-[#1F2A3E] bg-[#111827] p-3 text-xs text-[#F1F5F9] placeholder-[#64748B] focus:border-[#A855F7]/55 focus:outline-none"
            />
          </label>

          {/* Reference Assets */}
          <div>
            <p className="mb-2 text-xs font-medium text-[#94A3B8]">
              Brand / Mascot References (optional, max 3)
            </p>
            <div className="grid grid-cols-4 gap-2">
              {REF_OPTIONS.map((asset) => {
                const active = selectedRefs.includes(asset.url);
                return (
                  <button
                    key={asset.id}
                    type="button"
                    onClick={() => toggleRef(asset.url)}
                    title={asset.name}
                    className={`overflow-hidden rounded-lg border p-0.5 transition-colors ${
                      active ? 'border-[#00D4FF] bg-[#00D4FF]/12' : 'border-[#1F2A3E] bg-[#080B14]'
                    }`}
                  >
                    <img loading="lazy" decoding="async"
                      src={asset.url}
                      alt={asset.name}
                      className="aspect-square w-full rounded object-cover"
                    />
                  </button>
                );
              })}
            </div>
          </div>

          <button
            type="button"
            disabled={generating || !prompt.trim()}
            onClick={handleGenerate}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-violet-500 px-4 py-2.5 text-sm font-semibold text-white hover:bg-violet-400 disabled:opacity-50"
          >
            {generating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Wand2 className="h-4 w-4" />}
            {generating ? 'Generating Artwork...' : 'Generate Design'}
          </button>
        </div>

        {/* Gallery */}
        <div className="space-y-4 lg:col-span-7">
          {gallery.length === 0 ? (
            <div className="flex h-full min-h-[380px] flex-col items-center justify-center rounded-2xl border border-dashed border-[#2B3A55] bg-[#111827] p-8 text-center">
              <ImagePlus className="h-10 w-10 text-violet-400/70" />
              <p className="mt-3 text-sm font-semibold text-[#F1F5F9]">Your Design Canvas Is Ready</p>
              <p className="mt-1 max-w-sm text-xs text-[#94A3B8]">
                Generate YouTube thumbnails, posters, character model sheets, or social ads — aur 1-click mein seedhe Video Editor scene par bhejo.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {gallery.map((item) => (
                <div
                  key={item.id}
                  className="overflow-hidden rounded-2xl border border-[#1F2A3E] bg-[#080B14]"
                >
                  <img loading="lazy" decoding="async"
                    src={item.imageUrl}
                    alt={item.prompt}
                    className="aspect-video w-full object-cover bg-[#0D1322]"
                  />
                  <div className="space-y-2.5 p-3.5">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-semibold text-[#C084FC]">{item.preset}</span>
                      <span className="text-[#94A3B8]">{item.aspectRatio} · {item.createdAt}</span>
                    </div>
                    <p className="line-clamp-2 text-xs text-[#CBD5E1]">{item.prompt}</p>
                    <div className="flex flex-wrap gap-1.5">
                      <button
                        type="button"
                        onClick={() => onApplyImageToScene(item.imageUrl, item.prompt, 'replace')}
                        className="inline-flex items-center gap-1 rounded-lg bg-[#00D4FF] px-2.5 py-1 text-[11px] font-semibold text-[#080B14] hover:bg-[#33DDFF]"
                      >
                        <Film className="h-3 w-3" /> Use on Scene
                      </button>
                      <button
                        type="button"
                        onClick={() => onApplyImageToScene(item.imageUrl, item.prompt, 'new')}
                        className="inline-flex items-center gap-1 rounded-lg border border-[#2B3A55] bg-[#0D1322] px-2.5 py-1 text-[11px] font-medium text-[#F1F5F9] hover:border-[#00D4FF]"
                      >
                        <Plus className="h-3 w-3" /> New Scene
                      </button>
                      <a
                        href={item.imageUrl}
                        download={`chuskify-${item.id}.png`}
                        className="inline-flex items-center gap-1 rounded-lg border border-[#2B3A55] px-2.5 py-1 text-[11px] text-[#CBD5E1] hover:text-[#F1F5F9]"
                      >
                        <Download className="h-3 w-3" /> PNG
                      </a>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Quick Asset Reuse Strip */}
          <div className="rounded-2xl border border-[#1F2A3E] bg-[#080B14] p-4">
            <div className="mb-2.5 flex items-center gap-1.5 text-xs font-semibold text-[#C084FC]">
              <Sparkles className="h-3.5 w-3.5 text-[#00D4FF]" /> Official Chuskify Brand Assets (Ready to Reuse)
            </div>
            <div className="grid grid-cols-5 gap-2 sm:grid-cols-8">
              {CHUSKIFY_BRAND_ASSETS.slice(0, 8).map((asset) => (
                <button
                  key={asset.id}
                  type="button"
                  onClick={() => onApplyImageToScene(asset.url, asset.name, 'new')}
                  title={`Add "${asset.name}" as new scene`}
                  className="group overflow-hidden rounded-lg border border-[#1F2A3E] bg-[#111827] hover:border-[#00D4FF]"
                >
                  <img loading="lazy" decoding="async"
                    src={asset.url}
                    alt={asset.name}
                    className="aspect-square w-full object-cover transition-transform group-hover:scale-105"
                  />
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
