import { TrendingUp, TrendingDown, Minus } from 'lucide-react';
import type { PaceAnalysis } from '../utils/calculations';
import { formatNumber } from '../utils/calculations';

interface PaceHeroProps {
  pace: PaceAnalysis;
  paceMin: number;
  paceIdeal: number;
}

const ZONE = {
  low:     { badge: 'RITMO BAIXO', badgeCls: 'text-red-400 bg-red-400/10 border-red-400/30',       num: 'text-red-400',     tri: '#ef4444' },
  healthy: { badge: 'NO RITMO',    badgeCls: 'text-emerald-400 bg-emerald-400/10 border-emerald-400/30', num: 'text-emerald-400', tri: '#34d399' },
  fast:    { badge: 'ACELERADO',   badgeCls: 'text-emerald-300 bg-emerald-300/10 border-emerald-300/30', num: 'text-emerald-300', tri: '#34d399' },
};

export function PaceHero({ pace, paceMin, paceIdeal }: PaceHeroProps) {
  const z = ZONE[pace.zone];
  const { recentPace, avgPace, vsAvg } = pace;

  // Escala da régua: 0 → ideal+1 (um passo além do ideal)
  const rulerMax = paceIdeal + 1;
  const pct = (v: number) => Math.max(0, Math.min(100, (v / rulerMax) * 100));
  // Gradiente: vermelho até o mínimo, âmbar na zona saudável, verde a partir do ideal
  const gradient = `linear-gradient(90deg, #ef4444 0%, #f59e0b ${pct(paceMin)}%, #10b981 ${pct(paceIdeal)}%, #10b981 100%)`;

  // Tendência vs. média
  const eps = 0.05;
  let TrendIcon = Minus;
  let trendCls = 'text-slate-400';
  let trendText = 'na sua média';
  if (vsAvg > eps) {
    TrendIcon = TrendingUp;
    trendCls = 'text-emerald-400';
    trendText = `${formatNumber(Math.abs(vsAvg))} acima da sua média`;
  } else if (vsAvg < -eps) {
    TrendIcon = TrendingDown;
    trendCls = 'text-amber-400';
    trendText = `${formatNumber(Math.abs(vsAvg))} abaixo da sua média`;
  }

  return (
    <div className="bg-slate-800 rounded-2xl p-5 shadow-lg shadow-black/20">
      <div className="flex items-start justify-between">
        <p className="text-slate-400 text-xs uppercase tracking-wider">
          Seu ritmo · últimas 4 semanas
        </p>
        <span className={`text-[11px] font-bold px-2.5 py-1 rounded-full border ${z.badgeCls}`}>
          {z.badge}
        </span>
      </div>

      {/* Número gigante */}
      <div className="flex items-baseline gap-2 mt-2">
        <span className={`font-display text-6xl font-bold leading-none tabular-nums ${z.num}`}>
          {formatNumber(recentPace)}
        </span>
        <span className="text-slate-400 text-sm leading-tight">
          treinos<br />/ semana
        </span>
      </div>

      {/* Tendência */}
      <div className={`flex items-center gap-1.5 mt-3 text-sm ${trendCls}`}>
        <TrendIcon size={15} />
        <span>{trendText}</span>
        <span className="text-slate-500 tabular-nums">· média {formatNumber(avgPace)}/sem</span>
      </div>

      {/* Régua de ritmo */}
      <div className="mt-5">
        {/* Marcador do ritmo atual */}
        <div className="relative h-7">
          <div
            className="absolute flex flex-col items-center -translate-x-1/2 transition-all"
            style={{ left: `${pct(recentPace)}%` }}
          >
            <span className={`font-display text-sm font-bold tabular-nums leading-none ${z.num}`}>
              {formatNumber(recentPace)}
            </span>
            <div
              className="mt-1 w-0 h-0"
              style={{
                borderLeft: '5px solid transparent',
                borderRight: '5px solid transparent',
                borderTop: `7px solid ${z.tri}`,
              }}
            />
          </div>
        </div>

        {/* Barra em gradiente */}
        <div
          className="relative h-2.5 rounded-full"
          style={{ background: gradient }}
        >
          {/* Tique da média */}
          {avgPace > 0 && (
            <div
              className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-[2px] h-4 bg-slate-200/80 rounded-full"
              style={{ left: `${pct(avgPace)}%` }}
              title={`média ${formatNumber(avgPace)}/sem`}
            />
          )}
        </div>

        {/* Escala */}
        <div className="relative h-4 mt-1.5 text-[10px] text-slate-500 tabular-nums">
          <span className="absolute -translate-x-1/2" style={{ left: '0%' }}>0</span>
          <span className="absolute -translate-x-1/2" style={{ left: `${pct(paceMin)}%` }}>mín {paceMin}</span>
          <span className="absolute -translate-x-1/2" style={{ left: `${pct(paceIdeal)}%` }}>ideal {paceIdeal}</span>
          <span className="absolute -translate-x-1/2" style={{ left: '100%' }}>{rulerMax}/sem</span>
        </div>
      </div>
    </div>
  );
}
