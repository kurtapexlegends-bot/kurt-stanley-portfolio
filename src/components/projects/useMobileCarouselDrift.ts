import {
  useCallback, useEffect, useLayoutEffect, useRef, useState,
  type FocusEvent, type PointerEvent,
} from 'react';

const TARGET_SPEED_PX_PER_MS = 0.058;
const RESUME_DELAY_MS = 3000;
const EDGE_HOLD_MS = 450;
const EDGE_EASE_ZONE_PX = 64;
const MIN_EDGE_FACTOR = 0.25;
const VELOCITY_LERP_RATE = 0.008;

/**
 * Manages smooth ping-pong auto-scrolling, layout caching, and pause/resume
 * state for the mobile projects carousel track.
 */
export function useMobileCarouselDrift(projectCount: number, resetKey: string) {
  const trackRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<Array<HTMLElement | null>>([]);
  const driftRafRef = useRef(0);
  const scrollSyncRafRef = useRef(0);
  const resumeTimerRef = useRef<number | undefined>(undefined);
  const smoothSettleTimerRef = useRef<number | undefined>(undefined);
  const smoothTargetRef = useRef<{ left: number; expiresAt: number } | null>(null);
  const scrollPosRef = useRef(0);
  const lastProgrammaticLeftRef = useRef(0);
  const directionRef = useRef<1 | -1>(1);
  const velocityRef = useRef(0);
  const edgePauseUntilRef = useRef(0);
  const isDriftingRef = useRef(false);
  const isInViewRef = useRef(typeof IntersectionObserver === 'undefined');
  const isHoldingRef = useRef(false);
  const isHoveredRef = useRef(false);
  const isFocusedRef = useRef(false);
  const prefersReducedMotionRef = useRef(
    typeof window !== 'undefined' &&
      Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)
  );
  const layoutRef = useRef<{ maxScroll: number; cardTargets: number[] }>({
    maxScroll: 0,
    cardTargets: [],
  });

  const [activeIndex, setActiveIndex] = useState(0);
  const canAutoScroll = projectCount > 1;

  useLayoutEffect(() => {
    cardRefs.current.length = projectCount;
  }, [projectCount]);

  const setCardRef = useCallback((index: number, el: HTMLElement | null) => {
    cardRefs.current[index] = el;
  }, []);

  const measureLayout = useCallback(() => {
    const track = trackRef.current;
    if (!track) {
      layoutRef.current = { maxScroll: 0, cardTargets: [] };
      return;
    }

    const maxScroll = Math.max(0, track.scrollWidth - track.clientWidth);
    const padLeft = parseFloat(window.getComputedStyle(track).paddingLeft) || 0;
    const cardTargets: number[] = [];

    for (let i = 0; i < projectCount; i += 1) {
      const card = cardRefs.current[i];
      const rawOffset = card ? card.offsetLeft - padLeft : 0;
      cardTargets.push(Math.min(maxScroll, Math.max(0, rawOffset)));
    }

    layoutRef.current = { maxScroll, cardTargets };
  }, [projectCount]);

  const findClosestIndex = useCallback((scrollLeft: number): number => {
    const { cardTargets } = layoutRef.current;
    if (cardTargets.length === 0) return 0;

    let closestIdx = 0;
    let minDist = Number.POSITIVE_INFINITY;
    for (let i = 0; i < cardTargets.length; i += 1) {
      const dist = Math.abs(cardTargets[i] - scrollLeft);
      if (dist < minDist) {
        minDist = dist;
        closestIdx = i;
      }
    }
    return closestIdx;
  }, []);

  const canResumeNow = useCallback((): boolean => {
    if (!canAutoScroll || typeof window === 'undefined') return false;
    if (
      !isInViewRef.current ||
      isHoldingRef.current ||
      isHoveredRef.current ||
      isFocusedRef.current ||
      document.hidden
    ) {
      return false;
    }
    return !prefersReducedMotionRef.current;
  }, [canAutoScroll]);

  const clearSmoothTarget = useCallback(() => {
    smoothTargetRef.current = null;
    if (smoothSettleTimerRef.current !== undefined) {
      window.clearTimeout(smoothSettleTimerRef.current);
      smoothSettleTimerRef.current = undefined;
    }
  }, []);

  const pauseAutoDrift = useCallback(() => {
    isDriftingRef.current = false;
    velocityRef.current = 0;
    edgePauseUntilRef.current = 0;
    if (driftRafRef.current !== 0) {
      window.cancelAnimationFrame(driftRafRef.current);
      driftRafRef.current = 0;
    }
    if (resumeTimerRef.current !== undefined) {
      window.clearTimeout(resumeTimerRef.current);
      resumeTimerRef.current = undefined;
    }
  }, []);

  const startDriftLoop = useCallback(() => {
    if (!canResumeNow() || driftRafRef.current !== 0) return;

    const track = trackRef.current;
    if (!track) return;

    measureLayout();
    const initialMax = layoutRef.current.maxScroll;
    if (initialMax <= 1) return;

    const currentLeft = track.scrollLeft;
    scrollPosRef.current = currentLeft;
    lastProgrammaticLeftRef.current = currentLeft;

    if (currentLeft >= initialMax - 1) {
      directionRef.current = -1;
    } else if (currentLeft <= 1) {
      directionRef.current = 1;
    }

    velocityRef.current = 0;
    edgePauseUntilRef.current = 0;
    isDriftingRef.current = true;

    let lastTs = 0;

    const step = (ts: number) => {
      if (!isDriftingRef.current || !canResumeNow()) {
        pauseAutoDrift();
        return;
      }

      if (lastTs === 0) {
        lastTs = ts;
        driftRafRef.current = window.requestAnimationFrame(step);
        return;
      }

      const dt = Math.min(ts - lastTs, 50);
      lastTs = ts;

      const activeTrack = trackRef.current;
      const maxScroll = layoutRef.current.maxScroll;
      if (!activeTrack || maxScroll <= 1) {
        pauseAutoDrift();
        return;
      }

      if (edgePauseUntilRef.current > ts) {
        driftRafRef.current = window.requestAnimationFrame(step);
        return;
      }

      const dir = directionRef.current;
      const distToEdge =
        dir === 1 ? maxScroll - scrollPosRef.current : scrollPosRef.current;
      const edgeFactor =
        distToEdge < EDGE_EASE_ZONE_PX
          ? MIN_EDGE_FACTOR +
            (1 - MIN_EDGE_FACTOR) * Math.max(0, distToEdge / EDGE_EASE_ZONE_PX)
          : 1;
      const desiredVelocity = dir * TARGET_SPEED_PX_PER_MS * edgeFactor;
      const alpha = 1 - Math.exp(-dt * VELOCITY_LERP_RATE);
      velocityRef.current += (desiredVelocity - velocityRef.current) * alpha;

      let next = scrollPosRef.current + velocityRef.current * dt;
      if (dir === 1 && next >= maxScroll) {
        next = maxScroll;
        directionRef.current = -1;
        velocityRef.current = 0;
        edgePauseUntilRef.current = ts + EDGE_HOLD_MS;
      } else if (dir === -1 && next <= 0) {
        next = 0;
        directionRef.current = 1;
        velocityRef.current = 0;
        edgePauseUntilRef.current = ts + EDGE_HOLD_MS;
      }

      scrollPosRef.current = next;
      lastProgrammaticLeftRef.current = next;
      activeTrack.scrollLeft = next;

      const closestIdx = findClosestIndex(next);
      setActiveIndex((prev) => (prev === closestIdx ? prev : closestIdx));

      driftRafRef.current = window.requestAnimationFrame(step);
    };

    driftRafRef.current = window.requestAnimationFrame(step);
  }, [canResumeNow, findClosestIndex, measureLayout, pauseAutoDrift]);

  const scheduleAutoDriftResume = useCallback(() => {
    if (resumeTimerRef.current !== undefined) {
      window.clearTimeout(resumeTimerRef.current);
      resumeTimerRef.current = undefined;
    }
    if (!canResumeNow()) return;

    resumeTimerRef.current = window.setTimeout(() => {
      resumeTimerRef.current = undefined;
      startDriftLoop();
    }, RESUME_DELAY_MS);
  }, [canResumeNow, startDriftLoop]);

  useLayoutEffect(() => {
    measureLayout();
  }, [measureLayout, projectCount, resetKey]);

  useEffect(() => {
    clearSmoothTarget();
    setActiveIndex(0);
    scrollPosRef.current = 0;
    lastProgrammaticLeftRef.current = 0;
    directionRef.current = 1;
    if (trackRef.current) trackRef.current.scrollLeft = 0;
    measureLayout();
    pauseAutoDrift();
    if (isInViewRef.current) startDriftLoop();
  }, [resetKey, projectCount, clearSmoothTarget, measureLayout, pauseAutoDrift, startDriftLoop]);

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;

    const handleResize = () => {
      measureLayout();
      if (scrollPosRef.current > layoutRef.current.maxScroll) {
        scrollPosRef.current = layoutRef.current.maxScroll;
      }
    };

    window.addEventListener('resize', handleResize, { passive: true });
    let resizeObserver: ResizeObserver | undefined;
    if (typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver(handleResize);
      resizeObserver.observe(track);
    }

    return () => {
      window.removeEventListener('resize', handleResize);
      resizeObserver?.disconnect();
    };
  }, [measureLayout]);

  useEffect(() => {
    const track = trackRef.current;
    if (!track || typeof IntersectionObserver === 'undefined') return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = Boolean(entries[0]?.isIntersecting);
        isInViewRef.current = visible;
        pauseAutoDrift();
        if (visible) {
          startDriftLoop();
        }
      },
      { threshold: 0.1 }
    );
    observer.observe(track);
    return () => observer.disconnect();
  }, [pauseAutoDrift, startDriftLoop]);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const reducedMq = window.matchMedia('(prefers-reduced-motion: reduce)');
    prefersReducedMotionRef.current = reducedMq.matches;
    const handleEnvironmentChange = () => {
      prefersReducedMotionRef.current = reducedMq.matches;
      if (document.hidden || reducedMq.matches) {
        pauseAutoDrift();
      } else if (isInViewRef.current) {
        startDriftLoop();
      }
    };

    document.addEventListener('visibilitychange', handleEnvironmentChange);
    reducedMq.addEventListener('change', handleEnvironmentChange);

    return () => {
      document.removeEventListener('visibilitychange', handleEnvironmentChange);
      reducedMq.removeEventListener('change', handleEnvironmentChange);
    };
  }, [pauseAutoDrift, startDriftLoop]);

  useEffect(() => {
    return () => {
      clearSmoothTarget();
      pauseAutoDrift();
      if (scrollSyncRafRef.current !== 0) {
        window.cancelAnimationFrame(scrollSyncRafRef.current);
        scrollSyncRafRef.current = 0;
      }
    };
  }, [clearSmoothTarget, pauseAutoDrift]);

  const settleSmoothTarget = useCallback(() => {
    clearSmoothTarget();
    if (trackRef.current) {
      scrollPosRef.current = trackRef.current.scrollLeft;
    }
    if (!isHoldingRef.current && !isHoveredRef.current && !isFocusedRef.current) {
      scheduleAutoDriftResume();
    }
  }, [clearSmoothTarget, scheduleAutoDriftResume]);

  const handleScroll = useCallback(() => {
    const track = trackRef.current;
    if (!track) return;

    const smoothTarget = smoothTargetRef.current;
    if (smoothTarget) {
      const arrived = Math.abs(track.scrollLeft - smoothTarget.left) <= 2;
      if (arrived || Date.now() >= smoothTarget.expiresAt) {
        settleSmoothTarget();
      }
      return;
    }

    if (isDriftingRef.current) {
      const tolerance = Math.max(4, Math.abs(velocityRef.current) * 60 + 2);
      if (Math.abs(track.scrollLeft - lastProgrammaticLeftRef.current) <= tolerance) return;
      pauseAutoDrift();
    }

    scrollPosRef.current = track.scrollLeft;
    if (!isHoldingRef.current && !isHoveredRef.current && !isFocusedRef.current) {
      scheduleAutoDriftResume();
    }

    if (scrollSyncRafRef.current !== 0) return;
    scrollSyncRafRef.current = window.requestAnimationFrame(() => {
      scrollSyncRafRef.current = 0;
      const activeTrack = trackRef.current;
      if (!activeTrack) return;
      const currentLeft = activeTrack.scrollLeft;
      scrollPosRef.current = currentLeft;
      const closestIdx = findClosestIndex(currentLeft);
      setActiveIndex((prev) => (prev === closestIdx ? prev : closestIdx));
    });
  }, [findClosestIndex, pauseAutoDrift, scheduleAutoDriftResume, settleSmoothTarget]);

  const scrollToIndex = useCallback(
    (index: number) => {
      const wrapped =
        projectCount > 0 ? ((index % projectCount) + projectCount) % projectCount : 0;
      const track = trackRef.current;
      if (!track) return;

      clearSmoothTarget();
      pauseAutoDrift();
      measureLayout();
      const target = layoutRef.current.cardTargets[wrapped] ?? 0;
      const prefersReduced =
        typeof window !== 'undefined' &&
        window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

      scrollPosRef.current = target;
      if (target >= layoutRef.current.maxScroll - 1) directionRef.current = -1;
      else if (target <= 1) directionRef.current = 1;
      setActiveIndex(wrapped);

      const needsSmoothWait = !prefersReduced && Math.abs(track.scrollLeft - target) > 2;
      if (needsSmoothWait) {
        smoothTargetRef.current = { left: target, expiresAt: Date.now() + 700 };
        smoothSettleTimerRef.current = window.setTimeout(settleSmoothTarget, 720);
      }

      track.scrollTo({ left: target, behavior: prefersReduced ? 'auto' : 'smooth' });
      if (!needsSmoothWait) scheduleAutoDriftResume();
    },
    [clearSmoothTarget, measureLayout, pauseAutoDrift, projectCount, scheduleAutoDriftResume, settleSmoothTarget]
  );

  const handleWrapperPointerEnter = useCallback(
    (e: PointerEvent<HTMLDivElement>) => {
      if (e.pointerType !== 'mouse') return;
      isHoveredRef.current = true;
      pauseAutoDrift();
    },
    [pauseAutoDrift]
  );

  const handleWrapperPointerLeave = useCallback(
    (e: PointerEvent<HTMLDivElement>) => {
      if (e.pointerType !== 'mouse') return;
      isHoveredRef.current = false;
      scheduleAutoDriftResume();
    },
    [scheduleAutoDriftResume]
  );

  const handleWrapperFocus = useCallback(
    (e: FocusEvent<HTMLDivElement>) => {
      const isKeyboardFocus =
        e.target instanceof HTMLElement && e.target.matches(':focus-visible');
      if (isKeyboardFocus) {
        isFocusedRef.current = true;
        pauseAutoDrift();
        return;
      }
      pauseAutoDrift();
      scheduleAutoDriftResume();
    },
    [pauseAutoDrift, scheduleAutoDriftResume]
  );

  const handleWrapperBlur = useCallback(
    (e: FocusEvent<HTMLDivElement>) => {
      if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
        isFocusedRef.current = false;
        scheduleAutoDriftResume();
      }
    },
    [scheduleAutoDriftResume]
  );

  const handleHoldStart = useCallback(() => {
    isHoldingRef.current = true;
    clearSmoothTarget();
    pauseAutoDrift();
  }, [clearSmoothTarget, pauseAutoDrift]);

  const handleHoldEnd = useCallback(() => {
    isHoldingRef.current = false;
    scheduleAutoDriftResume();
  }, [scheduleAutoDriftResume]);

  const handleWheel = useCallback(() => {
    clearSmoothTarget();
    pauseAutoDrift();
    scheduleAutoDriftResume();
  }, [clearSmoothTarget, pauseAutoDrift, scheduleAutoDriftResume]);

  return {
    trackRef,
    setCardRef,
    activeIndex: Math.min(activeIndex, Math.max(0, projectCount - 1)),
    canAutoScroll,
    scrollToIndex,
    wrapperHandlers: {
      onPointerEnter: handleWrapperPointerEnter,
      onPointerLeave: handleWrapperPointerLeave,
      onFocus: handleWrapperFocus,
      onBlur: handleWrapperBlur,
    },
    trackHandlers: {
      onScroll: handleScroll,
      onPointerDown: handleHoldStart,
      onPointerUp: handleHoldEnd,
      onPointerCancel: handleHoldEnd,
      onTouchStart: handleHoldStart,
      onTouchEnd: handleHoldEnd,
      onTouchCancel: handleHoldEnd,
      onWheel: handleWheel,
    },
  };
}
