export const THEME_KEY = 'sp_theme';
export const THEME_MODES = ['light', 'dark', 'system'];

export function readTheme(targetWindow) {
    try {
        const stored = targetWindow.localStorage.getItem(THEME_KEY);
        return THEME_MODES.includes(stored) ? stored : 'system';
    } catch { return 'system'; }
}

export function resolveTheme(mode, systemDark) {
    return mode === 'system' ? (systemDark ? 'dark' : 'light') : mode;
}

// The store is independent of React so OS/storage changes share the same behavior.
export function createThemeStore(targetWindow, root) {
    const media = targetWindow.matchMedia('(prefers-color-scheme: dark)');
    const initialMode = readTheme(targetWindow);
    let snapshot = { mode: initialMode, resolved: resolveTheme(initialMode, media.matches) };
    const listeners = new Set();

    const update = (mode) => {
        const resolved = resolveTheme(mode, media.matches);
        root.classList.toggle('dark', resolved === 'dark');
        root.style.colorScheme = resolved;
        root.dataset.theme = mode;
        if (mode === snapshot.mode && resolved === snapshot.resolved) return;
        snapshot = { mode, resolved };
        listeners.forEach((listener) => listener());
    };
    const onSystemChange = () => { if (snapshot.mode === 'system') update('system'); };
    const onStorage = (event) => {
        if (event.key === THEME_KEY || event.key === null) update(readTheme(targetWindow));
    };
    return {
        getSnapshot: () => snapshot,
        setTheme: (mode) => {
            if (!THEME_MODES.includes(mode)) return;
            try { targetWindow.localStorage.setItem(THEME_KEY, mode); } catch { /* Storage can be disabled. */ }
            update(mode);
        },
        subscribe: (listener) => {
            listeners.add(listener);
            if (listeners.size === 1) {
                media.addEventListener('change', onSystemChange);
                targetWindow.addEventListener('storage', onStorage);
                update(readTheme(targetWindow));
            }
            return () => {
                listeners.delete(listener);
                if (!listeners.size) {
                    media.removeEventListener('change', onSystemChange);
                    targetWindow.removeEventListener('storage', onStorage);
                }
            };
        },
    };
}
