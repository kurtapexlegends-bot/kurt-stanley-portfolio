import { useEffect, useState } from 'react';

export type ColorSchemeOverride = 'light' | 'dark' | null;
export type ResolvedColorScheme = 'light' | 'dark';
export type ColorSchemePreference = 'system' | 'light' | 'dark';

const STORAGE_KEY = 'color-scheme';
const DARK_MQ = '(prefers-color-scheme: dark)';
const LIGHT_THEME_COLOR = '#FCFCFB';
const DARK_THEME_COLOR = '#09090B';

export interface ThemeTransitionOrigin {
  clientX?: number;
  clientY?: number;
  currentTarget?: EventTarget | null;
}

interface ViewTransitionLike {
  ready: Promise<void>;
  finished: Promise<void>;
}

type StartViewTransitionDoc = Document & {
  startViewTransition?: (update: () => void) => ViewTransitionLike;
};

let memoryOverride: ColorSchemeOverride = null;
let themeTransitionSeq = 0;
let themeTransitionCleanupTimer: number | undefined;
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

export function toggleColorScheme(origin?: ThemeTransitionOrigin): void {
  const applyToggle = () => {
    const current = getResolvedColorScheme();
    const target: ResolvedColorScheme = current === 'dark' ? 'light' : 'dark';
    const system = getSystemColorScheme();

    if (target !== system) {
      setColorSchemePreference(target);
    } else {
      setColorSchemePreference('system');
    }
  };

  if (typeof document === 'undefined' || typeof window === 'undefined') {
    applyToggle();
    return;
  }

  const doc = document as StartViewTransitionDoc;
  const reducedMotion =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const hasOpenModal = Boolean(document.querySelector('dialog[open]'));

  if (
    typeof doc.startViewTransition !== 'function' ||
    reducedMotion ||
    hasOpenModal
  ) {
    applyToggle();
    return;
  }

  let x = window.innerWidth / 2;
  let y = window.innerHeight / 2;

  if (
    typeof origin?.clientX === 'number' &&
    typeof origin?.clientY === 'number' &&
    (origin.clientX > 0 || origin.clientY > 0)
  ) {
    x = origin.clientX;
    y = origin.clientY;
  } else if (origin?.currentTarget instanceof HTMLElement) {
    const rect = origin.currentTarget.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) {
      x = rect.left + rect.width / 2;
      y = rect.top + rect.height / 2;
    }
  }

  const endRadius = Math.hypot(
    Math.max(x, window.innerWidth - x),
    Math.max(y, window.innerHeight - y)
  );

  const seq = ++themeTransitionSeq;
  window.clearTimeout(themeTransitionCleanupTimer);
  document.documentElement.dataset.themeTransition = 'true';

  const clearAttr = () => {
    if (themeTransitionSeq === seq) {
      window.clearTimeout(themeTransitionCleanupTimer);
      themeTransitionCleanupTimer = undefined;
      delete document.documentElement.dataset.themeTransition;
    }
  };

  themeTransitionCleanupTimer = window.setTimeout(clearAttr, 800);

  const transition = doc.startViewTransition(() => {
    applyToggle();
  });

  transition.ready
    .then(() => {
      if (themeTransitionSeq !== seq) return;
      document.documentElement.animate(
        {
          clipPath: [
            `circle(0px at ${x}px ${y}px)`,
            `circle(${endRadius}px at ${x}px ${y}px)`,
          ],
        },
        {
          duration: 480,
          easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
          pseudoElement: '::view-transition-new(root)',
        }
      );
    })
    .catch(() => {
      // Interrupted or unsupported pseudo-element animation fails gracefully.
    });

  transition.finished.finally(clearAttr).catch(() => {
    // Already handled cleanly above.
  });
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
