import React, { useState } from 'react';
import { useCrm } from '../context/CrmContext';
import {
  Fuel,
  Lock,
  User,
  Eye,
  EyeOff,
  LogIn,
  ShieldCheck,
  Loader2
} from 'lucide-react';
import { PWAInstallButton } from './PWAInstallButton';

interface LoginScreenProps {
  onOpenSupabase?: () => void;
}

export const LoginScreen: React.FC<LoginScreenProps> = () => {
  const {
    login,
    setupInitialAdmin,
    authNeedsSetup,
    authStatusLoading,
    loginBranding
  } = useCrm();

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    const cleanUser = username.trim().toLowerCase();
    if (!cleanUser || !password) {
      setErrorMsg('Informe usuário e senha para continuar.');
      return;
    }

    if (authNeedsSetup) {
      if (!/^[a-z0-9._-]{3,40}$/.test(cleanUser)) {
        setErrorMsg('O usuário deve ter entre 3 e 40 caracteres (letras, números, ponto, traço ou sublinhado).');
        return;
      }
      if (password.length < 6) {
        setErrorMsg('A senha deve ter pelo menos 6 caracteres.');
        return;
      }

      setSubmitting(true);
      try {
        const result = await setupInitialAdmin({
          user: cleanUser,
          pass: password
        });
        if (!result.ok) {
          setErrorMsg(result.error || 'Não foi possível salvar o usuário e a senha.');
        }
      } finally {
        setSubmitting(false);
      }
      return;
    }

    setSubmitting(true);
    try {
      const result = await login(cleanUser, password);
      if (!result.ok) {
        setErrorMsg(result.error || 'Usuário ou senha incorretos.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#001830] overflow-y-auto">
      <div className="w-full max-w-md bg-[#002446] border border-[#0b3d6d] rounded-2xl p-7 sm:p-8 shadow-2xl my-auto">
        {/* Branding */}
        <div className="text-center mb-6">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-[#3ecf8e]/15 border border-[#3ecf8e]/35 text-[#3ecf8e] mb-4 shadow-lg">
            {loginBranding.logo ? (
              <img src={loginBranding.logo} alt="Logo" className="w-12 h-12 object-contain" />
            ) : (
              <Fuel className="w-8 h-8" />
            )}
          </div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-white">
            {loginBranding.nomeFantasia || 'FERA SISTEMA DO BRASIL'}
          </h1>
          <p className="text-xs text-slate-300 mt-1 font-medium">
            {loginBranding.slogan || 'Sistemas para Postos e Conveniências'}
          </p>
        </div>

        {/* Loading Auth Status */}
        {authStatusLoading ? (
          <div className="py-10 flex flex-col items-center justify-center gap-3 text-slate-300">
            <Loader2 className="w-6 h-6 animate-spin text-[#3ecf8e]" />
            <span className="text-xs">Verificando segurança do servidor...</span>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="flex items-center justify-center gap-1.5 text-[11px] text-slate-200 bg-[#001830]/75 border border-[#0b3d6d] rounded-lg py-2 px-3 text-center">
              <ShieldCheck className="w-3.5 h-3.5 text-[#3ecf8e] shrink-0" />
              <span>
                {authNeedsSetup
                  ? 'Primeiro acesso — defina seu usuário e senha (mín. 6 caracteres)'
                  : 'Acesso restrito — informe seu usuário e senha'}
              </span>
            </div>

            {errorMsg && (
              <div className="p-3 rounded-lg bg-rose-500/15 border border-rose-400/40 text-rose-200 text-xs sm:text-sm">
                {errorMsg}
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-200 mb-1.5">
                Usuário
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={username}
                  onChange={e => setUsername(e.target.value)}
                  placeholder="Digite seu usuário"
                  required
                  autoComplete="username"
                  autoFocus
                  className="w-full pl-9 pr-3 py-2.5 bg-[#001830] border border-[#124576] rounded-lg text-sm text-white placeholder-slate-400 focus:outline-none focus:border-[#3ecf8e] transition-colors"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-200 mb-1.5">
                Senha
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type={showPass ? 'text' : 'password'}
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  placeholder={authNeedsSetup ? 'Crie sua senha (mín. 6 caracteres)' : 'Digite sua senha'}
                  required
                  minLength={authNeedsSetup ? 6 : undefined}
                  autoComplete={authNeedsSetup ? 'new-password' : 'current-password'}
                  className="w-full pl-9 pr-10 py-2.5 bg-[#001830] border border-[#124576] rounded-lg text-sm text-white placeholder-slate-400 focus:outline-none focus:border-[#3ecf8e] transition-colors"
                />
                <button
                  type="button"
                  onClick={() => setShowPass(!showPass)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
                  aria-label={showPass ? 'Ocultar senha' : 'Mostrar senha'}
                >
                  {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full flex items-center justify-center gap-2 py-2.5 px-4 bg-[#3ecf8e] hover:bg-[#34b27b] disabled:opacity-60 text-[#001830] font-bold rounded-lg text-sm transition-colors shadow-lg mt-2"
            >
              {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <LogIn className="w-4 h-4" />}
              <span>
                {submitting
                  ? 'Verificando...'
                  : authNeedsSetup
                  ? 'Definir Senha e Entrar'
                  : 'Entrar no Sistema'}
              </span>
            </button>

            <div className="pt-3 border-t border-[#0b3d6d]">
              <PWAInstallButton variant="login" />
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
