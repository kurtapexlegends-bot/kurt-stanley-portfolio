import { useEffect, useRef, useSyncExternalStore } from 'react';
import { AlertCircle, Check, Info, X } from 'lucide-react';
import {
  dismissToast,
  getToastsSnapshot,
  pauseToast,
  resumeToast,
  subscribeToasts,
  type ToastItem,
} from '../utils/toast';

function ToastIcon({ variant }: { variant: ToastItem['variant'] }) {
  if (variant === 'success') {
    return (
      <span
        aria-hidden="true"
        className="mt-0.5 inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-sm bg-zinc-950 text-white dark:bg-zinc-100 dark:text-zinc-950"
      >
        <Check className="h-2.5 w-2.5 stroke-[2.5]" />
      </span>
    );
  }
  if (variant === 'error') {
    return (
      <AlertCircle
        aria-hidden="true"
        className="mt-0.5 h-4 w-4 shrink-0 text-red-600 dark:text-red-400"
      />
    );
  }
  return (
    <Info
      aria-hidden="true"
      className="mt-0.5 h-4 w-4 shrink-0 text-zinc-500 dark:text-zinc-400"
    />
  );
}

/** Monochrome top-layer toast stack that stays visible above native <dialog> modals without blocking the bottom-right chat launcher. */
export function ToastViewport() {
  const items = useSyncExternalStore(
    subscribeToasts,
    getToastsSnapshot,
    getToastsSnapshot
  );
  const popoverRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = popoverRef.current as (HTMLDivElement & {
      showPopover?: () => void;
      hidePopover?: () => void;
    }) | null;
    if (!el || typeof el.showPopover !== 'function') return;

    if (items.length > 0) {
      try {
        if (!el.matches(':popover-open')) {
          el.showPopover();
        }
      } catch {
        // Ignore if popover API is unsupported or element is detached.
      }
    } else {
      try {
        if (el.matches(':popover-open')) {
          el.hidePopover?.();
        }
      } catch {
        // Ignore if already closed.
      }
    }
  }, [items.length]);

  return (
    <div
      ref={popoverRef}
      popover="manual"
      aria-label="Notifications"
      className="toast-viewport pointer-events-none fixed inset-x-4 top-[max(4.25rem,calc(env(safe-area-inset-top)+3.75rem))] z-[60] m-0 flex flex-col items-center gap-2 border-0 bg-transparent p-0 sm:inset-x-auto sm:top-auto sm:bottom-5 sm:left-1/2 sm:-translate-x-1/2"
    >
      {items.map((item) => {
        const isError = item.variant === 'error';
        return (
          <div
            key={item.id}
            role={isError ? 'alert' : 'status'}
            aria-live={isError ? 'assertive' : 'polite'}
            aria-atomic="true"
            onPointerEnter={() => pauseToast(item.id)}
            onPointerLeave={() => resumeToast(item.id)}
            onFocus={() => pauseToast(item.id)}
            onBlur={(e) => {
              if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
                resumeToast(item.id);
              }
            }}
            className={`pointer-events-auto flex w-full max-w-[360px] items-start gap-2.5 rounded-lg bg-white px-3.5 py-2.5 text-zinc-950 shadow-[0_12px_32px_-8px_rgba(9,9,11,0.18)] ring-1 ring-zinc-950/[0.08] dark:bg-[#111113] dark:text-zinc-50 dark:shadow-[0_16px_40px_-8px_rgba(0,0,0,0.68)] dark:ring-white/[0.12] sm:w-auto sm:min-w-[260px] ${
              item.exiting ? 'toast-exit' : 'toast-enter'
            }`}
          >
            <ToastIcon variant={item.variant} />
            <div className="min-w-0 flex-1 pr-1">
              <p className="text-xs font-medium leading-snug tracking-[-0.01em] text-zinc-950 dark:text-zinc-50">
                {item.title}
              </p>
              {item.description && (
                <p className="mt-0.5 truncate font-mono text-[11px] leading-snug text-zinc-500 dark:text-zinc-400">
                  {item.description}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={() => dismissToast(item.id)}
              aria-label="Dismiss notification"
              className="-mr-1 -mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-zinc-400 transition-colors hover:bg-zinc-950/[0.05] hover:text-zinc-900 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-zinc-950 dark:text-zinc-500 dark:hover:bg-white/[0.08] dark:hover:text-zinc-100 dark:focus-visible:outline-zinc-100"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
