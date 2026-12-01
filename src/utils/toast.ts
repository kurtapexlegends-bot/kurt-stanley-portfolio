export type ToastVariant = 'success' | 'error' | 'info';

export interface ToastItem {
  id: string;
  variant: ToastVariant;
  title: string;
  description?: string;
  durationMs: number;
  exiting?: boolean;
}

export interface ToastOptions {
  id?: string;
  description?: string;
  durationMs?: number;
}

const MAX_TOASTS = 3;
const DEFAULT_DURATION_MS = 3200;
const ERROR_DURATION_MS = 5000;
const EXIT_ANIMATION_MS = 180;

interface TimerState {
  timeoutId: number;
  startedAt: number;
  remainingMs: number;
}

let toasts: ToastItem[] = [];
let seq = 0;
const listeners = new Set<() => void>();
const timers = new Map<string, TimerState>();
const exitTimers = new Map<string, number>();

function emit() {
  for (const listener of listeners) listener();
}

function clearTimers(id: string) {
  const timer = timers.get(id);
  if (timer) {
    window.clearTimeout(timer.timeoutId);
    timers.delete(id);
  }
  const exitId = exitTimers.get(id);
  if (exitId !== undefined) {
    window.clearTimeout(exitId);
    exitTimers.delete(id);
  }
}

function scheduleDismiss(id: string, durationMs: number) {
  if (typeof window === 'undefined' || durationMs <= 0) return;
  const existing = timers.get(id);
  if (existing) window.clearTimeout(existing.timeoutId);

  const timeoutId = window.setTimeout(() => {
    timers.delete(id);
    dismissToast(id);
  }, durationMs);

  timers.set(id, { timeoutId, startedAt: Date.now(), remainingMs: durationMs });
}

export function dismissToast(id: string) {
  const target = toasts.find((t) => t.id === id);
  if (!target || target.exiting) return;

  const timer = timers.get(id);
  if (timer) {
    window.clearTimeout(timer.timeoutId);
    timers.delete(id);
  }

  toasts = toasts.map((t) => (t.id === id ? { ...t, exiting: true } : t));
  emit();

  if (typeof window === 'undefined') {
    toasts = toasts.filter((t) => t.id !== id);
    emit();
    return;
  }

  const exitId = window.setTimeout(() => {
    exitTimers.delete(id);
    toasts = toasts.filter((t) => t.id !== id);
    emit();
  }, EXIT_ANIMATION_MS);
  exitTimers.set(id, exitId);
}

export function pauseToast(id: string) {
  const timer = timers.get(id);
  if (!timer) return;
  window.clearTimeout(timer.timeoutId);
  const elapsed = Date.now() - timer.startedAt;
  timers.set(id, {
    timeoutId: 0,
    startedAt: timer.startedAt,
    remainingMs: Math.max(400, timer.remainingMs - elapsed),
  });
}

export function resumeToast(id: string) {
  const timer = timers.get(id);
  if (!timer || timer.timeoutId !== 0) return;
  scheduleDismiss(id, timer.remainingMs);
}

function pushToast(variant: ToastVariant, title: string, options?: ToastOptions): string {
  const id = options?.id ?? `toast-${++seq}`;
  const durationMs =
    options?.durationMs ?? (variant === 'error' ? ERROR_DURATION_MS : DEFAULT_DURATION_MS);

  clearTimers(id);
  const nextItem: ToastItem = {
    id,
    variant,
    title,
    description: options?.description,
    durationMs,
    exiting: false,
  };

  const withoutDup = toasts.filter((t) => t.id !== id);
  const nextList = [...withoutDup, nextItem];
  if (nextList.length > MAX_TOASTS) {
    const overflow = nextList.slice(0, nextList.length - MAX_TOASTS);
    for (const dropped of overflow) clearTimers(dropped.id);
    toasts = nextList.slice(-MAX_TOASTS);
  } else {
    toasts = nextList;
  }

  emit();
  scheduleDismiss(id, durationMs);
  return id;
}

export const toast = {
  success: (title: string, options?: ToastOptions) => pushToast('success', title, options),
  error: (title: string, options?: ToastOptions) => pushToast('error', title, options),
  info: (title: string, options?: ToastOptions) => pushToast('info', title, options),
  dismiss: dismissToast,
};

export function subscribeToasts(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getToastsSnapshot(): ToastItem[] {
  return toasts;
}
