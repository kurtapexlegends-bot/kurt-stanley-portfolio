import {
  useCallback,
  useEffect,
  useRef,
  type RefObject,
  type TouchEvent,
} from 'react';

interface UseSheetSwipeDismissOptions {
  dialogRef: RefObject<HTMLDialogElement | null>;
  enabled: boolean;
  onDismiss: () => void;
}

const DISMISS_DISTANCE_PX = 88;
const DISMISS_VELOCITY_PX_PER_MS = 0.5;

/**
 * Enables pull-down-to-dismiss on mobile bottom-sheet headers without breaking
 * nested interactive buttons or desktop side-drawer layout.
 */
export function useSheetSwipeDismiss({
  dialogRef,
  enabled,
  onDismiss,
}: UseSheetSwipeDismissOptions) {
  const dragRef = useRef<{
    startX: number;
    startY: number;
    lastY: number;
    startTime: number;
    active: boolean;
  } | null>(null);
  const resetTimerRef = useRef<number | undefined>(undefined);
  const transitionCleanupRef = useRef<(() => void) | null>(null);

  const clearInlineStyles = useCallback(() => {
    window.clearTimeout(resetTimerRef.current);
    resetTimerRef.current = undefined;
    transitionCleanupRef.current?.();
    transitionCleanupRef.current = null;
    const dialog = dialogRef.current;
    if (dialog) {
      dialog.style.transform = '';
      dialog.style.transition = '';
    }
  }, [dialogRef]);

  useEffect(() => {
    if (!enabled) {
      dragRef.current = null;
      clearInlineStyles();
    }
    return () => {
      dragRef.current = null;
      clearInlineStyles();
    };
  }, [enabled, clearInlineStyles]);

  const onTouchStart = useCallback(
    (e: TouchEvent<HTMLElement>) => {
      if (!enabled || e.touches.length !== 1) return;
      if (typeof window !== 'undefined' && window.innerWidth >= 640) return;

      const target = e.target as HTMLElement | null;
      if (target?.closest('button, a, input, select, textarea')) return;

      clearInlineStyles();
      const touch = e.touches[0];
      dragRef.current = {
        startX: touch.clientX,
        startY: touch.clientY,
        lastY: touch.clientY,
        startTime: Date.now(),
        active: false,
      };
    },
    [enabled, clearInlineStyles]
  );

  const onTouchMove = useCallback(
    (e: TouchEvent<HTMLElement>) => {
      const state = dragRef.current;
      const dialog = dialogRef.current;
      if (!state || !dialog || e.touches.length !== 1) return;

      const touch = e.touches[0];
      const dx = touch.clientX - state.startX;
      const dy = touch.clientY - state.startY;
      state.lastY = touch.clientY;

      if (!state.active) {
        if (Math.abs(dx) > 12 && Math.abs(dx) > dy) {
          dragRef.current = null;
          return;
        }
        if (dy <= 6) return;
        state.active = true;
      }

      const clampedDy = Math.max(0, dy);
      const reduced =
        typeof window !== 'undefined' &&
        window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      dialog.style.transition = 'none';
      if (!reduced) {
        dialog.style.transform = `translateY(${Math.round(clampedDy)}px)`;
      }
    },
    [dialogRef]
  );

  const finishDrag = useCallback(
    (cancelled: boolean) => {
      const state = dragRef.current;
      dragRef.current = null;
      if (!state || !state.active) return;

      const dialog = dialogRef.current;
      if (!dialog) return;

      const dy = Math.max(0, state.lastY - state.startY);
      const elapsed = Math.max(1, Date.now() - state.startTime);
      const velocity = dy / elapsed;

      if (
        !cancelled &&
        (dy > DISMISS_DISTANCE_PX ||
          (dy > 24 && velocity > DISMISS_VELOCITY_PX_PER_MS))
      ) {
        clearInlineStyles();
        onDismiss();
        return;
      }

      const reduced =
        typeof window !== 'undefined' &&
        window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      if (reduced) {
        clearInlineStyles();
        return;
      }

      dialog.style.transition = 'transform 200ms var(--ease-drawer)';
      dialog.style.transform = 'translateY(0)';
      const onEnd = (e: TransitionEvent) => {
        if (e.target !== dialog || e.propertyName !== 'transform') return;
        clearInlineStyles();
      };
      dialog.addEventListener('transitionend', onEnd);
      transitionCleanupRef.current = () => {
        dialog.removeEventListener('transitionend', onEnd);
      };
      resetTimerRef.current = window.setTimeout(() => {
        clearInlineStyles();
      }, 240);
    },
    [dialogRef, clearInlineStyles, onDismiss]
  );

  const onTouchEnd = useCallback(() => finishDrag(false), [finishDrag]);
  const onTouchCancel = useCallback(() => finishDrag(true), [finishDrag]);

  return {
    onTouchStart,
    onTouchMove,
    onTouchEnd,
    onTouchCancel,
  };
}
