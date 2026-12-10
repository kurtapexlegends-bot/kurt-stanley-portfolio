import { useEffect, useState } from 'react';
import { flushSync } from 'react-dom';

export type ColorSchemeOverride = 'light' | 'dark' | 'system' | null;
export type ResolvedColorScheme = 'light' | 'dark';
export type ColorSchemePreference = 'system' | 'light' | 'dark';

const STORAGE_KEY = 'color-scheme';
const DARK_MQ = '(prefers-color-scheme: dark)';
const REDUCED_MOTION_MQ = '(prefers-reduced-motion: reduce)';
const LIGHT_THEME_COLOR = '#FCFCFB';
const DARK_THEME_COLOR = '#09090B';
const DEFAULT_COLOR_SCHEME: ResolvedColorScheme = 'dark';
const THEME_TRANSITION_EASING = 'cubic-bezier(0.32, 0.72, 0, 1)';
const CROSSFADE_FALLBACK_MS = 260;

interface ThemeTransitionOrigin {
  x: number;
  y: number;
  iconEl: HTMLElement | null;
}

interface ActiveViewTransition {
  ready: Promise<void>;
  finished: Promise<void>;
  skipTransition?: () => void;
}

type DocumentWithViewTransition = Document & {
  startViewTransition?: (callback: () => void) => ActiveViewTransition;
};

let memoryOverride: ColorSchemeOverride = null;
let activeTransitionGen = 0;
let activeAnimation: Animation | null = null;
let activeTransition: ActiveViewTransition | null = null;
let activeIconEl: HTMLElement | null = null;
let crossfadeTimer = 0;
let cachedDarkMq: MediaQueryList | null = null;
let cachedReducedMq: MediaQueryList | null = null;
let cachedColorSchemeMeta: HTMLMetaElement | null = null;
let cachedThemeColorMeta: HTMLMetaElement | null = null;
let globalSyncAttached = false;
const listeners = new Set<() => void>();

function getDarkMediaQuery(): MediaQueryList | null {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return null;
  }
  if (!cachedDarkMq) {
    cachedDarkMq = window.matchMedia(DARK_MQ);
  }
  return cachedDarkMq;
}

function getReducedMotionMediaQuery(): MediaQueryList | null {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return null;
  }
  if (!cachedReducedMq) {
    cachedReducedMq = window.matchMedia(REDUCED_MOTION_MQ);
  }
  return cachedReducedMq;
}

function getColorSchemeMeta(): HTMLMetaElement | null {
  if (typeof document === 'undefined') return null;
  if (!cachedColorSchemeMeta || !cachedColorSchemeMeta.isConnected) {
    cachedColorSchemeMeta = document.querySelector<HTMLMetaElement>(
      'meta[name="color-scheme"]'
    );
  }
  return cachedColorSchemeMeta;
}

function getThemeColorMeta(): HTMLMetaElement | null {
  if (typeof document === 'undefined') return null;
  if (!cachedThemeColorMeta || !cachedThemeColorMeta.isConnected) {
    cachedThemeColorMeta = document.querySelector<HTMLMetaElement>(
      'meta[name="theme-color"]'
    );
  }
  return cachedThemeColorMeta;
}

function notifyListeners() {
  for (const listener of listeners) {
    listener();
  }
}

function normalizeOverride(value: string | null): ColorSchemeOverride {
  return value === 'light' || value === 'dark' || value === 'system' ? value : null;
}

function resolveScheme(
  override: ColorSchemeOverride,
  system: ResolvedColorScheme
): ResolvedColorScheme {
  if (override === 'light' || override === 'dark') return override;
  if (override === 'system') return system;
  return DEFAULT_COLOR_SCHEME;
}

function extractThemeIcon(buttonEl: HTMLElement): HTMLElement | null {
  return buttonEl.querySelector<HTMLElement>('[data-theme-icon="true"]');
}

function resolveTransitionOrigin(source?: unknown): ThemeTransitionOrigin {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return { x: 0, y: 0, iconEl: null };
  }

  if (source && typeof source === 'object') {
    const candidate = source as {
      clientX?: unknown;
      clientY?: unknown;
      currentTarget?: unknown;
    };

    if (candidate.currentTarget instanceof HTMLElement) {
      const rect = candidate.currentTarget.getBoundingClientRect();
      if (rect.width > 0 || rect.height > 0) {
        return {
          x: rect.left + rect.width / 2,
          y: rect.top + rect.height / 2,
          iconEl: extractThemeIcon(candidate.currentTarget),
        };
      }
    }

    if (
      typeof candidate.clientX === 'number' &&
      typeof candidate.clientY === 'number' &&
      (candidate.clientX > 0 || candidate.clientY > 0)
    ) {
      return { x: candidate.clientX, y: candidate.clientY, iconEl: null };
    }
  }

  const toggleBtn = document.querySelector<HTMLElement>('[data-theme-toggle="true"]');
  if (toggleBtn) {
    const rect = toggleBtn.getBoundingClientRect();
    if (rect.width > 0 || rect.height > 0) {
      return {
        x: rect.left + rect.width / 2,
        y: rect.top + rect.height / 2,
        iconEl: extractThemeIcon(toggleBtn),
      };
    }
  }

  return { x: Math.max(0, window.innerWidth - 48), y: 32, iconEl: null };
}

function clearActiveIconTransitionName() {
  if (activeIconEl) {
    activeIconEl.style.viewTransitionName = '';
    activeIconEl = null;
  }
}

function runCrossfadeFallback(applyDomUpdate: () => void): void {
  const root = document.documentElement;
  window.clearTimeout(crossfadeTimer);
  root.classList.add('theme-crossfade');
  applyDomUpdate();
  crossfadeTimer = window.setTimeout(() => {
    root.classList.remove('theme-crossfade');
  }, CROSSFADE_FALLBACK_MS + 40);
}

function runWithThemeTransition(applyDomUpdate: () => void, source?: unknown): void {
  if (typeof document === 'undefined' || typeof window === 'undefined') {
    applyDomUpdate();
    return;
  }

  const root = document.documentElement;
  const docWithVt = document as DocumentWithViewTransition;
  const reducedMotion = Boolean(getReducedMotionMediaQuery()?.matches);

  if (document.hidden || reducedMotion) {
    applyDomUpdate();
    return;
  }

  if (typeof docWithVt.startViewTransition !== 'function') {
    runCrossfadeFallback(applyDomUpdate);
    return;
  }

  if (activeAnimation) {
    activeAnimation.cancel();
    activeAnimation = null;
  }
  if (activeTransition) {
    try {
      activeTransition.skipTransition?.();
    } catch {
      // Ignore if already finished or skipped.
    }
    activeTransition = null;
  }
  clearActiveIconTransitionName();

  const gen = ++activeTransitionGen;
  const { x, y, iconEl } = resolveTransitionOrigin(source);
  const endRadius = Math.hypot(
    Math.max(x, window.innerWidth - x),
    Math.max(y, window.innerHeight - y)
  );
  const durationMs = Math.round(Math.min(580, Math.max(420, 360 + endRadius * 0.095)));

  let cleanedUp = false;
  let safetyTimer = 0;
  const cleanup = () => {
    if (cleanedUp) return;
    cleanedUp = true;
    window.clearTimeout(safetyTimer);
    if (gen === activeTransitionGen) {
      activeAnimation = null;
      activeTransition = null;
      clearActiveIconTransitionName();
      root.classList.remove('theme-transitioning');
    }
  };

  safetyTimer = window.setTimeout(cleanup, durationMs + 360);

  root.classList.remove('theme-crossfade');
  root.classList.add('theme-transitioning');

  if (iconEl && iconEl.isConnected) {
    iconEl.style.viewTransitionName = 'theme-toggle-icon';
    activeIconEl = iconEl;
  }

  let transition: ActiveViewTransition;
  try {
    transition = docWithVt.startViewTransition(() => {
      if (listeners.size > 0) {
        flushSync(() => {
          applyDomUpdate();
        });
      } else {
        applyDomUpdate();
      }
    });
    activeTransition = transition;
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
      const origin = `${x.toFixed(1)}px ${y.toFixed(1)}px`;
      activeAnimation = root.animate(
        [
          {
            clipPath: `circle(0px at ${origin})`,
            opacity: 0.94,
          },
          {
            clipPath: `circle(${(endRadius * 0.14).toFixed(1)}px at ${origin})`,
            opacity: 1,
            offset: 0.16,
          },
          {
            clipPath: `circle(${endRadius.toFixed(1)}px at ${origin})`,
            opacity: 1,
          },
        ],
        {
          duration: durationMs,
          easing: THEME_TRANSITION_EASING,
          pseudoElement: '::view-transition-new(root)',
          fill: 'both',
        }
      );
    })
    .catch(() => {});

  transition.finished.catch(() => {}).finally(cleanup);
}

export function getSystemColorScheme(): ResolvedColorScheme {
  const mq = getDarkMediaQuery();
  if (!mq) return DEFAULT_COLOR_SCHEME;
  return mq.matches ? 'dark' : 'light';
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
  return resolveScheme(getStoredColorScheme(), getSystemColorScheme());
}

export function syncColorSchemeDocument(): void {
  if (typeof document === 'undefined') return;
  const override = getStoredColorScheme();
  const resolved = resolveScheme(override, getSystemColorScheme());
  const root = document.documentElement;

  const isDark = resolved === 'dark';
  if (root.classList.contains('dark') !== isDark) {
    root.classList.toggle('dark', isDark);
  }
  if (root.classList.contains('light') === isDark) {
    root.classList.toggle('light', !isDark);
  }

  const nextColorScheme = override === 'system' ? 'dark light' : resolved;
  const colorSchemeMeta = getColorSchemeMeta();
  if (colorSchemeMeta && colorSchemeMeta.content !== nextColorScheme) {
    colorSchemeMeta.content = nextColorScheme;
  }

  const nextThemeColor = isDark ? DARK_THEME_COLOR : LIGHT_THEME_COLOR;
  const themeColorMeta = getThemeColorMeta();
  if (themeColorMeta && themeColorMeta.content !== nextThemeColor) {
    themeColorMeta.content = nextThemeColor;
  }
}

export function setColorSchemePreference(
  pref: ColorSchemePreference,
  source?: unknown
): void {
  const prevResolved = getResolvedColorScheme();
  const nextOverride: ColorSchemeOverride = pref;
  const nextResolved = resolveScheme(nextOverride, getSystemColorScheme());
  memoryOverride = nextOverride;

  if (typeof window !== 'undefined') {
    try {
      if (nextOverride === DEFAULT_COLOR_SCHEME) {
        window.localStorage.removeItem(STORAGE_KEY);
      } else {
        window.localStorage.setItem(STORAGE_KEY, nextOverride);
      }
    } catch {
      // In-memory override already updated; allow session toggling without storage.
    }
  }

  if (prevResolved === nextResolved) {
    syncColorSchemeDocument();
    notifyListeners();
    return;
  }

  runWithThemeTransition(() => {
    syncColorSchemeDocument();
    notifyListeners();
  }, source);
}

export function toggleColorScheme(source?: unknown): void {
  const current = getResolvedColorScheme();
  const target: ResolvedColorScheme = current === 'dark' ? 'light' : 'dark';
  setColorSchemePreference(target, source);
}

function attachGlobalColorSchemeListeners(): () => void {
  if (typeof window === 'undefined' || globalSyncAttached) {
    return () => {};
  }
  globalSyncAttached = true;
  syncColorSchemeDocument();

  const mq = getDarkMediaQuery();
  const onMediaChange = () => {
    syncColorSchemeDocument();
    notifyListeners();
  };

  const onStorage = (e: StorageEvent) => {
    if (e.key === null || e.key === STORAGE_KEY) {
      memoryOverride = e.key === STORAGE_KEY ? normalizeOverride(e.newValue) : null;
      syncColorSchemeDocument();
      notifyListeners();
    }
  };

  mq?.addEventListener('change', onMediaChange);
  window.addEventListener('storage', onStorage);

  return () => {
    globalSyncAttached = false;
    mq?.removeEventListener('change', onMediaChange);
    window.removeEventListener('storage', onStorage);
  };
}

/** Zero-state document/storage/OS listener hook for App root (triggers 0 React re-renders on theme toggle). */
export function useColorSchemeSync(): void {
  useEffect(() => attachGlobalColorSchemeListeners(), []);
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
    resolved: resolveScheme(override, system),
  };
}

export function useColorScheme() {
  const [snapshot, setSnapshot] = useState<ColorSchemeSnapshot>(readSnapshot);

  useEffect(() => {
    const detachGlobal = attachGlobalColorSchemeListeners();
    const syncState = () => {
      setSnapshot(readSnapshot());
    };
    listeners.add(syncState);

    return () => {
      listeners.delete(syncState);
      detachGlobal();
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
