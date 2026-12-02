import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import { LayoutList, Search, Table2, X } from 'lucide-react';
import type { ProjectCategory } from '../../data/portfolio';

export type ProjectViewMode = 'editorial' | 'archive';

export const PROJECT_CATEGORIES: Array<'All' | ProjectCategory> = [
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

export interface ProjectsToolbarProps {
  activeCategory: 'All' | ProjectCategory;
  categoryCounts: Record<'All' | ProjectCategory, number>;
  searchQuery: string;
  viewMode: ProjectViewMode;
  onCategoryChange: (category: 'All' | ProjectCategory) => void;
  onSearchChange: (value: string) => void;
  onViewModeChange: (mode: ProjectViewMode) => void;
}

/** Single-row Selected Work header: category rail, expandable stack search, and Editorial/Archive toggle. */
export function ProjectsToolbar({
  activeCategory,
  categoryCounts,
  searchQuery,
  viewMode,
  onCategoryChange,
  onSearchChange,
  onViewModeChange,
}: ProjectsToolbarProps) {
  const [searchOpen, setSearchOpen] = useState(false);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const filterBarRef = useRef<HTMLDivElement>(null);
  const filterPillRef = useRef<HTMLSpanElement>(null);
  const filterRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const filterMetricsRef = useRef<Record<string, ClipInset>>({});
  const activeCategoryRef = useRef(activeCategory);

  const isSearchVisible = searchOpen || searchQuery.length > 0;

  useEffect(() => {
    if (searchOpen) {
      searchInputRef.current?.focus();
    }
  }, [searchOpen]);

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

    for (const category of PROJECT_CATEGORIES) {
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

  return (
    <div className="flex flex-col gap-3 pb-6 sm:pb-8">
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
        <h2 className="text-2xl font-medium tracking-[-0.03em] text-zinc-950 dark:text-zinc-50 sm:text-3xl">
          Selected Work
        </h2>

        <div className="flex flex-wrap items-center gap-2">
          <div className="-mx-5 overflow-x-auto px-5 no-scrollbar sm:mx-0 sm:overflow-visible sm:px-0">
            <div
              ref={filterBarRef}
              role="group"
              aria-label="Filter projects by category"
              className="relative inline-flex w-fit flex-nowrap gap-0.5 rounded-lg bg-white p-1 ring-1 ring-zinc-950/[0.08] dark:bg-[#111113] dark:ring-white/[0.1]"
            >
              <span
                ref={filterPillRef}
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-zinc-950 opacity-0 transition-[clip-path,opacity] duration-[220ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none dark:bg-zinc-100"
              />
              {PROJECT_CATEGORIES.map((category) => {
                const isSelected = activeCategory === category;
                const count = categoryCounts[category];
                return (
                  <button
                    key={category}
                    ref={(el) => {
                      filterRefs.current[category] = el;
                    }}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => onCategoryChange(category)}
                    className={`relative z-10 inline-flex min-h-[36px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md px-2.5 py-1 text-xs font-medium transition-[color,transform] duration-150 ease-out active:scale-[0.98] motion-reduce:transition-none motion-reduce:transform-none ${
                      isSelected
                        ? 'text-white dark:text-zinc-950'
                        : 'text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-zinc-50'
                    }`}
                  >
                    <span>{category}</span>
                    <span
                      className={`font-mono text-[10px] tabular-nums ${
                        isSelected
                          ? 'text-white/70 dark:text-zinc-950/60'
                          : 'text-zinc-400 dark:text-zinc-500'
                      }`}
                    >
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              aria-expanded={isSearchVisible}
              aria-label="Toggle project search"
              title="Filter by title or stack"
              onClick={() => {
                if (isSearchVisible) {
                  onSearchChange('');
                  setSearchOpen(false);
                } else {
                  setSearchOpen(true);
                }
              }}
              className={`inline-flex h-10 w-10 items-center justify-center rounded-lg transition-colors sm:h-9 sm:w-9 ${
                isSearchVisible
                  ? 'bg-zinc-950 text-white dark:bg-zinc-100 dark:text-zinc-950'
                  : 'bg-white text-zinc-600 ring-1 ring-zinc-950/[0.08] hover:text-zinc-950 dark:bg-[#111113] dark:text-zinc-400 dark:ring-white/[0.1] dark:hover:text-zinc-50'
              }`}
            >
              <Search className="h-3.5 w-3.5" aria-hidden="true" />
            </button>

            <div
              role="group"
              aria-label="Project view mode"
              className="inline-flex items-center gap-0.5 rounded-lg bg-white p-1 ring-1 ring-zinc-950/[0.08] dark:bg-[#111113] dark:ring-white/[0.1]"
            >
              <button
                type="button"
                aria-pressed={viewMode === 'editorial'}
                aria-label="Featured view"
                title="Featured view"
                onClick={() => onViewModeChange('editorial')}
                className={`inline-flex h-8 w-8 items-center justify-center rounded-md transition-colors sm:h-7 sm:w-7 ${
                  viewMode === 'editorial'
                    ? 'bg-zinc-950 text-white dark:bg-zinc-100 dark:text-zinc-950'
                    : 'text-zinc-500 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-zinc-50'
                }`}
              >
                <LayoutList className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
              <button
                type="button"
                aria-pressed={viewMode === 'archive'}
                aria-label="Compact archive table view"
                title="Archive table view"
                onClick={() => onViewModeChange('archive')}
                className={`inline-flex h-8 w-8 items-center justify-center rounded-md transition-colors sm:h-7 sm:w-7 ${
                  viewMode === 'archive'
                    ? 'bg-zinc-950 text-white dark:bg-zinc-100 dark:text-zinc-950'
                    : 'text-zinc-500 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-zinc-50'
                }`}
              >
                <Table2 className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {isSearchVisible && (
        <div className="relative max-w-sm">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-zinc-400 dark:text-zinc-500"
            aria-hidden="true"
          />
          <input
            ref={searchInputRef}
            type="search"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') {
                onSearchChange('');
                setSearchOpen(false);
              }
            }}
            placeholder="Filter by title, year, or stack (e.g. Laravel, PostgreSQL)..."
            aria-label="Filter projects by title or tech stack"
            className="h-9 w-full rounded-md bg-white pr-8 pl-8 text-xs text-zinc-950 ring-1 ring-zinc-950/[0.1] placeholder:text-zinc-400 focus:ring-zinc-950/35 focus:outline-none dark:bg-[#111113] dark:text-zinc-100 dark:ring-white/[0.12] dark:placeholder:text-zinc-500 dark:focus:ring-white/30"
          />
          <button
            type="button"
            onClick={() => {
              onSearchChange('');
              setSearchOpen(false);
            }}
            aria-label="Close project search"
            className="absolute top-1/2 right-1.5 inline-flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded text-zinc-400 hover:text-zinc-950 dark:hover:text-zinc-100"
          >
            <X className="h-3 w-3" aria-hidden="true" />
          </button>
        </div>
      )}
    </div>
  );
}
