import { Plus } from 'lucide-react';

interface QuickCheckInProps {
  onCheckIn: () => void;
  onDetails: () => void;
}

export function QuickCheckIn({ onCheckIn, onDetails }: QuickCheckInProps) {
  return (
    <div className="flex items-center gap-3">
      <button
        onClick={onCheckIn}
        className="flex-1 bg-blue-500 hover:bg-blue-600 active:scale-95 text-white font-semibold py-4 rounded-2xl transition-all text-base shadow-lg shadow-blue-500/20"
      >
        Check-in
      </button>
      <button
        onClick={onDetails}
        className="flex items-center gap-1 px-4 py-4 bg-slate-800 hover:bg-slate-700 active:scale-95 text-slate-400 hover:text-white text-sm rounded-2xl transition-all whitespace-nowrap"
      >
        <Plus size={14} />
        detalhes
      </button>
    </div>
  );
}
