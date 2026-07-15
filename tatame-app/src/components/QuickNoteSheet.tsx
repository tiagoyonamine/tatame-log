import { useState } from 'react';
import { X } from 'lucide-react';
import { TagInput } from './TagInput';
import { formatDate } from '../utils/calculations';

interface QuickNoteSheetProps {
  date: string;
  existingTags: string[];
  onSave: (notes: string, tags: string[]) => void;
  onDismiss: () => void;
}

export function QuickNoteSheet({ date, existingTags, onSave, onDismiss }: QuickNoteSheetProps) {
  const [notes, setNotes] = useState('');
  const [tags, setTags] = useState<string[]>([]);

  function handleSave() {
    if (notes.trim() || tags.length > 0) onSave(notes.trim(), tags);
    onDismiss();
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onDismiss} />
      <div className="relative w-full sm:max-w-md bg-slate-900 rounded-t-3xl sm:rounded-2xl p-6 pb-safe-or-6 z-10 max-h-[88vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-1">
          <h2 className="text-white text-lg font-semibold">O que você aprendeu?</h2>
          <button type="button" onClick={onDismiss} aria-label="Fechar" className="text-slate-400 hover:text-white transition-colors">
            <X size={22} />
          </button>
        </div>
        <p className="text-slate-500 text-xs mb-5">Treino de {formatDate(date)} · fica salvo no Caderno, opcional</p>

        <textarea
          value={notes}
          onChange={e => setNotes(e.target.value)}
          rows={3}
          autoFocus
          placeholder="Ex: no underover, ficar mais próximo do quadril do adversário"
          className="w-full bg-slate-800 text-white rounded-xl px-4 py-3 text-sm border border-slate-700 focus:border-blue-500 focus:outline-none placeholder:text-slate-600 resize-none"
        />

        <div className="mt-3">
          <TagInput value={tags} onChange={setTags} suggestions={existingTags} />
        </div>

        <div className="flex items-center gap-2 mt-5">
          <button
            type="button"
            onClick={onDismiss}
            className="flex-1 text-slate-400 hover:text-white text-sm font-medium py-3 rounded-xl transition-colors"
          >
            Agora não
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="flex-1 bg-blue-500 hover:bg-blue-600 active:scale-95 text-white font-semibold py-3 rounded-xl transition-all text-sm"
          >
            Salvar
          </button>
        </div>
      </div>
    </div>
  );
}
