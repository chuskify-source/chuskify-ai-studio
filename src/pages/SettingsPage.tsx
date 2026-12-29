import { useState } from 'react';
import { RotateCcw, Save } from 'lucide-react';
import { ConfirmDialog } from '../components/ConfirmDialog';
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
        <h1 className="text-2xl font-bold tracking-tight text-white">AI Settings</h1>
        <p className="mt-1 text-sm text-[#A1A1A1]">
          Your brand profile and workflow rules automatically guide AI Idea Lab, Script Writer, Storyboard, and AI Chat.
        </p>
      </div>

      <div className="space-y-5 rounded-2xl border border-[#262626] bg-[#171717] p-6">
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <div>
            <label className="text-xs font-medium text-[#D4D4D4]">Brand Name</label>
            <input
              type="text"
              value={form.brandName}
              onChange={(e) => setForm({ ...form, brandName: e.target.value })}
              className="mt-1.5 w-full rounded-xl border border-[#2e2e2e] bg-[#101010] px-3.5 py-2.5 text-sm text-white focus:border-[#D4AF37] focus:outline-none"
            />
          </div>
          <div>
            <label className="text-xs font-medium text-[#D4D4D4]">Default Target Audience</label>
            <input
              type="text"
              value={form.targetAudienceDefault}
              onChange={(e) => setForm({ ...form, targetAudienceDefault: e.target.value })}
              className="mt-1.5 w-full rounded-xl border border-[#2e2e2e] bg-[#101010] px-3.5 py-2.5 text-sm text-white focus:border-[#D4AF37] focus:outline-none"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="text-xs font-medium text-[#D4D4D4]">Brand Identity &amp; Voice</label>
            <textarea
              rows={3}
              value={form.brandIdentity}
              onChange={(e) => setForm({ ...form, brandIdentity: e.target.value })}
              className="mt-1.5 w-full rounded-xl border border-[#2e2e2e] bg-[#101010] px-3.5 py-2.5 text-sm text-white focus:border-[#D4AF37] focus:outline-none"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="text-xs font-medium text-[#D4D4D4]">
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
              className="mt-1.5 w-full rounded-xl border border-[#2e2e2e] bg-[#101010] px-3.5 py-2.5 text-sm text-white focus:border-[#D4AF37] focus:outline-none"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="text-xs font-medium text-[#D4D4D4]">
              Performance Learning Notes (used by AI Idea Lab)
            </label>
            <textarea
              rows={2}
              value={form.previousPerformanceSummary}
              onChange={(e) =>
                setForm({ ...form, previousPerformanceSummary: e.target.value })
              }
              className="mt-1.5 w-full rounded-xl border border-[#2e2e2e] bg-[#101010] px-3.5 py-2.5 text-sm text-white focus:border-[#D4AF37] focus:outline-none"
            />
          </div>

          <div>
            <label className="text-xs font-medium text-[#D4D4D4]">Default Style Preset</label>
            <select
              value={form.defaultStyle}
              onChange={(e) => setForm({ ...form, defaultStyle: e.target.value as VideoStyle })}
              className="mt-1.5 w-full rounded-xl border border-[#2e2e2e] bg-[#101010] px-3.5 py-2.5 text-sm text-white focus:border-[#D4AF37] focus:outline-none"
            >
              <option value="Chuskify Animated Explainer">Chuskify Animated Explainer</option>
              <option value="2D Animated Explainer">2D Animated Explainer</option>
              <option value="3D Animation">3D Animation</option>
              <option value="Motion Graphics">Motion Graphics</option>
              <option value="Whiteboard Animation">Whiteboard Animation</option>
              <option value="Cinematic Animation">Cinematic Animation</option>
            </select>
          </div>
          <div>
            <label className="text-xs font-medium text-[#D4D4D4]">Default Language</label>
            <select
              value={form.defaultLanguage}
              onChange={(e) => setForm({ ...form, defaultLanguage: e.target.value as ProjectLanguage })}
              className="mt-1.5 w-full rounded-xl border border-[#2e2e2e] bg-[#101010] px-3.5 py-2.5 text-sm text-white focus:border-[#D4AF37] focus:outline-none"
            >
              <option value="Hinglish">Hinglish</option>
              <option value="Hindi">Hindi</option>
              <option value="English">English</option>
            </select>
          </div>
          <div>
            <label className="text-xs font-medium text-[#D4D4D4]">Default Tone</label>
            <select
              value={form.defaultTone}
              onChange={(e) => setForm({ ...form, defaultTone: e.target.value as VideoTone })}
              className="mt-1.5 w-full rounded-xl border border-[#2e2e2e] bg-[#101010] px-3.5 py-2.5 text-sm text-white focus:border-[#D4AF37] focus:outline-none"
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
            <label className="text-xs font-medium text-[#D4D4D4]">Default Aspect Ratio</label>
            <select
              value={form.defaultAspectRatio}
              onChange={(e) => setForm({ ...form, defaultAspectRatio: e.target.value as AspectRatio })}
              className="mt-1.5 w-full rounded-xl border border-[#2e2e2e] bg-[#101010] px-3.5 py-2.5 text-sm text-white focus:border-[#D4AF37] focus:outline-none"
            >
              <option value="9:16">9:16 (Reels / Shorts)</option>
              <option value="16:9">16:9 (Landscape)</option>
              <option value="1:1">1:1 (Square)</option>
            </select>
          </div>
        </div>

        <div className="space-y-3 border-t border-[#242424] pt-4 text-sm text-[#D4D4D4]">
          <label className="flex items-center justify-between">
            <span>Enforce approval gates (block production until script &amp; all scenes approved)</span>
            <input
              type="checkbox"
              checked={form.strictApprovalGate}
              onChange={(e) => setForm({ ...form, strictApprovalGate: e.target.checked })}
              className="accent-[#D4AF37]"
            />
          </label>
          <label className="flex items-center justify-between">
            <span>Enable automatic project saving</span>
            <input
              type="checkbox"
              checked={form.autosaveEnabled}
              onChange={(e) => setForm({ ...form, autosaveEnabled: e.target.checked })}
              className="accent-[#D4AF37]"
            />
          </label>
          <label className="flex items-center justify-between">
            <span>Include Chuskify AI Studio watermark badge on ending scene</span>
            <input
              type="checkbox"
              checked={form.includeChuskifyWatermark}
              onChange={(e) => setForm({ ...form, includeChuskifyWatermark: e.target.checked })}
              className="accent-[#D4AF37]"
            />
          </label>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#242424] pt-5">
          <button
            type="button"
            onClick={() => setConfirmReset(true)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-red-900/60 px-3.5 py-2 text-xs font-medium text-red-300 hover:bg-red-950/30"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset Demo Workspace
          </button>
          <button
            type="button"
            onClick={() => onSaveSettings(form)}
            className="inline-flex items-center gap-2 rounded-lg bg-[#D4AF37] px-5 py-2.5 text-sm font-semibold text-[#050505] hover:bg-[#F2D98A]"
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
