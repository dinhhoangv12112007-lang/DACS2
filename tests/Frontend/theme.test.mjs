import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { createThemeStore, THEME_KEY } from '../../resources/js/lib/theme.js';

function environment({ stored, dark = false, blocked = false } = {}) {
    const storage = new Map(stored === undefined ? [] : [[THEME_KEY, stored]]);
    const systemListeners = new Set();
    const storageListeners = new Set();
    const classes = new Set();
    const root = { style: {}, dataset: {}, classList: {
        toggle: (name, enabled) => enabled ? classes.add(name) : classes.delete(name),
        contains: (name) => classes.has(name),
    } };
    const media = { matches: dark, addEventListener: (_, listener) => systemListeners.add(listener), removeEventListener: (_, listener) => systemListeners.delete(listener) };
    const localStorage = {
        getItem: (key) => { if (blocked) throw new Error('Storage blocked'); return storage.get(key) ?? null; },
        setItem: (key, value) => { if (blocked) throw new Error('Storage blocked'); storage.set(key, value); },
    };
    const window = { localStorage, matchMedia: () => media, addEventListener: (_, listener) => storageListeners.add(listener), removeEventListener: (_, listener) => storageListeners.delete(listener) };
    return { window, root, localStorage, systemListeners, storageListeners,
        system: (value) => { media.matches = value; systemListeners.forEach((listener) => listener({ matches: value })); },
        external: (value) => { value === null ? storage.clear() : storage.set(THEME_KEY, value); storageListeners.forEach((listener) => listener({ key: value === null ? null : THEME_KEY })); },
    };
}

test('System is the default and follows OS changes without overwriting the preference', () => {
    const env = environment({ dark: true });
    const store = createThemeStore(env.window, env.root);
    const unsubscribe = store.subscribe(() => {});
    assert.deepEqual(store.getSnapshot(), { mode: 'system', resolved: 'dark' });
    assert.equal(env.root.classList.contains('dark'), true);
    env.system(false);
    assert.deepEqual(store.getSnapshot(), { mode: 'system', resolved: 'light' });
    assert.equal(env.localStorage.getItem(THEME_KEY), null);
    unsubscribe();
    assert.equal(env.systemListeners.size, 0);
    assert.equal(env.storageListeners.size, 0);
});

test('explicit light/dark choices persist across store recreation and ignore OS changes', () => {
    const env = environment({ dark: true });
    const store = createThemeStore(env.window, env.root);
    store.subscribe(() => {});
    store.setTheme('light');
    env.system(true);
    assert.equal(store.getSnapshot().resolved, 'light');
    assert.equal(env.root.style.colorScheme, 'light');
    store.setTheme('dark');
    env.system(false);
    assert.equal(store.getSnapshot().resolved, 'dark');
    assert.equal(env.localStorage.getItem(THEME_KEY), 'dark');
    assert.deepEqual(createThemeStore(env.window, env.root).getSnapshot(), { mode: 'dark', resolved: 'dark' });
    store.setTheme('system');
    assert.equal(store.getSnapshot().resolved, 'light');
    env.system(true);
    assert.equal(store.getSnapshot().resolved, 'dark');
});

test('storage events synchronize another tab, including clearing localStorage', () => {
    const env = environment();
    const store = createThemeStore(env.window, env.root);
    let updates = 0;
    store.subscribe(() => updates++);
    env.external('dark');
    assert.equal(store.getSnapshot().resolved, 'dark');
    env.external('light');
    assert.equal(store.getSnapshot().resolved, 'light');
    env.external(null);
    assert.equal(store.getSnapshot().mode, 'system');
    assert.equal(updates, 3);
});

test('invalid stored values and blocked storage fall back safely; toggling still works', () => {
    for (const settings of [{ stored: 'invalid', dark: true }, { blocked: true, dark: true }]) {
        const env = environment(settings);
        const store = createThemeStore(env.window, env.root);
        store.subscribe(() => {});
        assert.equal(store.getSnapshot().mode, 'system');
        store.setTheme('light');
        assert.equal(env.root.classList.contains('dark'), false);
        store.setTheme('invalid');
        assert.equal(store.getSnapshot().mode, 'light');
    }
});

test('inline bootstrap applies the correct theme before React for all preferences', () => {
    const blade = readFileSync(new URL('../../resources/views/app.blade.php', import.meta.url), 'utf8');
    const script = blade.match(/<script>([\s\S]*?)<\/script>/)[1];
    for (const settings of [{ dark: true }, { stored: 'light', dark: true }, { stored: 'dark' }, { stored: 'system', dark: true }, { stored: 'bad' }, { blocked: true, dark: true }]) {
        const env = environment(settings);
        vm.runInNewContext(script, { window: env.window, document: { documentElement: env.root }, localStorage: env.localStorage });
        const store = createThemeStore(env.window, env.root);
        assert.equal(env.root.classList.contains('dark'), store.getSnapshot().resolved === 'dark');
        assert.equal(env.root.dataset.theme, store.getSnapshot().mode);
    }
});

function luminance(hex) {
    const values = hex.replace('#', '').match(/../g).map((part) => parseInt(part, 16) / 255).map((value) => value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4);
    return values[0] * 0.2126 + values[1] * 0.7152 + values[2] * 0.0722;
}

test('normal text and semantic status/button token pairs meet AA in both themes', () => {
    const css = readFileSync(new URL('../../resources/css/app.css', import.meta.url), 'utf8');
    const tokens = (selector) => Object.fromEntries([...css.match(new RegExp(`${selector} \\{([\\s\\S]*?)\\n\\}`))[1].matchAll(/--([\w-]+):\s*(#[0-9a-f]{6})/g)].map((match) => [match[1], match[2]]));
    const light = tokens(':root');
    const dark = { ...light, ...tokens('\\.dark') };
    const pairs = [['foreground', 'card'], ['foreground', 'background'], ['muted-foreground', 'card'], ['on-primary', 'primary'], ['on-primary', 'primary-hover'], ['on-success', 'success-solid'], ['on-danger', 'danger-solid'], ['on-warning', 'warning-solid'], ['success-text', 'success-soft'], ['danger-text', 'danger-soft'], ['warning-text', 'warning-soft'], ['info-text', 'info-soft']];
    for (const [mode, theme] of [['light', light], ['dark', dark]]) {
        for (const [text, bg] of pairs) {
            const a = luminance(theme[text]);
            const b = luminance(theme[bg]);
            const ratio = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
            assert.ok(ratio >= 4.5, `${mode}: ${text}/${bg} = ${ratio.toFixed(2)}:1`);
        }
    }
});
