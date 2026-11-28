import type { RefObject } from 'react';
import type { ProjectItem } from '../../data/portfolio';
import { safeHref } from '../../utils/url';
import { ProjectSchematicPreview } from './ProjectSchematicPreview';

export const PREVIEW_LERP = 0.16;
const VIEWPORT_MARGIN = 16;
const CURSOR_OFFSET_X = 22;
const CURSOR_OFFSET_Y = 18;

export function clampPreviewPosition(
  cursorX: number,
  cursorY: number,
  cardWidth: number,
  cardHeight: number,
  viewportWidth: number,
  viewportHeight: number
) {
  const maxX = Math.max(
    VIEWPORT_MARGIN,
    viewportWidth - cardWidth - VIEWPORT_MARGIN
  );
  const maxY = Math.max(
    VIEWPORT_MARGIN,
    viewportHeight - cardHeight - VIEWPORT_MARGIN
  );

  const preferredX =
    cursorX + CURSOR_OFFSET_X + cardWidth + VIEWPORT_MARGIN <= viewportWidth
      ? cursorX + CURSOR_OFFSET_X
      : cursorX - cardWidth - CURSOR_OFFSET_X;

  const preferredY =
    cursorY + CURSOR_OFFSET_Y + cardHeight + VIEWPORT_MARGIN <= viewportHeight
      ? cursorY + CURSOR_OFFSET_Y
      : cursorY - cardHeight - CURSOR_OFFSET_Y;

  return {
    x: Math.min(Math.max(VIEWPORT_MARGIN, preferredX), maxX),
    y: Math.min(Math.max(VIEWPORT_MARGIN, preferredY), maxY),
  };
}

export interface ProjectHoverPreviewProps {
  project: ProjectItem;
  projects: ProjectItem[];
  previewCardRef: RefObject<HTMLDivElement | null>;
  failedImages: Record<string, boolean>;
  onImageError: (projectId: string) => void;
}

export function ProjectHoverPreview({
  project,
  projects,
  previewCardRef,
  failedImages,
  onImageError,
}: ProjectHoverPreviewProps) {
  const stackProjects = projects.length > 0 ? projects : [project];
  const activeIdx = stackProjects.findIndex((item) => item.id === project.id);

  return (
    <div
      ref={previewCardRef}
      aria-hidden="true"
      className="pointer-events-none fixed top-0 left-0 z-30 w-80"
    >
      <div className="floating-preview-enter rounded-lg bg-white p-2.5 shadow-[0_20px_50px_rgba(9,9,11,0.14)] ring-1 ring-zinc-950/[0.08] dark:bg-[#141417] dark:shadow-[0_20px_50px_rgba(0,0,0,0.65)] dark:ring-white/[0.12]">
        <div className="relative aspect-[16/10] w-full overflow-hidden rounded-md bg-zinc-50 ring-1 ring-zinc-950/[0.06] dark:bg-zinc-900 dark:ring-white/[0.08]">
          {stackProjects.map((item, idx) => {
            const isActive = item.id === project.id;
            const previewImageSrc = safeHref(item.imageUrl, {
              httpsOrRootOnly: true,
            });
            const showPreviewImage = Boolean(
              previewImageSrc && !failedImages[item.id]
            );
            const positionClass = isActive
              ? 'z-10 translate-y-0 scale-100 opacity-100'
              : idx < activeIdx
                ? 'pointer-events-none z-0 -translate-y-2 scale-[0.985] opacity-0'
                : 'pointer-events-none z-0 translate-y-2 scale-[0.985] opacity-0';

            return (
              <div
                key={item.id}
                className={`absolute inset-0 transition-[opacity,transform] duration-[220ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none motion-reduce:transform-none ${positionClass}`}
              >
                {showPreviewImage ? (
                  <img
                    src={previewImageSrc}
                    alt=""
                    loading={isActive ? 'eager' : 'lazy'}
                    decoding="async"
                    fetchPriority={isActive ? undefined : 'low'}
                    onError={() => onImageError(item.id)}
                    className="h-full w-full object-cover object-top"
                  />
                ) : (
                  <ProjectSchematicPreview previewType={item.previewType} />
                )}
              </div>
            );
          })}
        </div>

        <div
          key={project.id}
          className="drawer-content-fade mt-2.5 flex items-center justify-between gap-2 px-1 font-mono text-[11px] text-zinc-500 dark:text-zinc-400"
        >
          <span className="truncate text-zinc-900 dark:text-zinc-100">{project.role}</span>
          <span className="shrink-0 tabular-nums">{project.timeline}</span>
        </div>
      </div>
    </div>
  );
}
