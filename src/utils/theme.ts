import { useEffect, useState } from 'react';

export type ColorSchemeOverride = 'light' | 'dark' | null;
export type ResolvedColorScheme = 'light' | 'dark';
export type ColorSchemePreference = 'system' | 'light' | 'dark';

const STORAGE_KEY = 'color-scheme';
const DARK_MQ = '(prefers-color-scheme: dark)';
const LIGHT_THEME_COLOR = '#FCFCFB';
const DARK_THEME_COLOR = '#09090B';
const THEME_TRANSITION_DURATION_MS = 420;
const THEME_TRANSITION_EASING = 'cubic-bezier(0.22, 1, 0.36, 1)';

interface ThemeTransitionOrigin {
  x: number;
  y: number;
}

type DocumentWithViewTransition = Document & {
  startViewTransition?: (callback: () => void) => {
    ready: Promise<void>;
    finished: Promise<void>;
  };
};

let memoryOverride: ColorSchemeOverride = null;
let activeTransitionGen = 0;
let activeAnimation: Animation | null = null;
const listeners = new Set<() => void>();

function notifyListeners() {
  for (const listener of listeners) {
    listener();
  }
}

function normalizeOverride(value: string | null): ColorSchemeOverride {
  return value === 'light' || value === 'dark' ? value : null;
}

function resolveTransitionOrigin(source?: unknown): ThemeTransitionOrigin {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return { x: 0, y: 0 };
  }

  if (source && typeof source === 'object') {
    const candidate = source as {
      clientX?: unknown;
      clientY?: unknown;
      currentTarget?: unknown;
    };
    if (
      typeof candidate.clientX === 'number' &&
      typeof candidate.clientY === 'number' &&
      (candidate.clientX > 0 || candidate.clientY > 0)
    ) {
      return { x: candidate.clientX, y: candidate.clientY };
    }
    if (candidate.currentTarget instanceof HTMLElement) {
      const rect = candidate.currentTarget.getBoundingClientRect();
      if (rect.width > 0 || rect.height > 0) {
        return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
      }
    }
  }

  const toggleBtn = document.querySelector<HTMLElement>('[data-theme-toggle="true"]');
  if (toggleBtn) {
    const rect = toggleBtn.getBoundingClientRect();
    if (rect.width > 0 || rect.height > 0) {
      return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
    }
  }

  return { x: Math.max(0, window.innerWidth - 48), y: 32 };
}

function runWithThemeTransition(applyDomUpdate: () => void, source?: unknown): void {
  if (typeof document === 'undefined' || typeof window === 'undefined') {
    applyDomUpdate();
    return;
  }

  const root = document.documentElement;
  const docWithVt = document as DocumentWithViewTransition;
  const reducedMotion =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (
    typeof docWithVt.startViewTransition !== 'function' ||
    document.hidden ||
    reducedMotion
  ) {
    applyDomUpdate();
    return;
  }

  if (activeAnimation) {
    activeAnimation.cancel();
    activeAnimation = null;
  }

  const gen = ++activeTransitionGen;
  const { x, y } = resolveTransitionOrigin(source);
  const endRadius = Math.hypot(
    Math.max(x, window.innerWidth - x),
    Math.max(y, window.innerHeight - y)
  );

  let cleanedUp = false;
  let safetyTimer = 0;
  const cleanup = () => {
    if (cleanedUp) return;
    cleanedUp = true;
    window.clearTimeout(safetyTimer);
    if (gen === activeTransitionGen) {
      activeAnimation = null;
      root.classList.remove('theme-transitioning');
    }
  };

  safetyTimer = window.setTimeout(cleanup, THEME_TRANSITION_DURATION_MS + 400);

  root.classList.add('theme-transitioning');
  let transition: ReturnType<NonNullable<DocumentWithViewTransition['startViewTransition']>>;
  try {
    transition = docWithVt.startViewTransition(() => {
      applyDomUpdate();
    });
  } catch {
    applyDomUpdate();
    cleanup();
    return;
  }

  transition.ready
    .then(() => {
      if (gen !== activeTransitionGen || typeof root.animate !== 'function') {
        return;
      }
      activeAnimation = root.animate(
        {
          clipPath: [
            `circle(0px at ${x.toFixed(1)}px ${y.toFixed(1)}px)`,
            `circle(${endRadius.toFixed(1)}px at ${x.toFixed(1)}px ${y.toFixed(1)}px)`,
          ],
        },
        {
          duration: THEME_TRANSITION_DURATION_MS,
          easing: THEME_TRANSITION_EASING,
          pseudoElement: '::view-transition-new(root)',
        }
      );
    })
    .catch(() => {});

  transition.finished.catch(() => {}).finally(cleanup);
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
  const root = document.documentElement;

  root.classList.toggle('dark', resolved === 'dark');
  root.classList.toggle('light', resolved === 'light');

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

export function setColorSchemePreference(
  pref: ColorSchemePreference,
  source?: unknown
): void {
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

  runWithThemeTransition(() => {
    syncColorSchemeDocument();
    notifyListeners();
  }, source);
}

export function toggleColorScheme(source?: unknown): void {
  const current = getResolvedColorScheme();
  const target: ResolvedColorScheme = current === 'dark' ? 'light' : 'dark';
  const system = getSystemColorScheme();

  if (target !== system) {
    setColorSchemePreference(target, source);
  } else {
    setColorSchemePreference('system', source);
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
