import React, { useState } from 'react';
import { Lock, ShieldCheck, User as UserIcon } from 'lucide-react';
import { signInWithPopup } from 'firebase/auth';
import { auth, googleAuthProvider } from '../lib/firebase.ts';
import { api, setAuthToken } from '../lib/api.ts';
import { t } from '../i18n/translations.ts';
import { User } from '../types.ts';

interface LoginViewProps {
  needsInitialSetup: boolean;
  onAuthenticated: (user: User, isFirebase: boolean) => void;
}

export function LoginView({ needsInitialSetup, onAuthenticated }: LoginViewProps) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!username.trim() || !password) {
      setError('يرجى إدخال اسم المستخدم وكلمة المرور.');
      return;
    }

    setLoading(true);
    try {
      const res = needsInitialSetup
        ? await api.setupAdmin(username.trim(), password)
        : await api.login(username.trim(), password);

      setAuthToken(res.token);
      onAuthenticated(res.user, false);
    } catch (err: any) {
      setError(err?.message || t.errorGeneric);
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setError('');
    setLoading(true);
    try {
      const credential = await signInWithPopup(auth, googleAuthProvider);
      const idToken = await credential.user.getIdToken();
      setAuthToken(idToken);
      const { user } = await api.verifyFirebaseLogin(idToken);
      onAuthenticated(user, true);
    } catch (err: any) {
      setAuthToken(null);
      setError(err?.message || t.errorGeneric);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col justify-between px-4 py-6">
      <div className="flex items-center justify-center gap-2.5 pt-2">
        <div className="w-10 h-10 rounded-xl bg-[#166534] text-white flex items-center justify-center font-bold text-xl">
          أ
        </div>
        <span className="text-xl font-bold text-[#1F2937]">{t.brandFull}</span>
      </div>

      <main className="w-full max-w-md mx-auto my-auto py-6">
        <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6 sm:p-8">
          <div className="text-center mb-6">
            <div className="w-12 h-12 rounded-2xl bg-[#DCFCE7] text-[#166534] flex items-center justify-center mx-auto mb-3.5">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <h1 className="text-xl sm:text-2xl font-bold text-[#1F2937] text-balance">
              {needsInitialSetup ? t.setupTitle : t.loginTitle}
            </h1>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">
              {needsInitialSetup ? t.setupSubtitle : t.loginSubtitle}
            </p>
            <p className="mt-2 text-xs font-semibold text-[#166534]">{t.tagline}</p>
          </div>

          {error && (
            <div
              role="alert"
              className="mb-5 p-3.5 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700"
            >
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="login-username"
                className="block text-sm font-semibold text-[#1F2937] mb-1.5"
              >
                {t.username}
              </label>
              <div className="relative">
                <UserIcon className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3.5 pointer-events-none" />
                <input
                  id="login-username"
                  type="text"
                  autoComplete="username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder={t.usernamePlaceholder}
                  disabled={loading}
                  className="w-full min-h-[48px] ps-10 pe-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-[#1F2937] text-base focus:outline-none focus:ring-2 focus:ring-[#166534]/25 focus:border-[#166534]"
                  required
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="login-password"
                className="block text-sm font-semibold text-[#1F2937] mb-1.5"
              >
                {t.password}
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3.5 pointer-events-none" />
                <input
                  id="login-password"
                  type="password"
                  autoComplete={needsInitialSetup ? 'new-password' : 'current-password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={t.passwordPlaceholder}
                  disabled={loading}
                  minLength={needsInitialSetup ? 6 : 1}
                  className="w-full min-h-[48px] ps-10 pe-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-[#1F2937] text-base focus:outline-none focus:ring-2 focus:ring-[#166534]/25 focus:border-[#166534]"
                  required
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full min-h-[48px] px-4 py-3 rounded-xl bg-[#166534] hover:bg-[#14532d] active:scale-[0.99] disabled:opacity-60 text-white font-semibold text-base transition-all cursor-pointer whitespace-nowrap"
            >
              {loading ? t.signingIn : needsInitialSetup ? t.createAdmin : t.signIn}
            </button>
          </form>

          <div className="my-5 flex items-center gap-3 text-xs text-slate-400">
            <div className="h-px bg-slate-200 flex-1" />
            <span>{t.orContinueWith}</span>
            <div className="h-px bg-slate-200 flex-1" />
          </div>

          <button
            type="button"
            onClick={handleGoogleSignIn}
            disabled={loading}
            className="w-full min-h-[48px] px-4 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 active:scale-[0.99] disabled:opacity-60 text-[#1F2937] font-semibold text-sm flex items-center justify-center gap-2.5 transition-all cursor-pointer whitespace-nowrap"
          >
            <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="#4285F4"
                d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
              />
              <path
                fill="#34A853"
                d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
              />
              <path
                fill="#FBBC05"
                d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
              />
              <path
                fill="#EA4335"
                d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
              />
            </svg>
            <span>{t.googleSignIn}</span>
          </button>
        </div>
      </main>

      <p className="text-center text-xs text-slate-400 pb-2">{t.brandFull}</p>
    </div>
  );
}
