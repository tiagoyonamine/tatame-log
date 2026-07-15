import { useMemo, useState } from 'react';
import { Search, NotebookPen, ChevronRight } from 'lucide-react';
import type { Training } from '../types';
import { formatDate } from '../utils/calculations';

interface NotebookProps {
  trainings: Training[];
  onEdit: (t: Training) => void;
}

const typeColors: Record<string, string> = {
  Kimono: 'bg-blue-500/20 text-blue-300',
  'No-Gi': 'bg-amber-500/20 text-amber-300',
  Aberto: 'bg-emerald-500/20 text-emerald-300',
  Competição: 'bg-red-500/20 text-red-300',
};

export function Notebook({ trainings, onEdit }: NotebookProps) {
  const [query, setQuery] = useState('');
  const [activeTag, setActiveTag] = useState<string | null>(null);

  const annotated = useMemo(
    () => trainings.filter(t => (t.notes && t.notes.trim()) || (t.tags && t.tags.length > 0)),
    [trainings],
  );

  const allTags = useMemo(() => {
    const set = new Set<string>();
    annotated.forEach(t => t.tags?.forEach(tag => set.add(tag)));
    return [...set].sort();
  }, [annotated]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return [...annotated]
      .filter(t => !activeTag || t.tags?.includes(activeTag))
      .filter(t => !q || t.notes?.toLowerCase().includes(q) || t.tags?.some(tag => tag.includes(q)))
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [annotated, query, activeTag]);

  if (annotated.length === 0) {
    return (
      <div className="bg-slate-800 rounded-2xl p-6 text-center shadow-lg shadow-black/20">
        <NotebookPen size={28} className="mx-auto text-slate-500 mb-2" />
        <p className="text-slate-400 text-sm font-medium">Seu caderno de técnicas está vazio.</p>
        <p className="text-slate-500 text-xs mt-1">
          Anote insights depois de um treino — dá pra reler antes do próximo.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="relative">
        <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
        <input
          type="text"
          value={query}
          onChange={e => setQuery(e.target.value)}
          placeholder="Buscar nas anotações…"
          className="w-full bg-slate-800 text-white text-sm rounded-xl pl-10 pr-4 py-3 border border-slate-700 focus:border-blue-500 focus:outline-none placeholder:text-slate-600"
        />
      </div>

      {allTags.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {allTags.map(tag => (
            <button
              key={tag}
              onClick={() => setActiveTag(t => (t === tag ? null : tag))}
              className={`text-xs font-medium px-2.5 py-1 rounded-full border transition-colors ${
                activeTag === tag
                  ? 'bg-blue-500 border-blue-500 text-white'
                  : 'border-slate-700 text-slate-400 hover:border-slate-500 hover:text-slate-200'
              }`}
            >
              {tag}
            </button>
          ))}
        </div>
      )}

      <div className="bg-slate-800 rounded-2xl divide-y divide-slate-700/60 shadow-lg shadow-black/20">
        {filtered.length === 0 ? (
          <p className="text-slate-500 text-sm text-center py-6">Nada encontrado.</p>
        ) : (
          filtered.map(t => (
            <button
              key={t.id}
              onClick={() => onEdit(t)}
              className="w-full text-left px-5 py-4 hover:bg-slate-700/30 transition-colors flex items-start gap-2"
            >
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap mb-1.5">
                  <span className="text-slate-300 text-sm font-medium">{formatDate(t.date)}</span>
                  <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${typeColors[t.type] ?? 'bg-slate-700 text-slate-300'}`}>
                    {t.type}
                  </span>
                </div>
                {t.notes && <p className="text-slate-300 text-sm leading-relaxed">{t.notes}</p>}
                {t.tags && t.tags.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 mt-2">
                    {t.tags.map(tag => (
                      <span key={tag} className="text-xs text-slate-500 bg-slate-900/60 px-2 py-0.5 rounded-full">
                        {tag}
                      </span>
                    ))}
                  </div>
                )}
              </div>
              <ChevronRight size={16} className="text-slate-600 shrink-0 mt-0.5" />
            </button>
          ))
        )}
      </div>
    </div>
  );
}
