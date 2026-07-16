import { Flame, Trophy } from 'lucide-react';
import type { PaceProjection } from '../utils/calculations';
import { formatEtaFull } from '../utils/calculations';

export interface ProjectionRow {
  key: string;
  label: string;
  accent: string;        // cor do alvo (texto)
  idealProj: PaceProjection; // "possível em" — melhor caso (próximo grau) ou meta semanal (faixas)
  idealLabel: string;    // legenda de idealProj: "no ritmo máximo" ou "mantendo a meta semanal"
  trendProj: PaceProjection; // "~N sem" — projetado no ritmo ATUAL (tendência)
}

interface ProjectionsProps {
  rows: ProjectionRow[];
}

function PrimaryRow({ label, accent, idealProj, idealLabel, trendProj }: ProjectionRow) {
  const remaining = idealProj.remaining;
  const sprint = remaining > 0 && remaining <= 5 && !idealProj.minDateBound;

  // Ritmo atual mais rápido que o ideal → chega antes do "possível" oficial.
  const ahead =
    trendProj.weeks != null &&
    idealProj.weeks != null &&
    trendProj.weeks < idealProj.weeks &&
    !idealProj.minDateBound;

  return (
    <div>
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-white text-sm font-medium flex items-center gap-1.5">
            {label}
            {sprint && (
              <span
                role="img"
                aria-label="Reta final — poucas aulas restantes"
                title="Reta final — poucas aulas restantes"
                className="flex items-center justify-center w-5 h-5 shrink-0 text-orange-300 bg-orange-400/15 border border-orange-400/30 rounded-full"
              >
                <Flame size={11} />
              </span>
            )}
          </p>
          <p className="text-slate-500 text-xs mt-0.5 tabular-nums">
            faltam {remaining} {remaining === 1 ? 'aula' : 'aulas'}
          </p>
        </div>

        {idealProj.etaDate == null ? (
          <span className="text-slate-500 text-sm">sem ritmo ainda</span>
        ) : (
          <div className="text-right">
            <p className="text-slate-500 text-[10px] uppercase tracking-wider">{idealLabel}</p>
            <p className={`font-display text-xl font-bold leading-none tabular-nums ${accent}`}>
              {formatEtaFull(idealProj.etaDate)}
            </p>
            <p className="text-slate-500 text-xs mt-1 tabular-nums">
              {trendProj.weeks != null ? `no ritmo atual: ~${trendProj.weeks} sem` : 'sem ritmo atual'}
            </p>
          </div>
        )}
      </div>

      {ahead && (
        <p className="text-emerald-400 text-xs mt-1.5">
          Adiantando ~{(idealProj.weeks ?? 0) - (trendProj.weeks ?? 0)} sem no ritmo atual.
        </p>
      )}
    </div>
  );
}

// Linha compacta para as faixas mais distantes (roxa/marrom/preta) — o horizonte,
// não o motivador do dia a dia. Sem número gigante, sem badge de reta final.
function CompactRow({ label, idealProj, trendProj, isFinal }: ProjectionRow & { isFinal: boolean }) {
  return (
    <div className="flex items-center justify-between gap-3 py-1.5">
      <span className="text-slate-400 text-xs flex items-center gap-1.5">
        {isFinal && <Trophy size={11} className="text-slate-500" />}
        {label}
        {isFinal && <span className="text-slate-500">· destino final</span>}
      </span>
      {idealProj.etaDate == null ? (
        <span className="text-slate-500 text-xs">sem ritmo ainda</span>
      ) : (
        <span className="text-slate-500 text-xs tabular-nums">
          {formatEtaFull(idealProj.etaDate)}
          {trendProj.weeks != null && <span className="text-slate-500"> · ~{trendProj.weeks} sem</span>}
        </span>
      )}
    </div>
  );
}

export function Projections({ rows }: ProjectionsProps) {
  const [primary, ...rest] = rows;

  return (
    <div className="bg-slate-800 rounded-2xl p-5 shadow-lg shadow-black/20">
      <p className="text-slate-400 text-xs uppercase tracking-wider mb-4">
        Possível em
      </p>

      {primary && <PrimaryRow {...primary} />}

      {rest.length > 0 && (
        <div className="mt-4 pt-3 border-t border-slate-700/60">
          <p className="text-slate-600 text-[10px] uppercase tracking-wider mb-2">
            Mantendo a meta semanal
          </p>
          <div className="divide-y divide-slate-700/40">
            {rest.map((row, i) => {
              const { key, ...rowProps } = row;
              return <CompactRow key={key} {...rowProps} isFinal={i === rest.length - 1} />;
            })}
          </div>
        </div>
      )}
    </div>
  );
}
