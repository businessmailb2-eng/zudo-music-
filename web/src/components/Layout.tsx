import { AnimatePresence, motion } from 'framer-motion';
import { Outlet, useLocation } from 'react-router-dom';
import { Aurora } from './Aurora';
import { AuthModal } from './AuthModal';
import { CommandPalette } from './CommandPalette';
import { FullPlayer } from './FullPlayer';
import { MobileTabs, NavRail, TopBar } from './Nav';
import { PlaylistPicker } from './PlaylistPicker';
import { PlayerDock } from './PlayerDock';
import { QueuePanel } from './QueuePanel';
import { Toasts } from './Toasts';

export function Layout() {
  const location = useLocation();

  return (
    <div className="relative min-h-[100dvh] text-silver-200">
      <div className="pointer-events-none fixed inset-0 -z-10">
        <Aurora />
      </div>
      <NavRail />
      <div className="flex min-h-[100dvh] flex-col lg:pl-[88px]">
        <TopBar />
        <main className="relative mx-auto w-full max-w-[1500px] flex-1 px-4 pb-[calc(10.75rem+var(--safe-bottom))] pt-4 sm:px-6 md:pb-32 lg:px-8">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={location.pathname}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.22, ease: 'easeOut' }}
            >
              <Outlet />
            </motion.div>
          </AnimatePresence>
        </main>
      </div>
      <MobileTabs />
      <PlayerDock />
      <FullPlayer />
      <QueuePanel />
      <AuthModal />
      <PlaylistPicker />
      <CommandPalette />
      <Toasts />
    </div>
  );
}
