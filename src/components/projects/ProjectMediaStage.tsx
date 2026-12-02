import { lazy, Suspense, useEffect, useState } from 'react';
import { Film } from 'lucide-react';
import type { ProjectItem } from '../../data/portfolio';
import { safeHref } from '../../utils/url';
import {
  ProjectGalleryStrip,
  type GalleryScreenItem,
} from './ProjectGalleryStrip';
import { ProjectSchematicPreview } from './ProjectSchematicPreview';
import { hasProjectDemo } from './demoSpecs';

const loadProjectArchitectureDiagram = () =>
  import('./ProjectArchitectureDiagram').then((m) => ({
    default: m.ProjectArchitectureDiagram,
  }));

const loadProjectDemoFrame = () =>
  import('./ProjectDemoFrame').then((m) => ({
    default: m.ProjectDemoFrame,
  }));

const loadDevToolInteractivePreview = () =>
  import('./DevToolInteractivePreview').then((m) => ({
    default: m.DevToolInteractivePreview,
  }));

const LazyProjectArchitectureDiagram = lazy(loadProjectArchitectureDiagram);
const LazyProjectDemoFrame = lazy(loadProjectDemoFrame);
const LazyDevToolInteractivePreview = lazy(loadDevToolInteractivePreview);

export interface ProjectMediaStageProps {
  project: ProjectItem;
  isOpen?: boolean;
  initialTab?: 'preview' | 'architecture' | 'walkthrough';
  initialTabNonce?: number;
  imageSrc: string;
  showImage: boolean;
  onImageError: (projectId: string) => void;
}

const LEGACY_MOBILE_PREVIEW_BY_PROJECT: Record<string, string> = {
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

function normalizeGalleryScreens(
  project: ProjectItem,
  fallbackImageSrc: string
): GalleryScreenItem[] {
  const rawGallery = Array.isArray(project.gallery) ? project.gallery : [];
  const normalized: GalleryScreenItem[] = [];

  for (let i = 0; i < rawGallery.length; i += 1) {
    const item = rawGallery[i];
    const src = safeHref(item?.src, { httpsOrRootOnly: true });
    if (!src) continue;
    const label = item.label?.trim() || `Screen ${normalized.length + 1}`;
    const caption = item.caption?.trim() || undefined;
    const mobileSrc =
      safeHref(item.mobileSrc, { httpsOrRootOnly: true }) || undefined;
    normalized.push({ label, src, caption, mobileSrc });
  }

  if (normalized.length > 0) {
    return normalized;
  }

  if (fallbackImageSrc) {
    return [{ label: 'Overview', src: fallbackImageSrc }];
  }

  return [];
}

/** Framed project visual stage switching cleanly between preview gallery, walkthrough video, and architecture diagram. */
export function ProjectMediaStage({
  project,
  isOpen = true,
  initialTab,
  initialTabNonce,
  imageSrc,
  showImage,
  onImageError,
}: ProjectMediaStageProps) {
  const [viewMode, setViewMode] = useState<'preview' | 'walkthrough' | 'architecture'>(
    initialTab ?? 'preview'
  );
  const [activeScreenIndex, setActiveScreenIndex] = useState(0);
  const [mobileFrameMode, setMobileFrameMode] = useState<'desktop' | 'mobile'>('desktop');
  const [failedDesktopKeys, setFailedDesktopKeys] = useState<Record<string, boolean>>({});
  const [failedMobileKeys, setFailedMobileKeys] = useState<Record<string, boolean>>({});
  const [failedVideoKeys, setFailedVideoKeys] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (!isOpen) return;
    setViewMode(initialTab ?? 'preview');
    setActiveScreenIndex(0);
    setMobileFrameMode('desktop');
    void loadProjectArchitectureDiagram();
  }, [project.id, isOpen, initialTab, initialTabNonce]);

  const hasDemo = hasProjectDemo(project.id);
  const hasDevToolPreview =
    project.id === 'antigravity-context-tracker' || project.id === 'matter';
  const hasInteractivePreview = hasDemo || hasDevToolPreview;
  const chrome = getChromeLabel(project);
  const walkthroughSrc = safeHref(project.walkthroughUrl, {
    httpsOrRootOnly: true,
  });
  const effectiveViewMode =
    viewMode === 'walkthrough' && !walkthroughSrc ? 'preview' : viewMode;

  const screens = normalizeGalleryScreens(project, imageSrc);
  const safeScreenIndex =
    screens.length > 0 ? Math.min(activeScreenIndex, screens.length - 1) : 0;
  const activeScreen = screens[safeScreenIndex];
  const nextScreenSrc =
    screens.length > 1 ? screens[(safeScreenIndex + 1) % screens.length]?.src ?? '' : '';

  useEffect(() => {
    if (!isOpen || effectiveViewMode !== 'preview' || !nextScreenSrc) return;
    const img = new Image();
    img.src = nextScreenSrc;
  }, [isOpen, effectiveViewMode, nextScreenSrc]);

  const desktopErrorKey = activeScreen
    ? `${project.id}::${activeScreen.src}`
    : '';
  const isPrimaryFallbackFailed = Boolean(
    activeScreen && activeScreen.src === imageSrc && !showImage
  );
  const showActiveDesktopImage = Boolean(
    activeScreen &&
      !isPrimaryFallbackFailed &&
      !failedDesktopKeys[desktopErrorKey]
  );

  const projectMobileSrc =
    project.mobileImageUrl !== undefined
      ? safeHref(project.mobileImageUrl, { httpsOrRootOnly: true })
      : LEGACY_MOBILE_PREVIEW_BY_PROJECT[project.id] ?? '';

  const activeMobileSrc =
    activeScreen?.mobileSrc || (safeScreenIndex === 0 ? projectMobileSrc : '');
  const mobileErrorKey = activeMobileSrc
    ? `${project.id}::${activeMobileSrc}`
    : '';
  const hasValidMobile = Boolean(
    effectiveViewMode === 'preview' &&
      showActiveDesktopImage &&
      activeMobileSrc &&
      !failedMobileKeys[mobileErrorKey]
  );

  const videoErrorKey = walkthroughSrc
    ? `${project.id}::${walkthroughSrc}`
    : '';
  const hasVideoError = Boolean(
    videoErrorKey && failedVideoKeys[videoErrorKey]
  );

  const desktopAlt =
    screens.length > 1 && activeScreen
      ? `${project.title} — ${activeScreen.label} desktop screenshot`
      : `${project.title} desktop screenshot`;
  const mobileAlt =
    screens.length > 1 && activeScreen
      ? `${project.title} — ${activeScreen.label} mobile screenshot`
      : `${project.title} mobile screenshot`;

  return (
    <div className="overflow-hidden rounded-lg bg-white ring-1 ring-zinc-950/[0.08] dark:bg-[#111113] dark:ring-white/[0.1]">
      <div className="flex flex-nowrap items-center justify-between gap-2 border-b border-zinc-950/[0.08] bg-[#FCFCFB] px-3 py-1.5 dark:border-white/[0.09] dark:bg-[#0D0D10] sm:py-2">
        <div className="hidden min-w-0 items-center gap-2 sm:flex">
          <span className="flex items-center gap-1" aria-hidden="true">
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
          className={`grid w-full shrink-0 flex-nowrap rounded-md bg-white p-0.5 ring-1 ring-zinc-950/[0.08] dark:bg-[#141417] dark:ring-white/[0.1] sm:inline-flex sm:w-auto ${
            walkthroughSrc ? 'grid-cols-[auto_1fr_1fr]' : 'grid-cols-2'
          }`}
        >
          <button
            type="button"
            aria-pressed={effectiveViewMode === 'preview'}
            onClick={() => setViewMode('preview')}
            className={`min-h-[44px] touch-manipulation whitespace-nowrap rounded px-1.5 text-[11px] font-medium transition-colors duration-150 motion-reduce:transition-none sm:min-h-[30px] sm:px-2.5 sm:text-[11px] ${
              effectiveViewMode === 'preview'
                ? 'bg-zinc-950 text-white dark:bg-zinc-100 dark:text-zinc-950'
                : 'text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-zinc-50'
            }`}
          >
            Preview
          </button>
          {walkthroughSrc && (
            <button
              type="button"
              aria-pressed={effectiveViewMode === 'walkthrough'}
              onClick={() => setViewMode('walkthrough')}
              className={`min-h-[44px] touch-manipulation whitespace-nowrap rounded px-1.5 text-[11px] font-medium transition-colors duration-150 motion-reduce:transition-none sm:min-h-[30px] sm:px-2.5 sm:text-[11px] ${
                effectiveViewMode === 'walkthrough'
                  ? 'bg-zinc-950 text-white dark:bg-zinc-100 dark:text-zinc-950'
                  : 'text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-zinc-50'
              }`}
            >
              Walkthrough
            </button>
          )}
          <button
            type="button"
            aria-pressed={effectiveViewMode === 'architecture'}
            onClick={() => setViewMode('architecture')}
            className={`min-h-[44px] touch-manipulation whitespace-nowrap rounded px-1.5 text-[11px] font-medium transition-colors duration-150 motion-reduce:transition-none sm:min-h-[30px] sm:px-2.5 sm:text-[11px] ${
              effectiveViewMode === 'architecture'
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
          effectiveViewMode === 'architecture'
            ? 'min-h-[300px]'
            : effectiveViewMode === 'preview' && hasInteractivePreview
              ? 'min-h-[400px]'
              : 'aspect-[16/10]'
        }`}
      >
        {effectiveViewMode === 'architecture' ? (
          <Suspense
            fallback={
              <div className="flex h-full min-h-[240px] w-full items-center justify-center bg-[#FCFCFB] font-mono text-[11px] text-zinc-500 dark:bg-[#0D0D10] dark:text-zinc-400">
                Loading architecture diagram...
              </div>
            }
          >
            <LazyProjectArchitectureDiagram projectId={project.id} />
          </Suspense>
        ) : effectiveViewMode === 'preview' && hasDemo ? (
          <Suspense
            fallback={
              <div className="flex h-[400px] w-full items-center justify-center bg-[#FCFCFB] font-mono text-[11px] text-zinc-500 dark:bg-[#0D0D10] dark:text-zinc-400">
                Loading interactive preview...
              </div>
            }
          >
            <LazyProjectDemoFrame
              projectId={project.id}
              mobileImageUrl={project.mobileImageUrl}
              imageUrl={imageSrc}
              title={project.title}
            />
          </Suspense>
        ) : effectiveViewMode === 'preview' && hasDevToolPreview ? (
          <Suspense
            fallback={
              <div className="flex h-[400px] w-full items-center justify-center bg-[#FCFCFB] font-mono text-[11px] text-zinc-500 dark:bg-[#0D0D10] dark:text-zinc-400">
                Loading interactive preview...
              </div>
            }
          >
            <LazyDevToolInteractivePreview
              projectId={
                project.id as 'antigravity-context-tracker' | 'matter'
              }
            />
          </Suspense>
        ) : effectiveViewMode === 'walkthrough' && walkthroughSrc ? (
          hasVideoError ? (
            <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-[#FCFCFB] px-6 text-center dark:bg-[#0D0D10]">
              <Film
                className="h-5 w-5 text-zinc-400 dark:text-zinc-500"
                aria-hidden="true"
              />
              <p className="text-xs font-medium text-zinc-950 dark:text-zinc-100">
                Walkthrough video unavailable
              </p>
              <p className="max-w-[36ch] font-mono text-[11px] text-zinc-500 dark:text-zinc-400">
                Switch to Preview or Architecture to inspect this project.
              </p>
            </div>
          ) : (
            <video
              key={walkthroughSrc}
              src={walkthroughSrc}
              poster={imageSrc || undefined}
              controls
              playsInline
              muted
              preload="metadata"
              aria-label={`${project.title} walkthrough video`}
              onKeyDown={(e) => {
                if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
                  e.stopPropagation();
                }
              }}
              onError={() =>
                setFailedVideoKeys((prev) => ({
                  ...prev,
                  [videoErrorKey]: true,
                }))
              }
              className="h-full w-full bg-zinc-950 object-contain"
            />
          )
        ) : showActiveDesktopImage && activeScreen ? (
          <>
            {hasValidMobile && mobileFrameMode === 'mobile' ? (
              <div className="flex h-full w-full items-center justify-center bg-[#FCFCFB] p-3 dark:bg-[#0D0D10] sm:hidden">
                <div className="aspect-[9/16] h-full overflow-hidden rounded-md bg-white p-[3px] ring-1 ring-zinc-950/15 dark:bg-[#141417] dark:ring-white/20">
                  <img
                    src={activeMobileSrc}
                    alt={mobileAlt}
                    width={390}
                    height={693}
                    decoding="async"
                    onError={() =>
                      setFailedMobileKeys((prev) => ({
                        ...prev,
                        [mobileErrorKey]: true,
                      }))
                    }
                    className="h-full w-full rounded-[3px] object-cover object-top"
                  />
                </div>
              </div>
            ) : null}

            <img
              key={activeScreen.src}
              src={activeScreen.src}
              alt={desktopAlt}
              width={1280}
              height={800}
              decoding="async"
              fetchPriority="high"
              onError={() => {
                if (desktopErrorKey) {
                  setFailedDesktopKeys((prev) => ({
                    ...prev,
                    [desktopErrorKey]: true,
                  }));
                }
                if (activeScreen.src === imageSrc) {
                  onImageError(project.id);
                }
              }}
              className={`h-full w-full object-cover object-top ${
                hasValidMobile && mobileFrameMode === 'mobile'
                  ? 'hidden sm:block'
                  : 'block'
              }`}
            />

            {hasValidMobile && (
              <div className="pointer-events-none absolute right-3 bottom-3 hidden w-[23%] overflow-hidden rounded-md bg-white p-[3px] ring-1 ring-zinc-950/20 dark:bg-[#141417] dark:ring-white/25 sm:block">
                <div className="flex items-center justify-center border-b border-zinc-950/[0.06] py-1 dark:border-white/[0.08]">
                  <span className="h-[2px] w-5 rounded-full bg-zinc-950/25 dark:bg-white/25" />
                </div>
                <div className="aspect-[9/16] w-full overflow-hidden rounded-[3px] bg-zinc-100 dark:bg-zinc-950">
                  <img
                    src={activeMobileSrc}
                    alt={mobileAlt}
                    width={390}
                    height={693}
                    loading="lazy"
                    decoding="async"
                    onError={() =>
                      setFailedMobileKeys((prev) => ({
                        ...prev,
                        [mobileErrorKey]: true,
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

      {effectiveViewMode === 'preview' && !hasInteractivePreview && screens.length > 1 && (
        <ProjectGalleryStrip
          screens={screens}
          activeIndex={safeScreenIndex}
          onSelect={setActiveScreenIndex}
          mobileToggle={
            hasValidMobile
              ? {
                  isMobile: mobileFrameMode === 'mobile',
                  onToggle: () =>
                    setMobileFrameMode((prev) =>
                      prev === 'desktop' ? 'mobile' : 'desktop'
                    ),
                }
              : undefined
          }
        />
      )}

      {effectiveViewMode === 'preview' && !hasInteractivePreview && screens.length <= 1 && hasValidMobile && (
        <div className="flex items-center justify-between border-t border-zinc-950/[0.08] bg-[#FCFCFB] px-3 py-1.5 dark:border-white/[0.09] dark:bg-[#0D0D10] sm:hidden">
          <span className="font-mono text-[11px] text-zinc-500 dark:text-zinc-400">
            {mobileFrameMode === 'desktop' ? 'Desktop preview' : 'Mobile preview'}
          </span>
          <button
            type="button"
            onClick={() =>
              setMobileFrameMode((prev) =>
                prev === 'desktop' ? 'mobile' : 'desktop'
              )
            }
            className="inline-flex min-h-[44px] touch-manipulation items-center rounded-md bg-white px-3 font-mono text-xs font-medium text-zinc-950 ring-1 ring-zinc-950/[0.1] transition-colors hover:bg-zinc-50 dark:bg-[#141417] dark:text-zinc-100 dark:ring-white/[0.12] dark:hover:bg-zinc-800"
          >
            {mobileFrameMode === 'desktop' ? 'Mobile view' : 'Desktop view'}
          </button>
        </div>
      )}
    </div>
  );
}
