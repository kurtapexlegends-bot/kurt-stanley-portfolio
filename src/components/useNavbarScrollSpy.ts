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
    let cachedDocHeight = 0;
    let cachedWinHeight = 0;
    let cachedMaxScroll = 0;
    let cachedSections: Array<{ id: string; top: number }> = [];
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

    const computeScrollState = () => {
      scrollRafId = 0;

      const scrollY = window.scrollY;
      const progress =
        cachedMaxScroll > 0
          ? Math.min(1, Math.max(0, scrollY / cachedMaxScroll))
          : 0;

      if (progressBarRef.current) {
        progressBarRef.current.style.transform = `scaleX(${progress})`;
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
        } else {
          return;
        }
      }

      setActiveSection((prev) => (prev === nextActive ? prev : nextActive));
    };

    const scheduleCompute = () => {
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

    const clearNavLock = () => {
      if (navLockRef.current) {
        navLockRef.current = null;
        scheduleCompute();
      }
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (SCROLL_CANCEL_KEYS.has(e.key)) {
        clearNavLock();
      }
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

    window.addEventListener('scroll', scheduleCompute, { passive: true });
    window.addEventListener('resize', scheduleLayoutMeasure, { passive: true });
    window.addEventListener('wheel', clearNavLock, { passive: true });
    window.addEventListener('touchstart', clearNavLock, { passive: true });
    window.addEventListener('keydown', onKeyDown);
    measureLayout();
    computeScrollState();

    return () => {
      cancelled = true;
      if (scrollRafId !== 0) window.cancelAnimationFrame(scrollRafId);
      if (layoutRafId !== 0) window.cancelAnimationFrame(layoutRafId);
      layoutObserver?.disconnect();
      window.removeEventListener('scroll', scheduleCompute);
      window.removeEventListener('resize', scheduleLayoutMeasure);
      window.removeEventListener('wheel', clearNavLock);
      window.removeEventListener('touchstart', clearNavLock);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [idsKey]);

  const lockActiveSection = useCallback((href: string) => {
    navLockRef.current = {
      href,
      until: performance.now() + 750,
    };
    setActiveSection(href);
  }, []);

  return {
    isScrolled,
    activeSection,
    progressBarRef,
    lockActiveSection,
  };
}
