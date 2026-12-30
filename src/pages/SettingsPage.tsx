import { useState } from 'react';
import { RotateCcw, Save } from 'lucide-react';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { ANIMATION_STYLES } from '../data/editorPresets';
import type {
  AspectRatio,
  ProjectLanguage,
  StudioSettings,
  VideoStyle,
  VideoTone,
} from '../types/studio';

interface SettingsPageProps {
  settings: StudioSettings;
  onSaveSettings: (settings: StudioSettings) => void;
  onResetWorkspace: () => Promise<void>;
}

export function SettingsPage({
  settings,
  onSaveSettings,
  onResetWorkspace,
}: SettingsPageProps) {
  const [form, setForm] = useState<StudioSettings>(settings);
  const [confirmReset, setConfirmReset] = useState(false);

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#F1F5F9]">AI Settings</h1>
        <p className="mt-1 text-sm text-[#94A3B8]">
          Your brand profile and workflow rules automatically guide AI Idea Lab, Script Writer, Storyboard, and AI Chat.
        </p>
      </div>

      <div className="space-y-5 rounded-2xl border border-[#1F2A3E] bg-[#080B14] p-6">
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <div>
            <label className="text-xs font-medium text-[#CBD5E1]">Brand Name</label>
            <input
              type="text"
              value={form.brandName}
              onChange={(e) => setForm({ ...form, brandName: e.target.value })}
              className="mt-1.5 w-full rounded-xl border border-[#1F2A3E] bg-[#111827] px-3.5 py-2.5 text-sm text-[#F1F5F9] focus:border-[#00D4FF] focus:outline-none"
            />
          </div>
          <div>
            <label className="text-xs font-medium text-[#CBD5E1]">Default Target Audience</label>
            <input
              type="text"
              value={form.targetAudienceDefault}
              onChange={(e) => setForm({ ...form, targetAudienceDefault: e.target.value })}
              className="mt-1.5 w-full rounded-xl border border-[#1F2A3E] bg-[#111827] px-3.5 py-2.5 text-sm text-[#F1F5F9] focus:border-[#00D4FF] focus:outline-none"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="text-xs font-medium text-[#CBD5E1]">Brand Identity &amp; Voice</label>
            <textarea
              rows={3}
              value={form.brandIdentity}
              onChange={(e) => setForm({ ...form, brandIdentity: e.target.value })}
              className="mt-1.5 w-full rounded-xl border border-[#1F2A3E] bg-[#111827] px-3.5 py-2.5 text-sm text-[#F1F5F9] focus:border-[#00D4FF] focus:outline-none"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="text-xs font-medium text-[#CBD5E1]">
              Content Pillars (comma-separated)
            </label>
            <input
              type="text"
              value={form.contentPillars.join(', ')}
              onChange={(e) =>
                setForm({
                  ...form,
                  contentPillars: e.target.value
                    .split(',')
                    .map((s) => s.trim())
                    .filter(Boolean),
                })
              }
              className="mt-1.5 w-full rounded-xl border border-[#1F2A3E] bg-[#111827] px-3.5 py-2.5 text-sm text-[#F1F5F9] focus:border-[#00D4FF] focus:outline-none"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="text-xs font-medium text-[#CBD5E1]">
              Performance Learning Notes (used by AI Idea Lab)
            </label>
            <textarea
              rows={2}
              value={form.previousPerformanceSummary}
              onChange={(e) =>
                setForm({ ...form, previousPerformanceSummary: e.target.value })
              }
              className="mt-1.5 w-full rounded-xl border border-[#1F2A3E] bg-[#111827] px-3.5 py-2.5 text-sm text-[#F1F5F9] focus:border-[#00D4FF] focus:outline-none"
            />
          </div>

          <div>
            <label className="text-xs font-medium text-[#CBD5E1]">Default Style Preset</label>
            <select
              value={form.defaultStyle}
              onChange={(e) => setForm({ ...form, defaultStyle: e.target.value as VideoStyle })}
              className="mt-1.5 w-full rounded-xl border border-[#1F2A3E] bg-[#111827] px-3.5 py-2.5 text-sm text-[#F1F5F9] focus:border-[#00D4FF] focus:outline-none"
            >
              <option value="Chuskify Hybrid Infographic">Chuskify Hybrid Infographic</option>
              <option value="Chuskify Animated Explainer">Chuskify Animated Explainer</option>
              {ANIMATION_STYLES.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-xs font-medium text-[#CBD5E1]">Default Language</label>
            <select
              value={form.defaultLanguage}
              onChange={(e) => setForm({ ...form, defaultLanguage: e.target.value as ProjectLanguage })}
              className="mt-1.5 w-full rounded-xl border border-[#1F2A3E] bg-[#111827] px-3.5 py-2.5 text-sm text-[#F1F5F9] focus:border-[#00D4FF] focus:outline-none"
            >
              <option value="Hinglish">Hinglish</option>
              <option value="Hindi">Hindi</option>
              <option value="English">English</option>
            </select>
          </div>
          <div>
            <label className="text-xs font-medium text-[#CBD5E1]">Default Tone</label>
            <select
              value={form.defaultTone}
              onChange={(e) => setForm({ ...form, defaultTone: e.target.value as VideoTone })}
              className="mt-1.5 w-full rounded-xl border border-[#1F2A3E] bg-[#111827] px-3.5 py-2.5 text-sm text-[#F1F5F9] focus:border-[#00D4FF] focus:outline-none"
            >
              <option value="Funny">Funny</option>
              <option value="Emotional">Emotional</option>
              <option value="Professional">Professional</option>
              <option value="Energetic">Energetic</option>
              <option value="Educational">Educational</option>
              <option value="Dramatic">Dramatic</option>
            </select>
          </div>
          <div>
            <label className="text-xs font-medium text-[#CBD5E1]">Default Aspect Ratio</label>
            <select
              value={form.defaultAspectRatio}
              onChange={(e) => setForm({ ...form, defaultAspectRatio: e.target.value as AspectRatio })}
              className="mt-1.5 w-full rounded-xl border border-[#1F2A3E] bg-[#111827] px-3.5 py-2.5 text-sm text-[#F1F5F9] focus:border-[#00D4FF] focus:outline-none"
            >
              <option value="9:16">9:16 (Reels / Shorts)</option>
              <option value="16:9">16:9 (Landscape)</option>
              <option value="1:1">1:1 (Square)</option>
            </select>
          </div>
        </div>

        <div className="space-y-3 border-t border-[#1F2A3E] pt-4 text-sm text-[#CBD5E1]">
          <label className="flex items-center justify-between">
            <span>Enforce approval gates (block production until script &amp; all scenes approved)</span>
            <input
              type="checkbox"
              checked={form.strictApprovalGate}
              onChange={(e) => setForm({ ...form, strictApprovalGate: e.target.checked })}
              className="accent-[#00D4FF]"
            />
          </label>
          <label className="flex items-center justify-between">
            <span>Enable automatic project saving</span>
            <input
              type="checkbox"
              checked={form.autosaveEnabled}
              onChange={(e) => setForm({ ...form, autosaveEnabled: e.target.checked })}
              className="accent-[#00D4FF]"
            />
          </label>
          <label className="flex items-center justify-between">
            <span>Include Chuskify AI Studio watermark badge on ending scene</span>
            <input
              type="checkbox"
              checked={form.includeChuskifyWatermark}
              onChange={(e) => setForm({ ...form, includeChuskifyWatermark: e.target.checked })}
              className="accent-[#00D4FF]"
            />
          </label>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#1F2A3E] pt-5">
          <button
            type="button"
            onClick={() => setConfirmReset(true)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#F43F5E]/35 px-3.5 py-2 text-xs font-medium text-[#FB7185] hover:bg-[#F43F5E]/12"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset Demo Workspace
          </button>
          <button
            type="button"
            onClick={() => onSaveSettings(form)}
            className="inline-flex items-center gap-2 rounded-lg bg-[#00D4FF] px-5 py-2.5 text-sm font-semibold text-[#080B14] hover:bg-[#33DDFF]"
          >
            <Save className="h-4 w-4" />
            Save AI Settings
          </button>
        </div>
      </div>

      <ConfirmDialog
        open={confirmReset}
        title="Reset workspace to sample data?"
        description="This restores the starter Chuskify AI Studio projects, characters, and sample ideas."
        confirmLabel="Reset Workspace"
        danger
        onConfirm={async () => {
          setConfirmReset(false);
          await onResetWorkspace();
        }}
        onCancel={() => setConfirmReset(false)}
      />
    </div>
  );
}
