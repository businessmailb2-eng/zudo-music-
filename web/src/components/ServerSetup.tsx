import { AnimatePresence, motion } from 'framer-motion';
import { Server, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { apiUrl, getApiBase, setApiBase } from '../lib/api';
import { BrandMark } from './Brand';

export function ServerSetup() {
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState(getApiBase());
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const check = async () => {
      try {
        const response = await fetch(apiUrl('/api/health'), { signal: AbortSignal.timeout(5000) });
        if (!response.ok) throw new Error('bad status');
      } catch {
        if (!cancelled) setOpen(true);
      }
    };
    void check();
    return () => {
      cancelled = true;
    };
  }, []);

  const save = async () => {
    const base = value.trim().replace(/\/$/, '');
    if (!base) return;
    setBusy(true);
    setError(null);
    try {
      const response = await fetch(`${base}/api/health`, { signal: AbortSignal.timeout(6000) });
      const body = (await response.json()) as { service?: string };
      if (!response.ok || body.service !== 'zudo-music') throw new Error('not a ZUDO server');
      setApiBase(base);
      window.location.reload();
    } catch {
      setError('Could not reach a ZUDO server at that address.');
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
          className="fixed inset-0 z-[95] grid place-items-center bg-ink-950/90 p-5 backdrop-blur-xl"
          role="dialog"
          aria-modal="true"
          aria-label="Connect to a ZUDO server"
        >
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="glass w-full max-w-md rounded-[1.6rem] p-6 shadow-glow-lg sm:p-7"
          >
            <div className="flex items-center gap-3">
              <BrandMark size={36} />
              <div>
                <p className="font-display text-sm font-semibold tracking-[0.26em] chrome-text">ZUDO</p>
                <p className="text-[0.55rem] uppercase tracking-[0.22em] text-silver-500">connect</p>
              </div>
              <button type="button" onClick={() => setOpen(false)} className="focus-ring ml-auto grid h-8 w-8 place-items-center rounded-full text-silver-500 hover:text-white" aria-label="Dismiss">
                <X size={16} />
              </button>
            </div>

            <h2 className="mt-5 font-display text-xl font-semibold text-white">Connect to your ZUDO server</h2>
            <p className="mt-1.5 text-[0.75rem] leading-relaxed text-silver-500">
              This device needs the address of a running ZUDO MUSIC server (for example the one you deployed, or
              <span className="text-silver-300"> http://192.168.1.20:4000</span> on your local network).
            </p>

            <label className="mt-5 flex items-center gap-2.5 rounded-2xl border border-white/[0.08] bg-ink-900/60 px-3.5 py-2.5 focus-within:border-violet-400/50">
              <Server size={15} className="text-silver-500" />
              <input
                value={value}
                onChange={(event) => setValue(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter') void save();
                }}
                placeholder="https://music.example.com"
                className="min-w-0 flex-1 bg-transparent text-sm text-silver-100 outline-none placeholder:text-silver-600"
                inputMode="url"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
              />
            </label>

            {error && <p className="mt-2 rounded-xl border border-rose-500/25 bg-rose-500/10 px-3 py-2 text-[0.7rem] text-rose-200">{error}</p>}

            <button
              type="button"
              onClick={() => void save()}
              disabled={busy || !value.trim()}
              className="focus-ring mt-4 w-full rounded-full bg-[linear-gradient(120deg,#c4b5fd,#8b5cf6_45%,#d946ef)] py-3 text-[0.7rem] font-semibold uppercase tracking-[0.18em] text-white shadow-glow disabled:opacity-50"
            >
              {busy ? 'Checking…' : 'Connect'}
            </button>

            <p className="mt-4 text-center text-[0.6rem] text-silver-600">
              ZUDO is self-hostable and open source. Your library is stored on the server you choose.
            </p>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
