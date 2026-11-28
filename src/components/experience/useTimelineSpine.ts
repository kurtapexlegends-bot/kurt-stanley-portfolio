import { useCallback, useEffect, useLayoutEffect, useRef } from 'react';

const TRIGGER_VIEWPORT_RATIO = 0.68;

/**
 * Drives the vertical timeline ink rail and milestone reached states on scroll
 * without triggering React re-renders.
 */
export function useTimelineSpine(itemCount: number) {
  const containerRef = useRef<HTMLDivElement>(null);
  const fillRef = useRef<HTMLSpanElement>(null);
  const nodeRefs = useRef<Array<HTMLSpanElement | null>>([]);

  useLayoutEffect(() => {
    nodeRefs.current.length = itemCount;
  }, [itemCount]);

  const setNodeRef = useCallback(
    (index: number, el: HTMLSpanElement | null) => {
      nodeRefs.current[index] = el;
    },
    []
  );

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const container = containerRef.current;
    const fill = fillRef.current;
    if (!container || !fill) return;

    const reducedMq = window.matchMedia('(prefers-reduced-motion: reduce)');
    let rafId = 0;

    const updateSpine = () => {
      rafId = 0;
      const activeContainer = containerRef.current;
      const activeFill = fillRef.current;
      if (!activeContainer || !activeFill) return;

      if (reducedMq.matches) {
        activeFill.style.transform = 'scaleY(1)';
        for (let i = 0; i < itemCount; i += 1) {
          const node = nodeRefs.current[i];
          if (node) node.dataset.reached = 'true';
        }
        return;
      }

      const rect = activeContainer.getBoundingClientRect();
      const railTop = activeFill.offsetTop;
      const railHeight = Math.max(1, activeFill.offsetHeight);
      const triggerY = window.innerHeight * TRIGGER_VIEWPORT_RATIO;
      const filledPx = Math.min(
        railHeight,
        Math.max(0, triggerY - (rect.top + railTop))
      );
      const progress = filledPx / railHeight;

      activeFill.style.transform = `scaleY(${progress.toFixed(4)})`;

      const thresholdBottom = rect.top + railTop + filledPx + 2;
      for (let i = 0; i < itemCount; i += 1) {
        const node = nodeRefs.current[i];
        if (!node) continue;
        const nodeRect = node.getBoundingClientRect();
        const nodeCenterY = nodeRect.top + nodeRect.height / 2;
        node.dataset.reached = nodeCenterY <= thresholdBottom ? 'true' : 'false';
      }
    };

    const scheduleUpdate = () => {
      if (rafId !== 0) return;
      rafId = window.requestAnimationFrame(updateSpine);
    };

    updateSpine();

    window.addEventListener('scroll', scheduleUpdate, { passive: true });
    window.addEventListener('resize', scheduleUpdate, { passive: true });
    reducedMq.addEventListener('change', scheduleUpdate);

    let resizeObserver: ResizeObserver | undefined;
    if (typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver(scheduleUpdate);
      resizeObserver.observe(container);
    }

    return () => {
      window.removeEventListener('scroll', scheduleUpdate);
      window.removeEventListener('resize', scheduleUpdate);
      reducedMq.removeEventListener('change', scheduleUpdate);
      resizeObserver?.disconnect();
      if (rafId !== 0) {
        window.cancelAnimationFrame(rafId);
      }
    };
  }, [itemCount]);

  return {
    containerRef,
    fillRef,
    setNodeRef,
  };
}
