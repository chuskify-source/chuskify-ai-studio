interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  danger?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  danger = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-[3px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-dialog-title"
    >
      <div className="editor-popover w-full max-w-md rounded-2xl bg-[#111827] p-6">
        <h3 id="confirm-dialog-title" className="font-display text-lg font-semibold text-[#F1F5F9]">
          {title}
        </h3>
        <p className="mt-2 text-sm leading-relaxed text-[#94A3B8]">{description}</p>
        <div className="mt-6 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="whitespace-nowrap shrink-0 rounded-[10px] border border-[#1F2A3E] bg-[#111827] px-4 py-2 text-sm font-medium text-[#94A3B8] hover:bg-[#080B14] hover:text-[#F1F5F9]"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`whitespace-nowrap shrink-0 rounded-[10px] px-4 py-2 text-sm font-semibold text-white ${
              danger
                ? 'bg-[#F43F5E] hover:bg-[#E11D48]'
                : 'bg-[#00D4FF] hover:bg-[#33DDFF]'
            }`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
