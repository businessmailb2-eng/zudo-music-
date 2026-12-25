import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, Lock, Mail, User, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { ApiError } from '../lib/api';
import { useAuth } from '../store/auth';
import { useUI } from '../store/ui';
import { BrandMark } from './Brand';

export function AuthModal() {
  const open = useUI((state) => state.authOpen);
  const mode = useUI((state) => state.authMode);
  const close = useUI((state) => state.closeAuth);
  const openAuth = useUI((state) => state.openAuth);
  const toast = useUI((state) => state.toast);
  const login = useAuth((state) => state.login);
  const register = useAuth((state) => state.register);
  const refresh = useAuth((state) => state.refresh);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (open) {
      setError(null);
      setPassword('');
    }
  }, [open, mode]);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') close();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, close]);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      if (mode === 'login') await login(email, password);
      else await register(email, password, displayName);
      await refresh();
      toast(mode === 'login' ? 'Welcome back to ZUDO' : 'Your ZUDO account is ready', 'success');
      close();
      setPassword('');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Something went wrong. Try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[70] grid place-items-center overflow-y-auto bg-ink-950/80 p-4 backdrop-blur-md"
          role="dialog"
          aria-modal="true"
          aria-label="ZUDO account"
        >
          <motion.div
            initial={{ opacity: 0, y: 24, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.98 }}
            transition={{ type: 'spring', stiffness: 260, damping: 26 }}
            className="glass relative w-full max-w-md overflow-hidden rounded-[1.75rem] p-7 shadow-glow-lg sm:p-9"
          >
            <div className="pointer-events-none absolute -right-16 -top-20 h-48 w-48 rounded-full bg-violet-500/30 blur-3xl" />
            <button
              type="button"
              onClick={close}
              className="focus-ring absolute right-4 top-4 grid h-9 w-9 place-items-center rounded-full text-silver-500 hover:bg-white/[0.06] hover:text-white"
              aria-label="Close"
            >
              <X size={17} />
            </button>

            <div className="relative">
              <div className="flex items-center gap-3">
                <BrandMark size={38} />
                <div>
                  <p className="font-display text-sm font-semibold tracking-[0.28em] chrome-text">ZUDO</p>
                  <p className="text-[0.55rem] uppercase tracking-[0.24em] text-silver-500">membership</p>
                </div>
              </div>
              <h2 className="mt-6 font-display text-2xl font-semibold leading-tight text-white">
                {mode === 'login' ? 'Welcome back.' : 'Claim your sound.'}
              </h2>
              <p className="mt-1.5 text-[0.78rem] leading-relaxed text-silver-500">
                {mode === 'login'
                  ? 'Sign in to sync your liked tracks, playlists and Prism recommendations.'
                  : 'Create a free account — your guest library, likes and playlists move with you.'}
              </p>

              <div className="mt-6 flex rounded-full border border-white/[0.07] bg-white/[0.03] p-1 text-[0.68rem]">
                {(['login', 'register'] as const).map((value) => (
                  <button
                    key={value}
                    type="button"
                    onClick={() => openAuth(value)}
                    className={`focus-ring flex-1 rounded-full py-2 font-medium uppercase tracking-[0.14em] transition-all ${
                      mode === value ? 'bg-white text-ink-950 shadow' : 'text-silver-400 hover:text-silver-200'
                    }`}
                  >
                    {value === 'login' ? 'Sign in' : 'Create account'}
                  </button>
                ))}
              </div>

              <form onSubmit={submit} className="mt-5 space-y-3">
                {mode === 'register' && (
                  <Field icon={<User size={15} />} label="Display name">
                    <input
                      value={displayName}
                      onChange={(event) => setDisplayName(event.target.value)}
                      placeholder="What should ZUDO call you?"
                      className="w-full bg-transparent text-sm text-silver-100 outline-none placeholder:text-silver-600"
                      autoComplete="nickname"
                    />
                  </Field>
                )}
                <Field icon={<Mail size={15} />} label="Email">
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    placeholder="you@example.com"
                    className="w-full bg-transparent text-sm text-silver-100 outline-none placeholder:text-silver-600"
                    autoComplete="email"
                  />
                </Field>
                <Field icon={<Lock size={15} />} label="Password">
                  <input
                    type="password"
                    required
                    minLength={8}
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    placeholder={mode === 'register' ? 'At least 8 characters' : '••••••••'}
                    className="w-full bg-transparent text-sm text-silver-100 outline-none placeholder:text-silver-600"
                    autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                  />
                </Field>

                {error && <p className="rounded-xl border border-rose-500/25 bg-rose-500/10 px-3 py-2 text-[0.7rem] text-rose-200">{error}</p>}

                <button
                  type="submit"
                  disabled={busy}
                  className="focus-ring mt-2 flex w-full items-center justify-center gap-2 rounded-full bg-[linear-gradient(120deg,#c4b5fd,#8b5cf6_45%,#d946ef)] py-3 text-[0.72rem] font-semibold uppercase tracking-[0.2em] text-white shadow-glow transition-all hover:brightness-110 disabled:opacity-60"
                >
                  {busy ? 'Working…' : mode === 'login' ? 'Sign in' : 'Create account'}
                  {!busy && <ArrowRight size={15} />}
                </button>
              </form>

              <p className="mt-5 text-center text-[0.62rem] leading-relaxed text-silver-600">
                Free forever. No ads, no card. You can keep listening as a guest —
                <br className="hidden sm:block" /> signing in simply syncs your library to this account.
              </p>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function Field({ icon, label, children }: { icon: React.ReactNode; label: string; children: React.ReactNode }) {
  return (
    <label className="flex items-center gap-3 rounded-2xl border border-white/[0.08] bg-ink-900/50 px-3.5 py-2.5 transition-colors focus-within:border-violet-400/50">
      <span className="text-silver-500">{icon}</span>
      <span className="min-w-0 flex-1">
        <span className="block text-[0.55rem] uppercase tracking-[0.18em] text-silver-600">{label}</span>
        {children}
      </span>
    </label>
  );
}
