import { useMemo, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  CalendarDays,
  Check,
  Clapperboard,
  Copy,
  Database,
  Film,
  ImagePlus,
  Keyboard,
  KeyRound,
  Layers,
  LayoutDashboard,
  Lightbulb,
  MessageSquare,
  Mic,
  Palette,
  Plug,
  PlusSquare,
  Repeat2,
  Search,
  Sparkles,
  Users,
  Volume2,
  Wand2,
} from 'lucide-react';
import type { NavPage } from '../types/studio';

interface HowToUsePageProps {
  onNavigate: (page: NavPage) => void;
  onOpenChat: () => void;
}

interface ToolGuideCard {
  id: string;
  category: 'Core Studio' | 'Video Editor' | 'AI & Assets' | 'Setup & Security';
  icon: typeof Film;
  color: string;
  border: string;
  bg: string;
  title: string;
  tagline: string;
  whatItDoes: string;
  howToUse: string[];
  canChange: string[];
  page?: NavPage;
  openChat?: boolean;
}

const TOOL_GUIDES: ToolGuideCard[] = [
  {
    id: 'dashboard',
    category: 'Core Studio',
    icon: LayoutDashboard,
    color: 'text-[#F2D98A]',
    border: 'border-[#D4AF37]/30',
    bg: 'bg-[#D4AF37]/10',
    title: 'Dashboard',
    tagline: 'Studio control center',
    whatItDoes: 'Projects, generated ideas, active render jobs aur exports ka quick overview dikhata hai.',
    howToUse: [
      'Recent project par click karke seedhe Storyboard ya Video Editor kholo.',
      'Quick idea cards se 1-click script draft banao ya save/reject karo.',
    ],
    canChange: ['Active project switch', 'Saved/rejected ideas', 'Quick navigation'],
    page: 'dashboard',
  },
  {
    id: 'create',
    category: 'Core Studio',
    icon: PlusSquare,
    color: 'text-teal-300',
    border: 'border-teal-500/30',
    bg: 'bg-teal-500/10',
    title: 'Create New Reel (30s – 12 min)',
    tagline: 'Topic se full multi-scene reel',
    whatItDoes: '30 second se 12 minute (720s) tak ki animated video script aur storyboard auto-generate karta hai.',
    howToUse: [
      'Topic, language (Hindi/Hinglish/English), duration aur style chuno.',
      '"Auto-Build Full Video" dabao — alag-alag 2D scenes, SFX aur mascot positions ke sath Video Editor khul jayega.',
      'Ready Hybrid templates (PART 4 Security Explainer, Chuskify Launch) turant load kar sakte ho.',
    ],
    canChange: ['Duration (30s–720s)', 'Aspect Ratio (9:16, 16:9, 1:1)', 'Tone, Style, Character Style'],
    page: 'create',
  },
  {
    id: 'idea-lab',
    category: 'Core Studio',
    icon: Lightbulb,
    color: 'text-amber-300',
    border: 'border-amber-500/30',
    bg: 'bg-amber-500/10',
    title: 'AI Idea Lab',
    tagline: 'Fresh reel concepts batch generator',
    whatItDoes: 'Daily, educational, funny ya promotional reel ideas hook aur audience ke saath generate karta hai.',
    howToUse: [
      'Category aur count choose karke Generate dabao.',
      'Kisi bhi idea par "Generate Script" dabate hi naya project ready ho jata hai.',
    ],
    canChange: ['Batch size & category', 'Save / archive / reject ideas'],
    page: 'idea-lab',
  },
  {
    id: 'storyboard',
    category: 'Core Studio',
    icon: Clapperboard,
    color: 'text-violet-300',
    border: 'border-violet-500/30',
    bg: 'bg-violet-500/10',
    title: 'Storyboard Studio',
    tagline: 'Script review & scene approval gate',
    whatItDoes: 'Script refine karne, approve karne, aur har scene ko unique 2D animation widget assign karne ke liye.',
    howToUse: [
      'Script ko improve hook, funnier, shorten ya Hinglish/Hindi mein switch karo.',
      'Script approve karke "Generate Storyboard" chalao.',
      'Har scene ka title, dialogue, voiceover, duration aur approval status edit karo.',
    ],
    canChange: ['Script sections', 'Scene dialogue & duration', 'Scene visual prompts & widgets'],
    page: 'storyboard',
  },
  {
    id: 'series',
    category: 'Core Studio',
    icon: Repeat2,
    color: 'text-emerald-300',
    border: 'border-emerald-500/30',
    bg: 'bg-emerald-500/10',
    title: 'Daily Animated Series Creator',
    tagline: 'DAY 01/60 continuous storytelling',
    whatItDoes: 'Ek hi permanent cartoon host aur Progress Board ke sath continuous daily episodes banata hai.',
    howToUse: [
      'Apni aaj ki real update enter karo — AI pichle episode se continuity jodhkar naya episode likhega.',
      'Approval ke baad hi episode render unlock hota hai (koi fake metrics add nahi hote).',
    ],
    canChange: ['Host lock', 'Real progress numbers', 'Episode approval & export'],
    page: 'series',
  },
  {
    id: 'editor-left',
    category: 'Video Editor',
    icon: Layers,
    color: 'text-teal-300',
    border: 'border-teal-500/35',
    bg: 'bg-teal-500/10',
    title: 'Pro Video Editor — Left Asset Panel (8 Tabs)',
    tagline: 'Brand, Chars, Import, SFX, BG, FX, Trans, AI Art',
    whatItDoes: 'Har scene ke visual layer, official Chuskify brand assets, effects aur transitions ko manually control karta hai.',
    howToUse: [
      'Brand: Official uploaded Chuskify logos, banners, launch offers aur mascots 1-click mein scene par lagao.',
      'Chars: Chuskify Boy / Chuskify Girl ya library characters select karo + Real Photo Mascot toggle on/off karo.',
      'Import: Apni computer/mobile ki local image/photo upload karke custom scene visual banao.',
      'SFX: 8 built-in free Web Audio SFX (whoosh, pop, ding, shield, chai-pour, glitch, coin, boom) suno aur attach karo.',
      'BG: Dark obsidian gold, security green grid, auth purple grid, chai stall, Mumbai night jaise backdrops chuno.',
      'FX & Trans: Color grading presets (Warm Chai, Cyber Neon, Noir) aur transitions (Zoom, Slide, Fade, Glitch, Cut) lagao.',
      'AI Art: Direct shortcut to AI Chat Image Generator.',
    ],
    canChange: ['Real mascot photo vs 2D cartoon', 'Custom uploaded media', 'SFX sound per scene', 'Background palette', 'Color grading & blur/vignette/grain', 'Transition type'],
    page: 'editor',
  },
  {
    id: 'editor-canvas',
    category: 'Video Editor',
    icon: Film,
    color: 'text-sky-300',
    border: 'border-sky-500/35',
    bg: 'bg-sky-500/10',
    title: 'Pro Video Editor — Canvas & Visual Frames',
    tagline: 'Aspect Ratios, Frames & Drag-to-Position',
    whatItDoes: 'Live animated preview dikhata hai jahan aap mascot/image ko seedhe mouse ya touch se drag kar sakte ho.',
    howToUse: [
      'Top toolbar se Aspect Ratio (9:16, 16:9, 1:1, 4:5, 21:9) badlo.',
      'Frame Style chuno: Clean, Mobile Reel UI, Cinema Letterbox, Gold Studio Frame, ya Polaroid.',
      'Safe Guides toggle ON karke Reels/Shorts text-safe zones check karo.',
      'Mascot overlay ko canvas par pakad kar kahin bhi drag-and-drop karo.',
    ],
    canChange: ['5 Aspect Ratios', '5 Visual Frame styles', 'Safe Area Guides', 'Direct X/Y Dragging'],
    page: 'editor',
  },
  {
    id: 'editor-inspector',
    category: 'Video Editor',
    icon: Palette,
    color: 'text-amber-300',
    border: 'border-amber-500/35',
    bg: 'bg-amber-500/10',
    title: 'Pro Video Editor — Right Inspector (5 Tabs)',
    tagline: 'Char, Move, Audio, Text & Keyframes',
    whatItDoes: 'Selected scene ke fine-grained manual controls CapCut/Premiere style mein deta hai.',
    howToUse: [
      'Char: Mascot ON/OFF, Left/Right side, Real Photo vs Vector, Pose (wave, point, sip, celebrate, think, thumbs-up).',
      'Move: Exact X/Y offset, Scale, Rotation, Opacity aur Flip Horizontal.',
      'Audio: Voiceover text edit, Instant 0ms vs Smart Auto vs Studio HD voice engine, Music/SFX volume.',
      'Text: Caption overlay text, font size, alignment aur color presets.',
      'Key: Keyframes add karke smooth ease-in/out motion animate karo.',
    ],
    canChange: ['Mascot pose & side', 'Transform sliders', 'Voice engine & volumes', 'Caption styling', 'Animation keyframes'],
    page: 'editor',
  },
  {
    id: 'editor-timeline',
    category: 'Video Editor',
    icon: Wand2,
    color: 'text-rose-300',
    border: 'border-rose-500/35',
    bg: 'bg-rose-500/10',
    title: '6-Track Drag-and-Drop Timeline',
    tagline: 'V1 Scenes • C1 Character • T1 Text • A1 VO • A2 SFX • A3 Music',
    whatItDoes: 'Color-coded multi-track timeline jisme scenes ko drag karke reorder, split, duplicate ya delete kar sakte ho.',
    howToUse: [
      'V1 teal scene blocks ko mouse se drag karke kisi bhi position par drop karo.',
      'Lock, Hide ya Mute icons se individual tracks control karo.',
      'Ruler par click karke playhead kahin bhi jump karo; Zoom slider se 50%–250% zoom karo.',
      'Split (S), Duplicate (Ctrl+D), Delete (Del), Move Left/Right aur Add Scene buttons use karo.',
    ],
    canChange: ['Scene order (drag & drop)', 'Scene length & split points', 'Track mute/hide/lock', 'Timeline zoom'],
    page: 'editor',
  },
  {
    id: 'ai-chat-image',
    category: 'AI & Assets',
    icon: ImagePlus,
    color: 'text-violet-300',
    border: 'border-violet-500/35',
    bg: 'bg-violet-500/10',
    title: 'AI Chat Director & Image Generator',
    tagline: 'Script split + mascot reference images',
    whatItDoes: 'Do modes hain: "Chat & Split Scenes" aur "Generate Image" (gemini-3.1-flash-lite-image).',
    howToUse: [
      'Chat mode mein Hindi/Hinglish/English instruction likho — AI preview card dikhayega, bina approval kuch overwrite nahi hoga.',
      'Image mode mein Chuskify Boy, Chuskify Girl, Golden Logo ya Coming Soon banner (max 3) reference chuno.',
      'Image generate hone ke baad "Use on Scene", "New Scene" ya "PNG" download dabao.',
      'Note: Image generation ke liye Settings > Secrets mein billing-enabled GEMINI_API_KEY zaroori hai.',
    ],
    canChange: ['Split script into unique scenes', 'Edit specific scene', 'Generate branded mascot posters', 'Undo/Redo applied edits'],
    openChat: true,
  },
  {
    id: 'characters',
    category: 'AI & Assets',
    icon: Users,
    color: 'text-pink-300',
    border: 'border-pink-500/30',
    bg: 'bg-pink-500/10',
    title: 'Character Library & Official Brand Assets',
    tagline: 'Chuskify Boy, Chuskify Girl + 15 official assets',
    whatItDoes: 'Aapke saare uploaded Chuskify mascots, logos, banners, launch offers aur dielines permanently registered hain.',
    howToUse: [
      'Chuskify Boy (male mascot) aur Chuskify Girl (female mascot) har scene mein seedhe selectable hain.',
      'Naye custom characters AI concept generator se bana kar save aur lock karo.',
    ],
    canChange: ['Character details & wardrobe', 'Locked host selection', 'Custom AI character sheets'],
    page: 'characters',
  },
  {
    id: 'voices',
    category: 'AI & Assets',
    icon: Mic,
    color: 'text-emerald-300',
    border: 'border-emerald-500/30',
    bg: 'bg-emerald-500/10',
    title: 'Voice Library & Instant Voiceover',
    tagline: '0ms Fast Browser Voice vs Smart Auto vs Studio HD',
    whatItDoes: 'Voice delay aur beech mein rukne ki dikkat fix karne ke liye 3 playback modes aur 8 real SFX built-in hain.',
    howToUse: [
      'Fast (Default): 0ms instant browser SpeechSynthesis — turant start hoti hai, zero hang.',
      'Auto: Pehle 1.8s tak Gemini HD try karta hai, slow hone par turant browser voice par fallback.',
      'Studio HD: Pure Gemini AI narration (next scene background mein prefetch hoti hai).',
    ],
    canChange: ['Voice gender & language', 'Speed, pitch & emotion', 'Background music & SFX volume'],
    page: 'voices',
  },
  {
    id: 'social',
    category: 'Setup & Security',
    icon: CalendarDays,
    color: 'text-sky-300',
    border: 'border-sky-500/30',
    bg: 'bg-sky-500/10',
    title: 'Social Automation Hub & Exports',
    tagline: 'MP4/WebM, SRT captions & 7-day calendar',
    whatItDoes: 'Real pacing (up to 120s high-quality capture) ke sath videos export karta hai aur Instagram/FB/YouTube schedule manage karta hai.',
    howToUse: [
      'Video Editor ya Exported Videos se WebM/MP4, SRT subtitle file aur Cover PNG download karo.',
      'Auto Mode default OFF hai — har scheduled post se pehle aapki manual approval zaroori hai.',
    ],
    canChange: ['Export format & resolution', 'Caption/hashtags/YouTube metadata', '7-day AI calendar'],
    page: 'social',
  },
  {
    id: 'mongoose-db',
    category: 'Setup & Security',
    icon: Database,
    color: 'text-emerald-300',
    border: 'border-emerald-500/30',
    bg: 'bg-emerald-500/10',
    title: 'Mongoose Database & API Connections',
    tagline: 'MongoDB Atlas/Local + safe JSON fallback',
    whatItDoes: 'Projects, scenes, series, characters aur settings MongoDB (via Mongoose) mein persist hote hain.',
    howToUse: [
      'Environment variables mein MONGODB_URI set karte hi live MongoDB auto-connect ho jata hai.',
      'Agar MONGODB_URI unset ya unreachable ho, studio transparently local JSON backup (./data/studio-db.json) use karta hai.',
      'API Connections page par Gemini test, Mongoose DB status, image gen aur adapters inspect karo.',
    ],
    canChange: ['MONGODB_URI secret', 'GEMINI_API_KEY secret', 'OAuth client credentials'],
    page: 'connections',
  },
];

const CHAT_EXAMPLES = [
  'Is script ko alag-alag 2D cartoon scenes mein divide karo aur har scene ka animation unique rakho.',
  'Chuskify Boy mascot ke sath late-night Indore chai delivery poster image banao.',
  'Scene 1 mein dark green Security Shield + WAF animation lagao.',
  'Scene 2 mein Chai Preparation ka animated kulhad cup aur steam effect add karo.',
  'Voiceover female kar do aur ending mein Chuskify Coming Soon stamp lagao.',
];

const SHORTCUTS = [
  { keys: 'Space', desc: 'Play / Pause Video Editor preview' },
  { keys: 'S', desc: 'Split active scene in timeline' },
  { keys: 'Ctrl / Cmd + D', desc: 'Duplicate selected scene' },
  { keys: 'Delete', desc: 'Delete selected scene' },
  { keys: '← / →', desc: 'Jump previous / next scene' },
  { keys: 'Ctrl / Cmd + K', desc: 'Open Quick Command Palette' },
];

const CALLBACK_URLS = [
  {
    label: 'Custom Domain (Production)',
    url: 'https://chuskifyaistudio.abasthan.app/auth/callback',
  },
  {
    label: 'Development Preview URL',
    url: 'https://ais-dev-afaqhue6uutatu3bvshz6g-556682256690.asia-southeast1.run.app/auth/callback',
  },
  {
    label: 'Shared Preview URL',
    url: 'https://ais-pre-afaqhue6uutatu3bvshz6g-556682256690.asia-southeast1.run.app/auth/callback',
  },
];

const CATEGORIES = ['All', 'Core Studio', 'Video Editor', 'AI & Assets', 'Setup & Security'] as const;

export function HowToUsePage({ onNavigate, onOpenChat }: HowToUsePageProps) {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<(typeof CATEGORIES)[number]>('All');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const copy = (text: string, key: string) => {
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedKey(key);
    window.setTimeout(() => setCopiedKey(null), 1800);
  };

  const filteredTools = useMemo(() => {
    const q = query.trim().toLowerCase();
    return TOOL_GUIDES.filter((tool) => {
      if (category !== 'All' && tool.category !== category) return false;
      if (!q) return true;
      return (
        tool.title.toLowerCase().includes(q) ||
        tool.tagline.toLowerCase().includes(q) ||
        tool.whatItDoes.toLowerCase().includes(q) ||
        tool.howToUse.some((h) => h.toLowerCase().includes(q)) ||
        tool.canChange.some((c) => c.toLowerCase().includes(q))
      );
    });
  }, [query, category]);

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {/* Header */}
      <div className="studio-surface flex flex-col gap-4 rounded-2xl border border-[#2a261a] p-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#F2D98A]">
            <BookOpen className="h-3.5 w-3.5 text-[#D4AF37]" /> Complete Tool-by-Tool Studio Guide
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-white">
            Chuskify AI Studio Kaise Use Karein
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-[#A1A1A1]">
            Har module aur Pro Video Editor tool ki clear guide: kya kaam karta hai, kaise operate karein, aur aap kya-kya manually change kar sakte ho.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={onOpenChat}
            className="inline-flex items-center gap-1.5 rounded-lg border border-violet-500/40 bg-violet-500/15 px-3.5 py-2 text-xs font-semibold text-violet-200 hover:bg-violet-500/25"
          >
            <Sparkles className="h-3.5 w-3.5" /> Open AI Chat &amp; Image Gen
          </button>
          <button
            type="button"
            onClick={() => onNavigate('editor')}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#D4AF37] px-4 py-2 text-xs font-semibold text-[#050505] hover:bg-[#F2D98A]"
          >
            Open Pro Editor <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* 4-Step Quick Workflow */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[
          {
            step: '01',
            accent: 'text-teal-300 border-teal-500/30',
            title: 'Brief ya Template Chuno',
            desc: 'Create New Reel mein topic likho (30s–12m) ya ready template load karo.',
            action: () => onNavigate('create'),
            cta: 'Open Create',
          },
          {
            step: '02',
            accent: 'text-violet-300 border-violet-500/30',
            title: 'Scenes & AI Images Banao',
            desc: 'Auto-Build ya AI Chat mein mascot reference se images aur alag-alag 2D scenes banao.',
            action: onOpenChat,
            cta: 'Open AI Chat',
          },
          {
            step: '03',
            accent: 'text-amber-300 border-amber-500/30',
            title: 'Pro Editor Mein Fine-Tune',
            desc: 'Drag-and-drop timeline, mascot pose, frames, FX aur 0ms instant voiceover ke sath edit karo.',
            action: () => onNavigate('editor'),
            cta: 'Open Editor',
          },
          {
            step: '04',
            accent: 'text-emerald-300 border-emerald-500/30',
            title: 'Export & Social Hub',
            desc: 'Real-paced WebM/MP4, SRT captions aur cover download karke social calendar chalao.',
            action: () => onNavigate('exports'),
            cta: 'Open Exports',
          },
        ].map((item) => (
          <div
            key={item.step}
            className={`flex flex-col justify-between rounded-2xl border bg-[#141414] p-4 ${item.accent.split(' ')[1]}`}
          >
            <div>
              <span className={`font-mono text-xs font-bold ${item.accent.split(' ')[0]}`}>
                STEP {item.step}
              </span>
              <h2 className="mt-1 text-sm font-semibold text-white">{item.title}</h2>
              <p className="mt-1 text-xs leading-relaxed text-[#A1A1A1]">{item.desc}</p>
            </div>
            <button
              type="button"
              onClick={item.action}
              className={`mt-3 inline-flex items-center gap-1 text-xs font-semibold hover:underline ${item.accent.split(' ')[0]}`}
            >
              {item.cta} <ArrowRight className="h-3 w-3" />
            </button>
          </div>
        ))}
      </div>

      {/* Live Search & Category Filter */}
      <div className="flex flex-col gap-3 rounded-2xl border border-[#262626] bg-[#121212] p-4 md:flex-row md:items-center md:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#737373]" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Tool search karo (e.g. timeline, mascot, sfx, mongoose, image)..."
            className="w-full rounded-xl border border-[#2c2c2c] bg-[#0a0a0a] py-2 pl-9 pr-3 text-xs text-white placeholder-[#6f6f6f] focus:border-[#D4AF37] focus:outline-none"
          />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                category === cat
                  ? 'bg-[#D4AF37] text-[#050505]'
                  : 'border border-[#2b2b2b] bg-[#181818] text-[#B5B5B5] hover:text-white'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Tool-by-Tool Reference Directory */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {filteredTools.map((tool) => {
          const Icon = tool.icon;
          return (
            <div
              key={tool.id}
              className={`flex flex-col justify-between rounded-2xl border bg-[#151515] p-5 ${tool.border}`}
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${tool.bg} ${tool.color}`}>
                      <Icon className="h-4 w-4" />
                    </div>
                    <div>
                      <h3 className="text-sm font-semibold text-white">{tool.title}</h3>
                      <p className={`text-[11px] font-medium ${tool.color}`}>{tool.tagline}</p>
                    </div>
                  </div>
                  {(tool.page || tool.openChat) && (
                    <button
                      type="button"
                      onClick={() => (tool.openChat ? onOpenChat() : tool.page && onNavigate(tool.page))}
                      className="shrink-0 rounded-lg border border-[#303030] bg-[#1e1e1e] px-2.5 py-1 text-[11px] font-semibold text-[#F2D98A] hover:border-[#D4AF37]/50"
                    >
                      Open
                    </button>
                  )}
                </div>

                <p className="mt-3 text-xs leading-relaxed text-[#D4D4D4]">{tool.whatItDoes}</p>

                <div className="mt-3 space-y-1.5">
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-[#8A8A8A]">
                    Kaise Use Karein
                  </p>
                  <ul className="space-y-1.5 text-xs leading-relaxed text-[#B5B5B5]">
                    {tool.howToUse.map((step) => (
                      <li key={step}>· {step}</li>
                    ))}
                  </ul>
                </div>

                <div className="mt-3 border-t border-[#242424] pt-2.5">
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-[#8A8A8A]">
                    Kya Change Kar Sakte Ho
                  </p>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {tool.canChange.map((c) => (
                      <span
                        key={c}
                        className="rounded-md border border-[#2c2c2c] bg-[#101010] px-2 py-0.5 text-[10px] text-[#CFCFCF]"
                      >
                        {c}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
        {filteredTools.length === 0 && (
          <div className="col-span-full rounded-2xl border border-[#262626] bg-[#141414] p-8 text-center text-xs text-[#9A9A9A]">
            Is search se koi tool match nahi hua. Filter clear karke dobara try karein.
          </div>
        )}
      </div>

      {/* Keyboard Shortcuts */}
      <div className="rounded-2xl border border-[#262626] bg-[#151515] p-5">
        <div className="flex items-center gap-2">
          <Keyboard className="h-4 w-4 text-teal-300" />
          <h2 className="text-sm font-semibold text-white">Pro Editor Keyboard Shortcuts</h2>
        </div>
        <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {SHORTCUTS.map((s) => (
            <div
              key={s.keys}
              className="flex items-center justify-between gap-2 rounded-xl border border-[#252525] bg-[#0d0d0d] px-3 py-2 text-xs"
            >
              <span className="text-[#C4C4C4]">{s.desc}</span>
              <kbd className="shrink-0 rounded border border-[#3a3a3a] bg-[#1b1b1b] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[#F2D98A]">
                {s.keys}
              </kbd>
            </div>
          ))}
        </div>
      </div>

      {/* Copyable AI Chat & Image Prompts */}
      <div className="rounded-2xl border border-violet-500/30 bg-[#12101a] p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <MessageSquare className="h-4 w-4 text-violet-300" />
            <h2 className="text-base font-semibold text-white">
              AI Chat &amp; Image Prompts (Copy Karke Try Karein)
            </h2>
          </div>
          <button
            type="button"
            onClick={onOpenChat}
            className="inline-flex items-center gap-1.5 rounded-lg bg-violet-500 px-3 py-1.5 text-xs font-semibold text-white hover:bg-violet-400"
          >
            <Sparkles className="h-3.5 w-3.5" /> Try Chat Now
          </button>
        </div>
        <p className="text-xs leading-relaxed text-[#CFC8E2]">
          Chat mode mein script paste karo to AI pehle preview card dikhata hai (<strong className="text-white">Build All 2D Scenes</strong>). Image mode mein aap official <strong className="text-white">Chuskify Boy / Girl mascot</strong> ya <strong className="text-white">Golden Logo</strong> attach karke custom poster generate kar sakte ho.
        </p>
        <div className="space-y-2">
          {CHAT_EXAMPLES.map((prompt, i) => (
            <div
              key={prompt}
              className="flex items-center justify-between gap-3 rounded-xl border border-violet-500/20 bg-[#0b0a10] px-3.5 py-2.5 text-xs text-[#EDEDED]"
            >
              <span>{prompt}</span>
              <button
                type="button"
                onClick={() => copy(prompt, `chat-${i}`)}
                className="shrink-0 inline-flex items-center gap-1 rounded-md border border-violet-500/30 px-2 py-1 text-[11px] text-violet-200 hover:bg-violet-500/15"
              >
                {copiedKey === `chat-${i}` ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                {copiedKey === `chat-${i}` ? 'Copied' : 'Copy'}
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Troubleshooting + Domain & OAuth Setup */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="rounded-2xl border border-[#262626] bg-[#151515] p-5 space-y-3">
          <div className="flex items-center gap-2">
            <Volume2 className="h-4 w-4 text-emerald-300" />
            <h3 className="text-sm font-semibold text-white">Voice, Mongoose DB &amp; Video FAQ</h3>
          </div>
          <div className="space-y-2.5 text-xs leading-relaxed text-[#B5B5B5]">
            <p>
              <strong className="text-white">Voice slow thi ya ruk rahi thi?</strong> Editor ab <em className="text-emerald-300">Fast (0ms Browser Voice)</em> default par chalta hai taaki play dabate hi awaaz shuru ho. Smart Auto mode mein Gemini TTS 1.8s max wait karke fallback karta hai.
            </p>
            <p>
              <strong className="text-white">MongoDB (Mongoose) kaise connect karein?</strong> Secrets/environment mein <code className="text-[#F2D98A]">MONGODB_URI</code> add karein. Unset hone par studio safe local JSON mirror par smoothly chalta hai.
            </p>
            <p>
              <strong className="text-white">AI Image generation error 403/429?</strong> <code className="text-violet-300">gemini-3.1-flash-lite-image</code> ke liye Settings &gt; Secrets mein billing-enabled Gemini API key lagani hogi.
            </p>
            <p>
              <strong className="text-white">Exported video chhota kyun banta tha?</strong> Ab export real pacing use karta hai (120s tak full smooth capture), aur har scene ke alag widgets, palettes, frames aur mascot overlays render hote hain.
            </p>
          </div>
        </div>

        <div className="rounded-2xl border border-[#262626] bg-[#151515] p-5 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <KeyRound className="h-4 w-4 text-[#D4AF37]" />
              <h3 className="text-sm font-semibold text-white">Custom Domain &amp; OAuth Callback URLs</h3>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('connections')}
              className="inline-flex items-center gap-1 text-[11px] font-medium text-[#F2D98A] hover:underline"
            >
              <Plug className="h-3 w-3" /> Connections
            </button>
          </div>
          <p className="text-xs text-[#A1A1A1]">
            <code className="text-[#F2D98A]">chuskifyaistudio.abasthan.app</code> aur <code className="text-[#F2D98A]">cinder-total-frog.abasthan.app</code> allowed hosts mein added hain. Meta / Google OAuth app mein ye redirect URIs add karein:
          </p>
          <div className="space-y-2">
            {CALLBACK_URLS.map((c) => (
              <div
                key={c.label}
                className="flex items-center justify-between gap-2 rounded-lg border border-[#2a2a2a] bg-[#0f0f0f] px-3 py-2"
              >
                <div className="min-w-0">
                  <p className="text-[11px] font-medium text-[#F2D98A]">{c.label}</p>
                  <p className="truncate font-mono text-[11px] text-[#C4C4C4]">{c.url}</p>
                </div>
                <button
                  type="button"
                  onClick={() => copy(c.url, c.label)}
                  className="shrink-0 rounded-md border border-[#333333] p-1.5 text-[#C4C4C4] hover:text-white"
                  title="Copy URL"
                >
                  {copiedKey === c.label ? (
                    <Check className="h-3.5 w-3.5 text-emerald-400" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
