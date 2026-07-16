import { useState } from 'react';
import { useRegisterSW } from 'virtual:pwa-register/react';
import { LogOut, LayoutGrid, Clock, NotebookPen, Pencil, Settings as SettingsIcon } from 'lucide-react';
import { useApp } from './hooks/useApp';
import { useAuth } from './hooks/useAuth';
import { UpdatePrompt } from './components/UpdatePrompt';
import { LoginScreen } from './components/LoginScreen';
import { OnboardingScreen } from './components/OnboardingScreen';
import {
  getCurrentDegree,
  getPaceAnalysis,
  getNextBeltChain,
  getMonthBuckets,
  getWeekdayDistribution,
  projectAtPace,
  projectCurrentMonth,
  formatDate,
  DEFAULT_GRADUATION_RULES,
  today,
} from './utils/calculations';
import { TrainingForm } from './components/TrainingForm';
import { TrainingList } from './components/TrainingList';
import { CalendarEditor } from './components/CalendarEditor';
import { QuickCheckIn } from './components/QuickCheckIn';
import { PaceHero } from './components/PaceHero';
import { Projections } from './components/Projections';
import type { ProjectionRow } from './components/Projections';
import { WeeklyRhythm } from './components/WeeklyRhythm';
import { Notebook } from './components/Notebook';
import { QuickNoteSheet } from './components/QuickNoteSheet';
import { Settings } from './components/Settings';
import { ConfirmDialog } from './components/ConfirmDialog';
import { Toast } from './components/Toast';
import type { BeltRuleValues, Training, TrainingType } from './types';

const DEGREE_LABELS = ['Sem grau', '1º grau', '2º grau', '3º grau', '4º grau', '5º grau'];

const BELT_LABEL: Record<string, string> = {
  white:  'Faixa Branca',
  blue:   'Faixa Azul',
  purple: 'Faixa Roxa',
  brown:  'Faixa Marrom',
  black:  'Faixa Preta',
};

const BELT_COLOR: Record<string, string> = {
  white:  'text-slate-300',
  blue:   'text-blue-400',
  purple: 'text-purple-400',
  brown:  'text-amber-600',
  black:  'text-slate-400',
};

const BELT_DOT: Record<string, string> = {
  white:  'bg-slate-200',
  blue:   'bg-blue-500',
  purple: 'bg-purple-500',
  brown:  'bg-amber-700',
  black:  'bg-slate-900 border border-slate-500',
};

const BELT_NAME_LOWER: Record<string, string> = {
  white:  'branca',
  blue:   'azul',
  purple: 'roxa',
  brown:  'marrom',
  black:  'preta',
};

const BELT_CHAIN_ACCENT: Record<string, string> = {
  blue: 'text-blue-400',
  purple: 'text-purple-400',
  brown: 'text-amber-600',
  black: 'text-slate-300',
};

export default function App() {
  const { status, token, setupAccount, login, logout } = useAuth();
  const {
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW();

  let screen: React.ReactNode;

  if (status === 'loading') {
    screen = (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center">
        <div className="text-center">
          <div className="w-10 h-10 border-2 border-blue-500/30 border-t-blue-500 rounded-full animate-spin mx-auto mb-3" />
          <p className="text-slate-500 text-sm">Tatame Log</p>
        </div>
      </div>
    );
  } else if (status === 'setup') {
    screen = (
      <OnboardingScreen
        onComplete={(profile, trainings, password) =>
          setupAccount(password, profile, trainings)
        }
      />
    );
  } else if (status === 'locked') {
    screen = <LoginScreen status={status} onSetup={async () => {}} onLogin={login} />;
  } else {
    screen = <Dashboard logout={logout} token={token!} />;
  }

  return (
    <>
      {screen}
      {needRefresh && (
        <UpdatePrompt
          onUpdate={() => updateServiceWorker(true)}
          onDismiss={() => setNeedRefresh(false)}
        />
      )}
    </>
  );
}

function Dashboard({ logout, token }: { logout: () => void; token: string }) {
  const { state, saveStatus, retrySave, addTraining, updateTraining, deleteTraining, toggleTrainingDay, setTotalClasses, updateProfile, lastWeight } = useApp(token);
  const [activeTab, setActiveTab] = useState<'dashboard' | 'historico' | 'caderno'>('dashboard');
  const [histView, setHistView] = useState<'calendario' | 'lista'>('calendario');
  const [showForm, setShowForm] = useState(false);
  const [editingTraining, setEditingTraining] = useState<Training | undefined>();
  const [quickNoteDate, setQuickNoteDate] = useState<string | null>(null);
  const [pendingRemoveDate, setPendingRemoveDate] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showSettings, setShowSettings] = useState(false);

  const { profile, trainings } = state;
  const rules = profile.graduationRules ?? DEFAULT_GRADUATION_RULES;

  // ─── Ritmo: métrica principal (zonas vêm do perfil) ───
  const paceMin = profile.minimumWeekly;
  const paceIdeal = profile.weeklyGoal;
  const pace = getPaceAnalysis(trainings, paceMin, paceIdeal);
  const totalClasses = trainings.length;
  const currentClassesPerDegree = rules.classesPerDegree[profile.belt as keyof BeltRuleValues];
  const currentDegreesPerBelt = rules.degreesPerBelt[profile.belt as keyof BeltRuleValues];
  const degree = getCurrentDegree(totalClasses, profile.belt, rules);
  const beltTotal = currentClassesPerDegree * currentDegreesPerBelt;

  // ─── Ritmo mensal e por dia da semana ───
  const monthBuckets = getMonthBuckets(trainings);
  const monthProjection = projectCurrentMonth(monthBuckets);
  const weekdayStats = getWeekdayDistribution(trainings);

  // ─── Projeções: "possível em" (ritmo ideal) vs. "~N sem" (ritmo atual/tendência) ───
  const idealBeltChain = getNextBeltChain(totalClasses, paceIdeal, profile.belt, profile.beltStartDate, rules);
  const trendBeltChain = getNextBeltChain(totalClasses, pace.recentPace, profile.belt, profile.beltStartDate, rules);

  const projectionRows: ProjectionRow[] = [];
  if (degree < currentDegreesPerBelt) {
    const nextDegreeTarget = (degree + 1) * currentClassesPerDegree;
    projectionRows.push({
      key: 'degree',
      label: `${DEGREE_LABELS[degree + 1] ?? `${degree + 1}º grau`} na ${BELT_NAME_LOWER[profile.belt] ?? profile.belt}`,
      accent: 'text-blue-400',
      idealProj: projectAtPace(totalClasses, nextDegreeTarget, paceIdeal),
      trendProj: projectAtPace(totalClasses, nextDegreeTarget, pace.recentPace),
    });
  }
  idealBeltChain.forEach((m, i) => {
    projectionRows.push({
      key: m.key,
      label: BELT_LABEL[m.key] ?? m.key,
      accent: BELT_CHAIN_ACCENT[m.key] ?? 'text-slate-300',
      idealProj: m.proj,
      trendProj: trendBeltChain[i].proj,
    });
  });

  // ─── Caderno: anotações e tags já usadas (para sugestão) ───
  const existingTags = [...new Set(trainings.flatMap(t => t.tags ?? []))].sort();
  const annotatedCount = trainings.filter(t => (t.notes && t.notes.trim()) || (t.tags && t.tags.length > 0)).length;

  const lastType: TrainingType =
    [...trainings].sort((a, b) => b.date.localeCompare(a.date))[0]?.type ?? 'Kimono';

  function handleQuickCheckIn() {
    addTraining({ date: today(), type: lastType });
    setToast('Treino registrado');
    setQuickNoteDate(today());
  }

  function handleToggleDay(date: string) {
    const existing = trainings.find(t => t.date === date);
    if (existing) {
      // Remover é destrutivo (some com a anotação do Caderno também) — confirma antes.
      setPendingRemoveDate(date);
      return;
    }
    const created = toggleTrainingDay(date);
    if (created) setQuickNoteDate(date);
  }

  function confirmRemoveDay() {
    if (pendingRemoveDate) toggleTrainingDay(pendingRemoveDate);
    setPendingRemoveDate(null);
  }

  function saveQuickNote(notes: string, tags: string[]) {
    const t = quickNoteDate && trainings.find(tr => tr.date === quickNoteDate);
    if (t) {
      updateTraining(t.id, {
        date: t.date,
        type: t.type,
        weight: t.weight,
        notes: notes || undefined,
        tags: tags.length ? tags : undefined,
      });
    }
    setQuickNoteDate(null);
  }

  function openAdd() {
    setEditingTraining(undefined);
    setShowForm(true);
  }

  function openEdit(t: Training) {
    setEditingTraining(t);
    setShowForm(true);
  }

  function saveSettings(newProfile: typeof profile, newTotalClasses: number) {
    updateProfile(newProfile);
    if (newTotalClasses !== totalClasses) setTotalClasses(newTotalClasses);
    setToast('Configurações salvas');
  }

  return (
    <div className="min-h-screen bg-slate-950 text-white flex flex-col">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-slate-950/90 backdrop-blur-sm border-b border-slate-800 px-4 py-4">
        <div className="max-w-lg mx-auto flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <svg width="34" height="34" viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg" className="shrink-0">
              <rect width="48" height="48" rx="10" fill="#0f172a"/>
              <rect x="19" y="19" width="10" height="10" rx="1" fill="#3b82f6"/>
              <rect x="9" y="9" width="30" height="30" rx="2" stroke="#cbd5e1" strokeWidth="1.6"/>
              <path d="M9 19 H29 M29 9 V29 M39 29 H19 M19 39 V19" stroke="#cbd5e1" strokeWidth="1.6" strokeLinecap="round"/>
            </svg>
            <div>
              <h1 className="font-display text-white font-bold text-lg leading-none">Tatame Log</h1>
              <p className={`text-xs mt-1 font-medium ${BELT_COLOR[profile.belt] ?? 'text-slate-400'}`}>
                {BELT_LABEL[profile.belt] ?? profile.belt} • {DEGREE_LABELS[degree]}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1">
            <button
              onClick={() => setShowSettings(true)}
              title="Configurações"
              aria-label="Configurações"
              className="p-2.5 text-slate-500 hover:text-slate-300 transition-colors"
            >
              <SettingsIcon size={18} />
            </button>
            <button
              onClick={logout}
              title="Sair"
              aria-label="Sair"
              className="p-2.5 text-slate-500 hover:text-slate-300 transition-colors"
            >
              <LogOut size={18} />
            </button>
          </div>
        </div>
      </header>

      {/* Tab bar */}
      <div className="sticky top-[65px] z-30 bg-slate-950/95 backdrop-blur-sm border-b border-slate-800">
        <div className="max-w-lg mx-auto px-4 flex gap-1 py-2">
          <button
            onClick={() => setActiveTab('dashboard')}
            className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-medium transition-colors ${
              activeTab === 'dashboard'
                ? 'bg-slate-800 text-white'
                : 'text-slate-500 hover:text-slate-300'
            }`}
          >
            <LayoutGrid size={15} />
            Dashboard
          </button>
          <button
            onClick={() => setActiveTab('historico')}
            className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-medium transition-colors ${
              activeTab === 'historico'
                ? 'bg-slate-800 text-white'
                : 'text-slate-500 hover:text-slate-300'
            }`}
          >
            <Clock size={15} />
            Histórico
            <span className="text-xs text-slate-500 ml-0.5">{trainings.length}</span>
          </button>
          <button
            onClick={() => setActiveTab('caderno')}
            className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-medium transition-colors ${
              activeTab === 'caderno'
                ? 'bg-slate-800 text-white'
                : 'text-slate-500 hover:text-slate-300'
            }`}
          >
            <NotebookPen size={15} />
            Caderno
            {annotatedCount > 0 && <span className="text-xs text-slate-500 ml-0.5">{annotatedCount}</span>}
          </button>
        </div>
      </div>

      <main className="flex-1 max-w-lg mx-auto w-full px-4 pb-10">
        {activeTab === 'dashboard' && (
          <div className="py-5 space-y-4">
            {/* 1. Check-in */}
            <QuickCheckIn onCheckIn={handleQuickCheckIn} onDetails={openAdd} />

            {/* 2. Herói: ritmo atual */}
            <PaceHero pace={pace} paceMin={paceMin} paceIdeal={paceIdeal} />

            {/* 3. Projeções: próximo grau → roxa → marrom → preta */}
            <Projections rows={projectionRows} />

            {/* 4. Ritmo semanal/mensal + dias da semana */}
            <WeeklyRhythm
              weeks={pace.weeks}
              months={monthBuckets}
              monthProjection={monthProjection}
              weekdayStats={weekdayStats}
              streak={pace.streak}
              paceMin={paceMin}
              paceIdeal={paceIdeal}
            />

            {/* 5. Rodapé discreto: faixa + total de aulas */}
            <div className="flex items-center justify-between px-1 pt-1 text-xs text-slate-500">
              <button
                onClick={() => setShowSettings(true)}
                className="flex items-center gap-1.5 hover:text-slate-300 transition-colors"
                title="Editar em Configurações"
                aria-label="Editar em Configurações"
              >
                <span className={`w-2 h-2 rounded-full ${BELT_DOT[profile.belt] ?? 'bg-slate-400'}`} />
                {BELT_LABEL[profile.belt] ?? profile.belt} · {DEGREE_LABELS[degree]}
                <span className="tabular-nums">· {totalClasses}/{beltTotal} aulas</span>
                <Pencil size={10} />
              </button>
              {lastWeight != null && (
                <span className="tabular-nums text-slate-500">
                  {lastWeight.toLocaleString('pt-BR')} kg
                </span>
              )}
            </div>
          </div>
        )}

        {activeTab === 'historico' && (
          <div className="py-5 space-y-4">
            {/* Sub-toggle Calendário | Lista */}
            <div className="flex gap-1 bg-slate-900/60 p-1 rounded-xl w-fit">
              {(['calendario', 'lista'] as const).map(v => (
                <button
                  key={v}
                  onClick={() => setHistView(v)}
                  className={`px-4 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                    histView === v ? 'bg-slate-700 text-white' : 'text-slate-500 hover:text-slate-300'
                  }`}
                >
                  {v === 'calendario' ? 'Calendário' : 'Lista'}
                </button>
              ))}
            </div>

            {histView === 'calendario' ? (
              <CalendarEditor
                trainings={trainings}
                beltStartDate={profile.beltStartDate}
                onToggle={handleToggleDay}
              />
            ) : (
              <TrainingList
                trainings={trainings}
                onEdit={openEdit}
                onDelete={deleteTraining}
              />
            )}
          </div>
        )}

        {activeTab === 'caderno' && (
          <div className="py-5">
            <Notebook trainings={trainings} onEdit={openEdit} />
          </div>
        )}
      </main>

      {/* Status de salvamento */}
      <div className="h-5 text-center text-xs">
        {saveStatus === 'saving' && <span className="text-slate-500">salvando…</span>}
        {saveStatus === 'saved' && <span className="text-emerald-500">salvo no servidor ✓</span>}
        {saveStatus === 'error' && (
          <button onClick={retrySave} className="text-red-400 hover:text-red-300 underline underline-offset-2">
            erro ao salvar · tentar de novo
          </button>
        )}
      </div>

      {/* Footer */}
      <footer className="pb-4 pt-1 text-center">
        <p className="text-slate-700 text-xs leading-none">
          © 2026 ·{' '}
          <a
            href="https://sushi.st"
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-slate-500 transition-colors"
          >
            sushi.st
          </a>
        </p>
      </footer>

      {/* Toast */}
      {toast && <Toast message={toast} onDone={() => setToast(null)} />}

      {/* Nota rápida: aparece depois do check-in ou de marcar um dia no calendário */}
      {quickNoteDate && (
        <QuickNoteSheet
          date={quickNoteDate}
          existingTags={existingTags}
          onSave={saveQuickNote}
          onDismiss={() => setQuickNoteDate(null)}
        />
      )}

      {/* Confirmação antes de desmarcar um dia no calendário (some com a anotação também) */}
      {pendingRemoveDate && (() => {
        const t = trainings.find(tr => tr.date === pendingRemoveDate);
        const hasNote = !!(t && ((t.notes && t.notes.trim()) || (t.tags && t.tags.length > 0)));
        return (
          <ConfirmDialog
            title="Remover este treino?"
            message={
              hasNote
                ? `O treino de ${formatDate(pendingRemoveDate)} tem uma anotação no Caderno — ela também será removida.`
                : `Isso remove o treino de ${formatDate(pendingRemoveDate)} do seu histórico.`
            }
            onConfirm={confirmRemoveDay}
            onCancel={() => setPendingRemoveDate(null)}
          />
        );
      })()}

      {/* Form modal */}
      {showForm && (
        <TrainingForm
          onSubmit={input =>
            editingTraining
              ? updateTraining(editingTraining.id, input)
              : addTraining(input)
          }
          onClose={() => setShowForm(false)}
          editing={editingTraining}
          existingTags={existingTags}
        />
      )}

      {/* Configurações */}
      {showSettings && (
        <Settings
          profile={profile}
          totalClasses={totalClasses}
          onSave={saveSettings}
          onClose={() => setShowSettings(false)}
        />
      )}
    </div>
  );
}
