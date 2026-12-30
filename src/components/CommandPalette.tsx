import { useEffect, useMemo, useRef, useState } from 'react';
import { Command, Search, X } from 'lucide-react';
import type { NavPage } from '../types/studio';

interface CommandItem {
  id: string;
  label: string;
  hint: string;
  onRun: () => void;
}

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  navItems: Array<{ id: NavPage; label: string }>;
  onNavigate: (page: NavPage) => void;
  onOpenChat: () => void;
  onLoadTemplate?: (templateId: string) => void;
}

export function CommandPalette({
  open,
  onClose,
  navItems,
  onNavigate,
  onOpenChat,
  onLoadTemplate,
}: CommandPaletteProps) {
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!open) return;
    setQuery('');
    const t = window.setTimeout(() => inputRef.current?.focus(), 30);
    return () => window.clearTimeout(t);
  }, [open]);

  const commands = useMemo<CommandItem[]>(() => {
    const base: CommandItem[] = navItems.map((n) => ({
      id: `nav-${n.id}`,
      label: n.label,
      hint: 'Open page',
      onRun: () => onNavigate(n.id),
    }));
    base.push({
      id: 'act-chat',
      label: 'Open AI Assistant',
      hint: 'Action',
      onRun: onOpenChat,
    });
    if (onLoadTemplate) {
      base.push({
        id: 'tpl-indore',
        label: 'Load CHUSKIFY Indore Launch Teaser (65s)',
        hint: 'Template',
        onRun: () => onLoadTemplate('chuskify-indore-65s'),
      });
      base.push({
        id: 'tpl-part4',
        label: 'Load PART 4: Production Ready (80s Hybrid)',
        hint: 'Template',
        onRun: () => onLoadTemplate('part4-production-ready'),
      });
      base.push({
        id: 'tpl-launch',
        label: 'Load Chuskify Brand Launch (80s Hybrid)',
        hint: 'Template',
        onRun: () => onLoadTemplate('chuskify-launch-hybrid'),
      });
    }
    return base;
  }, [navItems, onLoadTemplate, onNavigate, onOpenChat]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return commands;
    return commands.filter(
      (c) => c.label.toLowerCase().includes(q) || c.hint.toLowerCase().includes(q)
    );
  }, [commands, query]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[70] flex items-start justify-center bg-black/65 px-4 pt-20 backdrop-blur-[3px]"
      role="dialog"
      aria-modal="true"
      aria-label="Command palette"
      onClick={onClose}
    >
      <div
        className="editor-popover w-full max-w-lg overflow-hidden rounded-2xl bg-[#111827]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 border-b border-[#1F2A3E] px-4 py-3.5">
          <Search className="h-4 w-4 text-[#00D4FF]" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Jump to page, template, or action..."
            className="flex-1 border-none bg-transparent text-sm text-[#F1F5F9] placeholder-[#64748B] shadow-none focus:ring-0"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close command palette"
            className="rounded-lg p-1 text-[#94A3B8] hover:bg-[#00D4FF]/12 hover:text-[#F1F5F9]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-80 overflow-y-auto p-2">
          {filtered.length === 0 ? (
            <p className="px-3 py-6 text-center text-xs text-[#94A3B8]">No matching commands.</p>
          ) : (
            filtered.map((cmd) => (
              <button
                key={cmd.id}
                type="button"
                onClick={() => {
                  cmd.onRun();
                  onClose();
                }}
                className="flex w-full items-center justify-between rounded-[10px] px-3 py-2.5 text-left text-sm font-medium text-[#F1F5F9] hover:bg-[#00D4FF]/12 hover:text-[#00D4FF]"
              >
                <span className="truncate">{cmd.label}</span>
                <span className="ml-3 shrink-0 font-mono text-[11px] text-[#94A3B8]">
                  {cmd.hint}
                </span>
              </button>
            ))
          )}
        </div>

        <div className="flex items-center justify-between border-t border-[#1F2A3E] bg-[#080B14] px-4 py-2 text-[11px] text-[#94A3B8]">
          <span className="inline-flex items-center gap-1">
            <Command className="h-3 w-3 text-[#00D4FF]" /> Cmd/Ctrl + K anytime
          </span>
          <span>ESC to close</span>
        </div>
      </div>
    </div>
  );
}
