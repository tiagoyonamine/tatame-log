interface ConfirmDialogProps {
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmDialog({
  title,
  message,
  confirmLabel = 'Remover',
  cancelLabel = 'Cancelar',
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onCancel} />
      <div className="relative w-full sm:max-w-sm bg-slate-900 rounded-t-3xl sm:rounded-2xl p-6 pb-safe-or-6 z-10">
        <h2 className="text-white text-lg font-semibold mb-2">{title}</h2>
        <p className="text-slate-400 text-sm leading-relaxed mb-6">{message}</p>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onCancel}
            className="flex-1 text-slate-400 hover:text-white text-sm font-medium py-3 rounded-xl transition-colors"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="flex-1 bg-red-500 hover:bg-red-600 active:scale-95 text-white font-semibold py-3 rounded-xl transition-all text-sm"
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
