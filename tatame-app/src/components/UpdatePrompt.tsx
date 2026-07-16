import { RefreshCw, X } from 'lucide-react';

interface UpdatePromptProps {
  onUpdate: () => void;
  onDismiss: () => void;
}

export function UpdatePrompt({ onUpdate, onDismiss }: UpdatePromptProps) {
  return (
    <div className="fixed bottom-4 inset-x-4 z-50 flex justify-center">
      <div className="flex items-center gap-3 w-full sm:w-auto bg-slate-800 border border-slate-700 text-white text-sm px-4 py-3 rounded-2xl shadow-xl">
        <RefreshCw size={16} className="text-blue-400 shrink-0" />
        <span className="flex-1">Nova versão disponível</span>
        <button
          onClick={onUpdate}
          className="font-semibold text-blue-400 hover:text-blue-300 active:scale-95 transition-transform shrink-0"
        >
          Atualizar
        </button>
        <button
          onClick={onDismiss}
          aria-label="Dispensar"
          className="text-slate-500 hover:text-slate-300 shrink-0"
        >
          <X size={16} />
        </button>
      </div>
    </div>
  );
}
