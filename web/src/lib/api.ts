const TOKEN_KEY = 'zudo.token';
const API_BASE_KEY = 'zudo.apiBase';
const ENV_BASE = String(import.meta.env.VITE_ZUDO_API_BASE ?? '').replace(/\/$/, '');

export function getApiBase(): string {
  try {
    return (localStorage.getItem(API_BASE_KEY) ?? ENV_BASE).replace(/\/$/, '');
  } catch {
    return ENV_BASE;
  }
}

export function setApiBase(base: string | null): void {
  try {
    if (!base || !base.trim()) localStorage.removeItem(API_BASE_KEY);
    else localStorage.setItem(API_BASE_KEY, base.trim().replace(/\/$/, ''));
  } catch {
    /* storage unavailable */
  }
}

/** Absolute URL for API/stream paths so the Android build can talk to a remote ZUDO server. */
export function apiUrl(path: string): string {
  if (/^https?:\/\//i.test(path)) return path;
  return `${getApiBase()}${path}`;
}

export const tokenStore = {
  get: () => {
    try {
      return localStorage.getItem(TOKEN_KEY);
    } catch {
      return null;
    }
  },
  set: (token: string) => {
    try {
      localStorage.setItem(TOKEN_KEY, token);
    } catch {
      /* storage unavailable */
    }
  },
  clear: () => {
    try {
      localStorage.removeItem(TOKEN_KEY);
    } catch {
      /* storage unavailable */
    }
  },
};

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

export async function api<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = tokenStore.get();
  const headers = new Headers(init.headers);
  if (init.body && !headers.has('Content-Type')) headers.set('Content-Type', 'application/json');
  if (token) headers.set('Authorization', `Bearer ${token}`);

  const response = await fetch(apiUrl(path), { ...init, headers });
  const text = await response.text();
  const data = text ? (JSON.parse(text) as unknown) : null;

  if (!response.ok) {
    const message = (data as { error?: string } | null)?.error ?? `Request failed (${response.status})`;
    throw new ApiError(message, response.status);
  }
  return data as T;
}

export const apiGet = <T>(path: string) => api<T>(path);
export const apiPost = <T>(path: string, body?: unknown) =>
  api<T>(path, { method: 'POST', body: body ? JSON.stringify(body) : undefined });
export const apiPatch = <T>(path: string, body: unknown) => api<T>(path, { method: 'PATCH', body: JSON.stringify(body) });
export const apiDelete = <T>(path: string) => api<T>(path, { method: 'DELETE' });
