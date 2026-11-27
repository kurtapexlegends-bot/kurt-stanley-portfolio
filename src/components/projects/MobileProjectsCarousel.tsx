import { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, ChevronLeft, ChevronRight, Github } from 'lucide-react';
import type { ProjectItem } from '../../data/portfolio';
import { safeHref } from '../../utils/url';
import { ProjectSchematicPreview } from './ProjectSchematicPreview';
import {
  markProjectImageFailed,
  useSharedFailedImages,
} from './sharedFailedImages';

const MAX_MOBILE_STACK = 3;
const SPEED_PX_PER_MS = 0.028;
const RESUME_DELAY_MS = 5000;

export interface MobileProjectsCarouselProps {
  projects: ProjectItem[];
  onSelectProject: (project: ProjectItem) => void;
  resetKey: string;
}

export function MobileProjectsCarousel({
  projects,
  onSelectProject,
  resetKey,
}: MobileProjectsCarouselProps) {
  const trackRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<Array<HTMLElement | null>>([]);
  const driftRafRef = useRef<number>(0);
  const scrollSyncRafRef = useRef<number>(0);
  const resumeTimerRef = useRef<number | undefined>(undefined);
  const scrollPosRef = useRef(0);
  const isPausedRef = useRef(true);
  const isInViewRef = useRef(true);
  const isProgrammaticScrollRef = useRef(false);

  const [activeIndex, setActiveIndex] = useState(0);
  const failedImages = useSharedFailedImages();

  const shouldLoop = projects.length > 1;
  const renderedProjects = shouldLoop ? [...projects, ...projects] : projects;

  const getLoopWidth = (): number => {
    if (!shouldLoop) return 0;
    const firstCard = cardRefs.current[0];
    const dupCard = cardRefs.current[projects.length];
    if (!firstCard || !dupCard) return 0;
    return Math.max(0, dupCard.offsetLeft - firstCard.offsetLeft);
  };

  const pauseAutoDrift = () => {
    isPausedRef.current = true;
    if (resumeTimerRef.current !== undefined) {
      window.clearTimeout(resumeTimerRef.current);
      resumeTimerRef.current = undefined;
    }
  };

  const scheduleAutoDriftResume = () => {
    if (resumeTimerRef.current !== undefined) {
      window.clearTimeout(resumeTimerRef.current);
    }
    resumeTimerRef.current = window.setTimeout(() => {
      resumeTimerRef.current = undefined;
      if (trackRef.current) {
        const loopWidth = getLoopWidth();
        const rawLeft = trackRef.current.scrollLeft;
        scrollPosRef.current = loopWidth > 0 ? rawLeft % loopWidth : rawLeft;
      }
      isPausedRef.current = false;
    }, RESUME_DELAY_MS);
  };

  useEffect(() => {
    setActiveIndex(0);
    scrollPosRef.current = 0;
    if (trackRef.current) {
      isProgrammaticScrollRef.current = true;
      trackRef.current.scrollLeft = 0;
      window.requestAnimationFrame(() => {
        isProgrammaticScrollRef.current = false;
      });
    }
    pauseAutoDrift();
    if (isInViewRef.current) {
      scheduleAutoDriftResume();
    }
  }, [resetKey]);

  useEffect(() => {
    const track = trackRef.current;
    if (!track || typeof IntersectionObserver === 'undefined') return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = Boolean(entries[0]?.isIntersecting);
        isInViewRef.current = visible;
        pauseAutoDrift();
        if (visible) {
          scheduleAutoDriftResume();
        }
      },
      { threshold: 0.05 }
    );
    observer.observe(track);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!shouldLoop) return;
    if (typeof window === 'undefined') return;

    const reducedMq = window.matchMedia('(prefers-reduced-motion: reduce)');
    let lastTs = 0;

    const step = (ts: number) => {
      driftRafRef.current = window.requestAnimationFrame(step);
      if (
        lastTs === 0 ||
        isPausedRef.current ||
        !isInViewRef.current ||
        document.hidden ||
        reducedMq.matches
      ) {
        lastTs = ts;
        return;
      }

      const dt = Math.min(ts - lastTs, 50);
      lastTs = ts;

      const track = trackRef.current;
      const loopWidth = getLoopWidth();
      if (!track || loopWidth <= 0) return;

      let next = scrollPosRef.current + dt * SPEED_PX_PER_MS;
      if (next >= loopWidth) {
        next -= loopWidth;
      }
      scrollPosRef.current = next;

      isProgrammaticScrollRef.current = true;
      track.scrollLeft = next;
      isProgrammaticScrollRef.current = false;

      const padLeft = parseFloat(window.getComputedStyle(track).paddingLeft) || 0;
      const targetLeft = (next % loopWidth) + padLeft;
      let closestIdx = 0;
      let minDist = Number.POSITIVE_INFINITY;
      for (let i = 0; i < projects.length; i += 1) {
        const card = cardRefs.current[i];
        if (!card) continue;
        const dist = Math.abs(card.offsetLeft - targetLeft);
        if (dist < minDist) {
          minDist = dist;
          closestIdx = i;
        }
      }
      setActiveIndex((prev) => (prev === closestIdx ? prev : closestIdx));
    };

    driftRafRef.current = window.requestAnimationFrame(step);
    return () => {
      if (driftRafRef.current !== 0) {
        window.cancelAnimationFrame(driftRafRef.current);
        driftRafRef.current = 0;
      }
      if (scrollSyncRafRef.current !== 0) {
        window.cancelAnimationFrame(scrollSyncRafRef.current);
        scrollSyncRafRef.current = 0;
      }
      if (resumeTimerRef.current !== undefined) {
        window.clearTimeout(resumeTimerRef.current);
      }
    };
  }, [shouldLoop, projects.length, resetKey]);

  const safeActiveIndex = Math.min(activeIndex, Math.max(0, projects.length - 1));

  const syncIndexFromManualScroll = () => {
    if (isProgrammaticScrollRef.current) return;
    pauseAutoDrift();
    scheduleAutoDriftResume();
    if (scrollSyncRafRef.current !== 0) return;
    scrollSyncRafRef.current = window.requestAnimationFrame(() => {
      scrollSyncRafRef.current = 0;
      const track = trackRef.current;
      if (!track) return;

      const loopWidth = getLoopWidth();
      const normalizedLeft =
        loopWidth > 0 ? track.scrollLeft % loopWidth : track.scrollLeft;
      scrollPosRef.current = normalizedLeft;

      const padLeft = parseFloat(window.getComputedStyle(track).paddingLeft) || 0;
      const targetLeft = normalizedLeft + padLeft;

      let closestIdx = 0;
      let minDist = Number.POSITIVE_INFINITY;
      for (let i = 0; i < projects.length; i += 1) {
        const card = cardRefs.current[i];
        if (!card) continue;
        const dist = Math.abs(card.offsetLeft - targetLeft);
        if (dist < minDist) {
          minDist = dist;
          closestIdx = i;
        }
      }
      setActiveIndex((prev) => (prev === closestIdx ? prev : closestIdx));
    });
  };

  const scrollToIndex = (index: number) => {
    const wrapped =
      projects.length > 0
        ? ((index % projects.length) + projects.length) % projects.length
        : 0;
    const track = trackRef.current;
    const card = cardRefs.current[wrapped];
    if (!track || !card) return;

    pauseAutoDrift();
    const padLeft = parseFloat(window.getComputedStyle(track).paddingLeft) || 0;
    const target = Math.max(0, card.offsetLeft - padLeft);
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    scrollPosRef.current = target;
    setActiveIndex(wrapped);
    track.scrollTo({
      left: target,
      behavior: prefersReduced ? 'auto' : 'smooth',
    });
    scheduleAutoDriftResume();
  };

  return (
    <div
      onMouseEnter={pauseAutoDrift}
      onMouseLeave={scheduleAutoDriftResume}
      onFocus={pauseAutoDrift}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
          scheduleAutoDriftResume();
        }
      }}
    >
      <div
        ref={trackRef}
        role="region"
        aria-roledescription="carousel"
        aria-label="Projects"
        onScroll={syncIndexFromManualScroll}
        onPointerDown={pauseAutoDrift}
        onPointerUp={scheduleAutoDriftResume}
        onPointerCancel={scheduleAutoDriftResume}
        onTouchStart={pauseAutoDrift}
        onTouchEnd={scheduleAutoDriftResume}
        onTouchCancel={scheduleAutoDriftResume}
        className="-mx-5 flex gap-3.5 overflow-x-auto px-5 pb-1 no-scrollbar sm:-mx-6 sm:px-6"
      >
        {renderedProjects.map((project, idx) => {
          const isDuplicate = idx >= projects.length;
          const liveHref = safeHref(project.liveUrl);
          const repoHref = safeHref(project.repoUrl);
          const imageSrc = safeHref(project.imageUrl, { httpsOrRootOnly: true });
          const showThumb = Boolean(imageSrc && !failedImages[project.id]);
          const visibleStack = project.stack.slice(0, MAX_MOBILE_STACK);
          const hiddenCount = project.stack.length - visibleStack.length;
          const showTimeline = Boolean(
            project.timeline && project.timeline.trim() !== project.year.trim()
          );

          return (
            <article
              key={isDuplicate ? `${project.id}-dup-${idx}` : project.id}
              ref={(el) => {
                cardRefs.current[idx] = el;
              }}
              aria-hidden={isDuplicate || undefined}
              className={`relative flex shrink-0 flex-col overflow-hidden rounded-lg bg-white ring-1 ring-zinc-950/[0.08] ${
                projects.length === 1 ? 'w-full' : 'w-[84vw] max-w-[340px]'
              }`}
            >
              <div className="aspect-[16/10] w-full overflow-hidden border-b border-zinc-950/[0.06] bg-zinc-50">
                {showThumb ? (
                  <img
                    src={imageSrc}
                    alt=""
                    loading={idx === 0 ? 'eager' : 'lazy'}
                    decoding="async"
                    onError={() => markProjectImageFailed(project.id)}
                    className="h-full w-full object-cover object-top"
                  />
                ) : (
                  <ProjectSchematicPreview previewType={project.previewType} />
                )}
              </div>

              <div className="flex flex-1 flex-col p-4">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 font-mono text-[11px] text-zinc-500">
                  <span className="tabular-nums text-zinc-950">{project.year}</span>
                  <span aria-hidden="true" className="text-zinc-300">·</span>
                  <span>{project.category}</span>
                  {showTimeline && (
                    <>
                      <span aria-hidden="true" className="text-zinc-300">·</span>
                      <span className="tabular-nums">{project.timeline}</span>
                    </>
                  )}
                </div>

                <h3 className="mt-1.5 text-base font-medium leading-snug tracking-[-0.02em] text-zinc-950">
                  <button
                    type="button"
                    tabIndex={isDuplicate ? -1 : undefined}
                    onClick={() => onSelectProject(project)}
                    className="text-left decoration-zinc-300 underline-offset-4 after:absolute after:inset-0 after:content-[''] focus-visible:outline-2 focus-visible:outline-transparent active:underline"
                  >
                    {project.title}
                  </button>
                </h3>

                <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-zinc-600">
                  {project.summary}
                </p>

                <div className="mt-3 flex flex-wrap gap-1.5">
                  {visibleStack.map((tech, tIdx) => (
                    <span
                      key={`${tech}-${tIdx}`}
                      className="rounded-md bg-[#FCFCFB] px-2 py-0.5 font-mono text-[11px] text-zinc-700 ring-1 ring-zinc-950/[0.07]"
                    >
                      {tech}
                    </span>
                  ))}
                  {hiddenCount > 0 && (
                    <span className="rounded-md bg-zinc-100/80 px-2 py-0.5 font-mono text-[11px] tabular-nums text-zinc-600 ring-1 ring-zinc-950/[0.06]">
                      +{hiddenCount}
                    </span>
                  )}
                </div>

                <div className="mt-auto pt-3.5">
                  <div className="flex items-center justify-between gap-2 border-t border-zinc-950/[0.06] pt-2.5">
                    <span
                      aria-hidden="true"
                      className="inline-flex items-center gap-1 text-xs font-medium text-zinc-950 underline decoration-zinc-300 underline-offset-4"
                    >
                      <span>Case study</span>
                      <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </span>

                    {(liveHref || repoHref) && (
                      <div className="flex items-center gap-1 font-mono text-[11px] text-zinc-600">
                        {liveHref && (
                          <a
                            href={liveHref}
                            target="_blank"
                            rel="noopener noreferrer"
                            tabIndex={isDuplicate ? -1 : undefined}
                            aria-label={`Open ${project.title} live site`}
                            className="relative z-10 inline-flex min-h-[38px] items-center gap-1 rounded-md px-2 underline-offset-4 hover:text-zinc-950 hover:underline"
                          >
                            <span>Live</span>
                            <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                          </a>
                        )}
                        {repoHref && (
                          <a
                            href={repoHref}
                            target="_blank"
                            rel="noopener noreferrer"
                            tabIndex={isDuplicate ? -1 : undefined}
                            aria-label={`View ${project.title} source code`}
                            className="relative z-10 inline-flex min-h-[38px] items-center gap-1 rounded-md px-2 underline-offset-4 hover:text-zinc-950 hover:underline"
                          >
                            <Github className="h-3 w-3" aria-hidden="true" />
                            <span>Code</span>
                          </a>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </article>
          );
        })}
      </div>

      {shouldLoop && (
        <div className="mt-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="font-mono text-[11px] tabular-nums text-zinc-600">
              {String(safeActiveIndex + 1).padStart(2, '0')} /{' '}
              {String(projects.length).padStart(2, '0')}
            </span>

            <div className="flex items-center gap-1" role="group" aria-label="Slide indicators">
              {projects.map((project, idx) => {
                const isActive = idx === safeActiveIndex;
                return (
                  <button
                    key={project.id}
                    type="button"
                    aria-label={`Show project ${idx + 1}: ${project.title}`}
                    aria-pressed={isActive}
                    onClick={() => scrollToIndex(idx)}
                    className="inline-flex min-h-[32px] items-center px-0.5"
                  >
                    <span
                      className={`h-[2px] w-4 rounded-full transition-colors duration-150 ${
                        isActive ? 'bg-zinc-950' : 'bg-zinc-950/15'
                      }`}
                    />
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => scrollToIndex(safeActiveIndex - 1)}
              aria-label="Previous project"
              className="inline-flex h-10 w-10 items-center justify-center rounded-md bg-white text-zinc-950 ring-1 ring-zinc-950/[0.1] transition-[color,background-color,transform] duration-150 hover:bg-zinc-50 active:scale-[0.97] motion-reduce:transition-none"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => scrollToIndex(safeActiveIndex + 1)}
              aria-label="Next project"
              className="inline-flex h-10 w-10 items-center justify-center rounded-md bg-white text-zinc-950 ring-1 ring-zinc-950/[0.1] transition-[color,background-color,transform] duration-150 hover:bg-zinc-50 active:scale-[0.97] motion-reduce:transition-none"
            >
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
