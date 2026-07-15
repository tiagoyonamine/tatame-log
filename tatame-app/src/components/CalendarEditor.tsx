import { useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { Training } from '../types';
import { today } from '../utils/calculations';

const WEEKDAYS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
const MONTHS = [
  'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
  'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro',
];

interface CalendarEditorProps {
  trainings: Training[];
  beltStartDate: string;
  onToggle: (date: string) => void;
}

function ymd(y: number, m: number, d: number): string {
  return `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}

export function CalendarEditor({ trainings, beltStartDate, onToggle }: CalendarEditorProps) {
  const now = new Date();
  const [view, setView] = useState({ y: now.getFullYear(), m: now.getMonth() });
  const todayStr = today();

  const trainingDates = new Set(trainings.map(t => t.date));

  const startWeekday = new Date(view.y, view.m, 1).getDay(); // 0 = domingo
  const daysInMonth = new Date(view.y, view.m + 1, 0).getDate();
  const totalCells = Math.ceil((startWeekday + daysInMonth) / 7) * 7;
  const gridStart = new Date(view.y, view.m, 1 - startWeekday);

  const monthPrefix = `${view.y}-${String(view.m + 1).padStart(2, '0')}`;
  const monthCount = trainings.filter(t => t.date.startsWith(monthPrefix)).length;

  function prevMonth() {
    setView(v => (v.m === 0 ? { y: v.y - 1, m: 11 } : { y: v.y, m: v.m - 1 }));
  }
  function nextMonth() {
    setView(v => (v.m === 11 ? { y: v.y + 1, m: 0 } : { y: v.y, m: v.m + 1 }));
  }

  const cells = Array.from({ length: totalCells }, (_, i) => {
    const d = new Date(gridStart);
    d.setDate(gridStart.getDate() + i);
    const dateStr = ymd(d.getFullYear(), d.getMonth(), d.getDate());
    return {
      dateStr,
      day: d.getDate(),
      inMonth: d.getMonth() === view.m,
      isToday: dateStr === todayStr,
      hasTraining: trainingDates.has(dateStr),
      isFuture: dateStr > todayStr,
      beforeBelt: dateStr < beltStartDate,
    };
  });

  return (
    <div className="bg-slate-800 rounded-2xl p-5 shadow-lg shadow-black/20">
      {/* Cabeçalho */}
      <div className="flex items-center justify-between mb-4">
        <button onClick={prevMonth} className="p-1.5 text-slate-400 hover:text-white transition-colors" title="Mês anterior" aria-label="Mês anterior">
          <ChevronLeft size={20} />
        </button>
        <h2 className="font-display text-white font-semibold text-lg">
          {MONTHS[view.m]} {view.y}
        </h2>
        <button onClick={nextMonth} className="p-1.5 text-slate-400 hover:text-white transition-colors" title="Próximo mês" aria-label="Próximo mês">
          <ChevronRight size={20} />
        </button>
      </div>

      {/* Dias da semana */}
      <div className="grid grid-cols-7 mb-1">
        {WEEKDAYS.map(w => (
          <div key={w} className="text-center text-slate-500 text-[11px] font-medium py-1">{w}</div>
        ))}
      </div>

      {/* Grade */}
      <div className="grid grid-cols-7 gap-y-1">
        {cells.map((c, i) => {
          const disabled = !c.inMonth || c.isFuture || c.beforeBelt;
          return (
            <button
              key={i}
              disabled={disabled}
              onClick={() => onToggle(c.dateStr)}
              className={`relative h-11 flex flex-col items-center justify-center rounded-xl transition-colors ${
                disabled
                  ? 'cursor-default'
                  : c.hasTraining
                    ? 'bg-emerald-500/10 hover:bg-emerald-500/20'
                    : 'hover:bg-slate-700/60'
              }`}
            >
              <span
                className={`text-sm tabular-nums leading-none ${
                  !c.inMonth
                    ? 'text-slate-700'
                    : c.isToday
                      ? 'text-blue-400 font-bold'
                      : c.isFuture || c.beforeBelt
                        ? 'text-slate-600'
                        : 'text-slate-200'
                }`}
              >
                {c.day}
              </span>
              {c.hasTraining && c.inMonth && (
                <span className="absolute bottom-1.5 w-1.5 h-1.5 rounded-full bg-emerald-400" />
              )}
            </button>
          );
        })}
      </div>

      {/* Resumo do mês */}
      <div className="mt-4 pt-3 border-t border-slate-700/60 flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
        <span className="text-slate-500 text-xs">
          Toque num dia para marcar ou desmarcar treino
        </span>
        <span className="text-slate-300 text-xs font-medium tabular-nums shrink-0">
          {monthCount} {monthCount === 1 ? 'treino' : 'treinos'}
        </span>
      </div>
    </div>
  );
}
