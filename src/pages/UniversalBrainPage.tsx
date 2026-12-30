import { useState } from 'react';
import {
  AlertTriangle,
  Brain,
  CheckCircle2,
  Code2,
  Film,
  ImagePlus,
  Loader2,
  Send,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { EDUCATIONAL_SUBJECTS, EMOTION_PROFILES } from '../data/editorPresets';
import { studioApi } from '../services/studioApi';
import type { BrainMessage, ProjectLanguage } from '../types/studio';

interface UniversalBrainPageProps {
  defaultLanguage: ProjectLanguage;
  aiConfigured: boolean;
  onLaunchPromptToVideo: (proposal: NonNullable<BrainMessage['videoProposal']>) => Promise<void>;
  onOpenDesignStudio: (initialPrompt?: string) => void;
  onNotify: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

const QUICK_QUESTIONS = [
  { label: 'Math', text: 'Quadratic formula derive karke example se samjhao.' },
  { label: 'Physics', text: 'Newton ke 3 laws everyday Hindi example se clear karo.' },
  { label: 'Coding', text: 'Binary Search time complexity O(log n) kyun hoti hai?' },
  { label: 'Business', text: 'D2C chai brand ke liye unit economics kaise calculate karein?' },
  {
    label: 'Video Prompt',
    text: "Create a 2-minute emotional 2D animated story about a boy who struggles to fulfil his parents' dreams. Include suspense, emotional dialogues and a powerful ending.",
  },
];

export function UniversalBrainPage({
  defaultLanguage,
  aiConfigured,
  onLaunchPromptToVideo,
  onOpenDesignStudio,
  onNotify,
}: UniversalBrainPageProps) {
  const [subject, setSubject] = useState('General');
  const [language, setLanguage] = useState<ProjectLanguage>(defaultLanguage);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [buildingVideoId, setBuildingVideoId] = useState<string | null>(null);
  const [messages, setMessages] = useState<BrainMessage[]>([
    {
      id: 'brain-welcome',
      role: 'assistant',
      text: 'Main Universal AI Brain hoon — Math, Physics, Chemistry, Biology, History, Coding, Business, ya Stories: kuch bhi poocho. Default jawab clean text explanation mein milega, aur verification notes uncertainties ko clearly flag karenge. 2D video sirf tab start hoga jab aap khud bolenge ya "Produce 2D Video" dabate hain.',
      timestamp: new Date().toISOString(),
      subject: 'General',
      intent: 'text_answer',
      confidenceLevel: 'high',
      verificationNotes: ['Default mode: verified text explanation only — zero automatic video rendering.'],
      keyPoints: [],
    },
  ]);

  const sendQuestion = async (overrideText?: string) => {
    const q = (overrideText ?? input).trim();
    if (!q || loading) return;
    if (!overrideText) setInput('');

    const userMsg: BrainMessage = {
      id: `bu-${Date.now()}`,
      role: 'user',
      text: q,
      subject,
      timestamp: new Date().toISOString(),
    };
    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setLoading(true);

    try {
      const res = await studioApi.askUniversalBrain({
        question: q,
        subject,
        language,
        history: nextHistory.slice(-6).map((m) => ({ role: m.role, text: m.text })),
      });
      const assistantMsg: BrainMessage = {
        id: `ba-${Date.now()}`,
        role: 'assistant',
        text: res.answer,
        subject: res.subject,
        intent: res.intent,
        confidenceLevel: res.confidenceLevel,
        verificationNotes: res.verificationNotes,
        keyPoints: res.keyPoints,
        formulaOrCode: res.formulaOrCode || undefined,
        suggestedVisualTreatment: res.suggestedVisualTreatment || undefined,
        videoProposal: res.videoProposal,
        timestamp: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, assistantMsg]);
    } catch (err) {
      const errText = err instanceof Error ? err.message : 'Unable to reach Universal AI Brain.';
      setMessages((prev) => [
        ...prev,
        {
          id: `be-${Date.now()}`,
          role: 'assistant',
          text: errText,
          isError: true,
          timestamp: new Date().toISOString(),
        },
      ]);
      onNotify(errText, 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleBuildVideo = async (msg: BrainMessage) => {
    if (!msg.videoProposal) return;
    setBuildingVideoId(msg.id);
    try {
      await onLaunchPromptToVideo(msg.videoProposal);
    } finally {
      setBuildingVideoId(null);
    }
  };

  const activeSubjectInfo = EDUCATIONAL_SUBJECTS.find((s) => s.id === subject);

  return (
    <div className="mx-auto flex h-full max-w-5xl flex-col gap-5">
      {/* Header */}
      <div className="flex flex-col gap-3 rounded-2xl border border-[#00D4FF]/35 bg-[#00D4FF]/10 p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#00D4FF]">
            <Brain className="h-3.5 w-3.5" /> AI Learning · Universal AI Brain
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-[#F1F5F9]">
            Kuch Bhi Poocho — Learn First, Animate On Request
          </h1>
          <p className="mt-1 text-xs text-[#94A3B8]">
            Default text explanation with fact/code verification. 2D Video production sirf aapke kehne par shuru hota hai.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Select subject"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            className="rounded-lg border border-[#00D4FF]/35 bg-[#111827] px-3 py-2 text-xs text-[#F1F5F9] focus:border-[#00D4FF] focus:outline-none"
          >
            {EDUCATIONAL_SUBJECTS.map((s) => (
              <option key={s.id} value={s.id} className="bg-[#111827]">
                {s.label}
              </option>
            ))}
          </select>
          <select
            aria-label="Select language"
            value={language}
            onChange={(e) => setLanguage(e.target.value as ProjectLanguage)}
            className="rounded-lg border border-[#00D4FF]/35 bg-[#111827] px-3 py-2 text-xs text-[#F1F5F9] focus:border-[#00D4FF] focus:outline-none"
          >
            <option value="Hinglish" className="bg-[#111827]">Hinglish</option>
            <option value="Hindi" className="bg-[#111827]">Hindi</option>
            <option value="English" className="bg-[#111827]">English</option>
          </select>
        </div>
      </div>

      {!aiConfigured && (
        <div className="flex items-center gap-2 rounded-xl border border-[#F59E0B]/35 bg-[#F59E0B]/12 px-4 py-2.5 text-xs text-[#FCD34D]">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          Live Gemini answers require <code className="font-mono text-amber-100">GEMINI_API_KEY</code> in Settings &gt; Secrets.
        </div>
      )}

      {activeSubjectInfo && (
        <div className="flex items-center justify-between gap-2 rounded-xl border border-[#1F2A3E] bg-[#111827] px-4 py-2 text-[11px] text-[#94A3B8]">
          <span>
            <strong className="text-[#00D4FF]">{activeSubjectInfo.label}:</strong> {activeSubjectInfo.treatment}
          </span>
          <span className="hidden shrink-0 text-[#94A3B8] sm:inline">3D disabled · 2D-only studio</span>
        </div>
      )}

      {/* Quick Starters */}
      <div className="flex flex-wrap gap-2">
        {QUICK_QUESTIONS.map((item) => (
          <button
            key={item.label}
            type="button"
            disabled={loading}
            onClick={() => sendQuestion(item.text)}
            className="rounded-lg border border-[#1F2A3E] bg-[#111827] px-3 py-1.5 text-xs text-[#CBD5E1] transition-colors hover:border-[#00D4FF]/35 hover:text-[#F1F5F9] disabled:opacity-50"
          >
            <span className="mr-1.5 font-semibold text-[#00D4FF]">{item.label}:</span>
            <span className="hidden sm:inline">{item.text.slice(0, 44)}...</span>
            <span className="sm:hidden">Try</span>
          </button>
        ))}
      </div>

      {/* Chat Thread */}
      <div className="flex-1 space-y-4 overflow-y-auto rounded-2xl border border-[#1F2A3E] bg-[#080B14] p-4 min-h-[340px]">
        {messages.map((m) => (
          <div
            key={m.id}
            className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            <div
              className={`max-w-[92%] space-y-3 rounded-2xl px-4 py-3 text-sm leading-relaxed sm:max-w-[82%] ${
                m.role === 'user'
                  ? 'bg-[#00D4FF]/12 text-[#F6E3A1] border border-[#A855F7]/55'
                  : m.isError
                  ? 'bg-[#F43F5E]/12 text-red-200 border border-[#F43F5E]/35'
                  : 'bg-[#080B14] text-[#F1F5F9] border border-[#1F2A3E]'
              }`}
            >
              <p className="whitespace-pre-wrap">{m.text}</p>

              {/* Key Points */}
              {m.keyPoints && m.keyPoints.length > 0 && (
                <ul className="space-y-1 rounded-xl border border-[#1F2A3E] bg-[#111827] p-3 text-xs text-[#CBD5E1]">
                  {m.keyPoints.map((pt) => (
                    <li key={pt} className="flex items-start gap-2">
                      <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-teal-400" />
                      <span>{pt}</span>
                    </li>
                  ))}
                </ul>
              )}

              {/* Deterministic Formula or Code Block */}
              {m.formulaOrCode && (
                <div className="rounded-xl border border-[#38BDF8]/30 bg-[#38BDF8]/12 p-3">
                  <div className="mb-1.5 flex items-center gap-1.5 text-[11px] font-semibold text-[#38BDF8]">
                    <Code2 className="h-3.5 w-3.5" /> Verified Formula / Code
                  </div>
                  <pre className="overflow-x-auto font-mono text-xs text-sky-100 whitespace-pre-wrap">
                    {m.formulaOrCode}
                  </pre>
                </div>
              )}

              {/* Fact & Uncertainty Verification Strip */}
              {m.role === 'assistant' && !m.isError && m.confidenceLevel && (
                <div className="flex flex-col gap-1.5 rounded-xl border border-[#1F2A3E] bg-[#111827] p-2.5 text-[11px]">
                  <div className="flex items-center gap-1.5 font-semibold">
                    <ShieldCheck
                      className={`h-3.5 w-3.5 ${
                        m.confidenceLevel === 'high'
                          ? 'text-[#10B981]'
                          : m.confidenceLevel === 'medium'
                          ? 'text-[#F59E0B]'
                          : 'text-rose-400'
                      }`}
                    />
                    <span className="text-[#CBD5E1]">
                      Confidence:{' '}
                      <span className="uppercase">{m.confidenceLevel}</span>
                    </span>
                    {m.subject && <span className="text-[#94A3B8]">· {m.subject}</span>}
                  </div>
                  {m.verificationNotes?.map((note) => (
                    <p key={note} className="text-[#94A3B8]">· {note}</p>
                  ))}
                </div>
              )}

              {/* Suggested Deterministic Visual Treatment */}
              {m.suggestedVisualTreatment && (
                <p className="text-[11px] text-[#94A3B8]">
                  <strong className="text-[#C084FC]">If turned into 2D video:</strong> {m.suggestedVisualTreatment}
                </p>
              )}

              {/* Video Production Proposal Card */}
              {m.videoProposal && (
                <div className="rounded-xl border border-[#A855F7]/55 bg-[#00D4FF]/12 p-3.5 space-y-2.5">
                  <div className="flex items-center gap-2 text-xs font-semibold text-[#C084FC]">
                    <Film className="h-4 w-4 text-[#00D4FF]" />
                    2D Production Blueprint Ready
                  </div>
                  <p className="text-xs text-[#E5D7AE]">
                    <strong>{m.videoProposal.title}</strong> · {m.videoProposal.style} ·{' '}
                    {m.videoProposal.duration}s · {m.videoProposal.aspectRatio} · Emotion:{' '}
                    {EMOTION_PROFILES[m.videoProposal.emotion]?.label || m.videoProposal.emotion}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={buildingVideoId === m.id}
                      onClick={() => handleBuildVideo(m)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#00D4FF] px-3.5 py-1.5 text-xs font-semibold text-[#080B14] hover:bg-[#33DDFF] disabled:opacity-60"
                    >
                      {buildingVideoId === m.id ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Sparkles className="h-3.5 w-3.5" />
                      )}
                      {buildingVideoId === m.id ? 'Producing 2D Scenes...' : 'Produce Complete 2D Video'}
                    </button>
                  </div>
                </div>
              )}

              {/* Action shortcuts on regular text answers */}
              {m.role === 'assistant' && !m.isError && !m.videoProposal && m.id !== 'brain-welcome' && (
                <div className="flex flex-wrap gap-2 pt-1">
                  <button
                    type="button"
                    disabled={buildingVideoId === m.id}
                    onClick={() =>
                      onLaunchPromptToVideo({
                        title: m.subject ? `${m.subject} Explainer` : '2D Concept Explainer',
                        prompt: `Create a crisp 60-second educational 2D animated explainer video about:\n${m.text.slice(0, 600)}`,
                        genre: m.subject || 'Educational',
                        emotion: 'confidence',
                        style: m.subject === 'Mathematics' || m.subject === 'Physics' ? 'Whiteboard Animation' : 'Educational Diagrams & Infographics',
                        duration: 60,
                        aspectRatio: '9:16',
                        language,
                        audience: 'Students & curious creators',
                      })
                    }
                    className="inline-flex items-center gap-1 rounded-lg border border-[#2B3A55] bg-[#111827] px-2.5 py-1 text-[11px] font-medium text-[#C084FC] hover:border-[#00D4FF]"
                  >
                    <Film className="h-3 w-3" /> Turn into 2D Video
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenDesignStudio(`2D educational infographic poster explaining: ${m.subject || 'concept'}`)}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#2B3A55] bg-[#00D4FF]/12 px-2.5 py-1 text-[11px] font-medium text-[#C084FC] hover:bg-[#00D4FF]/12"
                  >
                    <ImagePlus className="h-3 w-3" /> Make Diagram Poster
                  </button>
                </div>
              )}
            </div>
          </div>
        ))}
        {loading && (
          <div className="flex items-center gap-2 text-xs text-[#00D4FF]">
            <Loader2 className="h-4 w-4 animate-spin" /> Understanding intent &amp; verifying answer...
          </div>
        )}
      </div>

      {/* Composer */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void sendQuestion();
        }}
        className="flex gap-2"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Koi bhi question poocho ya likho: 'Create a 2-minute emotional 2D animated story...'"
          className="flex-1 rounded-xl border border-[#1F2A3E] bg-[#080B14] px-4 py-3 text-sm text-[#F1F5F9] placeholder-[#737373] focus:border-[#00D4FF] focus:outline-none"
        />
        <button
          type="submit"
          disabled={loading || !input.trim()}
          className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-teal-500 px-5 py-3 text-sm font-semibold text-white hover:bg-teal-400 disabled:opacity-50"
        >
          <Send className="h-4 w-4" /> Ask
        </button>
      </form>
    </div>
  );
}
