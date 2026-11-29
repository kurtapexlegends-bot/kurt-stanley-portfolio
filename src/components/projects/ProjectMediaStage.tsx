import { useEffect, useState } from 'react';
import type { ProjectItem } from '../../data/portfolio';
import { safeHref } from '../../utils/url';
import { ProjectArchitectureDiagram } from './ProjectArchitectureDiagram';
import { ProjectSchematicPreview } from './ProjectSchematicPreview';

export interface ProjectMediaStageProps {
  project: ProjectItem;
  isOpen?: boolean;
  imageSrc: string;
  showImage: boolean;
  onImageError: (projectId: string) => void;
}

const MOBILE_PREVIEW_BY_PROJECT: Record<string, string> = {
  'likhang-kamay': '/projects/likhang-kamay-mobile.webp',
  'linggit-event-suite': '/projects/linggit-event-suite-mobile.webp',
};

function getChromeLabel(project: ProjectItem): {
  label: string;
  isLive: boolean;
} {
  const liveHref = safeHref(project.liveUrl);
  if (liveHref) {
    return {
      label: liveHref.replace(/^https?:\/\/(www\.)?/i, '').replace(/\/+$/, ''),
      isLive: true,
    };
  }
  const repoHref = safeHref(project.repoUrl);
  if (repoHref) {
    return {
      label: repoHref.replace(/^https?:\/\/(www\.)?/i, '').replace(/\/+$/, ''),
      isLive: false,
    };
  }
  return {
    label: `${project.id}.local`,
    isLive: false,
  };
}

/** Framed project visual stage switching cleanly between desktop+mobile preview and architecture diagram. */
export function ProjectMediaStage({
  project,
  isOpen = true,
  imageSrc,
  showImage,
  onImageError,
}: ProjectMediaStageProps) {
  const [viewMode, setViewMode] = useState<'preview' | 'architecture'>('preview');
  const [mobileFrameMode, setMobileFrameMode] = useState<'desktop' | 'mobile'>('desktop');
  const [failedMobileIds, setFailedMobileIds] = useState<Record<string, boolean>>({});

  useEffect(() => {
    setViewMode('preview');
    setMobileFrameMode('desktop');
  }, [project.id, isOpen]);

  const chrome = getChromeLabel(project);
  const mobileSrc = MOBILE_PREVIEW_BY_PROJECT[project.id];
  const hasValidMobile = Boolean(
    viewMode === 'preview' && showImage && mobileSrc && !failedMobileIds[project.id]
  );

  return (
    <div className="overflow-hidden rounded-lg bg-white ring-1 ring-zinc-950/[0.08] dark:bg-[#111113] dark:ring-white/[0.1]">
      <div className="flex flex-nowrap items-center justify-between gap-2 border-b border-zinc-950/[0.08] bg-[#FCFCFB] px-3 py-1.5 dark:border-white/[0.09] dark:bg-[#0D0D10] sm:py-2">
        <div className="flex min-w-0 items-center gap-2">
          <span className="hidden items-center gap-1 sm:flex" aria-hidden="true">
            <span className="h-1.5 w-1.5 rounded-full bg-zinc-950/20 dark:bg-white/20" />
            <span className="h-1.5 w-1.5 rounded-full bg-zinc-950/20 dark:bg-white/20" />
            <span className="h-1.5 w-1.5 rounded-full bg-zinc-950/20 dark:bg-white/20" />
          </span>
          {chrome.isLive && (
            <span
              className="h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-600 dark:bg-emerald-400"
              aria-hidden="true"
            />
          )}
          <span className="truncate font-mono text-[11px] text-zinc-500 dark:text-zinc-400">
            {chrome.label}
          </span>
        </div>

        <div
          role="group"
          aria-label="Visual display mode"
          className="inline-flex shrink-0 rounded-md bg-white p-0.5 ring-1 ring-zinc-950/[0.08] dark:bg-[#141417] dark:ring-white/[0.1]"
        >
          <button
            type="button"
            aria-pressed={viewMode === 'preview'}
            onClick={() => setViewMode('preview')}
            className={`min-h-[40px] rounded px-2.5 text-xs font-medium transition-colors duration-150 motion-reduce:transition-none sm:min-h-[30px] sm:text-[11px] ${
              viewMode === 'preview'
                ? 'bg-zinc-950 text-white dark:bg-zinc-100 dark:text-zinc-950'
                : 'text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-zinc-50'
            }`}
          >
            Preview
          </button>
          <button
            type="button"
            aria-pressed={viewMode === 'architecture'}
            onClick={() => setViewMode('architecture')}
            className={`min-h-[40px] rounded px-2.5 text-xs font-medium transition-colors duration-150 motion-reduce:transition-none sm:min-h-[30px] sm:text-[11px] ${
              viewMode === 'architecture'
                ? 'bg-zinc-950 text-white dark:bg-zinc-100 dark:text-zinc-950'
                : 'text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-zinc-50'
            }`}
          >
            Architecture
          </button>
        </div>
      </div>

      <div
        className={`relative w-full overflow-hidden bg-zinc-50 dark:bg-zinc-900 ${
          viewMode === 'architecture'
            ? 'min-h-[240px] sm:aspect-[16/10]'
            : 'aspect-[16/10]'
        }`}
      >
        {viewMode === 'architecture' ? (
          <ProjectArchitectureDiagram projectId={project.id} />
        ) : showImage ? (
          <>
            {hasValidMobile && mobileFrameMode === 'mobile' ? (
              <div className="flex h-full w-full items-center justify-center bg-[#FCFCFB] p-3 dark:bg-[#0D0D10] sm:hidden">
                <div className="h-full aspect-[9/16] overflow-hidden rounded-md bg-white p-[3px] ring-1 ring-zinc-950/15 dark:bg-[#141417] dark:ring-white/20">
                  <img
                    src={mobileSrc}
                    alt={`${project.title} mobile screenshot`}
                    width={390}
                    height={693}
                    decoding="async"
                    onError={() =>
                      setFailedMobileIds((prev) => ({
                        ...prev,
                        [project.id]: true,
                      }))
                    }
                    className="h-full w-full rounded-[3px] object-cover object-top"
                  />
                </div>
              </div>
            ) : null}

            <img
              src={imageSrc}
              alt={`${project.title} desktop screenshot`}
              width={1280}
              height={800}
              decoding="async"
              onError={() => onImageError(project.id)}
              className={`h-full w-full object-cover object-top ${
                hasValidMobile && mobileFrameMode === 'mobile' ? 'hidden sm:block' : 'block'
              }`}
            />

            {hasValidMobile && (
              <button
                type="button"
                onClick={() =>
                  setMobileFrameMode((prev) =>
                    prev === 'desktop' ? 'mobile' : 'desktop'
                  )
                }
                className="absolute right-2.5 bottom-2.5 inline-flex min-h-[36px] items-center rounded-md bg-white/95 px-2.5 font-mono text-[11px] font-medium text-zinc-950 ring-1 ring-zinc-950/15 backdrop-blur-sm transition-colors hover:bg-white dark:bg-[#111113]/95 dark:text-zinc-100 dark:ring-white/20 sm:hidden"
              >
                {mobileFrameMode === 'desktop' ? 'Mobile view' : 'Desktop view'}
              </button>
            )}

            {hasValidMobile && (
              <div className="pointer-events-none absolute right-3 bottom-3 hidden w-[23%] overflow-hidden rounded-md bg-white p-[3px] ring-1 ring-zinc-950/20 dark:bg-[#141417] dark:ring-white/25 sm:block">
                <div className="flex items-center justify-center border-b border-zinc-950/[0.06] py-1 dark:border-white/[0.08]">
                  <span className="h-[2px] w-5 rounded-full bg-zinc-950/25 dark:bg-white/25" />
                </div>
                <div className="aspect-[9/16] w-full overflow-hidden rounded-[3px] bg-zinc-100 dark:bg-zinc-950">
                  <img
                    src={mobileSrc}
                    alt={`${project.title} mobile screenshot`}
                    width={390}
                    height={693}
                    loading="lazy"
                    decoding="async"
                    onError={() =>
                      setFailedMobileIds((prev) => ({
                        ...prev,
                        [project.id]: true,
                      }))
                    }
                    className="h-full w-full object-cover object-top"
                  />
                </div>
              </div>
            )}
          </>
        ) : (
          <ProjectSchematicPreview previewType={project.previewType} />
        )}
      </div>
    </div>
  );
}
