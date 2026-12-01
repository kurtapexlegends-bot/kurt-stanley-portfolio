import { ArrowUpRight, ChevronLeft, ChevronRight, Github } from 'lucide-react';
import type { ProjectItem } from '../../data/portfolio';
import { safeHref } from '../../utils/url';
import { ProjectSchematicPreview } from './ProjectSchematicPreview';
import {
  markProjectImageFailed,
  useSharedFailedImages,
} from './sharedFailedImages';
import { useMobileCarouselDrift } from './useMobileCarouselDrift';

const MAX_MOBILE_STACK = 3;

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
  const failedImages = useSharedFailedImages();
  const projectCount = projects.length;
  const {
    trackRef,
    setCardRef,
    activeIndex,
    canAutoScroll,
    scrollToIndex,
    wrapperHandlers,
    trackHandlers,
  } = useMobileCarouselDrift(projectCount, resetKey);

  return (
    <div {...wrapperHandlers}>
      <div
        ref={trackRef}
        role="region"
        aria-roledescription="carousel"
        aria-label="Projects"
        {...trackHandlers}
        className="relative -mx-5 flex touch-manipulation gap-3.5 overflow-x-auto overscroll-x-contain px-5 pb-1 no-scrollbar sm:-mx-6 sm:px-6 md:mx-0 md:grid md:grid-cols-2 md:gap-4 md:overflow-visible md:px-0 md:pb-0"
      >
        {projects.map((project, idx) => {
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
              key={project.id}
              ref={(el) => setCardRef(idx, el)}
              role="group"
              aria-roledescription="slide"
              aria-label={`${idx + 1} of ${projectCount}`}
              className={`relative flex shrink-0 flex-col overflow-hidden rounded-lg bg-white ring-1 ring-zinc-950/[0.08] dark:bg-[#111113] dark:ring-white/[0.1] ${
                projectCount === 1
                  ? 'w-full md:col-span-2'
                  : 'w-[84vw] max-w-[340px] md:w-full md:max-w-none'
              }`}
            >
              <div className="aspect-[16/10] w-full overflow-hidden border-b border-zinc-950/[0.06] bg-zinc-50 dark:border-white/[0.08] dark:bg-zinc-900">
                {showThumb ? (
                  <img
                    src={imageSrc}
                    alt=""
                    width={1280}
                    height={800}
                    loading={idx === 0 ? 'eager' : 'lazy'}
                    decoding="async"
                    fetchPriority={idx === 0 ? undefined : 'low'}
                    onError={() => markProjectImageFailed(project.id)}
                    className="h-full w-full object-cover object-top"
                  />
                ) : (
                  <ProjectSchematicPreview previewType={project.previewType} />
                )}
              </div>

              <div className="flex flex-1 flex-col p-4">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 font-mono text-[11px] text-zinc-500 dark:text-zinc-400">
                  <span className="tabular-nums text-zinc-950 dark:text-zinc-50">{project.year}</span>
                  <span aria-hidden="true" className="text-zinc-300 dark:text-zinc-600">·</span>
                  <span>{project.category}</span>
                  {showTimeline && (
                    <>
                      <span aria-hidden="true" className="text-zinc-300 dark:text-zinc-600">·</span>
                      <span className="tabular-nums">{project.timeline}</span>
                    </>
                  )}
                </div>

                <h3 className="mt-1.5 text-base font-medium leading-snug tracking-[-0.02em] text-zinc-950 dark:text-zinc-50">
                  <button
                    type="button"
                    onClick={() => onSelectProject(project)}
                    className="text-left decoration-zinc-300 underline-offset-4 after:absolute after:inset-0 after:content-[''] focus-visible:outline-2 focus-visible:outline-transparent active:underline dark:decoration-zinc-700"
                  >
                    {project.title}
                  </button>
                </h3>

                <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
                  {project.summary}
                </p>

                <div className="mt-3 flex flex-wrap gap-1.5">
                  {visibleStack.map((tech, tIdx) => (
                    <span
                      key={`${tech}-${tIdx}`}
                      className="rounded-md bg-[#FCFCFB] px-2 py-0.5 font-mono text-[11px] text-zinc-700 ring-1 ring-zinc-950/[0.07] dark:bg-[#09090B] dark:text-zinc-300 dark:ring-white/[0.1]"
                    >
                      {tech}
                    </span>
                  ))}
                  {hiddenCount > 0 && (
                    <span className="rounded-md bg-zinc-100/80 px-2 py-0.5 font-mono text-[11px] tabular-nums text-zinc-600 ring-1 ring-zinc-950/[0.06] dark:bg-zinc-900 dark:text-zinc-400 dark:ring-white/[0.08]">
                      +{hiddenCount}
                    </span>
                  )}
                </div>

                <div className="mt-auto pt-3.5">
                  <div className="flex items-center justify-between gap-2 border-t border-zinc-950/[0.06] pt-2.5 dark:border-white/[0.08]">
                    <span
                      aria-hidden="true"
                      className="inline-flex items-center gap-1 text-xs font-medium text-zinc-950 underline decoration-zinc-300 underline-offset-4 dark:text-zinc-100 dark:decoration-zinc-700"
                    >
                      <span>Case study</span>
                      <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </span>

                    {(liveHref || repoHref) && (
                      <div className="flex items-center gap-1 font-mono text-[11px] text-zinc-600 dark:text-zinc-400">
                        {liveHref && (
                          <a
                            href={liveHref}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label={`Open ${project.title} live site`}
                            className="relative z-10 inline-flex min-h-[44px] items-center gap-1 rounded-md px-2.5 underline-offset-4 hover:text-zinc-950 hover:underline dark:hover:text-zinc-50"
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
                            aria-label={`View ${project.title} source code`}
                            className="relative z-10 inline-flex min-h-[44px] items-center gap-1 rounded-md px-2.5 underline-offset-4 hover:text-zinc-950 hover:underline dark:hover:text-zinc-50"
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

      {canAutoScroll && (
        <div className="mt-4 flex items-center justify-between gap-2 md:hidden">
          <div className="flex min-w-0 items-center gap-2">
            <span className="shrink-0 font-mono text-[11px] tabular-nums text-zinc-600 dark:text-zinc-400">
              {String(activeIndex + 1).padStart(2, '0')} /{' '}
              {String(projectCount).padStart(2, '0')}
            </span>

            <div className="flex items-center gap-0.5" role="group" aria-label="Slide indicators">
              {projects.map((project, idx) => {
                const isActive = idx === activeIndex;
                return (
                  <button
                    key={project.id}
                    type="button"
                    aria-label={`Show project ${idx + 1}: ${project.title}`}
                    aria-current={isActive ? 'true' : undefined}
                    onClick={() => scrollToIndex(idx)}
                    className="inline-flex min-h-[44px] min-w-[24px] touch-manipulation items-center justify-center px-1"
                  >
                    <span
                      className={`transition-[width,height,background-color] duration-150 motion-reduce:transition-none ${
                        isActive
                          ? 'h-[2.5px] w-5 bg-zinc-950 dark:bg-zinc-100'
                          : 'h-[2px] w-2 bg-zinc-950/20 dark:bg-white/25'
                      }`}
                    />
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={() => scrollToIndex(activeIndex - 1)}
              aria-label="Previous project"
              className="inline-flex h-11 w-11 touch-manipulation items-center justify-center rounded-md bg-white text-zinc-950 ring-1 ring-zinc-950/[0.1] transition-[color,background-color,transform] duration-150 hover:bg-zinc-50 active:scale-[0.97] motion-reduce:transition-none motion-reduce:transform-none dark:bg-[#111113] dark:text-zinc-100 dark:ring-white/[0.12] dark:hover:bg-zinc-900"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => scrollToIndex(activeIndex + 1)}
              aria-label="Next project"
              className="inline-flex h-11 w-11 touch-manipulation items-center justify-center rounded-md bg-white text-zinc-950 ring-1 ring-zinc-950/[0.1] transition-[color,background-color,transform] duration-150 hover:bg-zinc-50 active:scale-[0.97] motion-reduce:transition-none motion-reduce:transform-none dark:bg-[#111113] dark:text-zinc-100 dark:ring-white/[0.12] dark:hover:bg-zinc-900"
            >
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
