import clsx from 'clsx';
import { AnimatePresence, motion } from 'framer-motion';
import { Flame, Heart, Home, Library, LogOut, Search, Sparkles, User } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { useAuth } from '../store/auth';
import { useLibrary } from '../store/library';
import { useUI } from '../store/ui';
import { BrandLockup, BrandMark } from './Brand';

const NAV_ITEMS = [
  { to: '/', label: 'Home', icon: Home },
  { to: '/search', label: 'Search', icon: Search },
  { to: '/india', label: 'India', icon: Flame },
  { to: '/library', label: 'Library', icon: Library },
  { to: '/liked', label: 'Liked', icon: Heart },
  { to: '/mixes', label: 'Mixes', icon: Sparkles },
];

export function NavRail() {
  const user = useAuth((state) => state.user);
  const openAuth = useUI((state) => state.openAuth);
  const location = useLocation();

  return (
    <aside className="fixed inset-y-0 left-0 z-30 hidden w-[88px] flex-col items-center border-r border-white/[0.05] bg-ink-950/50 py-6 backdrop-blur-xl lg:flex">
      <Link to="/" aria-label="ZUDO home" className="group relative mb-8 grid place-items-center">
        <span className="absolute h-12 w-12 rounded-full bg-violet-500/25 blur-xl transition-opacity group-hover:opacity-150" />
        <BrandMark size={34} className="relative transition-transform duration-500 group-hover:rotate-[8deg]" />
      </Link>

      <nav className="flex flex-1 flex-col items-center gap-2">
        {NAV_ITEMS.map(({ to, label, icon: Icon }) => {
          const active = to === '/' ? location.pathname === '/' : location.pathname.startsWith(to);
          return (
            <NavLink key={to} to={to} className="focus-ring group relative grid h-12 w-12 place-items-center rounded-2xl" aria-label={label}>
              {active && (
                <motion.span
                  layoutId="rail-active"
                  className="absolute inset-0 rounded-2xl border border-white/10 bg-[linear-gradient(150deg,rgba(139,92,246,0.35),rgba(217,70,239,0.12))] shadow-[0_0_28px_-8px_rgba(139,92,246,0.9)]"
                  transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                />
              )}
              <Icon
                size={20}
                strokeWidth={active ? 2.2 : 1.7}
                className={clsx('relative transition-colors duration-300', active ? 'text-silver-100' : 'text-silver-500 group-hover:text-silver-200')}
              />
              <span className="pointer-events-none absolute left-[calc(100%+12px)] z-50 whitespace-nowrap rounded-lg border border-white/10 bg-ink-900/95 px-2.5 py-1 text-[0.6rem] uppercase tracking-[0.18em] text-silver-300 opacity-0 shadow-xl backdrop-blur transition-all duration-200 group-hover:translate-x-1 group-hover:opacity-100">
                {label}
              </span>
            </NavLink>
          );
        })}
      </nav>

      <button
        type="button"
        onClick={() => (user ? undefined : openAuth('login'))}
        className="focus-ring group relative mt-4 grid h-11 w-11 place-items-center rounded-full"
        aria-label={user ? user.displayName : 'Sign in'}
        title={user?.displayName ?? 'Sign in'}
      >
        <span className="ring-chrome h-full w-full rounded-full opacity-80 transition-opacity group-hover:opacity-100">
          <span className="grid h-full w-full place-items-center rounded-full bg-ink-900 p-[2px]">
            <span className="grid h-full w-full place-items-center rounded-full bg-[linear-gradient(150deg,#2a2340,#151121)] text-[0.62rem] font-semibold uppercase tracking-wider text-violet-200">
              {user?.displayName?.slice(0, 2) ?? <User size={15} />}
            </span>
          </span>
        </span>
      </button>
    </aside>
  );
}

export function TopBar() {
  const user = useAuth((state) => state.user);
  const status = useAuth((state) => state.status);
  const signOut = useAuth((state) => state.signOut);
  const openAuth = useUI((state) => state.openAuth);
  const setPalette = useUI((state) => state.setPalette);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const close = (event: MouseEvent) => {
      if (!menuRef.current?.contains(event.target as Node)) setMenuOpen(false);
    };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, [menuOpen]);

  return (
    <header className="sticky top-0 z-20 border-b border-white/[0.04] bg-ink-950/45 backdrop-blur-xl">
      <div className="mx-auto flex w-full max-w-[1500px] items-center gap-3 px-4 py-3 sm:px-6 lg:px-8">
        <Link to="/" className="lg:hidden" aria-label="ZUDO home">
          <BrandLockup />
        </Link>

        <button
          type="button"
          onClick={() => setPalette(true)}
          className="focus-ring group hidden h-10 w-full max-w-[26rem] items-center gap-2.5 rounded-full border border-white/[0.07] bg-white/[0.035] px-4 text-left text-silver-500 transition-all duration-300 hover:border-violet-400/30 hover:bg-white/[0.06] hover:text-silver-300 md:flex"
          aria-label="Search ZUDO"
        >
          <Search size={16} className="shrink-0 transition-colors group-hover:text-violet-300" />
          <span className="flex-1 truncate text-[0.78rem]">Search tracks, artists, moods…</span>
          <kbd className="hidden shrink-0 rounded-md border border-white/10 bg-white/[0.04] px-1.5 py-0.5 text-[0.58rem] text-silver-500 sm:block">⌘K</kbd>
        </button>

        <div className="ml-auto flex items-center gap-2">
          <Link
            to="/search"
            className="focus-ring grid h-10 w-10 place-items-center rounded-full text-silver-400 hover:text-white lg:hidden"
            aria-label="Search"
          >
            <Search size={18} />
          </Link>

          {status === 'loading' ? (
            <div className="shimmer-bg h-9 w-24 rounded-full" />
          ) : user && !user.isGuest ? (
            <div className="relative" ref={menuRef}>
              <button
                type="button"
                onClick={() => setMenuOpen((open) => !open)}
                className="focus-ring flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] py-1 pl-1 pr-3 transition-colors hover:border-violet-400/30"
              >
                <span className="grid h-7 w-7 place-items-center rounded-full bg-[linear-gradient(150deg,#3b2f5e,#1a1428)] text-[0.58rem] font-semibold uppercase text-violet-200">
                  {user.displayName.slice(0, 2)}
                </span>
                <span className="hidden max-w-[7rem] truncate text-[0.72rem] text-silver-300 sm:block">{user.displayName}</span>
              </button>
              <AnimatePresence>
                {menuOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: -6, scale: 0.97 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -4, scale: 0.98 }}
                    transition={{ duration: 0.16 }}
                    className="glass absolute right-0 mt-2 w-56 overflow-hidden rounded-2xl p-1.5 shadow-dock"
                  >
                    <div className="px-3 py-2.5">
                      <p className="truncate text-xs font-medium text-silver-100">{user.displayName}</p>
                      <p className="truncate text-[0.65rem] text-silver-500">{user.email}</p>
                    </div>
                    <Link
                      to="/profile"
                      onClick={() => setMenuOpen(false)}
                      className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs text-silver-300 hover:bg-white/[0.06] hover:text-white"
                    >
                      <User size={14} /> Your profile
                    </Link>
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        void signOut();
                      }}
                      className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs text-rose-300/90 hover:bg-rose-500/10"
                    >
                      <LogOut size={14} /> Sign out
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => openAuth('login')}
              className="focus-ring rounded-full border border-white/15 bg-white/[0.04] px-4 py-2 text-[0.68rem] font-semibold uppercase tracking-[0.14em] text-silver-200 transition-all hover:border-violet-400/40 hover:text-white"
            >
              Sign in
            </button>
          )}
        </div>
      </div>
    </header>
  );
}

export function MobileTabs() {
  const location = useLocation();
  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-white/[0.06] bg-ink-950/85 pb-[var(--safe-bottom)] backdrop-blur-2xl md:hidden">
      <div className="flex items-stretch justify-around px-2 py-1.5">
        {NAV_ITEMS.filter((item) => item.to !== '/mixes').map(({ to, label, icon: Icon }) => {
          const active = to === '/' ? location.pathname === '/' : location.pathname.startsWith(to);
          return (
            <NavLink
              key={to}
              to={to}
              className={clsx('focus-ring flex flex-1 flex-col items-center gap-1 rounded-xl py-1.5 transition-colors', active ? 'text-silver-100' : 'text-silver-500')}
            >
              <span className="relative">
                {active && <span className="absolute -inset-2 rounded-full bg-violet-500/20 blur-md" />}
                <Icon size={20} strokeWidth={active ? 2.2 : 1.7} className="relative" />
              </span>
              <span className="text-[0.55rem] uppercase tracking-[0.12em]">{label}</span>
            </NavLink>
          );
        })}
      </div>
    </nav>
  );
}

export function SessionBootstrap() {
  const bootstrap = useAuth((state) => state.bootstrap);
  const user = useAuth((state) => state.user);
  const loadLibrary = useLibrary((state) => state.load);
  const userId = user?.id;

  useEffect(() => {
    void bootstrap();
  }, [bootstrap]);

  useEffect(() => {
    if (userId) void loadLibrary();
  }, [userId, loadLibrary]);

  return null;
}

