import { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, ChevronLeft, ChevronRight } from 'lucide-react';
import type { ProjectItem } from '../../data/portfolio';
import { safeHref } from '../../utils/url';
import { ProjectSchematicPreview } from '../projects/ProjectSchematicPreview';
import {
  markProjectImageFailed,
  useSharedFailedImages,
} from '../projects/sharedFailedImages';

export interface HeroShowcaseProps {
  projects: ProjectItem[];
  onSelectProject?: (project: ProjectItem) => void;
}

function splitProjectTitle(title: string): {
  shortTitle: string;
  subtitle: string;
} {
  const parts = title.split(/\s+[—–]\s+/);
  return {
    shortTitle: parts[0] || title,
    subtitle: parts.slice(1).join(' — '),
  };
}

/** Interactive editorial project preview card with segmented auto-advance rail. */
export function HeroShowcase({
  projects,
  onSelectProject,
}: HeroShowcaseProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [previousIndex, setPreviousIndex] = useState<number | null>(null);
  const [slideDirection, setSlideDirection] = useState<1 | -1>(1);
  const [cycleNonce, setCycleNonce] = useState(0);
  const [isPointerPaused, setIsPointerPaused] = useState(false);
  const [isFocusPaused, setIsFocusPaused] = useState(false);
  const [isInView, setIsInView] = useState(
    () => typeof IntersectionObserver === 'undefined'
  );
  const [isDocumentHidden, setIsDocumentHidden] = useState(() =>
    typeof document !== 'undefined' ? document.hidden : false
  );
  const asideRef = useRef<HTMLElement>(null);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(() =>
    typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false
  );

  const failedImages = useSharedFailedImages();

  useEffect(() => {
    if (typeof document === 'undefined') return;
    const onVisibilityChange = () => {
      setIsDocumentHidden(document.hidden);
    };
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => {
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return;
    }
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const syncPreference = () => setPrefersReducedMotion(mq.matches);
    syncPreference();
    mq.addEventListener('change', syncPreference);
    return () => mq.removeEventListener('change', syncPreference);
  }, []);

  useEffect(() => {
    const node = asideRef.current;
    if (!node || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.some((entry) => entry.isIntersecting);
        setIsInView((prev) => (prev === visible ? prev : visible));
      },
      { threshold: 0.05 }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  if (projects.length === 0) return null;

  const count = projects.length;
  const safeIndex = activeIndex < count ? activeIndex : 0;
  const prevIndex = (safeIndex - 1 + count) % count;
  const nextIndex = (safeIndex + 1) % count;
  const activeProject = projects[safeIndex];
  const { shortTitle, subtitle } = splitProjectTitle(activeProject.title);

  const isPaused =
    isPointerPaused ||
    isFocusPaused ||
    !isInView ||
    isDocumentHidden ||
    prefersReducedMotion ||
    count <= 1;

  const goTo = (targetIndex: number, explicitDir?: 1 | -1) => {
    const wrapped = ((targetIndex % count) + count) % count;
    const dir: 1 | -1 = explicitDir ?? (wrapped >= safeIndex ? 1 : -1);
    setPreviousIndex(wrapped === safeIndex ? null : safeIndex);
    setSlideDirection(dir);
    setActiveIndex(wrapped);
    setCycleNonce((n) => n + 1);
  };

  const handleOpenActive = () => {
    if (onSelectProject) {
      onSelectProject(activeProject);
      return;
    }
    document.getElementById('work')?.scrollIntoView({
      behavior: prefersReducedMotion ? 'auto' : 'smooth',
    });
  };

  return (
    <aside
      ref={asideRef}
      aria-label="Featured projects showcase"
      className="overflow-hidden rounded-lg bg-white ring-1 ring-zinc-950/[0.08] dark:bg-[#111113] dark:ring-white/[0.1]"
      onPointerEnter={(e) => {
        if (e.pointerType === 'mouse') setIsPointerPaused(true);
      }}
      onPointerLeave={(e) => {
        if (e.pointerType === 'mouse') setIsPointerPaused(false);
      }}
      onFocus={() => setIsFocusPaused(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
          setIsFocusPaused(false);
        }
      }}
    >
      <div className="flex items-center justify-between border-b border-zinc-950/[0.08] bg-[#FCFCFB] px-3.5 py-2 dark:border-white/[0.09] dark:bg-[#0D0D10]">
        <div className="flex items-center gap-2 font-mono text-[11px] tabular-nums">
          <span>
            <span className="font-medium text-zinc-950 dark:text-zinc-50">
              {String(safeIndex + 1).padStart(2, '0')}
            </span>
            <span className="text-zinc-500 dark:text-zinc-400">
              {' '}
              / {String(count).padStart(2, '0')}
            </span>
          </span>
          <span aria-hidden="true" className="text-zinc-300 dark:text-zinc-600">
            ·
          </span>
          <span className="uppercase tracking-[0.08em] text-zinc-500 dark:text-zinc-400">
            Featured Build
          </span>
        </div>

        {count > 1 && (
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => goTo(safeIndex - 1, -1)}
              aria-label="Previous featured project"
              className="inline-flex h-11 w-11 items-center justify-center rounded-md bg-white text-zinc-600 ring-1 ring-zinc-950/[0.08] transition-[color,background-color,box-shadow] duration-150 hover:text-zinc-950 hover:ring-zinc-950/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-950 dark:bg-[#141417] dark:text-zinc-400 dark:ring-white/[0.12] dark:hover:bg-zinc-900 dark:hover:text-zinc-50 dark:hover:ring-white/25 dark:focus-visible:outline-zinc-100 sm:h-7 sm:w-7"
            >
              <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => goTo(safeIndex + 1, 1)}
              aria-label="Next featured project"
              className="inline-flex h-11 w-11 items-center justify-center rounded-md bg-white text-zinc-600 ring-1 ring-zinc-950/[0.08] transition-[color,background-color,box-shadow] duration-150 hover:text-zinc-950 hover:ring-zinc-950/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-950 dark:bg-[#141417] dark:text-zinc-400 dark:ring-white/[0.12] dark:hover:bg-zinc-900 dark:hover:text-zinc-50 dark:hover:ring-white/25 dark:focus-visible:outline-zinc-100 sm:h-7 sm:w-7"
            >
              <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        )}
      </div>

      <button
        type="button"
        onClick={handleOpenActive}
        aria-label={`Open ${shortTitle} case study`}
        className="group block w-full text-left focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-zinc-950 dark:focus-visible:outline-zinc-100"
      >
        <div className="relative aspect-[16/10] w-full overflow-hidden border-b border-zinc-950/[0.08] bg-zinc-50 dark:border-white/[0.09] dark:bg-zinc-900">
          {projects.map((project, idx) => {
            const isActive = idx === safeIndex;
            const isOutgoing =
              previousIndex !== null && idx === previousIndex && !isActive;
            const shouldEagerLoad =
              idx === 0 ||
              idx === safeIndex ||
              idx === nextIndex ||
              idx === prevIndex;
            const imageSrc = safeHref(project.imageUrl, {
              httpsOrRootOnly: true,
            });
            const showThumb = Boolean(imageSrc && !failedImages[project.id]);
            const enterAnimClass =
              isActive && cycleNonce > 0
                ? slideDirection === 1
                  ? 'hero-slide-enter-next'
                  : 'hero-slide-enter-prev'
                : '';

            const slideStateClass = isActive
              ? `z-20 opacity-100 ${enterAnimClass}`
              : isOutgoing
                ? `pointer-events-none z-10 opacity-100 transition-transform duration-[380ms] ease-[cubic-bezier(0.32,0.72,0,1)] motion-reduce:transition-none motion-reduce:transform-none ${
                    slideDirection === 1 ? '-translate-x-2.5' : 'translate-x-2.5'
                  }`
                : 'pointer-events-none z-0 opacity-0';

            return (
              <div
                key={isActive ? `${project.id}-${cycleNonce}` : project.id}
                aria-hidden={!isActive || undefined}
                className={`absolute inset-0 ${slideStateClass}`}
              >
                {showThumb ? (
                  <img
                    src={imageSrc}
                    alt=""
                    loading={shouldEagerLoad ? 'eager' : 'lazy'}
                    decoding="async"
                    fetchPriority={idx === 0 ? 'high' : 'low'}
                    onError={() => markProjectImageFailed(project.id)}
                    className="h-full w-full object-cover object-top transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.02] motion-reduce:transition-none motion-reduce:group-hover:scale-100"
                  />
                ) : (
                  <ProjectSchematicPreview previewType={project.previewType} />
                )}
              </div>
            );
          })}
        </div>

        <div
          key={activeProject.id}
          className="drawer-content-fade bg-white px-3.5 pt-3 pb-2.5 dark:bg-[#111113]"
        >
          <div className="flex items-center justify-between gap-3">
            <span className="truncate text-sm font-medium tracking-[-0.015em] text-zinc-950 dark:text-zinc-50">
              {shortTitle}
            </span>
            <span className="flex shrink-0 items-center gap-1.5 font-mono text-[11px] tabular-nums text-zinc-500 dark:text-zinc-400">
              <span>{activeProject.category}</span>
              <span aria-hidden="true" className="text-zinc-300 dark:text-zinc-600">
                ·
              </span>
              <span>{activeProject.year}</span>
              <ArrowUpRight
                className="ml-0.5 h-3.5 w-3.5 text-zinc-500 transition-[color,transform] duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-zinc-950 motion-reduce:transition-none motion-reduce:transform-none dark:text-zinc-400 dark:group-hover:text-zinc-50"
                aria-hidden="true"
              />
            </span>
          </div>
          <p className="mt-0.5 truncate text-xs leading-relaxed text-zinc-500 dark:text-zinc-400">
            {subtitle || activeProject.summary}
          </p>
        </div>
      </button>

      {count > 1 && (
        <div
          className="grid gap-1.5 border-t border-zinc-950/[0.06] bg-white px-3.5 py-0 dark:border-white/[0.08] dark:bg-[#111113] sm:py-2"
          style={{ gridTemplateColumns: `repeat(${count}, minmax(0, 1fr))` }}
        >
          {projects.map((project, idx) => {
            const { shortTitle: itemTitle } = splitProjectTitle(project.title);
            const isActive = idx === safeIndex;

            return (
              <button
                key={project.id}
                type="button"
                onClick={() => goTo(idx, idx >= safeIndex ? 1 : -1)}
                aria-label={`Show ${itemTitle}`}
                aria-pressed={isActive}
                className="group/bar flex min-h-[44px] items-center focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-950 dark:focus-visible:outline-zinc-100 sm:h-5 sm:min-h-0"
              >
                <span className="relative h-[2px] w-full overflow-hidden rounded-[1px] bg-zinc-950/[0.1] transition-colors group-hover/bar:bg-zinc-950/25 dark:bg-white/[0.14] dark:group-hover/bar:bg-white/30">
                  {isActive && (
                    <span
                      key={`${safeIndex}-${cycleNonce}`}
                      onAnimationEnd={(e) => {
                        if (e.animationName === 'hero-showcase-fill') {
                          goTo(safeIndex + 1, 1);
                        }
                      }}
                      className={
                        prefersReducedMotion
                          ? 'block h-full w-full bg-zinc-950 dark:bg-zinc-100'
                          : 'hero-showcase-bar block h-full w-full bg-zinc-950 dark:bg-zinc-100'
                      }
                      style={
                        prefersReducedMotion
                          ? undefined
                          : {
                              animationPlayState: isPaused
                                ? 'paused'
                                : 'running',
                            }
                      }
                    />
                  )}
                </span>
              </button>
            );
          })}
        </div>
      )}
    </aside>
  );
}
