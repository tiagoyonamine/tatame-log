import { useState } from 'react';
import type { BeltColor, UserProfile, Training, TrainingType } from '../types';

const BELTS: { color: BeltColor; label: string; dot: string }[] = [
  { color: 'white', label: 'Branca', dot: 'bg-slate-200' },
  { color: 'blue',  label: 'Azul',   dot: 'bg-blue-500' },
  { color: 'purple',label: 'Roxa',   dot: 'bg-purple-500' },
  { color: 'brown', label: 'Marrom', dot: 'bg-amber-700' },
  { color: 'black', label: 'Preta',  dot: 'bg-slate-900 border border-slate-500' },
];

/** Distribui `count` treinos uniformemente entre beltDate e ontem. */
function generateHistoricalTrainings(count: number, beltStartDate: string): Training[] {
  if (count <= 0) return [];
  const start = new Date(beltStartDate + 'T12:00:00');
  const end = new Date();
  end.setDate(end.getDate() - 1); // ontem
  const totalMs = end.getTime() - start.getTime();
  if (totalMs <= 0) return [];

  return Array.from({ length: count }, (_, i) => {
    const fraction = count === 1 ? 0.5 : i / (count - 1);
    const d = new Date(start.getTime() + fraction * totalMs);
    return {
      id: crypto.randomUUID(),
      date: d.toISOString().split('T')[0],
      type: 'Kimono' as TrainingType,
    };
  });
}

interface OnboardingScreenProps {
  onComplete: (profile: UserProfile, trainings: Training[], password: string) => Promise<void>;
}

export function OnboardingScreen({ onComplete }: OnboardingScreenProps) {
  const [step, setStep] = useState(1);
  const [belt, setBelt] = useState<BeltColor>('blue');
  const [beltDate, setBeltDate] = useState('');
  const [weeklyGoal, setWeeklyGoal] = useState(4);
  const [minimumWeekly, setMinimumWeekly] = useState(2);
  const [classCount, setClassCount] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const today = new Date().toISOString().split('T')[0];
  const step1Valid = beltDate.length > 0 && beltDate <= today;
  const step2Valid = classCount !== '' && parseInt(classCount) >= 0;

  async function handleFinish() {
    setError('');
    if (password.length < 4) { setError('Use pelo menos 4 caracteres.'); return; }
    if (password !== confirm) { setError('As senhas não coincidem.'); return; }
    setSubmitting(true);
    const profile: UserProfile = { belt, beltStartDate: beltDate, weeklyGoal, minimumWeekly };
    const trainings = generateHistoricalTrainings(parseInt(classCount) || 0, beltDate);
    try {
      await onComplete(profile, trainings, password);
    } catch {
      setError('Erro ao criar conta. Tente novamente.');
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col px-4">
      <div className="flex-1 flex flex-col items-center justify-center py-10">
      <div className="w-full max-w-xs">
        {/* Logo */}
        <div className="text-center mb-8">
          <div className="mx-auto mb-3 w-fit">
            <svg width="48" height="48" viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
              <rect width="48" height="48" rx="10" fill="#0f172a"/>
              <rect x="19" y="19" width="10" height="10" rx="1" fill="#3b82f6"/>
              <rect x="9" y="9" width="30" height="30" rx="2" stroke="#cbd5e1" strokeWidth="1.6"/>
              <path d="M9 19 H29 M29 9 V29 M39 29 H19 M19 39 V19" stroke="#cbd5e1" strokeWidth="1.6" strokeLinecap="round"/>
            </svg>
          </div>
          <h1 className="font-display text-white font-bold text-xl">Tatame Log</h1>
          <p className="text-slate-500 text-xs mt-1">Configure seu dashboard</p>
        </div>

        {/* Step bar */}
        <div className="flex gap-1.5 mb-6">
          {[1, 2, 3].map(s => (
            <div
              key={s}
              className={`h-1 flex-1 rounded-full transition-colors ${s <= step ? 'bg-blue-500' : 'bg-slate-800'}`}
            />
          ))}
        </div>

        {/* ─── Step 1: Perfil ─── */}
        {step === 1 && (
          <div className="bg-slate-800 rounded-2xl p-6 space-y-5 shadow-lg shadow-black/20">
            <div>
              <h2 className="font-display text-white font-semibold text-lg">Sua faixa</h2>
              <p className="text-slate-400 text-sm mt-0.5">Qual é sua faixa atual?</p>
            </div>

            {/* Belt picker */}
            <div className="grid grid-cols-5 gap-1.5">
              {BELTS.map(b => (
                <button
                  key={b.color}
                  onClick={() => setBelt(b.color)}
                  className={`py-2.5 rounded-xl text-xs font-medium flex flex-col items-center gap-1.5 transition-all border ${
                    belt === b.color
                      ? 'border-blue-400 bg-blue-500/10 text-white'
                      : 'border-slate-700 text-slate-400 hover:border-slate-500'
                  }`}
                >
                  <div className={`w-3 h-3 rounded-full ${b.dot}`} />
                  {b.label}
                </button>
              ))}
            </div>

            {/* Belt date */}
            <div>
              <label className="text-slate-400 text-xs block mb-1.5">Data que recebeu essa faixa</label>
              <input
                type="date"
                value={beltDate}
                max={today}
                onChange={e => setBeltDate(e.target.value)}
                className="w-full min-w-0 bg-slate-700 text-white rounded-xl px-4 py-3 text-sm border border-slate-600 focus:border-blue-500 focus:outline-none"
              />
            </div>

            {/* Goals */}
            <div className="grid grid-cols-2 gap-3">
              {[
                { label: 'Meta semanal', value: weeklyGoal, set: setWeeklyGoal, min: 1, max: 7 },
                { label: 'Mínimo',       value: minimumWeekly, set: setMinimumWeekly, min: 1, max: weeklyGoal },
              ].map(({ label, value, set, min, max }) => (
                <div key={label}>
                  <label className="text-slate-400 text-xs block mb-1.5">{label}</label>
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => set(v => Math.max(min, v - 1))}
                      className="w-8 h-8 rounded-lg bg-slate-700 hover:bg-slate-600 text-slate-300 text-base leading-none"
                    >−</button>
                    <span className="flex-1 text-center text-white font-bold text-sm">{value}×</span>
                    <button
                      onClick={() => set(v => Math.min(max, v + 1))}
                      className="w-8 h-8 rounded-lg bg-slate-700 hover:bg-slate-600 text-slate-300 text-base leading-none"
                    >+</button>
                  </div>
                </div>
              ))}
            </div>

            <button
              onClick={() => setStep(2)}
              disabled={!step1Valid}
              className="w-full bg-blue-500 hover:bg-blue-600 active:scale-95 disabled:opacity-40 disabled:active:scale-100 text-white font-semibold py-3 rounded-xl transition-all"
            >
              Próximo
            </button>
          </div>
        )}

        {/* ─── Step 2: Histórico ─── */}
        {step === 2 && (
          <div className="bg-slate-800 rounded-2xl p-6 space-y-5 shadow-lg shadow-black/20">
            <div>
              <h2 className="font-display text-white font-semibold text-lg">Histórico de aulas</h2>
              <p className="text-slate-400 text-sm mt-0.5 leading-relaxed">
                Quantas aulas você tem nessa faixa até hoje? Uma estimativa já funciona.
              </p>
            </div>

            <div>
              <input
                type="number"
                value={classCount}
                onChange={e => setClassCount(e.target.value)}
                placeholder="0"
                min={0}
                max={2000}
                autoFocus
                className="w-full bg-slate-700 text-white rounded-xl px-4 py-3 text-center text-2xl font-bold border border-slate-600 focus:border-blue-500 focus:outline-none placeholder:text-slate-600"
              />
              <p className="text-slate-500 text-xs text-center mt-2">aulas desde {beltDate}</p>
            </div>

            <p className="text-slate-500 text-xs leading-relaxed">
              O app distribui essas aulas ao longo do período para montar os gráficos.
              Você pode ajustar o histórico depois pela aba Histórico.
            </p>

            <div className="flex gap-2">
              <button onClick={() => setStep(1)} className="flex-1 bg-slate-700 hover:bg-slate-600 text-slate-300 font-medium py-3 rounded-xl">
                Voltar
              </button>
              <button
                onClick={() => setStep(3)}
                disabled={!step2Valid}
                className="flex-1 bg-blue-500 hover:bg-blue-600 active:scale-95 disabled:opacity-40 disabled:active:scale-100 text-white font-semibold py-3 rounded-xl transition-transform"
              >
                Próximo
              </button>
            </div>
          </div>
        )}

        {/* ─── Step 3: Senha ─── */}
        {step === 3 && (
          <div className="bg-slate-800 rounded-2xl p-6 space-y-4 shadow-lg shadow-black/20">
            <div>
              <h2 className="font-display text-white font-semibold text-lg">Crie sua senha</h2>
              <p className="text-slate-400 text-sm mt-0.5">Para proteger seu dashboard.</p>
            </div>

            <input
              type="password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              placeholder="Nova senha"
              autoFocus
              autoComplete="new-password"
              className="w-full bg-slate-700 text-white rounded-xl px-4 py-3 text-sm border border-slate-600 focus:border-blue-500 focus:outline-none placeholder:text-slate-500"
            />
            <input
              type="password"
              value={confirm}
              onChange={e => setConfirm(e.target.value)}
              placeholder="Confirme a senha"
              autoComplete="new-password"
              className="w-full bg-slate-700 text-white rounded-xl px-4 py-3 text-sm border border-slate-600 focus:border-blue-500 focus:outline-none placeholder:text-slate-500"
            />

            {error && <p className="text-red-400 text-sm">{error}</p>}

            <div className="flex gap-2 pt-1">
              <button
                onClick={() => { setStep(2); setError(''); }}
                className="flex-1 bg-slate-700 hover:bg-slate-600 text-slate-300 font-medium py-3 rounded-xl"
              >
                Voltar
              </button>
              <button
                onClick={handleFinish}
                disabled={submitting || !password || !confirm}
                className="flex-1 bg-blue-500 hover:bg-blue-600 active:scale-95 disabled:opacity-40 disabled:active:scale-100 text-white font-semibold py-3 rounded-xl transition-transform"
              >
                {submitting ? 'Criando...' : 'Criar conta'}
              </button>
            </div>
          </div>
        )}

        <p className="text-slate-700 text-xs text-center mt-4">Sessão salva por 30 dias</p>
      </div>
      </div>
      <footer className="pb-4 pt-1 text-center">
        <p className="text-slate-700 text-xs leading-none">
          © 2026 ·{' '}
          <a href="https://sushi.st" target="_blank" rel="noopener noreferrer" className="hover:text-slate-500 transition-colors">
            sushi.st
          </a>
        </p>
      </footer>
    </div>
  );
}
