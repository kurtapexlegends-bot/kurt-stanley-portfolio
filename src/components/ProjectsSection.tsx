import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { createPortal } from 'react-dom';
import { usePortfolio } from '../context/PortfolioContext';
import type { ProjectCategory, ProjectItem } from '../data/portfolio';
import { useReveal } from '../hooks/useReveal';
import { MobileProjectsCarousel } from './projects/MobileProjectsCarousel';
import { ProjectHoverPreview } from './projects/ProjectHoverPreview';
import { ProjectRow } from './projects/ProjectRow';
import { useFloatingPreview } from './projects/useFloatingPreview';

interface ProjectsSectionProps {
  onSelectProject: (
    project: ProjectItem,
    filteredProjects: ProjectItem[]
  ) => void;
  onPrefetchProjectDrawer?: () => void;
}

interface DesktopProjectsListProps {
  visibleProjects: ProjectItem[];
  activeCategory: 'All' | ProjectCategory;
  isVisible: boolean;
  onSelectProject: (project: ProjectItem) => void;
  onPrefetchProjectDrawer?: () => void;
}

const DESKTOP_MEDIA_QUERY = '(min-width: 1024px)';

const CATEGORIES: Array<'All' | ProjectCategory> = [
  'All',
  'Full-Stack',
  'Frontend',
  'Developer Tools',
];

interface ClipInset {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

const ROW_MOVE_CLASSES = [
  'transition-[clip-path,opacity]',
  'duration-[220ms]',
  'ease-[cubic-bezier(0.22,1,0.36,1)]',
] as const;
const ROW_FADE_CLASSES = [
  'transition-opacity',
  'duration-150',
  'ease-out',
] as const;

function DesktopProjectsList({
  visibleProjects,
  activeCategory,
  isVisible,
  onSelectProject,
  onPrefetchProjectDrawer,
}: DesktopProjectsListProps) {
  const listRef = useRef<HTMLDivElement>(null);
  const rowHighlightRef = useRef<HTMLDivElement>(null);
  const rowRefs = useRef<Record<string, HTMLElement | null>>({});
  const rowMetricsRef = useRef<Record<string, { top: number; bottom: number }>>({});
  const focusedRowIdRef = useRef<string | null>(null);
  const activeHighlightIdRef = useRef<string | null>(null);
  const wasHighlightVisibleRef = useRef(false);

  const {
    hoveredRowId,
    hoveredProject,
    canShowFloatingPreview,
    previewCardRef,
    failedImages,
    handleRowMouseEnter: onFloatingMouseEnter,
    handleRowMouseMove,
    handleRowHoverClear,
    handlePreviewImageError,
  } = useFloatingPreview(visibleProjects);

  const hoveredRowIdRef = useRef<string | null>(hoveredRowId);

  const syncRowHighlightFromCache = useCallback(() => {
    const highlightEl = rowHighlightRef.current;
    const targetId = activeHighlightIdRef.current;
    if (!highlightEl) return;

    const bounds = targetId ? rowMetricsRef.current[targetId] : undefined;
    if (!bounds) {
      wasHighlightVisibleRef.current = false;
      highlightEl.style.opacity = '0';
      return;
    }

    const animateMove = wasHighlightVisibleRef.current;
    wasHighlightVisibleRef.current = true;
    highlightEl.classList.remove(...ROW_MOVE_CLASSES, ...ROW_FADE_CLASSES);
    highlightEl.classList.add(...(animateMove ? ROW_MOVE_CLASSES : ROW_FADE_CLASSES));
    highlightEl.style.clipPath = `inset(${bounds.top}px 0px ${bounds.bottom}px 0px)`;
    highlightEl.style.opacity = '1';
  }, []);

  const measureAndSyncRowHighlight = useCallback(() => {
    const listEl = listRef.current;
    if (!listEl) {
      rowMetricsRef.current = {};
      syncRowHighlightFromCache();
      return;
    }

    const listHeight = listEl.clientHeight;
    const nextMetrics: Record<string, { top: number; bottom: number }> = {};

    for (const project of visibleProjects) {
      const rowEl = rowRefs.current[project.id];
      if (!rowEl || rowEl.offsetHeight === 0) continue;
      nextMetrics[project.id] = {
        top: rowEl.offsetTop,
        bottom: Math.max(0, listHeight - rowEl.offsetTop - rowEl.offsetHeight),
      };
    }

    rowMetricsRef.current = nextMetrics;
    syncRowHighlightFromCache();
  }, [visibleProjects, syncRowHighlightFromCache]);

  const measureRowRef = useRef(measureAndSyncRowHighlight);
  useLayoutEffect(() => {
    measureRowRef.current = measureAndSyncRowHighlight;
    measureAndSyncRowHighlight();
  }, [measureAndSyncRowHighlight]);

  useLayoutEffect(() => {
    hoveredRowIdRef.current = hoveredRowId;
    activeHighlightIdRef.current = hoveredRowId ?? focusedRowIdRef.current;
    syncRowHighlightFromCache();
  }, [hoveredRowId, syncRowHighlightFromCache]);

  useLayoutEffect(() => {
    handleRowHoverClear();
    focusedRowIdRef.current = null;
    activeHighlightIdRef.current = null;
    syncRowHighlightFromCache();
  }, [activeCategory, handleRowHoverClear, syncRowHighlightFromCache]);

  useEffect(() => {
    if (!listRef.current) return;
    let highlightRafId = 0;
    const scheduleHighlightUpdate = () => {
      if (highlightRafId !== 0) return;
      highlightRafId = window.requestAnimationFrame(() => {
        highlightRafId = 0;
        measureRowRef.current();
      });
    };

    let observer: ResizeObserver | undefined;
    if (typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(scheduleHighlightUpdate);
      observer.observe(listRef.current);
    }

    let cancelled = false;
    if (document.fonts?.ready) {
      document.fonts.ready.then(() => {
        if (!cancelled) scheduleHighlightUpdate();
      });
    }
    document.fonts?.addEventListener?.('loadingdone', scheduleHighlightUpdate);

    return () => {
      cancelled = true;
      observer?.disconnect();
      document.fonts?.removeEventListener?.('loadingdone', scheduleHighlightUpdate);
      if (highlightRafId !== 0) window.cancelAnimationFrame(highlightRafId);
    };
  }, []);

  const registerRowRef = useCallback((id: string, el: HTMLElement | null) => {
    rowRefs.current[id] = el;
  }, []);

  const handleRowMouseEnter = useCallback(
    (projectId: string, clientX: number, clientY: number) => {
      onPrefetchProjectDrawer?.();
      onFloatingMouseEnter(projectId, clientX, clientY);
    },
    [onPrefetchProjectDrawer, onFloatingMouseEnter]
  );

  const handleRowFocus = useCallback(
    (projectId: string) => {
      onPrefetchProjectDrawer?.();
      focusedRowIdRef.current = projectId;
      activeHighlightIdRef.current = hoveredRowIdRef.current ?? projectId;
      syncRowHighlightFromCache();
    },
    [onPrefetchProjectDrawer, syncRowHighlightFromCache]
  );

  const handleRowBlur = useCallback(
    (projectId: string) => {
      if (focusedRowIdRef.current === projectId) {
        focusedRowIdRef.current = null;
        activeHighlightIdRef.current = hoveredRowIdRef.current;
        syncRowHighlightFromCache();
      }
    },
    [syncRowHighlightFromCache]
  );

  return (
    <>
      <div
        ref={listRef}
        onMouseLeave={handleRowHoverClear}
        className="relative border-y border-zinc-950/[0.08] dark:border-white/[0.09]"
      >
        <div
          ref={rowHighlightRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-zinc-950/[0.035] opacity-0 transition-opacity duration-150 ease-out motion-reduce:transition-none dark:bg-white/[0.045]"
        />
        <div
          className={`reveal-stagger relative divide-y divide-zinc-950/[0.08] dark:divide-white/[0.09] ${
            isVisible ? 'reveal-visible' : ''
          }`}
        >
          {visibleProjects.map((project) => (
            <ProjectRow
              key={project.id}
              project={project}
              registerRowRef={registerRowRef}
              onRowMouseEnter={handleRowMouseEnter}
              onRowMouseMove={handleRowMouseMove}
              onRowHoverClear={handleRowHoverClear}
              onRowFocus={handleRowFocus}
              onRowBlur={handleRowBlur}
              onSelectProject={onSelectProject}
            />
          ))}
        </div>
      </div>

      {canShowFloatingPreview &&
        hoveredProject &&
        typeof document !== 'undefined' &&
        createPortal(
          <ProjectHoverPreview
            project={hoveredProject}
            previewCardRef={previewCardRef}
            failedImages={failedImages}
            onImageError={handlePreviewImageError}
          />,
          document.body
        )}
    </>
  );
}

export function ProjectsSection({
  onSelectProject,
  onPrefetchProjectDrawer,
}: ProjectsSectionProps) {
  const { data: portfolio } = usePortfolio();
  const { ref: revealRef, isVisible } = useReveal<HTMLDivElement>();
  const [activeCategory, setActiveCategory] = useState<'All' | ProjectCategory>(
    'All'
  );
  const [isDesktop, setIsDesktop] = useState<boolean>(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return true;
    }
    return window.matchMedia(DESKTOP_MEDIA_QUERY).matches;
  });

  const filterBarRef = useRef<HTMLDivElement>(null);
  const filterPillRef = useRef<HTMLSpanElement>(null);
  const filterRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const filterMetricsRef = useRef<Record<string, ClipInset>>({});
  const activeCategoryRef = useRef(activeCategory);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return;
    }
    const mq = window.matchMedia(DESKTOP_MEDIA_QUERY);
    const syncViewport = () => setIsDesktop(mq.matches);
    syncViewport();
    mq.addEventListener('change', syncViewport);
    return () => mq.removeEventListener('change', syncViewport);
  }, []);

  const visibleProjects = useMemo(
    () =>
      activeCategory === 'All'
        ? portfolio.projects
        : portfolio.projects.filter((p) => p.category === activeCategory),
    [activeCategory, portfolio.projects]
  );

  const syncFilterPillFromCache = useCallback((category: 'All' | ProjectCategory) => {
    const pillEl = filterPillRef.current;
    const inset = filterMetricsRef.current[category];
    if (!pillEl) return;
    if (!inset) {
      pillEl.style.opacity = '0';
      return;
    }
    pillEl.style.clipPath = `inset(${inset.top}px ${inset.right}px ${inset.bottom}px ${inset.left}px round 6px)`;
    pillEl.style.opacity = '1';
  }, []);

  const measureAndSyncFilterPill = useCallback(() => {
    const barEl = filterBarRef.current;
    if (!barEl) return;
    const barWidth = barEl.clientWidth;
    const barHeight = barEl.clientHeight;
    const nextMetrics: Record<string, ClipInset> = {};

    for (const category of CATEGORIES) {
      const btn = filterRefs.current[category];
      if (!btn || btn.offsetWidth === 0) continue;
      nextMetrics[category] = {
        top: btn.offsetTop,
        left: btn.offsetLeft,
        right: Math.max(0, barWidth - btn.offsetLeft - btn.offsetWidth),
        bottom: Math.max(0, barHeight - btn.offsetTop - btn.offsetHeight),
      };
    }

    filterMetricsRef.current = nextMetrics;
    syncFilterPillFromCache(activeCategoryRef.current);
  }, [syncFilterPillFromCache]);

  const measureFilterRef = useRef(measureAndSyncFilterPill);
  useLayoutEffect(() => {
    measureFilterRef.current = measureAndSyncFilterPill;
  }, [measureAndSyncFilterPill]);

  useLayoutEffect(() => {
    activeCategoryRef.current = activeCategory;
    syncFilterPillFromCache(activeCategory);
  }, [activeCategory, syncFilterPillFromCache]);

  useEffect(() => {
    measureFilterRef.current();

    let pillRafId = 0;
    const schedulePillUpdate = () => {
      if (pillRafId !== 0) return;
      pillRafId = window.requestAnimationFrame(() => {
        pillRafId = 0;
        measureFilterRef.current();
      });
    };

    window.addEventListener('resize', schedulePillUpdate, { passive: true });

    let observer: ResizeObserver | undefined;
    if (typeof ResizeObserver !== 'undefined' && filterBarRef.current) {
      observer = new ResizeObserver(schedulePillUpdate);
      observer.observe(filterBarRef.current);
    }

    let cancelled = false;
    if (document.fonts?.ready) {
      document.fonts.ready.then(() => {
        if (!cancelled) schedulePillUpdate();
      });
    }
    document.fonts?.addEventListener?.('loadingdone', schedulePillUpdate);

    return () => {
      cancelled = true;
      window.removeEventListener('resize', schedulePillUpdate);
      document.fonts?.removeEventListener?.('loadingdone', schedulePillUpdate);
      observer?.disconnect();
      if (pillRafId !== 0) window.cancelAnimationFrame(pillRafId);
    };
  }, []);

  const handleSelectProject = useCallback(
    (project: ProjectItem) => {
      onSelectProject(project, visibleProjects);
    },
    [onSelectProject, visibleProjects]
  );

  return (
    <section
      id="work"
      className="border-b border-zinc-950/[0.08] bg-[#FCFCFB] py-12 dark:border-white/[0.09] dark:bg-[#09090B] sm:py-20"
    >
      <div
        ref={revealRef}
        className={`reveal mx-auto max-w-5xl px-5 sm:px-6 ${isVisible ? 'reveal-visible' : ''}`}
      >
        <div className="flex flex-col justify-between gap-4 pb-6 sm:gap-6 sm:pb-8 lg:flex-row lg:items-end">
          <h2 className="text-2xl font-medium tracking-[-0.025em] text-zinc-950 dark:text-zinc-50 sm:text-3xl">
            Selected Work
          </h2>

          <div className="-mx-5 overflow-x-auto px-5 no-scrollbar sm:mx-0 sm:overflow-visible sm:px-0">
            <div
              ref={filterBarRef}
              role="group"
              aria-label="Filter projects by category"
              className="relative inline-flex w-fit flex-nowrap gap-1 rounded-lg bg-white p-1 ring-1 ring-zinc-950/[0.08] dark:bg-[#111113] dark:ring-white/[0.1]"
            >
              <span
                ref={filterPillRef}
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-zinc-950 opacity-0 transition-[clip-path,opacity] duration-[220ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none dark:bg-zinc-100"
              />
              {CATEGORIES.map((category) => {
                const isSelected = activeCategory === category;
                return (
                  <button
                    key={category}
                    ref={(el) => {
                      filterRefs.current[category] = el;
                    }}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => setActiveCategory(category)}
                    className={`relative z-10 min-h-[44px] min-w-[44px] shrink-0 whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-medium transition-[color,transform] duration-150 ease-out active:scale-[0.98] motion-reduce:transition-none motion-reduce:transform-none sm:min-h-[40px] ${
                      isSelected
                        ? 'text-white dark:text-zinc-950'
                        : 'text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-zinc-50'
                    }`}
                  >
                    {category}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <p aria-live="polite" className="sr-only">
          Showing {visibleProjects.length} project
          {visibleProjects.length === 1 ? '' : 's'}
          {activeCategory !== 'All' ? ` in ${activeCategory}` : ''}.
        </p>

        {visibleProjects.length === 0 ? (
          <div className="border-y border-zinc-950/[0.08] py-14 text-center dark:border-white/[0.09]">
            <p className="text-sm text-zinc-600 dark:text-zinc-400">
              No projects listed under {activeCategory} yet.
            </p>
            <button
              type="button"
              onClick={() => setActiveCategory('All')}
              className="mt-4 inline-flex min-h-[44px] items-center rounded-md bg-white px-4 py-2 text-xs font-medium text-zinc-950 ring-1 ring-zinc-950/[0.12] transition-[color,background-color,box-shadow,transform] duration-150 ease-out hover:ring-zinc-950/30 active:scale-[0.98] motion-reduce:transition-none motion-reduce:transform-none dark:bg-[#111113] dark:text-zinc-100 dark:ring-white/[0.12] dark:hover:bg-zinc-900 dark:hover:ring-white/25"
            >
              Show all projects
            </button>
          </div>
        ) : isDesktop ? (
          <DesktopProjectsList
            visibleProjects={visibleProjects}
            activeCategory={activeCategory}
            isVisible={isVisible}
            onSelectProject={handleSelectProject}
            onPrefetchProjectDrawer={onPrefetchProjectDrawer}
          />
        ) : (
          <div
            onPointerEnter={onPrefetchProjectDrawer}
            onFocus={onPrefetchProjectDrawer}
          >
            <MobileProjectsCarousel
              projects={visibleProjects}
              onSelectProject={handleSelectProject}
              resetKey={activeCategory}
            />
          </div>
        )}
      </div>
    </section>
  );
}
