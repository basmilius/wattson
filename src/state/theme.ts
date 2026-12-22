import { create } from 'zustand';

type Theme = 'light' | 'dark';

interface ThemeState {
    readonly theme: Theme;
    toggle(): void;
}

const STORAGE_KEY = 'energie-theme';
const media = window.matchMedia('(prefers-color-scheme: dark)');

function initialTheme(): Theme {
    const stored = localStorage.getItem(STORAGE_KEY);

    if (stored === 'light' || stored === 'dark') {
        return stored;
    }

    return media.matches ? 'dark' : 'light';
}

export const useTheme = create<ThemeState>((set, get) => ({
    theme: initialTheme(),
    toggle: () => {
        const theme = get().theme === 'dark' ? 'light' : 'dark';

        localStorage.setItem(STORAGE_KEY, theme);
        document.documentElement.dataset.theme = theme;
        set({ theme });
    }
}));

/** Runs before the first render, so a dark system never flashes the light page. */
export function startTheme(): void {
    document.documentElement.dataset.theme = useTheme.getState().theme;
}
