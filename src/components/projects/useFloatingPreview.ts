import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { ProjectItem } from '../../data/portfolio';
import { clampPreviewPosition, PREVIEW_LERP } from './ProjectHoverPreview';
import {
  markProjectImageFailed,
  useSharedFailedImages,
} from './sharedFailedImages';

export function useFloatingPreview(visibleProjects: ProjectItem[]) {
  const [hoveredRowId, setHoveredRowId] = useState<string | null>(null);
  const failedImages = useSharedFailedImages();
  const [canShowFloatingPreview, setCanShowFloatingPreview] = useState(false);

  const previewCardRef = useRef<HTMLDivElement>(null);
  const pointerTargetRef = useRef({ x: 0, y: 0 });
  const pointerCurrentRef = useRef({ x: 0, y: 0 });
  const previewSizeRef = useRef({ width: 320, height: 244 });
  const viewportSizeRef = useRef({
    width: typeof window !== 'undefined' ? window.innerWidth : 1280,
    height: typeof window !== 'undefined' ? window.innerHeight : 800,
  });
  const hasPointerOriginRef = useRef(false);
  const previewRafRef = useRef<number>(0);
  const lastTickTsRef = useRef<number>(0);

  const hoveredProject =
    canShowFloatingPreview && hoveredRowId
      ? visibleProjects.find((p) => p.id === hoveredRowId) ?? null
      : null;

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const syncViewportSize = () => {
      viewportSizeRef.current = {
        width: window.innerWidth,
        height: window.innerHeight,
      };
    };
    syncViewportSize();
    window.addEventListener('resize', syncViewportSize, { passive: true });
    return () => window.removeEventListener('resize', syncViewportSize);
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const finePointerMq = window.matchMedia('(hover: hover) and (pointer: fine)');
    const reducedMotionMq = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    );

    const syncCapability = () => {
      setCanShowFloatingPreview(
        finePointerMq.matches && !reducedMotionMq.matches
      );
    };

    syncCapability();
    finePointerMq.addEventListener('change', syncCapability);
    reducedMotionMq.addEventListener('change', syncCapability);

    return () => {
      finePointerMq.removeEventListener('change', syncCapability);
      reducedMotionMq.removeEventListener('change', syncCapability);
    };
  }, []);

  const stopPreviewRaf = useCallback(() => {
    lastTickTsRef.current = 0;
    if (previewRafRef.current !== 0) {
      window.cancelAnimationFrame(previewRafRef.current);
      previewRafRef.current = 0;
    }
  }, []);

  const schedulePreviewTick = useCallback(() => {
    if (previewRafRef.current !== 0) return;

    const tick = (ts: number) => {
      previewRafRef.current = 0;
      const cardEl = previewCardRef.current;
      if (!cardEl) {
        lastTickTsRef.current = 0;
        return;
      }

      const prevTs = lastTickTsRef.current;
      lastTickTsRef.current = ts;
      const dt = prevTs > 0 ? Math.min(Math.max(ts - prevTs, 1), 50) : 16.67;

      const { width: cardWidth, height: cardHeight } = previewSizeRef.current;
      const { width: viewportWidth, height: viewportHeight } =
        viewportSizeRef.current;
      const clamped = clampPreviewPosition(
        pointerTargetRef.current.x,
        pointerTargetRef.current.y,
        cardWidth,
        cardHeight,
        viewportWidth,
        viewportHeight
      );

      const cur = pointerCurrentRef.current;
      const dx = clamped.x - cur.x;
      const dy = clamped.y - cur.y;

      if (Math.abs(dx) < 0.15 && Math.abs(dy) < 0.15) {
        pointerCurrentRef.current = clamped;
        lastTickTsRef.current = 0;
        cardEl.style.transform = `translate3d(${clamped.x.toFixed(1)}px, ${clamped.y.toFixed(1)}px, 0)`;
        return;
      }

      const alpha = 1 - Math.exp(-dt * (PREVIEW_LERP / 12));
      const next = {
        x: cur.x + dx * alpha,
        y: cur.y + dy * alpha,
      };
      pointerCurrentRef.current = next;
      cardEl.style.transform = `translate3d(${next.x.toFixed(1)}px, ${next.y.toFixed(1)}px, 0)`;
      previewRafRef.current = window.requestAnimationFrame(tick);
    };

    previewRafRef.current = window.requestAnimationFrame(tick);
  }, []);

  useEffect(() => stopPreviewRaf, [stopPreviewRaf]);

  useEffect(() => {
    if (!hoveredRowId) return;

    const clearOnScrollOrHide = () => {
      if (document.hidden || window.scrollY >= 0) {
        stopPreviewRaf();
        setHoveredRowId(null);
      }
    };

    const onVisibilityChange = () => {
      if (document.hidden) {
        stopPreviewRaf();
        setHoveredRowId(null);
      }
    };

    window.addEventListener('scroll', clearOnScrollOrHide, { passive: true });
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => {
      window.removeEventListener('scroll', clearOnScrollOrHide);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [hoveredRowId, stopPreviewRaf]);

  useLayoutEffect(() => {
    if (!hoveredProject) {
      hasPointerOriginRef.current = false;
      stopPreviewRaf();
      return;
    }

    const cardEl = previewCardRef.current;
    if (!cardEl) return;

    const cardWidth = cardEl.offsetWidth || 288;
    const cardHeight = cardEl.offsetHeight || 260;
    previewSizeRef.current = { width: cardWidth, height: cardHeight };

    const { width: viewportWidth, height: viewportHeight } =
      viewportSizeRef.current;
    const clamped = clampPreviewPosition(
      pointerTargetRef.current.x,
      pointerTargetRef.current.y,
      cardWidth,
      cardHeight,
      viewportWidth,
      viewportHeight
    );

    if (!hasPointerOriginRef.current) {
      pointerCurrentRef.current = clamped;
      hasPointerOriginRef.current = true;
      cardEl.style.transform = `translate3d(${clamped.x.toFixed(1)}px, ${clamped.y.toFixed(1)}px, 0)`;
    } else {
      schedulePreviewTick();
    }
  }, [hoveredProject, schedulePreviewTick, stopPreviewRaf]);

  const handleRowMouseEnter = useCallback(
    (projectId: string, clientX: number, clientY: number) => {
      pointerTargetRef.current = { x: clientX, y: clientY };
      setHoveredRowId(projectId);
      if (canShowFloatingPreview) schedulePreviewTick();
    },
    [canShowFloatingPreview, schedulePreviewTick]
  );

  const handleRowMouseMove = useCallback(
    (projectId: string, clientX: number, clientY: number) => {
      pointerTargetRef.current = { x: clientX, y: clientY };
      setHoveredRowId((prev) => (prev === projectId ? prev : projectId));
      if (canShowFloatingPreview) schedulePreviewTick();
    },
    [canShowFloatingPreview, schedulePreviewTick]
  );

  const handleRowHoverClear = useCallback(() => {
    setHoveredRowId(null);
  }, []);

  const handlePreviewImageError = useCallback((projectId: string) => {
    markProjectImageFailed(projectId);
  }, []);

  return {
    hoveredRowId,
    hoveredProject,
    canShowFloatingPreview,
    previewCardRef,
    failedImages,
    handleRowMouseEnter,
    handleRowMouseMove,
    handleRowHoverClear,
    handlePreviewImageError,
  };
}
