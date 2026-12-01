import { useCallback, useEffect, useRef, useState } from 'react';

const SCROLL_CANCEL_KEYS = new Set([
  'ArrowUp',
  'ArrowDown',
  'PageUp',
  'PageDown',
  'Home',
  'End',
  ' ',
]);

export function useNavbarScrollSpy(sectionIds: readonly string[]) {
  const [isScrolled, setIsScrolled] = useState(false);
  const [activeSection, setActiveSection] = useState('');
  const progressBarRef = useRef<HTMLDivElement>(null);
  const navLockRef = useRef<{ href: string; until: number } | null>(null);
  const idsKey = sectionIds.join('|');

  useEffect(() => {
    const ids = idsKey ? idsKey.split('|') : [];
    const reducedMotion =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const useNativeProgress =
      !reducedMotion &&
      typeof CSS !== 'undefined' &&
      typeof CSS.supports === 'function' &&
      CSS.supports('animation-timeline', 'scroll()');
    let cachedDocHeight = 0;
    let cachedWinHeight = 0;
    let cachedMaxScroll = 0;
    let cachedSections: Array<{ id: string; top: number }> = [];
    let lastProgress = '';
    let scrollRafId = 0;
    let layoutRafId = 0;

    const measureLayout = () => {
      const docHeight = document.documentElement.scrollHeight;
      const winHeight = window.innerHeight;
      const scrollY = window.scrollY;
      cachedDocHeight = docHeight;
      cachedWinHeight = winHeight;
      cachedMaxScroll = Math.max(0, docHeight - winHeight);
      cachedSections = ids
        .map((id) => {
          const el = document.getElementById(id);
          if (!el) return null;
          return {
            id,
            top: el.getBoundingClientRect().top + scrollY,
          };
        })
        .filter((item): item is { id: string; top: number } => item !== null);
    };

    let lockCancelAttached = false;
    let scheduleCompute: () => void = () => {};

    const clearNavLock = () => {
      if (navLockRef.current) {
        navLockRef.current = null;
        detachLockCancelListeners();
        scheduleCompute();
      }
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (SCROLL_CANCEL_KEYS.has(e.key)) {
        clearNavLock();
      }
    };

    const detachLockCancelListeners = () => {
      if (!lockCancelAttached) return;
      lockCancelAttached = false;
      window.removeEventListener('wheel', clearNavLock);
      window.removeEventListener('touchstart', clearNavLock);
      window.removeEventListener('keydown', onKeyDown);
    };

    const attachLockCancelListeners = () => {
      if (lockCancelAttached) return;
      lockCancelAttached = true;
      window.addEventListener('wheel', clearNavLock, { passive: true });
      window.addEventListener('touchstart', clearNavLock, { passive: true });
      window.addEventListener('keydown', onKeyDown);
    };

    const onLockActivated = () => attachLockCancelListeners();

    const computeScrollState = () => {
      scrollRafId = 0;

      const scrollY = window.scrollY;
      if (!useNativeProgress && progressBarRef.current) {
        const progress =
          cachedMaxScroll > 0
            ? Math.min(1, Math.max(0, scrollY / cachedMaxScroll))
            : 0;
        const progressStr = progress.toFixed(4);

        if (progressStr !== lastProgress) {
          lastProgress = progressStr;
          progressBarRef.current.style.transform = `scaleX(${progressStr})`;
        }
      }

      const nextScrolled = scrollY > 12;
      setIsScrolled((prev) => (prev === nextScrolled ? prev : nextScrolled));

      let nextActive = '';
      if (scrollY >= 160) {
        const isNearBottom =
          cachedDocHeight > cachedWinHeight + 100 &&
          cachedWinHeight + scrollY >= cachedDocHeight - 48;

        if (isNearBottom) {
          nextActive = '#contact';
        } else {
          const readingLine = scrollY + cachedWinHeight * 0.3;
          for (const section of cachedSections) {
            if (section.top <= readingLine) {
              nextActive = `#${section.id}`;
            }
          }
        }
      }

      const lock = navLockRef.current;
      if (lock) {
        if (performance.now() >= lock.until || nextActive === lock.href) {
          navLockRef.current = null;
          detachLockCancelListeners();
        } else {
          return;
        }
      }

      setActiveSection((prev) => (prev === nextActive ? prev : nextActive));
    };

    scheduleCompute = () => {
      if (scrollRafId !== 0) return;
      scrollRafId = window.requestAnimationFrame(computeScrollState);
    };

    const scheduleLayoutMeasure = () => {
      if (layoutRafId !== 0) return;
      layoutRafId = window.requestAnimationFrame(() => {
        layoutRafId = 0;
        measureLayout();
        computeScrollState();
      });
    };

    let layoutObserver: ResizeObserver | undefined;
    if (typeof ResizeObserver !== 'undefined') {
      layoutObserver = new ResizeObserver(scheduleLayoutMeasure);
      layoutObserver.observe(document.documentElement);
    }

    let cancelled = false;
    if (document.fonts?.ready) {
      document.fonts.ready.then(() => {
        if (!cancelled) scheduleLayoutMeasure();
      });
    }
    document.fonts?.addEventListener?.('loadingdone', scheduleLayoutMeasure);

    window.addEventListener('scroll', scheduleCompute, { passive: true });
    window.addEventListener('resize', scheduleLayoutMeasure, { passive: true });
    window.addEventListener('navbar-lock-start', onLockActivated);
    measureLayout();
    computeScrollState();

    return () => {
      cancelled = true;
      if (scrollRafId !== 0) window.cancelAnimationFrame(scrollRafId);
      if (layoutRafId !== 0) window.cancelAnimationFrame(layoutRafId);
      layoutObserver?.disconnect();
      document.fonts?.removeEventListener?.('loadingdone', scheduleLayoutMeasure);
      window.removeEventListener('scroll', scheduleCompute);
      window.removeEventListener('resize', scheduleLayoutMeasure);
      window.removeEventListener('navbar-lock-start', onLockActivated);
      detachLockCancelListeners();
    };
  }, [idsKey]);

  const lockActiveSection = useCallback((href: string) => {
    navLockRef.current = {
      href,
      until: performance.now() + 750,
    };
    window.dispatchEvent(new Event('navbar-lock-start'));
    setActiveSection(href);
  }, []);

  return {
    isScrolled,
    activeSection,
    progressBarRef,
    lockActiveSection,
  };
}
