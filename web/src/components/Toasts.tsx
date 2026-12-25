import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle2, Info, TriangleAlert } from 'lucide-react';
import { useUI } from '../store/ui';

export function Toasts() {
  const toasts = useUI((state) => state.toasts);
  const dismiss = useUI((state) => state.dismiss);

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-[calc(9.5rem+var(--safe-bottom))] z-[80] flex flex-col items-center gap-2 px-4 md:bottom-32">
      <AnimatePresence>
        {toasts.map((toast) => {
          const Icon = toast.tone === 'success' ? CheckCircle2 : toast.tone === 'error' ? TriangleAlert : Info;
          return (
            <motion.button
              key={toast.id}
              type="button"
              layout
              initial={{ opacity: 0, y: 16, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.97 }}
              transition={{ type: 'spring', stiffness: 320, damping: 26 }}
              onClick={() => dismiss(toast.id)}
              className="glass pointer-events-auto flex items-center gap-2.5 rounded-full px-4 py-2.5 shadow-dock"
            >
              <Icon size={15} className={toast.tone === 'error' ? 'text-rose-300' : toast.tone === 'success' ? 'text-violet-300' : 'text-silver-300'} />
              <span className="text-[0.72rem] text-silver-200">{toast.message}</span>
            </motion.button>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
