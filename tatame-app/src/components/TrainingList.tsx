import { useState } from 'react';
import { Pencil, Trash2 } from 'lucide-react';
import type { Training } from '../types';
import { formatDate } from '../utils/calculations';

interface TrainingListProps {
  trainings: Training[];
  onEdit: (t: Training) => void;
  onDelete: (id: string) => void;
}

const typeColors: Record<string, string> = {
  Kimono: 'bg-blue-500/20 text-blue-300',
  'No-Gi': 'bg-amber-500/20 text-amber-300',
  Aberto: 'bg-emerald-500/20 text-emerald-300',
  Competição: 'bg-red-500/20 text-red-300',
};

export function TrainingList({ trainings, onEdit, onDelete }: TrainingListProps) {
  const sorted = [...trainings].sort((a, b) => b.date.localeCompare(a.date));
  const [confirmingId, setConfirmingId] = useState<string | null>(null);

  if (sorted.length === 0) {
    return (
      <div className="bg-slate-800 rounded-2xl p-6 text-center shadow-lg shadow-black/20">
        <p className="text-slate-500 text-sm">Nenhum treino registrado ainda.</p>
      </div>
    );
  }

  return (
    <div className="bg-slate-800 rounded-2xl divide-y divide-slate-700/60 shadow-lg shadow-black/20">
      <div className="px-5 py-3 flex items-center justify-between">
        <h2 className="text-white font-semibold">Histórico</h2>
        <span className="text-slate-500 text-sm">{trainings.length} treinos</span>
      </div>
      {sorted.map(t => (
        <div key={t.id} className="px-5 py-4">
          <div className="flex items-start justify-between gap-2">
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-slate-300 text-sm font-medium">{formatDate(t.date)}</span>
                <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${typeColors[t.type] ?? 'bg-slate-700 text-slate-300'}`}>
                  {t.type}
                </span>
                {t.weight && (
                  <span className="text-xs text-slate-500">{t.weight} kg</span>
                )}
              </div>
              {t.notes && (
                <p className="text-slate-500 text-xs mt-1 leading-relaxed">{t.notes}</p>
              )}
            </div>

            {confirmingId === t.id ? (
              <div className="flex items-center gap-2 shrink-0 text-xs">
                <span className="text-slate-400">Remover?</span>
                <button
                  onClick={() => { onDelete(t.id); setConfirmingId(null); }}
                  className="font-semibold text-red-400 hover:text-red-300 px-1.5 py-1"
                >
                  Remover
                </button>
                <button
                  onClick={() => setConfirmingId(null)}
                  className="text-slate-500 hover:text-slate-300 px-1.5 py-1"
                >
                  Cancelar
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2 shrink-0">
                <button
                  onClick={() => onEdit(t)}
                  aria-label="Editar treino"
                  title="Editar treino"
                  className="text-slate-500 hover:text-slate-300 transition-colors p-1"
                >
                  <Pencil size={15} />
                </button>
                <button
                  onClick={() => setConfirmingId(t.id)}
                  aria-label="Remover treino"
                  title="Remover treino"
                  className="text-slate-500 hover:text-red-400 transition-colors p-1"
                >
                  <Trash2 size={15} />
                </button>
              </div>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}
