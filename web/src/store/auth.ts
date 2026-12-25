import { create } from 'zustand';
import { apiGet, apiPatch, apiPost, ApiError, tokenStore } from '../lib/api';
import type { Stats, User } from '../lib/types';

interface AuthResponse {
  token: string;
  user: User;
}

interface AuthState {
  user: User | null;
  stats: Stats | null;
  status: 'idle' | 'loading' | 'ready' | 'error';
  bootstrap: () => Promise<void>;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string, displayName: string) => Promise<void>;
  updateName: (displayName: string) => Promise<void>;
  refresh: () => Promise<void>;
  signOut: () => Promise<void>;
}

export const useAuth = create<AuthState>((set, get) => ({
  user: null,
  stats: null,
  status: 'idle',

  bootstrap: async () => {
    if (get().status === 'loading') return;
    set({ status: 'loading' });
    try {
      if (tokenStore.get()) {
        try {
          const me = await apiGet<{ user: User; stats: Stats }>('/api/auth/me');
          set({ user: me.user, stats: me.stats, status: 'ready' });
          return;
        } catch (error) {
          if (!(error instanceof ApiError) || error.status !== 401) throw error;
          tokenStore.clear();
        }
      }
      const guest = await apiPost<AuthResponse>('/api/auth/guest');
      tokenStore.set(guest.token);
      set({ user: guest.user, status: 'ready' });
    } catch {
      set({ status: 'error', user: null });
    }
  },

  login: async (email, password) => {
    const res = await apiPost<AuthResponse>('/api/auth/login', { email, password });
    tokenStore.set(res.token);
    set({ user: res.user, status: 'ready' });
    await get().refresh();
  },

  register: async (email, password, displayName) => {
    const res = await apiPost<AuthResponse>('/api/auth/register', { email, password, displayName });
    tokenStore.set(res.token);
    set({ user: res.user, status: 'ready' });
    await get().refresh();
  },

  updateName: async (displayName) => {
    const res = await apiPatch<{ user: User }>('/api/auth/me', { displayName });
    set({ user: res.user });
  },

  refresh: async () => {
    try {
      const me = await apiGet<{ user: User; stats: Stats }>('/api/auth/me');
      set({ user: me.user, stats: me.stats });
    } catch {
      /* keep previous state */
    }
  },

  signOut: async () => {
    tokenStore.clear();
    set({ user: null, stats: null, status: 'idle' });
    const guest = await apiPost<AuthResponse>('/api/auth/guest');
    tokenStore.set(guest.token);
    set({ user: guest.user, status: 'ready' });
  },
}));
