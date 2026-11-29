import { useEffect, useState } from 'react';

export type ColorSchemeOverride = 'light' | 'dark' | null;
export type ResolvedColorScheme = 'light' | 'dark';
export type ColorSchemePreference = 'system' | 'light' | 'dark';

const STORAGE_KEY = 'color-scheme';
const DARK_MQ = '(prefers-color-scheme: dark)';
const LIGHT_THEME_COLOR = '#FCFCFB';
const DARK_THEME_COLOR = '#09090B';

let memoryOverride: ColorSchemeOverride = null;
const listeners = new Set<() => void>();

function notifyListeners() {
  for (const listener of listeners) {
    listener();
  }
}

function normalizeOverride(value: string | null): ColorSchemeOverride {
  return value === 'light' || value === 'dark' ? value : null;
}

export function getSystemColorScheme(): ResolvedColorScheme {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return 'light';
  }
  return window.matchMedia(DARK_MQ).matches ? 'dark' : 'light';
}

export function getStoredColorScheme(): ColorSchemeOverride {
  if (typeof window === 'undefined') return memoryOverride;
  try {
    const stored = normalizeOverride(window.localStorage.getItem(STORAGE_KEY));
    memoryOverride = stored;
    return stored;
  } catch {
    return memoryOverride;
  }
}

export function getResolvedColorScheme(): ResolvedColorScheme {
  return getStoredColorScheme() ?? getSystemColorScheme();
}

export function syncColorSchemeDocument(): void {
  if (typeof document === 'undefined') return;
  const override = getStoredColorScheme();
  const resolved = override ?? getSystemColorScheme();

  const colorSchemeMeta = document.querySelector('meta[name="color-scheme"]');
  if (colorSchemeMeta) {
    colorSchemeMeta.setAttribute('content', override ?? 'light dark');
  }

  const themeColorMeta = document.querySelector('meta[name="theme-color"]');
  if (themeColorMeta) {
    themeColorMeta.setAttribute(
      'content',
      resolved === 'dark' ? DARK_THEME_COLOR : LIGHT_THEME_COLOR
    );
  }
}

export function setColorSchemePreference(pref: ColorSchemePreference): void {
  const nextOverride: ColorSchemeOverride = pref === 'system' ? null : pref;
  memoryOverride = nextOverride;

  if (typeof window !== 'undefined') {
    try {
      if (nextOverride === null) {
        window.localStorage.removeItem(STORAGE_KEY);
      } else {
        window.localStorage.setItem(STORAGE_KEY, nextOverride);
      }
    } catch {
      // In-memory override already updated; allow session toggling without storage.
    }
  }

  syncColorSchemeDocument();
  notifyListeners();
}

export function toggleColorScheme(): void {
  const current = getResolvedColorScheme();
  const target: ResolvedColorScheme = current === 'dark' ? 'light' : 'dark';
  const system = getSystemColorScheme();

  if (target !== system) {
    setColorSchemePreference(target);
  } else {
    setColorSchemePreference('system');
  }
}

interface ColorSchemeSnapshot {
  override: ColorSchemeOverride;
  system: ResolvedColorScheme;
  resolved: ResolvedColorScheme;
}

function readSnapshot(): ColorSchemeSnapshot {
  const override = getStoredColorScheme();
  const system = getSystemColorScheme();
  return {
    override,
    system,
    resolved: override ?? system,
  };
}

export function useColorScheme() {
  const [snapshot, setSnapshot] = useState<ColorSchemeSnapshot>(readSnapshot);

  useEffect(() => {
    syncColorSchemeDocument();

    const syncState = () => {
      syncColorSchemeDocument();
      setSnapshot(readSnapshot());
    };

    listeners.add(syncState);

    const mq =
      typeof window !== 'undefined' && typeof window.matchMedia === 'function'
        ? window.matchMedia(DARK_MQ)
        : null;

    const onMediaChange = () => {
      // Never clear stored override here; only update theme-color and snapshot.
      syncColorSchemeDocument();
      setSnapshot(readSnapshot());
    };

    const onStorage = (e: StorageEvent) => {
      if (e.key === null || e.key === STORAGE_KEY) {
        memoryOverride = e.key === STORAGE_KEY ? normalizeOverride(e.newValue) : null;
        syncState();
      }
    };

    mq?.addEventListener('change', onMediaChange);
    window.addEventListener('storage', onStorage);

    return () => {
      listeners.delete(syncState);
      mq?.removeEventListener('change', onMediaChange);
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  return {
    override: snapshot.override,
    system: snapshot.system,
    resolved: snapshot.resolved,
    toggle: toggleColorScheme,
    setPreference: setColorSchemePreference,
  };
}
