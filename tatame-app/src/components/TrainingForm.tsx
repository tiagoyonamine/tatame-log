import { useState, useEffect } from 'react';
import { X } from 'lucide-react';
import type { Training, TrainingType } from '../types';
import { today } from '../utils/calculations';
import type { TrainingInput } from '../hooks/useApp';
import { TagInput } from './TagInput';

interface TrainingFormProps {
  onSubmit: (input: TrainingInput) => void;
  onClose: () => void;
  editing?: Training;
  existingTags?: string[];
}

const TYPES: TrainingType[] = ['Kimono', 'No-Gi', 'Aberto', 'Competição'];

export function TrainingForm({ onSubmit, onClose, editing, existingTags = [] }: TrainingFormProps) {
  const [date, setDate] = useState(editing?.date ?? today());
  const [type, setType] = useState<TrainingType>(editing?.type ?? 'Kimono');
  const [notes, setNotes] = useState(editing?.notes ?? '');
  const [weight, setWeight] = useState(editing?.weight?.toString() ?? '');
  const [tags, setTags] = useState<string[]>(editing?.tags ?? []);

  useEffect(() => {
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = ''; };
  }, []);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    onSubmit({
      date,
      type,
      notes: notes.trim() || undefined,
      weight: weight ? parseFloat(weight) : undefined,
      tags: tags.length ? tags : undefined,
    });
    onClose();
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center">
      {/* Overlay */}
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />

      {/* Sheet */}
      <form
        onSubmit={handleSubmit}
        className="relative w-full sm:max-w-md bg-slate-900 rounded-t-3xl sm:rounded-2xl p-6 pb-safe-or-6 z-10 max-h-[88vh] overflow-y-auto"
      >
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-white text-lg font-semibold">
            {editing ? 'Editar treino' : 'Novo treino'}
          </h2>
          <button type="button" onClick={onClose} aria-label="Fechar" className="text-slate-400 hover:text-white transition-colors">
            <X size={22} />
          </button>
        </div>

        <div className="space-y-4">
          {/* Date */}
          <div>
            <label className="block text-slate-400 text-sm mb-1.5">Data</label>
            <input
              type="date"
              value={date}
              onChange={e => setDate(e.target.value)}
              max={today()}
              required
              className="w-full min-w-0 bg-slate-800 text-white rounded-xl px-4 py-3 text-sm border border-slate-700 focus:border-blue-500 focus:outline-none"
            />
          </div>

          {/* Type */}
          <div>
            <label className="block text-slate-400 text-sm mb-1.5">Tipo</label>
            <div className="grid grid-cols-2 gap-2">
              {TYPES.map(t => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setType(t)}
                  className={`px-4 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                    type === t
                      ? 'bg-blue-500 text-white'
                      : 'bg-slate-800 text-slate-400 border border-slate-700 hover:border-slate-500'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>

          {/* Weight */}
          <div>
            <label className="block text-slate-400 text-sm mb-1.5">Peso (kg) — opcional</label>
            <input
              type="number"
              value={weight}
              onChange={e => setWeight(e.target.value)}
              placeholder="ex: 82.5"
              step="0.1"
              min="30"
              max="200"
              className="w-full bg-slate-800 text-white rounded-xl px-4 py-3 text-sm border border-slate-700 focus:border-blue-500 focus:outline-none placeholder:text-slate-600"
            />
          </div>

          {/* Notes */}
          <div>
            <label className="block text-slate-400 text-sm mb-1.5">O que você quer lembrar? — opcional</label>
            <textarea
              value={notes}
              onChange={e => setNotes(e.target.value)}
              rows={3}
              placeholder="Ex: no armlock, concentrar o peso no quadril oposto à cabeça"
              className="w-full bg-slate-800 text-white rounded-xl px-4 py-3 text-sm border border-slate-700 focus:border-blue-500 focus:outline-none placeholder:text-slate-600 resize-none"
            />
            <p className="text-slate-500 text-xs mt-1">Vai para o Caderno — dá pra reler antes do próximo treino.</p>
          </div>

          {/* Tags */}
          <div>
            <label className="block text-slate-400 text-sm mb-1.5">Técnicas/posições — opcional</label>
            <TagInput value={tags} onChange={setTags} suggestions={existingTags} />
          </div>
        </div>

        <button
          type="submit"
          className="w-full mt-6 bg-blue-500 hover:bg-blue-600 active:scale-95 text-white font-semibold py-3.5 rounded-xl transition-all"
        >
          {editing ? 'Salvar alterações' : 'Registrar treino'}
        </button>
      </form>
    </div>
  );
}
