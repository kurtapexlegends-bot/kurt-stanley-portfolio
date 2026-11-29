import { useEffect, useRef, type KeyboardEvent } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

export interface GalleryScreenItem {
  label: string;
  src: string;
  caption?: string;
  mobileSrc?: string;
}

export interface ProjectGalleryStripProps {
  screens: GalleryScreenItem[];
  activeIndex: number;
  onSelect: (index: number) => void;
}

/** Monochrome multi-screen gallery selector bar rendered below the preview viewport. */
export function ProjectGalleryStrip({
  screens,
  activeIndex,
  onSelect,
}: ProjectGalleryStripProps) {
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const activeScreen = screens[activeIndex];

  useEffect(() => {
    const activeTab = tabRefs.current[activeIndex];
    if (activeTab) {
      activeTab.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    }
  }, [activeIndex]);

  if (screens.length <= 1) {
    return null;
  }

  const handlePrev = () => {
    onSelect((activeIndex - 1 + screens.length) % screens.length);
  };

  const handleNext = () => {
    onSelect((activeIndex + 1) % screens.length);
  };

  const handleTabListKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    let nextIndex: number | null = null;
    if (e.key === 'ArrowLeft') {
      nextIndex = (activeIndex - 1 + screens.length) % screens.length;
    } else if (e.key === 'ArrowRight') {
      nextIndex = (activeIndex + 1) % screens.length;
    } else if (e.key === 'Home') {
      nextIndex = 0;
    } else if (e.key === 'End') {
      nextIndex = screens.length - 1;
    }
    if (nextIndex === null) return;

    e.preventDefault();
    // Prevent ProjectDrawer's global ArrowLeft/ArrowRight listener from switching projects.
    e.stopPropagation();
    onSelect(nextIndex);
    tabRefs.current[nextIndex]?.focus();
  };

  return (
    <div className="border-t border-zinc-950/[0.08] bg-[#FCFCFB] px-3 py-2 dark:border-white/[0.09] dark:bg-[#0D0D10]">
      <div className="flex items-center gap-2">
        <div
          role="tablist"
          aria-label="Project screens"
          onKeyDown={handleTabListKeyDown}
          className="no-scrollbar flex min-w-0 flex-1 items-center gap-1 overflow-x-auto overscroll-x-contain"
        >
          {screens.map((screen, idx) => {
            const isActive = idx === activeIndex;
            return (
              <button
                key={`${screen.label}-${screen.src}-${idx}`}
                ref={(el) => {
                  tabRefs.current[idx] = el;
                }}
                type="button"
                role="tab"
                aria-selected={isActive}
                tabIndex={isActive ? 0 : -1}
                onClick={() => onSelect(idx)}
                className={`min-h-[36px] shrink-0 whitespace-nowrap rounded px-2.5 text-xs font-medium transition-colors duration-150 motion-reduce:transition-none sm:min-h-[28px] sm:text-[11px] ${
                  isActive
                    ? 'bg-zinc-950 text-white dark:bg-zinc-100 dark:text-zinc-950'
                    : 'text-zinc-600 hover:bg-zinc-950/[0.05] hover:text-zinc-950 dark:text-zinc-400 dark:hover:bg-white/[0.06] dark:hover:text-zinc-50'
                }`}
              >
                {screen.label}
              </button>
            );
          })}
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <span
            aria-live="polite"
            className="font-mono text-[11px] tabular-nums text-zinc-500 dark:text-zinc-400"
          >
            {String(activeIndex + 1).padStart(2, '0')} /{' '}
            {String(screens.length).padStart(2, '0')}
          </span>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={handlePrev}
              aria-label="Previous screen"
              title="Previous screen"
              className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded bg-white text-zinc-700 ring-1 ring-zinc-950/[0.08] transition-colors hover:bg-zinc-50 hover:text-zinc-950 dark:bg-[#141417] dark:text-zinc-300 dark:ring-white/[0.1] dark:hover:bg-zinc-800 dark:hover:text-zinc-50 sm:min-h-[28px] sm:min-w-[28px]"
            >
              <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={handleNext}
              aria-label="Next screen"
              title="Next screen"
              className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded bg-white text-zinc-700 ring-1 ring-zinc-950/[0.08] transition-colors hover:bg-zinc-50 hover:text-zinc-950 dark:bg-[#141417] dark:text-zinc-300 dark:ring-white/[0.1] dark:hover:bg-zinc-800 dark:hover:text-zinc-50 sm:min-h-[28px] sm:min-w-[28px]"
            >
              <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>

      {activeScreen?.caption && (
        <p
          title={activeScreen.caption}
          className="mt-2 truncate border-t border-zinc-950/[0.06] pt-1.5 text-xs text-zinc-500 dark:border-white/[0.07] dark:text-zinc-400"
        >
          {activeScreen.caption}
        </p>
      )}
    </div>
  );
}
