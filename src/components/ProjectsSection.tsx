import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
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
}

const CATEGORIES: Array<'All' | ProjectCategory> = [
  'All',
  'Full-Stack',
  'Frontend',
  'Developer Tools',
];

export function ProjectsSection({ onSelectProject }: ProjectsSectionProps) {
  const { data: portfolio } = usePortfolio();
  const { ref: revealRef, isVisible } = useReveal<HTMLDivElement>();
  const [activeCategory, setActiveCategory] = useState<'All' | ProjectCategory>(
    'All'
  );
  const [filterChangeCount, setFilterChangeCount] = useState(0);
  const [pill, setPill] = useState<{
    top: number;
    right: number;
    bottom: number;
    left: number;
    ready: boolean;
  }>({ top: 0, right: 0, bottom: 0, left: 0, ready: false });

  const [focusedRowId, setFocusedRowId] = useState<string | null>(null);
  const [rowHighlight, setRowHighlight] = useState<{
    top: number;
    bottom: number;
    visible: boolean;
    animateMove: boolean;
  }>({ top: 0, bottom: 0, visible: false, animateMove: false });

  const filterBarRef = useRef<HTMLDivElement>(null);
  const filterRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const listRef = useRef<HTMLDivElement>(null);
  const rowRefs = useRef<Record<string, HTMLElement | null>>({});
  const wasHighlightVisibleRef = useRef(false);
  const updateFilterPillRef = useRef<() => void>(() => {});
  const updateRowHighlightRef = useRef<() => void>(() => {});

  const visibleProjects = useMemo(
    () =>
      activeCategory === 'All'
        ? portfolio.projects
        : portfolio.projects.filter((p) => p.category === activeCategory),
    [activeCategory, portfolio.projects]
  );

  const {
    hoveredRowId,
    hoveredProject,
    canShowFloatingPreview,
    previewCardRef,
    failedImages,
    handleRowMouseEnter,
    handleRowMouseMove,
    handleRowHoverClear,
    handlePreviewImageError,
  } = useFloatingPreview(visibleProjects);

  const activeHighlightId = hoveredRowId ?? focusedRowId;

  const updateFilterPill = useCallback(() => {
    const barEl = filterBarRef.current;
    const activeEl = filterRefs.current[activeCategory];
    if (!barEl || !activeEl || activeEl.offsetWidth === 0) return;

    const top = activeEl.offsetTop;
    const left = activeEl.offsetLeft;
    const right = Math.max(
      0,
      barEl.clientWidth - activeEl.offsetLeft - activeEl.offsetWidth
    );
    const bottom = Math.max(
      0,
      barEl.clientHeight - activeEl.offsetTop - activeEl.offsetHeight
    );

    setPill({ top, right, bottom, left, ready: true });
  }, [activeCategory]);

  useLayoutEffect(() => {
    updateFilterPillRef.current = updateFilterPill;
    updateFilterPill();
  }, [updateFilterPill]);

  useEffect(() => {
    let pillRafId = 0;
    const schedulePillUpdate = () => {
      if (pillRafId !== 0) return;
      pillRafId = window.requestAnimationFrame(() => {
        pillRafId = 0;
        updateFilterPillRef.current();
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
        if (!cancelled) updateFilterPillRef.current();
      });
    }

    return () => {
      cancelled = true;
      window.removeEventListener('resize', schedulePillUpdate);
      observer?.disconnect();
      if (pillRafId !== 0) window.cancelAnimationFrame(pillRafId);
    };
  }, []);

  const updateRowHighlight = useCallback(() => {
    const listEl = listRef.current;
    if (!activeHighlightId || !listEl) {
      wasHighlightVisibleRef.current = false;
      setRowHighlight((prev) =>
        prev.visible ? { ...prev, visible: false, animateMove: false } : prev
      );
      return;
    }
    const rowEl = rowRefs.current[activeHighlightId];
    if (!rowEl || rowEl.offsetHeight === 0) {
      wasHighlightVisibleRef.current = false;
      setRowHighlight((prev) =>
        prev.visible ? { ...prev, visible: false, animateMove: false } : prev
      );
      return;
    }
    const top = rowEl.offsetTop;
    const bottom = Math.max(
      0,
      listEl.clientHeight - rowEl.offsetTop - rowEl.offsetHeight
    );
    const animateMove = wasHighlightVisibleRef.current;
    wasHighlightVisibleRef.current = true;
    setRowHighlight({
      top,
      bottom,
      visible: true,
      animateMove,
    });
  }, [activeHighlightId]);

  useLayoutEffect(() => {
    updateRowHighlightRef.current = updateRowHighlight;
    updateRowHighlight();
  }, [updateRowHighlight, visibleProjects.length]);

  useEffect(() => {
    if (!listRef.current || typeof ResizeObserver === 'undefined') return;
    let highlightRafId = 0;
    const observer = new ResizeObserver(() => {
      if (highlightRafId !== 0) return;
      highlightRafId = window.requestAnimationFrame(() => {
        highlightRafId = 0;
        updateRowHighlightRef.current();
      });
    });
    observer.observe(listRef.current);
    return () => {
      observer.disconnect();
      if (highlightRafId !== 0) window.cancelAnimationFrame(highlightRafId);
    };
  }, []);

  const handleCategorySelect = (category: 'All' | ProjectCategory) => {
    handleRowHoverClear();
    setFocusedRowId(null);
    if (category !== activeCategory) {
      setFilterChangeCount((count) => count + 1);
      setActiveCategory(category);
    }
  };

  const registerRowRef = useCallback((id: string, el: HTMLElement | null) => {
    rowRefs.current[id] = el;
  }, []);

  const handleRowFocus = useCallback((projectId: string) => {
    setFocusedRowId(projectId);
  }, []);

  const handleRowBlur = useCallback((projectId: string) => {
    setFocusedRowId((prev) => (prev === projectId ? null : prev));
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
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-zinc-950 transition-[clip-path,opacity] duration-[220ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none dark:bg-zinc-100"
                style={{
                  clipPath: `inset(${pill.top}px ${pill.right}px ${pill.bottom}px ${pill.left}px round 6px)`,
                  opacity: pill.ready ? 1 : 0,
                }}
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
                    onClick={() => handleCategorySelect(category)}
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
              onClick={() => handleCategorySelect('All')}
              className="mt-4 inline-flex min-h-[44px] items-center rounded-md bg-white px-4 py-2 text-xs font-medium text-zinc-950 ring-1 ring-zinc-950/[0.12] transition-[color,background-color,box-shadow,transform] duration-150 ease-out hover:ring-zinc-950/30 active:scale-[0.98] motion-reduce:transition-none motion-reduce:transform-none dark:bg-[#111113] dark:text-zinc-100 dark:ring-white/[0.12] dark:hover:bg-zinc-900 dark:hover:ring-white/25"
            >
              Show all projects
            </button>
          </div>
        ) : (
          <>
            <div className="lg:hidden">
              <MobileProjectsCarousel
                projects={visibleProjects}
                onSelectProject={handleSelectProject}
                resetKey={activeCategory}
              />
            </div>

            <div
              ref={listRef}
              onMouseLeave={handleRowHoverClear}
              className="relative hidden border-y border-zinc-950/[0.08] dark:border-white/[0.09] lg:block"
            >
              <div
                aria-hidden="true"
                className={`pointer-events-none absolute inset-0 bg-zinc-950/[0.035] motion-reduce:transition-none dark:bg-white/[0.045] ${
                  rowHighlight.animateMove
                    ? 'transition-[clip-path,opacity] duration-[220ms] ease-[cubic-bezier(0.22,1,0.36,1)]'
                    : 'transition-opacity duration-150 ease-out'
                }`}
                style={{
                  clipPath: `inset(${rowHighlight.top}px 0px ${rowHighlight.bottom}px 0px)`,
                  opacity: rowHighlight.visible ? 1 : 0,
                }}
              />
              <div
                key={activeCategory}
                className={`focus-dim-list relative divide-y divide-zinc-950/[0.08] dark:divide-white/[0.09] ${
                  filterChangeCount > 0
                    ? 'project-filter-stagger'
                    : `reveal-stagger ${isVisible ? 'reveal-visible' : ''}`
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
                    onSelectProject={handleSelectProject}
                  />
                ))}
              </div>
            </div>
          </>
        )}
      </div>

      {canShowFloatingPreview && hoveredProject && (
        <ProjectHoverPreview
          project={hoveredProject}
          projects={visibleProjects}
          previewCardRef={previewCardRef}
          failedImages={failedImages}
          onImageError={handlePreviewImageError}
        />
      )}
    </section>
  );
}
