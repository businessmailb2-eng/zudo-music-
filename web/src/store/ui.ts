import { create } from 'zustand';
import type { Track } from '../lib/types';

export interface Toast {
  id: number;
  message: string;
  tone: 'default' | 'success' | 'error';
}

interface UIState {
  toasts: Toast[];
  authOpen: boolean;
  authMode: 'login' | 'register';
  paletteOpen: boolean;
  queueOpen: boolean;
  pickerTrack: Track | null;
  toast: (message: string, tone?: Toast['tone']) => void;
  dismiss: (id: number) => void;
  openAuth: (mode?: 'login' | 'register') => void;
  closeAuth: () => void;
  setPalette: (open: boolean) => void;
  setQueueOpen: (open: boolean) => void;
  openPicker: (track: Track) => void;
  closePicker: () => void;
}

let toastId = 0;

export const useUI = create<UIState>((set) => ({
  toasts: [],
  authOpen: false,
  authMode: 'login',
  paletteOpen: false,
  queueOpen: false,
  pickerTrack: null,
  toast: (message, tone = 'default') => {
    const id = ++toastId;
    set((state) => ({ toasts: [...state.toasts.slice(-2), { id, message, tone }] }));
    setTimeout(() => set((state) => ({ toasts: state.toasts.filter((t) => t.id !== id) })), 3200);
  },
  dismiss: (id) => set((state) => ({ toasts: state.toasts.filter((t) => t.id !== id) })),
  openAuth: (mode = 'login') => set({ authOpen: true, authMode: mode }),
  closeAuth: () => set({ authOpen: false }),
  setPalette: (paletteOpen) => set({ paletteOpen }),
  setQueueOpen: (queueOpen) => set({ queueOpen }),
  openPicker: (pickerTrack) => set({ pickerTrack }),
  closePicker: () => set({ pickerTrack: null }),
}));
