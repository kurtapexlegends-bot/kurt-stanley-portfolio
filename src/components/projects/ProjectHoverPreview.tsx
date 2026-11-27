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
  previewCardRef: RefObject<HTMLDivElement | null>;
  failedImages: Record<string, boolean>;
  onImageError: (projectId: string) => void;
}

export function ProjectHoverPreview({
  project,
  previewCardRef,
  failedImages,
  onImageError,
}: ProjectHoverPreviewProps) {
  const previewImageSrc = safeHref(project.imageUrl, {
    httpsOrRootOnly: true,
  });
  const showPreviewImage = Boolean(previewImageSrc && !failedImages[project.id]);

  return (
    <div
      ref={previewCardRef}
      aria-hidden="true"
      className="pointer-events-none fixed top-0 left-0 z-30 w-72"
    >
      <div className="floating-preview-enter rounded-lg bg-white p-4 shadow-[0_20px_50px_rgba(9,9,11,0.12)] ring-1 ring-zinc-950/[0.08]">
        {showPreviewImage ? (
          <div className="mb-3 aspect-[16/10] w-full overflow-hidden rounded-md bg-zinc-50 ring-1 ring-zinc-950/[0.06]">
            <img
              src={previewImageSrc}
              alt=""
              decoding="async"
              onError={() => onImageError(project.id)}
              className="h-full w-full object-cover object-top"
            />
          </div>
        ) : (
          <ProjectSchematicPreview
            previewType={project.previewType}
            className="mb-3"
          />
        )}

        <div className="flex items-center justify-between gap-2 font-mono text-[11px] text-zinc-600">
          <span className="truncate text-zinc-950">{project.role}</span>
          <span className="shrink-0 tabular-nums">{project.timeline}</span>
        </div>

        {project.highlights.length > 0 && (
          <ul className="mt-3 space-y-2 border-t border-zinc-950/[0.06] pt-3">
            {project.highlights.slice(0, 2).map((highlight, idx) => (
              <li
                key={`${project.id}-hl-${idx}`}
                className="flex items-start gap-2 text-xs leading-relaxed text-zinc-700"
              >
                <span
                  className="mt-2 h-1 w-1 shrink-0 rounded-full bg-zinc-950"
                  aria-hidden="true"
                />
                <span>{highlight}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
