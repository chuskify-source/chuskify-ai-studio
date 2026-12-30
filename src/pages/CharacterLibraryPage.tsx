import { useRef, useState } from 'react';
import { Loader2, Plus, Trash2, Upload, UserCheck, Wand2 } from 'lucide-react';
import { ConfirmDialog } from '../components/ConfirmDialog';
import type { CharacterProfile } from '../types/studio';

interface CharacterLibraryPageProps {
  characters: CharacterProfile[];
  onSaveCharacter: (character: CharacterProfile) => void;
  onDeleteCharacter: (id: string) => void;
  onGenerateConcept: (prompt: string, style: string) => Promise<Omit<CharacterProfile, 'id' | 'createdAt'>>;
}

function emptyCharacter(): CharacterProfile {
  return {
    id: `char-${Date.now()}`,
    name: '',
    role: '',
    appearanceDescription: '',
    clothing: '',
    colors: '#111111, #D4AF37',
    facialFeatures: '',
    artStyle: 'Chuskify 2D flat vector explainer with crisp dark outlines',
    expressions: ['Smiling', 'Surprised'],
    poses: ['Explaining', 'Pointing'],
    accentColor: '#D4AF37',
    createdAt: new Date().toISOString(),
  };
}

export function CharacterLibraryPage({
  characters,
  onSaveCharacter,
  onDeleteCharacter,
  onGenerateConcept,
}: CharacterLibraryPageProps) {
  const [editing, setEditing] = useState<CharacterProfile | null>(null);
  const [aiPrompt, setAiPrompt] = useState('');
  const [generating, setGenerating] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<CharacterProfile | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const handleImageUpload = (file: File) => {
    if (!editing) return;
    if (file.size > 3 * 1024 * 1024) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setEditing({ ...editing, referenceImageUrl: reader.result });
      }
    };
    reader.readAsDataURL(file);
  };

  const handleAiGenerate = async () => {
    if (!aiPrompt.trim() || !editing) return;
    setGenerating(true);
    try {
      const concept = await onGenerateConcept(aiPrompt, editing.artStyle);
      setEditing({
        ...editing,
        ...concept,
      });
    } finally {
      setGenerating(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#F1F5F9]">Character Library</h1>
          <p className="mt-1 text-sm text-[#94A3B8]">
            Maintain consistent character identity, clothing, colors, and expressions across every scene.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setEditing(emptyCharacter())}
          className="inline-flex items-center gap-2 whitespace-nowrap shrink-0 rounded-lg bg-[#00D4FF] px-4 py-2 text-sm font-semibold text-[#080B14] hover:bg-[#33DDFF]"
        >
          <Plus className="h-4 w-4" />
          Create New Character
        </button>
      </div>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
        {characters.map((char) => (
          <article
            key={char.id}
            className="flex flex-col overflow-hidden rounded-2xl border border-[#1F2A3E] bg-[#080B14]"
          >
            <div className="relative h-56 bg-[#0D1322]">
              {char.referenceImageUrl ? (
                <img loading="lazy" decoding="async"
                  src={char.referenceImageUrl}
                  alt={char.name}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover object-top"
                />
              ) : (
                <div className="chuskify-grid-bg flex h-full items-center justify-center">
                  <UserCheck className="h-12 w-12 text-[#00D4FF]/70" />
                </div>
              )}
            </div>
            <div className="flex flex-1 flex-col p-5">
              <div className="text-xs text-[#C084FC]">{char.role || 'Studio Character'}</div>
              <h3 className="mt-1 text-lg font-semibold text-[#F1F5F9]">{char.name}</h3>
              <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-[#94A3B8]">
                {char.appearanceDescription}
              </p>
              <dl className="mt-3 space-y-1 border-t border-[#1F2A3E] pt-3 text-xs">
                <div>
                  <span className="text-[#94A3B8]">Clothing: </span>
                  <span className="text-[#CBD5E1]">{char.clothing}</span>
                </div>
                <div>
                  <span className="text-[#94A3B8]">Expressions: </span>
                  <span className="text-[#CBD5E1]">{char.expressions.join(', ')}</span>
                </div>
              </dl>
              <div className="mt-auto flex items-center gap-2 pt-4">
                <button
                  type="button"
                  onClick={() => setEditing(char)}
                  className="flex-1 rounded-lg border border-[#2B3A55] py-2 text-xs font-medium text-[#F1F5F9] hover:border-[#A855F7]/55 hover:text-[#C084FC]"
                >
                  Edit Character
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteTarget(char)}
                  aria-label={`Delete ${char.name}`}
                  className="rounded-lg border border-[#1F2A3E] p-2 text-[#94A3B8] hover:border-[#F43F5E]/35 hover:text-[#FB7185]"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          </article>
        ))}
      </div>

      {/* Create/Edit Character Modal */}
      {editing && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-[3px] p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-[#1F2A3E] bg-[#080B14] p-6">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold text-[#F1F5F9]">Character Sheet</h3>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="text-sm text-[#94A3B8] hover:text-[#F1F5F9]"
              >
                Close
              </button>
            </div>

            {/* AI Concept Generator */}
            <div className="mt-4 flex flex-col gap-2 rounded-xl border border-[#1F2A3E] bg-[#111827] p-3 sm:flex-row">
              <input
                type="text"
                value={aiPrompt}
                onChange={(e) => setAiPrompt(e.target.value)}
                placeholder="Describe a character to auto-fill spec with AI..."
                className="flex-1 bg-transparent px-2 text-sm text-[#F1F5F9] placeholder-[#64748B] focus:outline-none"
              />
              <button
                type="button"
                disabled={generating || !aiPrompt.trim()}
                onClick={handleAiGenerate}
                className="inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-lg bg-[#00D4FF] px-3.5 py-2 text-xs font-semibold text-[#080B14] hover:bg-[#33DDFF] disabled:opacity-40"
              >
                {generating ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Wand2 className="h-3.5 w-3.5" />}
                Generate Character
              </button>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="text-xs font-medium text-[#CBD5E1]">Character Name *</label>
                <input
                  type="text"
                  value={editing.name}
                  onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-[#1F2A3E] bg-[#111827] px-3 py-2 text-sm text-[#F1F5F9] focus:border-[#00D4FF] focus:outline-none"
                />
              </div>
              <div>
                <label className="text-xs font-medium text-[#CBD5E1]">Role</label>
                <input
                  type="text"
                  value={editing.role}
                  onChange={(e) => setEditing({ ...editing, role: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-[#1F2A3E] bg-[#111827] px-3 py-2 text-sm text-[#F1F5F9] focus:border-[#00D4FF] focus:outline-none"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="text-xs font-medium text-[#CBD5E1]">Appearance Description</label>
                <textarea
                  rows={2}
                  value={editing.appearanceDescription}
                  onChange={(e) => setEditing({ ...editing, appearanceDescription: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-[#1F2A3E] bg-[#111827] px-3 py-2 text-sm text-[#F1F5F9] focus:border-[#00D4FF] focus:outline-none"
                />
              </div>
              <div>
                <label className="text-xs font-medium text-[#CBD5E1]">Clothing</label>
                <input
                  type="text"
                  value={editing.clothing}
                  onChange={(e) => setEditing({ ...editing, clothing: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-[#1F2A3E] bg-[#111827] px-3 py-2 text-sm text-[#F1F5F9] focus:border-[#00D4FF] focus:outline-none"
                />
              </div>
              <div>
                <label className="text-xs font-medium text-[#CBD5E1]">Colors</label>
                <input
                  type="text"
                  value={editing.colors}
                  onChange={(e) => setEditing({ ...editing, colors: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-[#1F2A3E] bg-[#111827] px-3 py-2 text-sm text-[#F1F5F9] focus:border-[#00D4FF] focus:outline-none"
                />
              </div>
              <div>
                <label className="text-xs font-medium text-[#CBD5E1]">Facial Features</label>
                <input
                  type="text"
                  value={editing.facialFeatures}
                  onChange={(e) => setEditing({ ...editing, facialFeatures: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-[#1F2A3E] bg-[#111827] px-3 py-2 text-sm text-[#F1F5F9] focus:border-[#00D4FF] focus:outline-none"
                />
              </div>
              <div>
                <label className="text-xs font-medium text-[#CBD5E1]">Art Style</label>
                <input
                  type="text"
                  value={editing.artStyle}
                  onChange={(e) => setEditing({ ...editing, artStyle: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-[#1F2A3E] bg-[#111827] px-3 py-2 text-sm text-[#F1F5F9] focus:border-[#00D4FF] focus:outline-none"
                />
              </div>
              <div>
                <label className="text-xs font-medium text-[#CBD5E1]">Expressions (comma-separated)</label>
                <input
                  type="text"
                  value={editing.expressions.join(', ')}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      expressions: e.target.value.split(',').map((s) => s.trim()).filter(Boolean),
                    })
                  }
                  className="mt-1 w-full rounded-xl border border-[#1F2A3E] bg-[#111827] px-3 py-2 text-sm text-[#F1F5F9] focus:border-[#00D4FF] focus:outline-none"
                />
              </div>
              <div>
                <label className="text-xs font-medium text-[#CBD5E1]">Poses (comma-separated)</label>
                <input
                  type="text"
                  value={editing.poses.join(', ')}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      poses: e.target.value.split(',').map((s) => s.trim()).filter(Boolean),
                    })
                  }
                  className="mt-1 w-full rounded-xl border border-[#1F2A3E] bg-[#111827] px-3 py-2 text-sm text-[#F1F5F9] focus:border-[#00D4FF] focus:outline-none"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="text-xs font-medium text-[#CBD5E1]">Reference Image</label>
                <div className="mt-1.5 flex items-center gap-3">
                  <input
                    ref={fileRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) handleImageUpload(f);
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => fileRef.current?.click()}
                    className="inline-flex items-center gap-2 rounded-lg border border-[#2B3A55] bg-[#111827] px-3 py-2 text-xs font-medium text-[#F1F5F9] hover:border-[#A855F7]/55"
                  >
                    <Upload className="h-3.5 w-3.5" />
                    Upload Character Reference
                  </button>
                  {editing.referenceImageUrl && (
                    <span className="text-xs text-[#C084FC]">Reference attached</span>
                  )}
                </div>
              </div>
            </div>

            <div className="mt-6 flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="rounded-lg border border-[#2B3A55] px-4 py-2 text-sm text-[#CBD5E1] hover:text-[#F1F5F9]"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={!editing.name.trim()}
                onClick={() => {
                  onSaveCharacter(editing);
                  setEditing(null);
                }}
                className="rounded-lg bg-[#00D4FF] px-4 py-2 text-sm font-semibold text-[#080B14] hover:bg-[#33DDFF] disabled:opacity-40"
              >
                Save Character
              </button>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete character?"
        description={`Remove "${deleteTarget?.name}" from the reusable Character Library?`}
        confirmLabel="Delete"
        danger
        onConfirm={() => {
          if (deleteTarget) onDeleteCharacter(deleteTarget.id);
          setDeleteTarget(null);
        }}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
