import { useCallback, useEffect, useLayoutEffect, useRef } from 'react';

const TRIGGER_VIEWPORT_RATIO = 0.68;

/**
 * Drives the vertical timeline ink rail and milestone reached states on scroll
 * using cached layout offsets so scroll frames perform a single DOM read.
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
    let measureRafId = 0;
    let cachedRailTop = 0;
    let cachedRailHeight = 1;
    let cachedNodeCenters: number[] = [];
    let lastProgress = '';
    const reachedStates: Array<boolean | null> = new Array(itemCount).fill(null);

    const measureMetrics = (): number | null => {
      const activeContainer = containerRef.current;
      const activeFill = fillRef.current;
      if (!activeContainer || !activeFill) return null;

      const containerTop = activeContainer.getBoundingClientRect().top;
      cachedRailTop = activeFill.offsetTop;
      cachedRailHeight = Math.max(1, activeFill.offsetHeight);

      cachedNodeCenters = new Array(itemCount);
      for (let i = 0; i < itemCount; i += 1) {
        const node = nodeRefs.current[i];
        if (!node) {
          cachedNodeCenters[i] = Number.POSITIVE_INFINITY;
          continue;
        }
        const rect = node.getBoundingClientRect();
        cachedNodeCenters[i] = rect.top - containerTop + rect.height / 2;
      }
      return containerTop;
    };

    const updateSpine = (preMeasuredContainerTop?: number | null) => {
      rafId = 0;
      const activeContainer = containerRef.current;
      const activeFill = fillRef.current;
      if (!activeContainer || !activeFill) return;

      if (reducedMq.matches) {
        if (lastProgress !== '1') {
          lastProgress = '1';
          activeFill.style.transform = 'scaleY(1)';
        }
        for (let i = 0; i < itemCount; i += 1) {
          if (reachedStates[i] !== true) {
            reachedStates[i] = true;
            const node = nodeRefs.current[i];
            if (node) node.dataset.reached = 'true';
          }
        }
        return;
      }

      const containerTop =
        preMeasuredContainerTop ?? activeContainer.getBoundingClientRect().top;
      const triggerY = window.innerHeight * TRIGGER_VIEWPORT_RATIO;
      const filledPx = Math.min(
        cachedRailHeight,
        Math.max(0, triggerY - (containerTop + cachedRailTop))
      );
      const progressStr = (filledPx / cachedRailHeight).toFixed(4);
      if (progressStr !== lastProgress) {
        lastProgress = progressStr;
        activeFill.style.transform = `scaleY(${progressStr})`;
      }

      const thresholdOffset = cachedRailTop + filledPx + 2;
      for (let i = 0; i < itemCount; i += 1) {
        const isReached = (cachedNodeCenters[i] ?? Number.POSITIVE_INFINITY) <= thresholdOffset;
        if (reachedStates[i] !== isReached) {
          reachedStates[i] = isReached;
          const node = nodeRefs.current[i];
          if (node) node.dataset.reached = isReached ? 'true' : 'false';
        }
      }
    };

    const scheduleUpdate = () => {
      if (rafId !== 0) return;
      rafId = window.requestAnimationFrame(() => updateSpine());
    };

    const scheduleMeasureAndUpdate = () => {
      if (!isNearViewport || measureRafId !== 0) return;
      measureRafId = window.requestAnimationFrame(() => {
        measureRafId = 0;
        const measuredTop = measureMetrics();
        updateSpine(measuredTop);
      });
    };

    let scrollAttached = false;
    let isNearViewport = typeof IntersectionObserver === 'undefined';

    const attachScroll = () => {
      if (scrollAttached) return;
      scrollAttached = true;
      window.addEventListener('scroll', scheduleUpdate, { passive: true });
    };

    const detachScroll = () => {
      if (!scrollAttached) return;
      scrollAttached = false;
      window.removeEventListener('scroll', scheduleUpdate);
    };

    const initialTop = measureMetrics();
    updateSpine(initialTop);
    if (isNearViewport) attachScroll();

    let viewportObserver: IntersectionObserver | undefined;
    if (typeof IntersectionObserver !== 'undefined') {
      viewportObserver = new IntersectionObserver(
        (entries) => {
          const near = entries.some((entry) => entry.isIntersecting);
          if (near === isNearViewport) return;
          isNearViewport = near;
          if (near) {
            attachScroll();
            scheduleMeasureAndUpdate();
          } else {
            detachScroll();
          }
        },
        { rootMargin: '200px 0px' }
      );
      viewportObserver.observe(container);
    }

    window.addEventListener('resize', scheduleMeasureAndUpdate, { passive: true });
    reducedMq.addEventListener('change', scheduleUpdate);

    let resizeObserver: ResizeObserver | undefined;
    if (typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver(scheduleMeasureAndUpdate);
      resizeObserver.observe(container);
    }

    return () => {
      detachScroll();
      window.removeEventListener('resize', scheduleMeasureAndUpdate);
      reducedMq.removeEventListener('change', scheduleUpdate);
      viewportObserver?.disconnect();
      resizeObserver?.disconnect();
      if (rafId !== 0) window.cancelAnimationFrame(rafId);
      if (measureRafId !== 0) window.cancelAnimationFrame(measureRafId);
    };
  }, [itemCount]);

  return {
    containerRef,
    fillRef,
    setNodeRef,
  };
}
