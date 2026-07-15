import { useState, useEffect, useRef, useCallback } from 'react';
import type { AppState, Training, TrainingType, UserProfile, WeightEntry } from '../types';
import { toYMD } from '../utils/calculations';

const CACHE_KEY = 'tatame-log-v1';
const SAVE_DEBOUNCE_MS = 1000;

export type SaveStatus = 'idle' | 'saving' | 'saved' | 'error';

const DEFAULT_PROFILE = {
  belt: 'blue' as const,
  beltStartDate: '2026-03-08',
  weeklyGoal: 4,
  minimumWeekly: 2,
};

function loadFromCache(): AppState | null {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as AppState;
    return { ...parsed, weights: parsed.weights ?? [] };
  } catch {
    return null;
  }
}

export interface TrainingInput {
  date: string;
  type: TrainingType;
  notes?: string;
  weight?: number;
  tags?: string[];
}

export function useApp(token: string) {
  const [state, setState] = useState<AppState>(() => {
    // Começa com o cache local para UI imediata (atualizado depois pelo servidor)
    return loadFromCache() ?? { profile: DEFAULT_PROFILE, trainings: [], weights: [] };
  });
  const [loading, setLoading] = useState(true);
  const [saveStatus, setSaveStatus] = useState<SaveStatus>('idle');
  const serverLoaded = useRef(false);
  const skipNextSave = useRef(false);

  // Salva no servidor verificando a resposta (não engole erros)
  const saveToServer = useCallback(async (data: AppState) => {
    setSaveStatus('saving');
    try {
      const res = await fetch(`/api/sync?token=${token}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      setSaveStatus('saved');
      setTimeout(() => setSaveStatus(s => (s === 'saved' ? 'idle' : s)), 2000);
    } catch {
      setSaveStatus('error');
    }
  }, [token]);

  // Carrega do servidor ao montar; migra localStorage se servidor ainda estiver vazio
  useEffect(() => {
    fetch(`/api/sync?token=${token}`)
      .then(r => r.ok ? r.json() : null)
      .then((res: { status: string; data: AppState | null } | null) => {
        if (res?.status === 'ok') {
          if (res.data && res.data.trainings.length > 0) {
            // Servidor tem dados — usa-os
            skipNextSave.current = true;
            setState(res.data);
            localStorage.setItem(CACHE_KEY, JSON.stringify(res.data));
          } else {
            // Servidor vazio — migra localStorage ou semeia dados iniciais
            const localData = loadFromCache();
            const initial: AppState = localData ?? {
              profile: DEFAULT_PROFILE,
              trainings: [],
              weights: [],
            };
            setState(initial);
            // skipNextSave = false: deixa o save effect enviar os dados ao servidor
          }
        }
      })
      .catch(() => {}) // offline: fica no cache
      .finally(() => {
        serverLoaded.current = true;
        setLoading(false);
      });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  // Write-through cache + save debounced no servidor
  useEffect(() => {
    localStorage.setItem(CACHE_KEY, JSON.stringify(state));
    if (!serverLoaded.current) return; // aguarda a carga inicial
    if (skipNextSave.current) {
      skipNextSave.current = false;
      return; // pula o save quando estado veio do servidor
    }
    const timer = setTimeout(() => {
      saveToServer(state);
    }, SAVE_DEBOUNCE_MS);
    return () => clearTimeout(timer);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state]);

  // Reenvio manual (botão "tentar de novo" quando o save falha)
  const retrySave = useCallback(() => {
    saveToServer(state);
  }, [saveToServer, state]);

  function addTraining(input: TrainingInput): Training {
    const training: Training = { id: crypto.randomUUID(), ...input };
    setState(prev => ({
      ...prev,
      trainings: [...prev.trainings, training].sort((a, b) => a.date.localeCompare(b.date)),
    }));
    return training;
  }

  function updateTraining(id: string, input: TrainingInput) {
    setState(prev => ({
      ...prev,
      trainings: prev.trainings.map(t => (t.id === id ? { ...t, ...input } : t)),
    }));
  }

  function deleteTraining(id: string) {
    setState(prev => ({
      ...prev,
      trainings: prev.trainings.filter(t => t.id !== id),
    }));
  }

  // Liga/desliga um dia de treino (usado pelo calendário).
  // Se já houver treino na data, remove todos; senão adiciona um (tipo = último usado).
  // Retorna o treino criado (para oferecer a nota rápida) ou null se foi uma remoção.
  function toggleTrainingDay(date: string): Training | null {
    const has = state.trainings.some(t => t.date === date);
    if (has) {
      setState(prev => ({ ...prev, trainings: prev.trainings.filter(t => t.date !== date) }));
      return null;
    }
    const lastType = [...state.trainings].sort((a, b) => b.date.localeCompare(a.date))[0]?.type ?? 'Kimono';
    const training: Training = { id: crypto.randomUUID(), date, type: lastType };
    setState(prev => ({
      ...prev,
      trainings: [...prev.trainings, training].sort((a, b) => a.date.localeCompare(b.date)),
    }));
    return training;
  }

  // Ajusta o total de aulas na faixa para `target`.
  // - reduzir: mantém as aulas MAIS RECENTES (preserva ritmo e streak)
  // - aumentar: adiciona aulas históricas distribuídas ANTES das últimas 4 semanas,
  //   para não distorcer o ritmo recente (são aulas antigas que faltavam registrar).
  function setTotalClasses(target: number) {
    setState(prev => {
      const sorted = [...prev.trainings].sort((a, b) => a.date.localeCompare(b.date));
      const current = sorted.length;
      if (target < 0 || target === current) return prev;

      if (target < current) {
        return { ...prev, trainings: sorted.slice(current - target) };
      }

      const add = target - current;
      const start = new Date(prev.profile.beltStartDate + 'T12:00:00');
      // Limite superior: 4 semanas atrás (protege a janela de ritmo recente)
      let end = new Date();
      end.setHours(12, 0, 0, 0);
      end.setDate(end.getDate() - 28);
      if (end.getTime() <= start.getTime()) {
        // Faixa muito recente: usa até ontem
        end = new Date();
        end.setDate(end.getDate() - 1);
      }
      const span = Math.max(0, end.getTime() - start.getTime());
      const extras: Training[] = Array.from({ length: add }, (_, i) => {
        const f = add === 1 ? 0.5 : i / (add - 1);
        const d = new Date(start.getTime() + f * span);
        return { id: crypto.randomUUID(), date: toYMD(d), type: 'Kimono' as TrainingType };
      });
      return {
        ...prev,
        trainings: [...prev.trainings, ...extras].sort((a, b) => a.date.localeCompare(b.date)),
      };
    });
  }

  // Atualiza qualquer subconjunto de campos do perfil (usado pela tela de Configurações).
  function updateProfile(patch: Partial<UserProfile>) {
    setState(prev => ({ ...prev, profile: { ...prev.profile, ...patch } }));
  }

  function logWeight(date: string, value: number) {
    setState(prev => {
      const existing = prev.weights.findIndex(w => w.date === date);
      const entry: WeightEntry = { date, value };
      const weights =
        existing >= 0
          ? prev.weights.map((w, i) => (i === existing ? entry : w))
          : [...prev.weights, entry].sort((a, b) => a.date.localeCompare(b.date));
      return { ...prev, weights };
    });
  }

  const lastWeightEntry = [...state.weights].sort((a, b) => b.date.localeCompare(a.date))[0];
  const lastWeightFromTraining = [...state.trainings].reverse().find(t => t.weight != null);
  const lastWeight = lastWeightEntry?.value ?? lastWeightFromTraining?.weight ?? null;
  const lastWeightDate = lastWeightEntry?.date ?? lastWeightFromTraining?.date ?? null;

  return {
    state,
    loading,
    saveStatus,
    retrySave,
    addTraining,
    updateTraining,
    deleteTraining,
    toggleTrainingDay,
    setTotalClasses,
    updateProfile,
    logWeight,
    lastWeight,
    lastWeightDate,
  };
}
