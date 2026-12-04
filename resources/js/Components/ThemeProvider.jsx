import { createContext, useContext, useEffect, useState, useSyncExternalStore } from 'react';
import { createThemeStore, resolveTheme, THEME_MODES } from '@/lib/theme';
const ThemeContext = createContext(null);

export function ThemeProvider({ children, initialMode = 'system' }) {
    const [store] = useState(() => {
        if (typeof window !== 'undefined') return createThemeStore(window, document.documentElement);
        const mode = THEME_MODES.includes(initialMode) ? initialMode : 'system';
        const snapshot = { mode, resolved: resolveTheme(mode, false) };
        return { getSnapshot: () => snapshot, subscribe: () => () => {}, setTheme: () => {} };
    });
    const theme = useSyncExternalStore(store.subscribe, store.getSnapshot, store.getSnapshot);

    useEffect(() => {
        const frame = requestAnimationFrame(() => document.documentElement.classList.add('theme-ready'));
        return () => cancelAnimationFrame(frame);
    }, []);

    return <ThemeContext.Provider value={{ ...theme, setTheme: store.setTheme }}>{children}</ThemeContext.Provider>;
}

export const useTheme = () => useContext(ThemeContext);
