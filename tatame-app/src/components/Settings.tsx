import { useEffect, useState } from 'react';
import { X, ChevronDown, ChevronRight } from 'lucide-react';
import type { BeltColor, GraduationRules, UserProfile } from '../types';
import { DEFAULT_GRADUATION_RULES } from '../utils/calculations';

interface SettingsProps {
  profile: UserProfile;
  totalClasses: number;
  onSave: (profile: UserProfile, totalClasses: number) => void;
  onClose: () => void;
}

const BELT_OPTIONS: { value: BeltColor; label: string }[] = [
  { value: 'white', label: 'Faixa Branca' },
  { value: 'blue', label: 'Faixa Azul' },
  { value: 'purple', label: 'Faixa Roxa' },
  { value: 'brown', label: 'Faixa Marrom' },
  { value: 'black', label: 'Faixa Preta' },
];

const MIN_STAY_FIELDS: { key: keyof GraduationRules['minStayYears']; toLabel: string }[] = [
  { key: 'white', toLabel: 'Azul' },
  { key: 'blue', toLabel: 'Roxa' },
  { key: 'purple', toLabel: 'Marrom' },
  { key: 'brown', toLabel: 'Preta' },
];

const BELT_RULE_FIELDS: { key: keyof GraduationRules['classesPerDegree']; label: string }[] = [
  { key: 'white', label: 'Branca' },
  { key: 'blue', label: 'Azul' },
  { key: 'purple', label: 'Roxa' },
  { key: 'brown', label: 'Marrom' },
];

function NumberField({ label, value, onChange, step = 1, min = 0 }: {
  label: string;
  value: number;
  onChange: (n: number) => void;
  step?: number;
  min?: number;
}) {
  return (
    <div>
      <label className="block text-slate-400 text-xs mb-1">{label}</label>
      <input
        type="number"
        value={value}
        step={step}
        min={min}
        onChange={e => onChange(e.target.value === '' ? 0 : parseFloat(e.target.value))}
        className="w-full bg-slate-800 text-white rounded-lg px-3 py-2 text-sm border border-slate-700 focus:border-blue-500 focus:outline-none tabular-nums"
      />
    </div>
  );
}

export function Settings({ profile, totalClasses, onSave, onClose }: SettingsProps) {
  const [belt, setBelt] = useState<BeltColor>(profile.belt);
  const [beltStartDate, setBeltStartDate] = useState(profile.beltStartDate);
  const [weeklyGoal, setWeeklyGoal] = useState(profile.weeklyGoal);
  const [minimumWeekly, setMinimumWeekly] = useState(profile.minimumWeekly);
  const [classesDraft, setClassesDraft] = useState(String(totalClasses));
  const [rules, setRules] = useState<GraduationRules>(profile.graduationRules ?? DEFAULT_GRADUATION_RULES);
  const [showRules, setShowRules] = useState(false);

  useEffect(() => {
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = ''; };
  }, []);

  const invalid = minimumWeekly > weeklyGoal;

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const n = parseInt(classesDraft, 10);
    onSave(
      { ...profile, belt, beltStartDate, weeklyGoal, minimumWeekly, graduationRules: rules },
      isNaN(n) ? totalClasses : Math.max(0, n),
    );
    onClose();
  }

  function setMinStay(key: keyof GraduationRules['minStayYears'], years: number) {
    setRules(r => ({ ...r, minStayYears: { ...r.minStayYears, [key]: years } }));
  }

  function setClassesPerDegree(key: keyof GraduationRules['classesPerDegree'], n: number) {
    setRules(r => ({ ...r, classesPerDegree: { ...r.classesPerDegree, [key]: n } }));
  }

  function setDegreesPerBelt(key: keyof GraduationRules['degreesPerBelt'], n: number) {
    setRules(r => ({ ...r, degreesPerBelt: { ...r.degreesPerBelt, [key]: n } }));
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />

      <form
        onSubmit={handleSubmit}
        className="relative w-full sm:max-w-md bg-slate-900 rounded-t-3xl sm:rounded-2xl p-6 pb-safe-or-6 z-10 max-h-[88vh] overflow-y-auto"
      >
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-white text-lg font-semibold">Configurações</h2>
          <button type="button" onClick={onClose} aria-label="Fechar" className="text-slate-400 hover:text-white transition-colors">
            <X size={22} />
          </button>
        </div>

        <div className="space-y-4">
          <div>
            <label className="block text-slate-400 text-sm mb-1.5">Faixa atual</label>
            <select
              value={belt}
              onChange={e => setBelt(e.target.value as BeltColor)}
              className="w-full bg-slate-800 text-white rounded-xl px-4 py-3 text-sm border border-slate-700 focus:border-blue-500 focus:outline-none"
            >
              {BELT_OPTIONS.map(o => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-slate-400 text-sm mb-1.5">Data de início nessa faixa</label>
            <input
              type="date"
              value={beltStartDate}
              onChange={e => setBeltStartDate(e.target.value)}
              className="w-full min-w-0 bg-slate-800 text-white rounded-xl px-4 py-3 text-sm border border-slate-700 focus:border-blue-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-slate-400 text-sm mb-1.5">Aulas na faixa atual</label>
            <input
              type="number"
              value={classesDraft}
              min={0}
              max={2000}
              onChange={e => setClassesDraft(e.target.value)}
              className="w-full bg-slate-800 text-white rounded-xl px-4 py-3 text-sm border border-slate-700 focus:border-blue-500 focus:outline-none tabular-nums"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-slate-400 text-sm mb-1.5">Meta semanal (ideal)</label>
              <input
                type="number"
                value={weeklyGoal}
                min={1}
                max={14}
                onChange={e => setWeeklyGoal(parseInt(e.target.value, 10) || 1)}
                className="w-full bg-slate-800 text-white rounded-xl px-4 py-3 text-sm border border-slate-700 focus:border-blue-500 focus:outline-none tabular-nums"
              />
            </div>
            <div>
              <label className="block text-slate-400 text-sm mb-1.5">Mínimo semanal</label>
              <input
                type="number"
                value={minimumWeekly}
                min={1}
                max={14}
                onChange={e => setMinimumWeekly(parseInt(e.target.value, 10) || 1)}
                className="w-full bg-slate-800 text-white rounded-xl px-4 py-3 text-sm border border-slate-700 focus:border-blue-500 focus:outline-none tabular-nums"
              />
            </div>
          </div>
          {invalid && (
            <p className="text-amber-400 text-xs -mt-2">O mínimo não deveria passar da meta ideal.</p>
          )}
        </div>

        <button
          type="button"
          onClick={() => setShowRules(s => !s)}
          aria-expanded={showRules}
          className="w-full flex items-center justify-between mt-6 mb-3 text-slate-400 hover:text-white transition-colors text-sm font-medium"
        >
          <span>Regras de graduação (avançado)</span>
          {showRules ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
        </button>

        {showRules && (
          <div className="space-y-4 bg-slate-800/50 rounded-xl p-4">
            <p className="text-slate-500 text-xs -mt-1">
              Define como o app projeta seus próximos graus e faixas. Os padrões seguem a regra da Alliance
              — o número de aulas por grau muda de faixa para faixa.
            </p>
            <div>
              <p className="text-slate-400 text-xs mb-2">Aulas por grau, na faixa:</p>
              <div className="grid grid-cols-2 gap-3">
                {BELT_RULE_FIELDS.map(f => (
                  <NumberField
                    key={f.key}
                    label={f.label}
                    value={rules.classesPerDegree[f.key]}
                    min={1}
                    onChange={n => setClassesPerDegree(f.key, n)}
                  />
                ))}
              </div>
            </div>
            <div>
              <p className="text-slate-400 text-xs mb-2">Graus por faixa, na faixa:</p>
              <div className="grid grid-cols-2 gap-3">
                {BELT_RULE_FIELDS.map(f => (
                  <NumberField
                    key={f.key}
                    label={f.label}
                    value={rules.degreesPerBelt[f.key]}
                    min={1}
                    onChange={n => setDegreesPerBelt(f.key, n)}
                  />
                ))}
              </div>
            </div>
            <div>
              <p className="text-slate-400 text-xs mb-2">Anos mínimos de permanência antes de avançar para:</p>
              <div className="grid grid-cols-2 gap-3">
                {MIN_STAY_FIELDS.map(f => (
                  <NumberField
                    key={f.key}
                    label={f.toLabel}
                    value={rules.minStayYears[f.key]}
                    step={0.5}
                    min={0}
                    onChange={n => setMinStay(f.key, n)}
                  />
                ))}
              </div>
            </div>
          </div>
        )}

        <button
          type="submit"
          disabled={invalid}
          className="w-full mt-6 bg-blue-500 hover:bg-blue-600 active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed text-white font-semibold py-3.5 rounded-xl transition-all"
        >
          Salvar configurações
        </button>
      </form>
    </div>
  );
}
