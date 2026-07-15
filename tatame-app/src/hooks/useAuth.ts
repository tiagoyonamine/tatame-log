import { useState, useEffect } from 'react';
import type { UserProfile, Training } from '../types';

const AUTH_KEY = 'tatame-log-auth';
const SESSION_MS = 30 * 24 * 60 * 60 * 1000; // 30 dias

interface StoredAuth {
  hashedPassword: string;
  sessionExpiry: number | null;
}

export type AuthStatus = 'loading' | 'setup' | 'locked' | 'unlocked';

async function sha256(text: string): Promise<string> {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return Array.from(new Uint8Array(buf))
    .map(b => b.toString(16).padStart(2, '0'))
    .join('');
}

function loadSession(): StoredAuth | null {
  try {
    const raw = localStorage.getItem(AUTH_KEY);
    return raw ? (JSON.parse(raw) as StoredAuth) : null;
  } catch {
    return null;
  }
}

function saveSession(auth: StoredAuth) {
  localStorage.setItem(AUTH_KEY, JSON.stringify(auth));
}

export function useAuth() {
  // Sessão local válida → unlocked de imediato (sem esperar servidor)
  const [status, setStatus] = useState<AuthStatus>(() => {
    const auth = loadSession();
    if (auth?.sessionExpiry && auth.sessionExpiry > Date.now()) return 'unlocked';
    return 'loading';
  });

  const [token, setToken] = useState<string | null>(() => {
    const auth = loadSession();
    if (auth?.sessionExpiry && auth.sessionExpiry > Date.now()) return auth.hashedPassword;
    return null;
  });

  // Sem sessão local → pergunta ao servidor: setup ou locked?
  useEffect(() => {
    if (status !== 'loading') return;
    fetch('/api/sync')
      .then(r => r.json())
      .then((data: { status: string }) => {
        setStatus(data.status as AuthStatus);
      })
      .catch(() => setStatus('setup')); // servidor inacessível → modo setup
  }, [status]);

  /** Onboarding completo: cria senha + salva perfil e treinos iniciais */
  async function setupAccount(
    password: string,
    profile: UserProfile,
    trainings: Training[],
  ): Promise<void> {
    const hashedPassword = await sha256(password);
    const res = await fetch('/api/sync', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ hashedPassword, profile, trainings, weights: [] }),
    });
    if (!res.ok) throw new Error('Falha ao criar conta no servidor');
    saveSession({ hashedPassword, sessionExpiry: Date.now() + SESSION_MS });
    setToken(hashedPassword);
    setStatus('unlocked');
  }

  async function login(password: string): Promise<boolean> {
    const hashedPassword = await sha256(password);
    const res = await fetch(`/api/sync?token=${hashedPassword}`);
    if (!res.ok) return false;
    const data = (await res.json()) as { status: string };
    if (data.status !== 'ok') return false;
    saveSession({ hashedPassword, sessionExpiry: Date.now() + SESSION_MS });
    setToken(hashedPassword);
    setStatus('unlocked');
    return true;
  }

  function logout() {
    const auth = loadSession();
    if (auth) saveSession({ ...auth, sessionExpiry: null });
    setToken(null);
    setStatus('locked');
  }

  return { status, token, setupAccount, login, logout };
}
