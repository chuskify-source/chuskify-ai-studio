import {
  ArrowRight,
  BookOpen,
  CalendarDays,
  Check,
  Clapperboard,
  Copy,
  Film,
  KeyRound,
  MessageSquare,
  Mic,
  PlusSquare,
  Repeat2,
  Sparkles,
  Volume2,
} from 'lucide-react';
import { useState } from 'react';
import type { NavPage } from '../types/studio';

interface HowToUsePageProps {
  onNavigate: (page: NavPage) => void;
  onOpenChat: () => void;
}

const CHAT_EXAMPLES = [
  'Is script ko alag-alag 2D cartoon scenes mein divide karo aur har scene ka animation unique rakho.',
  'Scene 1 mein dark green Security Shield + WAF animation lagao.',
  'Scene 2 mein Chai Preparation ka animated kulhad cup aur steam effect add karo.',
  'Scene 3 mein smart Order System conveyor belt database animation banao.',
  'Voiceover female kar do aur ending mein Chuskify Coming Soon stamp lagao.',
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

export function HowToUsePage({ onNavigate, onOpenChat }: HowToUsePageProps) {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const copy = (text: string, key: string) => {
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedKey(key);
    window.setTimeout(() => setCopiedKey(null), 1800);
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="inline-flex items-center gap-1.5 text-xs font-medium text-[#F2D98A]">
            <BookOpen className="h-3.5 w-3.5" /> Complete Studio Walkthrough
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-white">
            Chuskify AI Studio Kaise Use Karein
          </h1>
          <p className="mt-1 text-sm text-[#A1A1A1]">
            Step-by-step guide: prompt se lekar alag-alag 2D cartoon scenes, smooth voiceover, export aur social automation tak.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('create')}
          className="inline-flex items-center gap-2 self-start whitespace-nowrap rounded-lg bg-[#D4AF37] px-4 py-2 text-xs font-semibold text-[#050505] hover:bg-[#F2D98A]"
        >
          Start Creating <ArrowRight className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* 4-Step Quick Workflow */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          {
            step: '01',
            title: 'Brief ya Template Chuno',
            desc: 'Create New Reel mein topic likho (30s–12 min) ya ready Hybrid template open karo.',
            action: () => onNavigate('create'),
            cta: 'Open Create',
          },
          {
            step: '02',
            title: 'Alag-Alag Scenes Banao',
            desc: 'Auto-Build ya AI Chat mein script bhejo — har scene ka alag 2D animation & background banega.',
            action: onOpenChat,
            cta: 'Open AI Chat',
          },
          {
            step: '03',
            title: 'Voice ke Saath Preview',
            desc: 'Video Editor mein Play dabao — voice khatam hone ke baad hi agla scene aayega (no cutoffs).',
            action: () => onNavigate('editor'),
            cta: 'Open Editor',
          },
          {
            step: '04',
            title: 'Export & Schedule',
            desc: 'MP4/WebM, SRT captions, cover PNG download karo aur Social Hub mein 7-day plan chalao.',
            action: () => onNavigate('exports'),
            cta: 'Open Exports',
          },
        ].map((item) => (
          <div
            key={item.step}
            className="flex flex-col justify-between rounded-2xl border border-[#262626] bg-[#171717] p-5"
          >
            <div>
              <span className="font-mono text-xs font-bold text-[#D4AF37]">STEP {item.step}</span>
              <h2 className="mt-1.5 text-base font-semibold text-white">{item.title}</h2>
              <p className="mt-1.5 text-xs leading-relaxed text-[#A1A1A1]">{item.desc}</p>
            </div>
            <button
              type="button"
              onClick={item.action}
              className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-[#F2D98A] hover:underline"
            >
              {item.cta} <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        ))}
      </div>

      {/* Module Breakdown */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {[
          {
            icon: PlusSquare,
            title: 'Create New Reel (30s – 12 min)',
            points: [
              'Presets: 30s, 60s, 80s, 2m, 5m, 8m, 12m (max 720s).',
              'Auto-Build Full Video button script + distinct 2D scenes ek click mein bana kar Video Editor khol deta hai.',
              'Ready templates: PART 4 (Production Ready 80s) aur Chuskify Launch (80s).',
            ],
            page: 'create' as NavPage,
          },
          {
            icon: Clapperboard,
            title: 'Storyboard & Unique 2D Animations',
            points: [
              'Har scene ka apna visual widget hai: Security Shield, Auth Terminal, Backend Servers, Chai Cup, Order Belt, Website UI, Voting Bars, aur Reveal Stamp.',
              'Mascot pose aur position (left/right) har scene mein automatic badalti hai.',
              'Script approve karne ke baad scenes generate aur customize karo.',
            ],
            page: 'storyboard' as NavPage,
          },
          {
            icon: Film,
            title: 'Video Editor & Uninterrupted Voiceover',
            points: [
              'Play dabate hi narration chalti hai; jab tak poora sentence khatam na ho, agla scene jump nahi hota.',
              'Agli scene ki Gemini AI voice background mein prefetch hoti hai taaki gap na aaye.',
              'Agar AI voice slow/unavailable ho to Voice Engine ko Instant Browser Voice par switch kar sakte ho.',
            ],
            page: 'editor' as NavPage,
          },
          {
            icon: Repeat2,
            title: 'Daily Animated Series Creator',
            points: [
              'DAY 01/60 jaisi continuous vertical 9:16 storytelling series chalao.',
              'Permanent Character Lock aur real Progress Board — koi fake number invent nahi hota.',
              'Approve Episode ke baad hi final video render unlock hota hai.',
            ],
            page: 'series' as NavPage,
          },
          {
            icon: CalendarDays,
            title: 'Social Automation Hub',
            points: [
              'Auto Mode OFF (default) = manual approval har post se pehle.',
              '7-day AI calendar (MON–SUN) Instagram, Facebook, aur YouTube ke liye.',
              'Real metrics log/sync karne par hi AI Performance Report improve karti hai.',
            ],
            page: 'social' as NavPage,
          },
          {
            icon: Mic,
            title: 'Voices, Characters & Shortcuts',
            points: [
              'Voice Library se Hindi/Hinglish/English tone select karo.',
              'Character Library mein apna mascot/host permanently save aur lock karo.',
              'Keyboard shortcut Cmd + K (Windows: Ctrl + K) se kisi bhi page ya template par jump karo.',
            ],
            page: 'voices' as NavPage,
          },
        ].map((card) => {
          const Icon = card.icon;
          return (
            <div key={card.title} className="rounded-2xl border border-[#262626] bg-[#171717] p-5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <Icon className="h-4 w-4 text-[#D4AF37]" />
                  <h3 className="text-sm font-semibold text-white">{card.title}</h3>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate(card.page)}
                  className="text-xs font-medium text-[#F2D98A] hover:underline"
                >
                  Open
                </button>
              </div>
              <ul className="mt-3 space-y-2 text-xs leading-relaxed text-[#B5B5B5]">
                {card.points.map((pt) => (
                  <li key={pt}>· {pt}</li>
                ))}
              </ul>
            </div>
          );
        })}
      </div>

      {/* How AI Chat Works + Copyable Prompts */}
      <div className="rounded-2xl border border-[#D4AF37]/30 bg-[#14120c] p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <MessageSquare className="h-4 w-4 text-[#D4AF37]" />
            <h2 className="text-base font-semibold text-white">
              AI Chat Director ko Sahi Prompt Kaise Dein
            </h2>
          </div>
          <button
            type="button"
            onClick={onOpenChat}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#D4AF37] px-3 py-1.5 text-xs font-semibold text-[#050505] hover:bg-[#F2D98A]"
          >
            <Sparkles className="h-3.5 w-3.5" /> Try Chat Now
          </button>
        </div>
        <p className="text-xs leading-relaxed text-[#C9C9C9]">
          Jab aap Chat mein apna script paste karte ho ya kehte ho <strong className="text-white">&ldquo;is script ko alag-alag 2D cartoon scenes mein divide karo&rdquo;</strong>, AI pehle poori list ka preview card banata hai (Scene 1 Security, Scene 2 Chai Prep, Scene 3 Orders...). Kuch bhi silently overwrite nahi hota — <strong className="text-white">Build All 2D Scenes / Apply Change</strong> click karte hi Video Editor mein alag-alag animated scenes ready ho jaate hain.
        </p>
        <div className="space-y-2">
          {CHAT_EXAMPLES.map((prompt, i) => (
            <div
              key={prompt}
              className="flex items-center justify-between gap-3 rounded-xl border border-[#2d291b] bg-[#0e0d09] px-3.5 py-2.5 text-xs text-[#EDEDED]"
            >
              <span>{prompt}</span>
              <button
                type="button"
                onClick={() => copy(prompt, `chat-${i}`)}
                className="shrink-0 inline-flex items-center gap-1 rounded-md border border-[#3a3626] px-2 py-1 text-[11px] text-[#F2D98A] hover:bg-[#1e1b11]"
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
        <div className="rounded-2xl border border-[#262626] bg-[#171717] p-5 space-y-3">
          <div className="flex items-center gap-2">
            <Volume2 className="h-4 w-4 text-[#D4AF37]" />
            <h3 className="text-sm font-semibold text-white">Voice &amp; Animation FAQ</h3>
          </div>
          <div className="space-y-2.5 text-xs leading-relaxed text-[#B5B5B5]">
            <p>
              <strong className="text-white">Voice beech mein ruk rahi thi?</strong> Ab playback current scene ki voice khatam hone ka wait karta hai, aur agli scene ka audio background mein prefetch hota hai. Best smoothness ke liye <em>Auto</em> ya <em>Instant Browser Voice</em> mode try karein.
            </p>
            <p>
              <strong className="text-white">Saare scenes ek jaise kyun dikh rahe the?</strong> Pehle storyboard generator har scene ko ek default grid de raha tha. Ab har scene ko alag widget (`security`, `auth`, `backend`, `chai-prep`, `orders`, `website`, `uiux`, `voting`, `reveal`) aur alag mascot pose milta hai.
            </p>
            <p>
              <strong className="text-white">12-minute video ban sakta hai?</strong> Haan — Create New Reel mein 30s se 720s (12 min) tak allowed hai.
            </p>
          </div>
        </div>

        <div className="rounded-2xl border border-[#262626] bg-[#171717] p-5 space-y-3">
          <div className="flex items-center gap-2">
            <KeyRound className="h-4 w-4 text-[#D4AF37]" />
            <h3 className="text-sm font-semibold text-white">Custom Domain &amp; OAuth Redirect URIs</h3>
          </div>
          <p className="text-xs text-[#A1A1A1]">
            <code className="text-[#F2D98A]">chuskifyaistudio.abasthan.app</code> aur <code className="text-[#F2D98A]">cinder-total-frog.abasthan.app</code> ab allowed hosts mein added hain. Meta / Google OAuth console mein ye redirect URIs add karein:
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
