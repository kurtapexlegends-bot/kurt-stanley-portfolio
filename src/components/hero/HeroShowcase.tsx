import { useEffect, useState } from 'react';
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
  const [cycleNonce, setCycleNonce] = useState(0);
  const [isPointerPaused, setIsPointerPaused] = useState(false);
  const [isFocusPaused, setIsFocusPaused] = useState(false);
  const [isDocumentHidden, setIsDocumentHidden] = useState(() =>
    typeof document !== 'undefined' ? document.hidden : false
  );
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
    isDocumentHidden ||
    prefersReducedMotion ||
    count <= 1;

  const goTo = (targetIndex: number) => {
    const wrapped = ((targetIndex % count) + count) % count;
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
      aria-label="Featured projects showcase"
      className="overflow-hidden rounded-lg bg-white ring-1 ring-zinc-950/[0.08]"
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
      <div className="flex items-center justify-between border-b border-zinc-950/[0.08] bg-[#FCFCFB] px-3.5 py-2">
        <div className="flex items-center gap-2 font-mono text-[11px] tabular-nums">
          <span>
            <span className="font-medium text-zinc-950">
              {String(safeIndex + 1).padStart(2, '0')}
            </span>
            <span className="text-zinc-400">
              {' '}
              / {String(count).padStart(2, '0')}
            </span>
          </span>
          <span aria-hidden="true" className="text-zinc-300">
            ·
          </span>
          <span className="uppercase tracking-[0.08em] text-zinc-500">
            Featured Build
          </span>
        </div>

        {count > 1 && (
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => goTo(safeIndex - 1)}
              aria-label="Previous featured project"
              className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-white text-zinc-600 ring-1 ring-zinc-950/[0.08] transition-[color,background-color,box-shadow] duration-150 hover:text-zinc-950 hover:ring-zinc-950/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-950"
            >
              <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => goTo(safeIndex + 1)}
              aria-label="Next featured project"
              className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-white text-zinc-600 ring-1 ring-zinc-950/[0.08] transition-[color,background-color,box-shadow] duration-150 hover:text-zinc-950 hover:ring-zinc-950/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-950"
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
        className="group block w-full text-left focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-zinc-950"
      >
        <div className="relative aspect-[16/10] w-full overflow-hidden border-b border-zinc-950/[0.08] bg-zinc-50">
          {projects.map((project, idx) => {
            const isActive = idx === safeIndex;
            const shouldEagerLoad =
              idx === 0 ||
              idx === safeIndex ||
              idx === nextIndex ||
              idx === prevIndex;
            const imageSrc = safeHref(project.imageUrl, {
              httpsOrRootOnly: true,
            });
            const showThumb = Boolean(imageSrc && !failedImages[project.id]);

            return (
              <div
                key={project.id}
                aria-hidden={!isActive || undefined}
                className={`absolute inset-0 transition-[opacity,transform] duration-[420ms] ease-[cubic-bezier(0.32,0.72,0,1)] motion-reduce:transition-none motion-reduce:transform-none ${
                  isActive
                    ? 'z-10 scale-100 opacity-100'
                    : 'pointer-events-none z-0 scale-[1.015] opacity-0'
                }`}
              >
                {showThumb ? (
                  <img
                    src={imageSrc}
                    alt=""
                    loading={shouldEagerLoad ? 'eager' : 'lazy'}
                    decoding="async"
                    fetchPriority={idx === 0 ? 'high' : undefined}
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

        <div className="bg-white px-3.5 pt-3 pb-2.5">
          <div className="flex items-center justify-between gap-3">
            <span className="truncate text-sm font-medium tracking-[-0.015em] text-zinc-950">
              {shortTitle}
            </span>
            <span className="flex shrink-0 items-center gap-1.5 font-mono text-[11px] tabular-nums text-zinc-500">
              <span>{activeProject.category}</span>
              <span aria-hidden="true" className="text-zinc-300">
                ·
              </span>
              <span>{activeProject.year}</span>
              <ArrowUpRight
                className="ml-0.5 h-3.5 w-3.5 text-zinc-400 transition-[color,transform] duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-zinc-950 motion-reduce:transition-none motion-reduce:transform-none"
                aria-hidden="true"
              />
            </span>
          </div>
          <p className="mt-0.5 truncate text-xs leading-relaxed text-zinc-500">
            {subtitle || activeProject.summary}
          </p>
        </div>
      </button>

      {count > 1 && (
        <div
          className="grid gap-1.5 border-t border-zinc-950/[0.06] bg-white px-3.5 py-2"
          style={{ gridTemplateColumns: `repeat(${count}, minmax(0, 1fr))` }}
        >
          {projects.map((project, idx) => {
            const { shortTitle: itemTitle } = splitProjectTitle(project.title);
            const isActive = idx === safeIndex;

            return (
              <button
                key={project.id}
                type="button"
                onClick={() => goTo(idx)}
                aria-label={`Show ${itemTitle}`}
                aria-pressed={isActive}
                className="group/bar flex h-5 items-center focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-950"
              >
                <span className="relative h-[2px] w-full overflow-hidden rounded-[1px] bg-zinc-950/[0.1] transition-colors group-hover/bar:bg-zinc-950/25">
                  {isActive && (
                    <span
                      key={`${safeIndex}-${cycleNonce}`}
                      onAnimationEnd={(e) => {
                        if (e.animationName === 'hero-showcase-fill') {
                          goTo(safeIndex + 1);
                        }
                      }}
                      className={
                        prefersReducedMotion
                          ? 'block h-full w-full bg-zinc-950'
                          : 'hero-showcase-bar block h-full w-full bg-zinc-950'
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
