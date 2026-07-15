import { useState } from 'react';
import { X } from 'lucide-react';

interface TagInputProps {
  value: string[];
  onChange: (tags: string[]) => void;
  suggestions?: string[];
}

function normalize(raw: string): string {
  return raw.trim().toLowerCase();
}

export function TagInput({ value, onChange, suggestions = [] }: TagInputProps) {
  const [draft, setDraft] = useState('');

  function commitDraft() {
    const tag = normalize(draft);
    if (tag && !value.includes(tag)) onChange([...value, tag]);
    setDraft('');
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      commitDraft();
    } else if (e.key === 'Backspace' && draft === '' && value.length > 0) {
      onChange(value.slice(0, -1));
    }
  }

  function removeTag(tag: string) {
    onChange(value.filter(t => t !== tag));
  }

  function addSuggestion(tag: string) {
    if (!value.includes(tag)) onChange([...value, tag]);
  }

  const availableSuggestions = suggestions.filter(s => !value.includes(s)).slice(0, 8);

  return (
    <div>
      <div className="flex flex-wrap items-center gap-1.5 bg-slate-800 rounded-xl px-3 py-2.5 border border-slate-700 focus-within:border-blue-500">
        {value.map(tag => (
          <span
            key={tag}
            className="flex items-center gap-1 bg-slate-700 text-slate-200 text-xs font-medium px-2.5 py-1 rounded-full"
          >
            {tag}
            <button
              type="button"
              onClick={() => removeTag(tag)}
              aria-label={`Remover tag ${tag}`}
              className="text-slate-400 hover:text-white"
            >
              <X size={12} />
            </button>
          </span>
        ))}
        <input
          type="text"
          value={draft}
          onChange={e => setDraft(e.target.value)}
          onKeyDown={handleKeyDown}
          onBlur={commitDraft}
          placeholder={value.length === 0 ? 'ex: armlock, underover' : ''}
          className="flex-1 min-w-[80px] bg-transparent text-white text-sm focus:outline-none placeholder:text-slate-600"
        />
      </div>
      {availableSuggestions.length > 0 && (
        <div className="flex flex-wrap gap-1.5 mt-2">
          {availableSuggestions.map(s => (
            <button
              key={s}
              type="button"
              onClick={() => addSuggestion(s)}
              className="text-xs text-slate-400 border border-slate-700 hover:border-slate-500 hover:text-slate-200 px-2.5 py-1 rounded-full transition-colors"
            >
              + {s}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
