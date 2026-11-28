import { useEffect, useRef, type RefObject } from 'react';

interface UseDrawerSwipeDismissOptions {
  dialogRef: RefObject<HTMLDialogElement | null>;
  scrollRef: RefObject<HTMLDivElement | null>;
  enabled: boolean;
  onDismiss: () => void;
}

const DISMISS_DISTANCE_PX = 96;
const DISMISS_VELOCITY_THRESHOLD = 0.45;
const MIN_FLICK_DISTANCE_PX = 24;
const MOBILE_BREAKPOINT_PX = 640;

/** Enables single-touch swipe-to-dismiss with boundary damping on the mobile bottom-sheet drawer. */
export function useDrawerSwipeDismiss({
  dialogRef,
  scrollRef,
  enabled,
  onDismiss,
}: UseDrawerSwipeDismissOptions) {
  const onDismissRef = useRef(onDismiss);
  useEffect(() => {
    onDismissRef.current = onDismiss;
  }, [onDismiss]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || !enabled) {
      if (dialog) {
        dialog.style.transform = '';
        dialog.style.transition = '';
      }
      return;
    }

    if (
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }

    let activePointerId: number | null = null;
    let startX = 0;
    let startY = 0;
    let startTime = 0;
    let isDragging = false;
    let startedOnHandle = false;
    let lastDy = 0;
    let snapTimer: number | undefined;

    const clearInlineTransform = () => {
      window.clearTimeout(snapTimer);
      snapTimer = undefined;
      dialog.style.transform = '';
      dialog.style.transition = '';
    };

    const resetDragState = () => {
      activePointerId = null;
      isDragging = false;
      startedOnHandle = false;
      lastDy = 0;
    };

    const onPointerDown = (e: PointerEvent) => {
      if (e.pointerType === 'mouse' || window.innerWidth >= MOBILE_BREAKPOINT_PX) {
        return;
      }
      if (activePointerId !== null) return;

      const target = e.target as HTMLElement | null;
      startedOnHandle = Boolean(target?.closest('[data-drawer-drag-handle="true"]'));
      const scrollTop = scrollRef.current?.scrollTop ?? 0;
      if (!startedOnHandle && scrollTop > 0) return;

      clearInlineTransform();
      activePointerId = e.pointerId;
      startX = e.clientX;
      startY = e.clientY;
      startTime = performance.now();
      isDragging = false;
      lastDy = 0;
    };

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerId !== activePointerId) return;

      const dx = e.clientX - startX;
      const dy = e.clientY - startY;

      if (!isDragging) {
        if (Math.abs(dy) < 6 && Math.abs(dx) < 6) return;

        const scrollTop = scrollRef.current?.scrollTop ?? 0;
        const canCapture =
          Math.abs(dy) > Math.abs(dx) &&
          (startedOnHandle ? Math.abs(dy) > 6 : dy > 6 && scrollTop <= 0);

        if (!canCapture) {
          resetDragState();
          return;
        }
        isDragging = true;
        dialog.style.transition = 'none';
      }

      if (e.cancelable) {
        e.preventDefault();
      }

      lastDy = dy;
      const clampedOffset =
        dy >= 0 ? dy : Math.max(-16, dy * 0.14);
      dialog.style.transform = `translateY(${clampedOffset.toFixed(1)}px)`;
    };

    const finishDrag = (e: PointerEvent, cancelled: boolean) => {
      if (e.pointerId !== activePointerId) return;
      const wasDragging = isDragging;
      const dy = lastDy;
      const elapsed = Math.max(1, performance.now() - startTime);
      const velocity = dy / elapsed;
      resetDragState();

      if (!wasDragging) return;

      const shouldDismiss =
        !cancelled &&
        (dy >= DISMISS_DISTANCE_PX ||
          (dy > MIN_FLICK_DISTANCE_PX && velocity > DISMISS_VELOCITY_THRESHOLD));

      if (shouldDismiss) {
        clearInlineTransform();
        onDismissRef.current();
        return;
      }

      dialog.style.transition = 'transform 240ms cubic-bezier(0.32, 0.72, 0, 1)';
      dialog.style.transform = 'translateY(0px)';

      const onEnd = (ev: TransitionEvent) => {
        if (ev.target === dialog && ev.propertyName === 'transform') {
          dialog.removeEventListener('transitionend', onEnd);
          clearInlineTransform();
        }
      };
      dialog.addEventListener('transitionend', onEnd);
      snapTimer = window.setTimeout(() => {
        dialog.removeEventListener('transitionend', onEnd);
        clearInlineTransform();
      }, 280);
    };

    const onPointerUp = (e: PointerEvent) => finishDrag(e, false);
    const onPointerCancel = (e: PointerEvent) => finishDrag(e, true);

    dialog.addEventListener('pointerdown', onPointerDown, { passive: true });
    dialog.addEventListener('pointermove', onPointerMove, { passive: false });
    dialog.addEventListener('pointerup', onPointerUp);
    dialog.addEventListener('pointercancel', onPointerCancel);

    return () => {
      dialog.removeEventListener('pointerdown', onPointerDown);
      dialog.removeEventListener('pointermove', onPointerMove);
      dialog.removeEventListener('pointerup', onPointerUp);
      dialog.removeEventListener('pointercancel', onPointerCancel);
      clearInlineTransform();
    };
  }, [dialogRef, scrollRef, enabled]);
}
