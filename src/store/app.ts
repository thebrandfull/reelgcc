import { create } from 'zustand';
import type { User } from '../lib/types';
import { getCurrentUser, clearSession } from '../lib/repo';

export type Lang = 'en' | 'ar';

interface AppState {
  user: User | null;
  lang: Lang;
  booted: boolean;
  setUser: (u: User | null) => void;
  refreshUser: () => Promise<void>;
  toggleLang: () => void;
  setLang: (l: Lang) => void;
  logout: () => void;
  boot: () => Promise<void>;
}

const LANG_KEY = 'reelgcc.lang';

function initialLang(): Lang {
  const saved = localStorage.getItem(LANG_KEY) as Lang | null;
  return saved === 'ar' || saved === 'en' ? saved : 'en';
}

export const useApp = create<AppState>((set, get) => ({
  user: null,
  lang: initialLang(),
  booted: false,
  setUser: (u) => set({ user: u }),
  refreshUser: async () => {
    const u = await getCurrentUser();
    set({ user: u });
  },
  toggleLang: () => {
    const next: Lang = get().lang === 'en' ? 'ar' : 'en';
    localStorage.setItem(LANG_KEY, next);
    set({ lang: next });
  },
  setLang: (l) => {
    localStorage.setItem(LANG_KEY, l);
    set({ lang: l });
  },
  logout: () => {
    clearSession();
    set({ user: null });
  },
  boot: async () => {
    const u = await getCurrentUser();
    set({ user: u, booted: true });
  },
}));
