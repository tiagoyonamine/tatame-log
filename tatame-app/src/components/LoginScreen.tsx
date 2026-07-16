import { useState } from 'react';
import type { AuthStatus } from '../hooks/useAuth';
import { Wordmark, BeltDevice } from './Brand';

interface LoginScreenProps {
  status: AuthStatus;
  onSetup: (password: string) => Promise<void>;
  onLogin: (password: string) => Promise<boolean>;
}

export function LoginScreen({ status, onSetup, onLogin }: LoginScreenProps) {
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');

    if (status === 'setup') {
      if (password.length < 4) {
        setError('Use pelo menos 4 caracteres.');
        return;
      }
      if (password !== confirm) {
        setError('As senhas não coincidem.');
        return;
      }
      setLoading(true);
      await onSetup(password);
    } else {
      setLoading(true);
      const ok = await onLogin(password);
      if (!ok) {
        setError('Senha incorreta.');
        setPassword('');
        setLoading(false);
      }
    }
  }

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col px-4">
      <div className="flex-1 flex items-center justify-center py-10">
      <div className="w-full max-w-xs">
        {/* Logo */}
        <div className="text-center mb-10">
          <h1 className="text-white text-3xl">
            <Wordmark />
          </h1>
          <BeltDevice width={190} className="mx-auto mt-4" />
          <p className="text-slate-500 text-xs mt-3">Dashboard BJJ</p>
        </div>

        {/* Card */}
        <div className="bg-slate-800 rounded-2xl p-6 shadow-lg shadow-black/20">
          <h2 className="font-display text-white font-semibold text-lg mb-1">
            {status === 'setup' ? 'Crie sua senha' : 'Bem-vindo de volta'}
          </h2>
          <p className="text-slate-400 text-sm mb-5 leading-relaxed">
            {status === 'setup'
              ? 'Defina uma senha para proteger seu dashboard.'
              : 'Sua sessão expirou. Digite a senha para continuar.'}
          </p>

          <form onSubmit={handleSubmit} className="space-y-3">
            <input
              type="password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              placeholder={status === 'setup' ? 'Nova senha' : 'Senha'}
              autoFocus
              autoComplete={status === 'setup' ? 'new-password' : 'current-password'}
              className="w-full bg-slate-700 text-white rounded-xl px-4 py-3 text-sm border border-slate-600 focus:border-blue-500 focus:outline-none placeholder:text-slate-500"
            />

            {status === 'setup' && (
              <input
                type="password"
                value={confirm}
                onChange={e => setConfirm(e.target.value)}
                placeholder="Confirme a senha"
                autoComplete="new-password"
                className="w-full bg-slate-700 text-white rounded-xl px-4 py-3 text-sm border border-slate-600 focus:border-blue-500 focus:outline-none placeholder:text-slate-500"
              />
            )}

            {error && (
              <p className="text-red-400 text-sm">{error}</p>
            )}

            <button
              type="submit"
              disabled={loading || !password}
              className="w-full bg-blue-500 hover:bg-blue-600 active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed disabled:active:scale-100 text-white font-semibold py-3 rounded-xl transition-all mt-1"
            >
              {loading ? 'Aguarde...' : status === 'setup' ? 'Criar senha' : 'Entrar'}
            </button>
          </form>
        </div>

        <p className="text-slate-700 text-xs text-center mt-4">
          Sessão salva por 30 dias
        </p>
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
