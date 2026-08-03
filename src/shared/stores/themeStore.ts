import { create } from 'zustand';

type Theme = 'light' | 'dark';
const STORAGE_KEY = 'pharmacore_theme';

const applyThemeClass = (theme: Theme) => {
  document.documentElement.classList.toggle('dark', theme === 'dark');
};

const readInitialTheme = (): Theme => {
  try {
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) || '"light"');
    return stored === 'dark' ? 'dark' : 'light';
  } catch {
    return 'light';
  }
};

interface ThemeState {
  theme: Theme;
  toggleTheme: () => void;
  setTheme: (theme: Theme) => void;
}

export const useThemeStore = create<ThemeState>((set, get) => ({
  theme: readInitialTheme(),
  toggleTheme: () => {
    const next: Theme = get().theme === 'dark' ? 'light' : 'dark';
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    applyThemeClass(next);
    set({ theme: next });
  },
  setTheme: (theme) => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(theme));
    applyThemeClass(theme);
    set({ theme });
  },
}));
