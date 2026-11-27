import { useEffect, useRef, useState, type RefObject } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Github,
  X,
} from 'lucide-react';
import type { ProjectItem } from '../data/portfolio';
import { useDialogBackdropClose } from '../hooks/useDialogBackdropClose';
import { safeHref } from '../utils/url';
import { ProjectSchematicPreview } from './projects/ProjectSchematicPreview';
import {
  markProjectImageFailed,
  useSharedFailedImages,
} from './projects/sharedFailedImages';

export interface ProjectDrawerProps {
  project: ProjectItem | null;
  projects: ProjectItem[];
  onClose: () => void;
  onSelectProject: (project: ProjectItem) => void;
  onInquireProject: (project: ProjectItem) => void;
  skipFocusRestoreRef?: RefObject<boolean>;
}

export function ProjectDrawer({
  project,
  projects,
  onClose,
  onSelectProject,
  onInquireProject,
  skipFocusRestoreRef,
}: ProjectDrawerProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const closeBtnRef = useRef<HTMLButtonElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const wasOpenRef = useRef(false);
  const [renderedProject, setRenderedProject] = useState<ProjectItem | null>(
    project
  );
  const failedImages = useSharedFailedImages();

  const currentIndex = renderedProject
    ? projects.findIndex((item) => item.id === renderedProject.id)
    : -1;
  const hasMultipleProjects = projects.length > 1 && currentIndex !== -1;
  const prevProject = hasMultipleProjects
    ? projects[(currentIndex - 1 + projects.length) % projects.length]
    : null;
  const nextProject = hasMultipleProjects
    ? projects[(currentIndex + 1) % projects.length]
    : null;

  useEffect(() => {
    if (project) {
      setRenderedProject(project);
    }
  }, [project]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (project) {
      if (!dialog.open) {
        const active = document.activeElement;
        if (
          active instanceof HTMLElement &&
          !dialog.contains(active) &&
          !active.closest('dialog')
        ) {
          previousFocusRef.current = active;
        }
        try {
          dialog.showModal();
        } catch {
          // Ignore if dialog is already open or detached.
        }
      }
    } else if (dialog.open) {
      dialog.close();
    }
  }, [project]);

  useEffect(() => {
    const isOpening = !wasOpenRef.current && Boolean(project);
    wasOpenRef.current = Boolean(project);

    if (!project) return;
    if (scrollRef.current) {
      scrollRef.current.scrollTop = 0;
    }
    const frame = requestAnimationFrame(() => {
      if (scrollRef.current) {
        scrollRef.current.scrollTop = 0;
      }
      if (isOpening) {
        closeBtnRef.current?.focus();
      }
    });
    return () => cancelAnimationFrame(frame);
  }, [project]);

  useEffect(() => {
    if (!project || !prevProject || !nextProject) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        onSelectProject(prevProject);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        onSelectProject(nextProject);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [project, prevProject, nextProject, onSelectProject]);

  useDialogBackdropClose(dialogRef);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const handleClose = () => {
      dialog.returnValue = '';
      onClose();
      const prev = previousFocusRef.current;
      previousFocusRef.current = null;
      if (skipFocusRestoreRef?.current) {
        skipFocusRestoreRef.current = false;
        return;
      }
      if (prev && prev.isConnected && !dialog.contains(prev)) {
        requestAnimationFrame(() => {
          if (
            prev.isConnected &&
            document.activeElement === document.body
          ) {
            prev.focus({ preventScroll: true });
          }
        });
      }
    };

    dialog.addEventListener('close', handleClose);
    return () => {
      dialog.removeEventListener('close', handleClose);
    };
  }, [onClose, skipFocusRestoreRef]);

  const imageSrc = renderedProject
    ? safeHref(renderedProject.imageUrl, { httpsOrRootOnly: true })
    : '';
  const showImage = Boolean(
    renderedProject && imageSrc && !failedImages[renderedProject.id]
  );
  const liveHref = renderedProject ? safeHref(renderedProject.liveUrl) : '';
  const repoHref = renderedProject ? safeHref(renderedProject.repoUrl) : '';

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={renderedProject ? 'project-drawer-title' : undefined}
      className="project-drawer"
      {...({ closedby: 'any' } as Record<string, string>)}
    >
      {renderedProject && (
        <div ref={scrollRef} className="flex h-full flex-col overflow-y-auto">
          <p aria-live="polite" aria-atomic="true" className="sr-only">
            {project && currentIndex !== -1
              ? `Viewing project ${currentIndex + 1} of ${projects.length}: ${renderedProject.title}`
              : ''}
          </p>

          <div className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-zinc-950/[0.08] bg-white/95 px-4 py-3.5 backdrop-blur-md sm:px-6 sm:py-4">
            <span className="truncate font-mono text-xs tabular-nums text-zinc-600">
              {renderedProject.category} · {renderedProject.year}
            </span>

            <div className="flex shrink-0 items-center gap-2">
              {hasMultipleProjects && prevProject && nextProject && (
                <>
                  <span
                    aria-hidden="true"
                    className="hidden font-mono text-[11px] tabular-nums text-zinc-600 min-[440px]:inline sm:text-xs"
                  >
                    {String(currentIndex + 1).padStart(2, '0')} /{' '}
                    {String(projects.length).padStart(2, '0')}
                  </span>

                  <div
                    role="group"
                    aria-label="Project navigation"
                    className="flex items-center gap-1"
                  >
                    <button
                      type="button"
                      onClick={() => onSelectProject(prevProject)}
                      title={`Previous project: ${prevProject.title} (Left Arrow)`}
                      aria-label={`Previous project: ${prevProject.title} (Left Arrow)`}
                      className="inline-flex h-11 w-11 items-center justify-center rounded-md bg-white text-zinc-700 ring-1 ring-zinc-950/[0.1] transition-[color,background-color,box-shadow,transform] duration-150 ease-out hover:bg-zinc-50 hover:text-zinc-950 hover:ring-zinc-950/25 active:scale-[0.98] motion-reduce:transition-none motion-reduce:transform-none"
                    >
                      <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onSelectProject(nextProject)}
                      title={`Next project: ${nextProject.title} (Right Arrow)`}
                      aria-label={`Next project: ${nextProject.title} (Right Arrow)`}
                      className="inline-flex h-11 w-11 items-center justify-center rounded-md bg-white text-zinc-700 ring-1 ring-zinc-950/[0.1] transition-[color,background-color,box-shadow,transform] duration-150 ease-out hover:bg-zinc-50 hover:text-zinc-950 hover:ring-zinc-950/25 active:scale-[0.98] motion-reduce:transition-none motion-reduce:transform-none"
                    >
                      <ChevronRight className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>

                  <span
                    aria-hidden="true"
                    className="h-5 w-px bg-zinc-950/[0.08]"
                  />
                </>
              )}

              <button
                ref={closeBtnRef}
                type="button"
                autoFocus
                onClick={() => dialogRef.current?.close()}
                title="Close case study (Esc)"
                aria-label="Close case study"
                className="inline-flex h-11 w-11 items-center justify-center rounded-md bg-white text-zinc-950 ring-1 ring-zinc-950/[0.1] transition-[color,background-color,box-shadow,transform] duration-150 ease-out hover:bg-zinc-50 hover:ring-zinc-950/25 active:scale-[0.98] motion-reduce:transition-none motion-reduce:transform-none"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          <div
            key={renderedProject.id}
            className="drawer-content-fade flex-1 space-y-6 px-4 py-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] sm:space-y-7 sm:px-6 sm:py-7"
          >
            <div>
              <h2
                id="project-drawer-title"
                className="text-2xl font-medium tracking-[-0.025em] text-zinc-950"
              >
                {renderedProject.title}
              </h2>
              <p className="mt-2.5 max-w-[58ch] text-[15px] leading-7 text-zinc-600">
                {renderedProject.summary}
              </p>
            </div>

            {showImage ? (
              <div className="aspect-[16/10] w-full overflow-hidden rounded-md bg-zinc-50 ring-1 ring-zinc-950/[0.08]">
                <img
                  src={imageSrc}
                  alt={`${renderedProject.title} screenshot`}
                  decoding="async"
                  onError={() => markProjectImageFailed(renderedProject.id)}
                  className="h-full w-full object-cover object-top"
                />
              </div>
            ) : (
              <ProjectSchematicPreview previewType={renderedProject.previewType} />
            )}

            <div className="rounded-r-md border-l-2 border-zinc-950 bg-[#FCFCFB] px-4 py-3.5">
              <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-zinc-500">
                Outcome
              </p>
              <p className="mt-1 max-w-[58ch] text-[15px] font-medium leading-7 text-zinc-950">
                {renderedProject.outcome}
              </p>
            </div>

            <dl className="grid grid-cols-1 gap-4 border-y border-zinc-950/[0.08] py-4 sm:grid-cols-2">
              <div>
                <dt className="font-mono text-[11px] uppercase tracking-[0.08em] text-zinc-500">
                  Role
                </dt>
                <dd className="mt-1 text-sm font-medium text-zinc-950">
                  {renderedProject.role}
                </dd>
              </div>
              <div>
                <dt className="font-mono text-[11px] uppercase tracking-[0.08em] text-zinc-500">
                  Timeline
                </dt>
                <dd className="mt-1 text-sm font-medium tabular-nums text-zinc-950">
                  {renderedProject.timeline}
                </dd>
              </div>
            </dl>

            <div className="space-y-6">
              <div>
                <h3 className="font-mono text-[11px] uppercase tracking-[0.08em] text-zinc-500">
                  The Problem
                </h3>
                <p className="mt-2 max-w-[58ch] text-[15px] leading-7 text-zinc-700">
                  {renderedProject.problem}
                </p>
              </div>

              <div>
                <h3 className="font-mono text-[11px] uppercase tracking-[0.08em] text-zinc-500">
                  Engineering Approach
                </h3>
                <p className="mt-2 max-w-[58ch] text-[15px] leading-7 text-zinc-700">
                  {renderedProject.approach}
                </p>
              </div>

              <div>
                <h3 className="font-mono text-[11px] uppercase tracking-[0.08em] text-zinc-500">
                  Key Highlights
                </h3>
                <ul className="mt-2.5 max-w-[58ch] space-y-2.5">
                  {renderedProject.highlights.map((item, idx) => (
                    <li
                      key={`${item}-${idx}`}
                      className="flex items-start gap-2.5 text-[15px] leading-7 text-zinc-700"
                    >
                      <span
                        className="mt-3 h-1 w-1 shrink-0 rounded-full bg-zinc-950"
                        aria-hidden="true"
                      />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div>
                <h3 className="font-mono text-[11px] uppercase tracking-[0.08em] text-zinc-500">
                  Tech Stack
                </h3>
                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  {renderedProject.stack.map((tech, idx) => (
                    <span
                      key={`${tech}-${idx}`}
                      className="rounded-md bg-[#FCFCFB] px-2.5 py-1 font-mono text-xs text-zinc-800 ring-1 ring-zinc-950/[0.07]"
                    >
                      {tech}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div className="sticky bottom-0 z-10 flex items-center gap-2 border-t border-zinc-950/[0.08] bg-white/95 px-4 py-2.5 pb-[max(0.625rem,env(safe-area-inset-bottom))] backdrop-blur-md sm:px-6 sm:py-3">
            {liveHref && (
              <a
                href={liveHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-md bg-zinc-950 px-3 py-2 text-xs font-medium text-white transition-[color,background-color,box-shadow,transform] duration-150 ease-out hover:bg-zinc-800 active:scale-[0.98] motion-reduce:transition-none motion-reduce:transform-none sm:px-4"
              >
                <span>Live</span>
                <span className="hidden sm:inline">Preview</span>
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            )}
            {repoHref && (
              <a
                href={repoHref}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="View source code"
                className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-md bg-white px-3 py-2 text-xs font-medium text-zinc-950 ring-1 ring-zinc-950/[0.12] transition-[color,background-color,box-shadow,transform] duration-150 ease-out hover:bg-zinc-50 hover:ring-zinc-950/25 active:scale-[0.98] motion-reduce:transition-none motion-reduce:transform-none sm:px-4"
              >
                <Github className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">Source</span>
                <span>Code</span>
              </a>
            )}
            <button
              type="button"
              onClick={() => onInquireProject(renderedProject)}
              className="group ml-auto inline-flex min-h-[44px] items-center gap-1.5 rounded-md bg-[#FCFCFB] px-3 py-2 text-xs font-medium text-zinc-950 ring-1 ring-zinc-950/[0.1] transition-[color,background-color,box-shadow,transform] duration-150 ease-out hover:bg-white hover:ring-zinc-950/25 active:scale-[0.98] motion-reduce:transition-none motion-reduce:transform-none sm:px-4"
            >
              <span className="sm:hidden">Inquire</span>
              <span className="hidden sm:inline">Inquire about similar work</span>
              <ArrowRight
                className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5 motion-reduce:transition-none motion-reduce:group-hover:translate-x-0"
                aria-hidden="true"
              />
            </button>
          </div>
        </div>
      )}
    </dialog>
  );
}
