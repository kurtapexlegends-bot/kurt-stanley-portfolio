import { memo } from 'react';
import { ArrowUpRight, Github } from 'lucide-react';
import type { ProjectItem } from '../../data/portfolio';
import { safeHref } from '../../utils/url';

const MAX_PREVIEW_STACK = 3;

export interface ProjectRowProps {
  project: ProjectItem;
  registerRowRef: (id: string, el: HTMLElement | null) => void;
  onRowMouseEnter: (projectId: string, clientX: number, clientY: number) => void;
  onRowMouseMove: (projectId: string, clientX: number, clientY: number) => void;
  onRowHoverClear: () => void;
  onRowFocus: (projectId: string) => void;
  onRowBlur: (projectId: string) => void;
  onSelectProject: (project: ProjectItem) => void;
}

export const ProjectRow = memo(function ProjectRow({
  project,
  registerRowRef,
  onRowMouseEnter,
  onRowMouseMove,
  onRowHoverClear,
  onRowFocus,
  onRowBlur,
  onSelectProject,
}: ProjectRowProps) {
  const liveHref = safeHref(project.liveUrl);
  const repoHref = safeHref(project.repoUrl);
  const visibleStack = project.stack.slice(0, MAX_PREVIEW_STACK);
  const hiddenStack = project.stack.slice(MAX_PREVIEW_STACK);
  const hiddenStackCount = hiddenStack.length;
  const showTimeline = Boolean(
    project.timeline && project.timeline.trim() !== project.year.trim()
  );

  return (
    <article
      ref={(el) => registerRowRef(project.id, el)}
      onMouseEnter={(e) => {
        const targetEl = e.target instanceof HTMLElement ? e.target : null;
        if (targetEl?.closest('a')) {
          onRowHoverClear();
          return;
        }
        onRowMouseEnter(project.id, e.clientX, e.clientY);
      }}
      onMouseMove={(e) => {
        const targetEl = e.target instanceof HTMLElement ? e.target : null;
        if (targetEl?.closest('a')) {
          onRowHoverClear();
          return;
        }
        onRowMouseMove(project.id, e.clientX, e.clientY);
      }}
      onFocus={() => onRowFocus(project.id)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
          onRowBlur(project.id);
        }
      }}
      className="focus-dim-item group relative z-10 px-1 py-5 transition-[box-shadow,opacity] duration-150 has-[.project-row-trigger:focus-visible]:ring-2 has-[.project-row-trigger:focus-visible]:ring-inset has-[.project-row-trigger:focus-visible]:ring-zinc-950 motion-reduce:transition-none dark:has-[.project-row-trigger:focus-visible]:ring-zinc-100 sm:px-4 sm:py-7"
    >
      <div className="grid grid-cols-1 gap-2.5 lg:grid-cols-12 lg:items-start lg:gap-6">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 font-mono text-xs text-zinc-500 dark:text-zinc-400 lg:col-span-3 lg:flex-col lg:items-start lg:gap-1 lg:pt-1">
          <span className="tabular-nums text-zinc-950 dark:text-zinc-50">{project.year}</span>
          <span aria-hidden="true" className="text-zinc-300 dark:text-zinc-600 lg:hidden">·</span>
          <span>{project.category}</span>
          {showTimeline && (
            <>
              <span aria-hidden="true" className="text-zinc-300 dark:text-zinc-600 lg:hidden">·</span>
              <span className="tabular-nums">{project.timeline}</span>
            </>
          )}
        </div>

        <div className="lg:col-span-6">
          <h3 className="text-lg font-medium tracking-[-0.02em] text-zinc-950 dark:text-zinc-50 sm:text-xl">
            <button
              type="button"
              onClick={() => {
                onRowHoverClear();
                onSelectProject(project);
              }}
              className="project-row-trigger text-left decoration-zinc-300 underline-offset-4 after:absolute after:inset-0 after:content-[''] focus-visible:outline-2 focus-visible:outline-transparent group-hover:underline dark:decoration-zinc-700"
            >
              <span className="inline-block transition-transform duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] [@media(hover:hover)_and_(pointer:fine)]:group-hover:translate-x-1 motion-reduce:transition-none motion-reduce:transform-none">
                {project.title}
              </span>
            </button>
          </h3>

          <p className="mt-1.5 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
            {project.summary}
          </p>

          <div className="mt-3 flex flex-wrap gap-1.5">
            {visibleStack.map((tech, tIdx) => (
              <span
                key={`${tech}-${tIdx}`}
                className="rounded-md bg-white px-2 py-0.5 font-mono text-[11px] text-zinc-700 ring-1 ring-zinc-950/[0.07] dark:bg-[#111113] dark:text-zinc-300 dark:ring-white/[0.1]"
              >
                {tech}
              </span>
            ))}
            {hiddenStackCount > 0 && (
              <span className="rounded-md bg-zinc-100/80 px-2 py-0.5 font-mono text-[11px] tabular-nums text-zinc-600 ring-1 ring-zinc-950/[0.06] dark:bg-zinc-900 dark:text-zinc-400 dark:ring-white/[0.08]">
                +{hiddenStackCount} more
                <span className="sr-only">: {hiddenStack.join(', ')}</span>
              </span>
            )}
          </div>
        </div>

        <div className="mt-1 flex flex-wrap items-center justify-between gap-2 border-t border-zinc-950/[0.06] pt-2 dark:border-white/[0.08] lg:col-span-3 lg:mt-0 lg:flex-col lg:items-end lg:justify-start lg:gap-2 lg:border-0 lg:pt-1">
          <span
            aria-hidden="true"
            className="inline-flex min-h-[40px] items-center gap-1.5 text-sm font-medium text-zinc-950 underline decoration-zinc-300 underline-offset-4 transition-colors motion-reduce:transition-none group-hover:decoration-zinc-950 dark:text-zinc-100 dark:decoration-zinc-700 dark:group-hover:decoration-zinc-100 lg:min-h-[36px]"
          >
            <span>Case study</span>
            <ArrowUpRight className="h-4 w-4 transition-transform duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 motion-reduce:transition-none motion-reduce:group-hover:translate-x-0 motion-reduce:group-hover:translate-y-0" />
          </span>

          {(liveHref || repoHref) && (
            <div className="flex items-center gap-1 font-mono text-[11px] text-zinc-600 dark:text-zinc-400">
              {liveHref && (
                <a
                  href={liveHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`Open ${project.title} live site`}
                  onMouseEnter={onRowHoverClear}
                  className="relative z-10 inline-flex min-h-[40px] items-center gap-1 rounded-md px-2.5 underline-offset-4 transition-colors motion-reduce:transition-none hover:text-zinc-950 hover:underline dark:hover:text-zinc-50"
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
                  onMouseEnter={onRowHoverClear}
                  className="relative z-10 inline-flex min-h-[40px] items-center gap-1 rounded-md px-2.5 underline-offset-4 transition-colors motion-reduce:transition-none hover:text-zinc-950 hover:underline dark:hover:text-zinc-50"
                >
                  <Github className="h-3 w-3" aria-hidden="true" />
                  <span>Code</span>
                </a>
              )}
            </div>
          )}
        </div>
      </div>
    </article>
  );
});
