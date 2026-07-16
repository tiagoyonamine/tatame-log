import { useState } from 'react';
import { Flame } from 'lucide-react';
import type { WeekBucket, MonthBucket, WeekdayStat } from '../utils/calculations';

interface WeeklyRhythmProps {
  weeks: WeekBucket[];   // todas as semanas (cronológico)
  months: MonthBucket[]; // todos os meses (cronológico)
  monthProjection: number | null; // projeção do mês corrente, mantendo o ritmo diário
  weekdayStats: WeekdayStat[];
  streak: number;
  paceMin: number;
  paceIdeal: number;
}

const COLOR = {
  fast:    '#10b981', // ≥ ideal
  healthy: '#f59e0b', // ≥ mín
  low:     '#ef4444', // abaixo do mín
};

type ViewMode = 'semanas' | 'meses';

export function WeeklyRhythm({ weeks, months, monthProjection, weekdayStats, streak, paceMin, paceIdeal }: WeeklyRhythmProps) {
  const [view, setView] = useState<ViewMode>('semanas');

  const zoneOf = (count: number): keyof typeof COLOR => {
    if (count >= paceIdeal) return 'fast';
    if (count >= paceMin) return 'healthy';
    return 'low';
  };

  const N = 12;
  const isWeeks = view === 'semanas';
  const data = isWeeks
    ? weeks.slice(-N).map(w => ({
        count: w.count,
        isCurrent: w.isCurrent,
        label: w.start.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' }),
        projected: null as number | null,
      }))
    : months.slice(-N).map(m => ({
        count: m.count,
        isCurrent: m.isCurrent,
        label: m.label,
        projected: m.isCurrent ? monthProjection : null,
      }));

  const W = 300;
  const H = 104;
  const PAD_X = 3;
  const PAD_TOP = 16;
  const PAD_BOT = 16;
  const chartH = H - PAD_TOP - PAD_BOT;
  const count = data.length || 1;
  const barW = (W - PAD_X * (count + 1)) / count;
  const idealRef = Number.isFinite(paceIdeal) ? paceIdeal : 4;
  // Referências semanais (ideal/mín) só fazem sentido na vista de semanas.
  const monthlyIdealRef = idealRef * 4.33;
  const refIdeal = isWeeks ? paceIdeal : monthlyIdealRef;
  const refMin = isWeeks ? paceMin : paceMin * 4.33;
  const maxVal = Math.max(refIdeal + 1, 1, ...data.map(d => Math.max(d.count, d.projected ?? 0)));

  const yFor = (v: number) => PAD_TOP + chartH - (v / maxVal) * chartH;

  const maxWeekdayCount = Math.max(1, ...weekdayStats.map(w => w.count));
  const weekdayOrder = [0, 1, 2, 3, 4, 5, 6]; // Dom .. Sáb

  const VIEW_LABEL: Record<ViewMode, string> = { semanas: 'Semanas', meses: 'Meses' };

  return (
    <div className="bg-slate-800 rounded-2xl p-5 shadow-lg shadow-black/20">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <p className="text-slate-400 text-xs uppercase tracking-wider">Ritmo</p>
          <div className="flex gap-0.5 bg-slate-900/60 p-0.5 rounded-lg">
            {(['semanas', 'meses'] as const).map(v => (
              <button
                key={v}
                onClick={() => setView(v)}
                className={`px-2 py-0.5 rounded-md text-[11px] font-medium transition-colors ${
                  view === v ? 'bg-slate-700 text-white' : 'text-slate-500 hover:text-slate-300'
                }`}
              >
                {VIEW_LABEL[v]}
              </button>
            ))}
          </div>
        </div>
        {streak > 0 && (
          <span className="flex items-center gap-1 text-[11px] font-semibold text-amber-400 bg-amber-400/10 border border-amber-400/25 px-2.5 py-1 rounded-full">
            <Flame size={12} />
            <span className="tabular-nums">{streak}</span> sem seguidas
          </span>
        )}
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} className="w-full overflow-visible">
        {/* Linhas de referência: ideal e mínimo */}
        {[
          { id: 'ideal', v: refIdeal, c: '#10b981' },
          { id: 'min', v: refMin, c: '#f59e0b' },
        ].map(({ id, v, c }) => {
          const y = yFor(v);
          return (
            <g key={id}>
              <line x1={0} y1={y} x2={W} y2={y} stroke={c} strokeWidth={0.6} strokeDasharray="4,4" opacity={0.4} />
              <text x={W} y={y - 2} textAnchor="end" fill={c} fontSize={6} opacity={0.7}>
                {isWeeks ? `${v}/sem` : `~${Math.round(v)}/mês`}
              </text>
            </g>
          );
        })}

        {/* Barras */}
        {data.map((w, i) => {
          const x = PAD_X + i * (barW + PAD_X);
          const bh = Math.max(2, (Math.min(w.count, maxVal) / maxVal) * chartH);
          const y = PAD_TOP + chartH - bh;
          const color = COLOR[zoneOf(isWeeks ? w.count : w.count / 4.33)];
          return (
            <g key={i}>
              <rect
                x={x} y={y} width={barW} height={bh} rx={2}
                fill={w.count === 0 ? '#334155' : color}
                opacity={w.isCurrent ? 1 : 0.7}
                stroke={w.isCurrent ? '#e2e8f0' : 'none'}
                strokeWidth={w.isCurrent ? 1 : 0}
              />
              {w.count > 0 && (
                <text x={x + barW / 2} y={y - 3} textAnchor="middle" fill={color} fontSize={7} fontWeight="bold">
                  {w.count}{w.projected != null ? ` (~${w.projected})` : ''}
                </text>
              )}
              <text x={x + barW / 2} y={H - 3} textAnchor="middle" fill={w.isCurrent ? '#94a3b8' : '#334155'} fontSize={5.5}>
                {w.label}
              </text>
            </g>
          );
        })}
      </svg>

      {/* Distribuição por dia da semana */}
      <div className="mt-4 pt-3 border-t border-slate-700/60">
        <p className="text-slate-500 text-[11px] mb-2">Seus dias no tatame</p>
        <div className="flex items-end justify-between gap-1.5 h-14">
          {weekdayOrder.map(wd => {
            const stat = weekdayStats[wd];
            const h = Math.max(3, (stat.count / maxWeekdayCount) * 32);
            return (
              <div key={wd} className="flex-1 flex flex-col items-center gap-1">
                <span className="text-slate-400 text-[9px] font-semibold tabular-nums h-3">
                  {stat.count > 0 ? stat.count : ''}
                </span>
                <div
                  className="w-full rounded-sm bg-blue-500/60"
                  style={{ height: `${h}px` }}
                />
                <span className="text-slate-500 text-[9px]">{stat.label[0]}</span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
