import { useEffect, useMemo, useRef, useState } from 'react';
import { Lock, Maximize2, X } from 'lucide-react';
import { useDialogBackdropClose } from '../../hooks/useDialogBackdropClose';
import { toast } from '../../utils/toast';
import { DEMO_SPECS } from './demoSpecs';

export interface ProjectDemoFrameProps {
  projectId: string;
  mobileImageUrl?: string;
  imageUrl?: string;
  title?: string;
}

const DESKTOP_CANVAS_WIDTH = 1280;
const COMPACT_STAGE_HEIGHT = 420;
const MOBILE_MEDIA_QUERY = '(max-width: 639px)';

const prefetchedDemoUrls = new Set<string>();

function prefetchDemoUrl(url: string) {
  if (!url || prefetchedDemoUrls.has(url) || typeof document === 'undefined') {
    return;
  }
  prefetchedDemoUrls.add(url);
  const link = document.createElement('link');
  if (link.relList?.supports?.('prefetch')) {
    link.rel = 'prefetch';
    link.as = 'document';
    link.href = url;
    document.head.appendChild(link);
    return;
  }
  void fetch(url, { credentials: 'same-origin' }).catch(() => {});
}

function DemoLoadingChrome({
  isLoading,
  hasLoadedOnce,
}: {
  isLoading: boolean;
  hasLoadedOnce: boolean;
}) {
  if (!isLoading) return null;

  return (
    <>
      <div
        role="progressbar"
        aria-label="Loading interactive preview"
        aria-busy="true"
        className="pointer-events-none absolute inset-x-0 top-0 z-20 h-[2px] overflow-hidden bg-zinc-950/[0.08] dark:bg-white/[0.1]"
      >
        <div className="h-full w-1/2 animate-pulse bg-zinc-950 motion-reduce:animate-none dark:bg-zinc-100" />
      </div>

      {!hasLoadedOnce && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-10 flex flex-col gap-4 bg-[#FCFCFB] p-5 dark:bg-[#0D0D10]"
        >
          <div className="flex items-center justify-between gap-3">
            <div className="h-4 w-32 animate-pulse rounded-md bg-zinc-950/[0.07] motion-reduce:animate-none dark:bg-white/[0.08]" />
            <div className="flex items-center gap-2">
              <div className="h-4 w-16 animate-pulse rounded-md bg-zinc-950/[0.05] motion-reduce:animate-none dark:bg-white/[0.06]" />
              <div className="h-4 w-16 animate-pulse rounded-md bg-zinc-950/[0.05] motion-reduce:animate-none dark:bg-white/[0.06]" />
            </div>
          </div>
          <div className="grid flex-1 grid-cols-12 gap-3">
            <div className="col-span-3 animate-pulse rounded-md bg-zinc-950/[0.05] motion-reduce:animate-none dark:bg-white/[0.06]" />
            <div className="col-span-9 flex flex-col gap-3">
              <div className="h-24 animate-pulse rounded-md bg-zinc-950/[0.06] motion-reduce:animate-none dark:bg-white/[0.07]" />
              <div className="grid flex-1 grid-cols-2 gap-3">
                <div className="animate-pulse rounded-md bg-zinc-950/[0.05] motion-reduce:animate-none dark:bg-white/[0.06]" />
                <div className="animate-pulse rounded-md bg-zinc-950/[0.05] motion-reduce:animate-none dark:bg-white/[0.06]" />
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

/** Interactive frozen real-app viewer with Role Switcher, native app sidebar navigation, read-only toast bridge, and fullscreen Expand modal. */
export function ProjectDemoFrame({
  projectId,
  mobileImageUrl,
  imageUrl,
  title,
}: ProjectDemoFrameProps) {
  const spec = DEMO_SPECS[projectId];
  const initialRole = spec?.roles[0];
  const [roleId, setRoleId] = useState(initialRole?.id ?? '');
  const [iframeMountState, setIframeMountState] = useState(() => ({
    projectId,
    file: initialRole?.entryFile ?? '',
  }));
  const [isExpanded, setIsExpanded] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [hasLoadedOnce, setHasLoadedOnce] = useState(false);
  const [containerWidth, setContainerWidth] = useState(560);
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      ? window.matchMedia(MOBILE_MEDIA_QUERY).matches
      : false
  );

  const stageWrapRef = useRef<HTMLDivElement>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const compactIframeRef = useRef<HTMLIFrameElement>(null);
  const expandedIframeRef = useRef<HTMLIFrameElement>(null);
  const currentFileRef = useRef(initialRole?.entryFile ?? '');

  useEffect(() => {
    if (
      typeof window === 'undefined' ||
      typeof window.matchMedia !== 'function'
    ) {
      return;
    }
    const mql = window.matchMedia(MOBILE_MEDIA_QUERY);
    const syncMobile = () => setIsMobile(mql.matches);
    syncMobile();
    mql.addEventListener('change', syncMobile);
    window.addEventListener('resize', syncMobile);
    return () => {
      mql.removeEventListener('change', syncMobile);
      window.removeEventListener('resize', syncMobile);
    };
  }, []);

  useEffect(() => {
    const first = spec?.roles[0];
    const nextFile = first?.entryFile ?? '';
    setRoleId(first?.id ?? '');
    setIframeMountState({ projectId, file: nextFile });
    currentFileRef.current = nextFile;
    setIsExpanded(false);
    setIsLoading(true);
    setHasLoadedOnce(false);
  }, [projectId, spec]);

  useEffect(() => {
    const node = stageWrapRef.current;
    if (!node || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver((entries) => {
      const width = entries[0]?.contentRect.width;
      if (width && width > 0) setContainerWidth(width);
    });
    ro.observe(node);
    return () => ro.disconnect();
  }, [isMobile]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (isExpanded) {
      if (!dialog.open) {
        try {
          dialog.showModal();
        } catch {
          // Ignore if already open.
        }
      }
    } else if (dialog.open) {
      dialog.close();
    }
  }, [isExpanded]);

  useDialogBackdropClose(dialogRef);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const onClose = () => {
      setIsExpanded((prev) => {
        if (!prev) return false;
        if (currentFileRef.current) {
          setIframeMountState({ projectId, file: currentFileRef.current });
        }
        setIsLoading(true);
        setHasLoadedOnce(false);
        return false;
      });
    };
    dialog.addEventListener('close', onClose);
    return () => dialog.removeEventListener('close', onClose);
  }, [projectId]);

  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return;
      const payload = event.data as {
        type?: string;
        project?: string;
        role?: string;
        file?: string;
        action?: string;
      } | null;
      if (!payload || payload.project !== projectId) return;

      if (payload.type === 'demo:navigate') {
        if (payload.role) setRoleId(payload.role);
        if (payload.file) currentFileRef.current = payload.file;
        setIsLoading(true);
        return;
      }

      if (payload.type === 'demo:ready') {
        if (payload.role) setRoleId(payload.role);
        if (payload.file) currentFileRef.current = payload.file;
        setIsLoading(false);
        setHasLoadedOnce(true);
        return;
      }

      if (payload.type === 'demo:readonly') {
        const label = payload.action?.trim() || 'This action';
        toast.info('Read-only preview', {
          id: 'demo-readonly',
          description: `${label} is disabled in preview mode.`,
        });
      }
    };

    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [projectId]);

  const activeRole = useMemo(
    () => spec?.roles.find((r) => r.id === roleId) ?? spec?.roles[0],
    [spec, roleId]
  );

  if (!spec || !activeRole) return null;

  const effectiveIframeFile =
    iframeMountState.projectId === projectId
      ? iframeMountState.file
      : spec.roles[0]?.entryFile ?? '';
  const iframeSrc = `/demos/${spec.projectId}/${effectiveIframeFile || activeRole.entryFile}`;
  const scale = Math.min(1, containerWidth / DESKTOP_CANVAS_WIDTH);
  const scaledIframeHeight = Math.round(COMPACT_STAGE_HEIGHT / scale);

  const handleSelectRole = (nextRoleId: string) => {
    const target = spec.roles.find((r) => r.id === nextRoleId);
    if (!target) return;
    const nextFile = target.entryFile;
    if (roleId === target.id && currentFileRef.current === nextFile) {
      return;
    }
    setRoleId(target.id);
    currentFileRef.current = nextFile;
    setIsLoading(true);
    const nextUrl = `/demos/${spec.projectId}/${nextFile}`;
    const activeIframe = isExpanded
      ? expandedIframeRef.current
      : compactIframeRef.current;
    if (activeIframe?.contentWindow) {
      try {
        activeIframe.contentWindow.location.replace(nextUrl);
        return;
      } catch {
        // Fall through to src prop update if contentWindow is unavailable.
      }
    }
    setIframeMountState({ projectId: spec.projectId, file: nextFile });
  };

  const handleToggleExpand = (nextExpanded: boolean) => {
    if (currentFileRef.current) {
      setIframeMountState({
        projectId: spec.projectId,
        file: currentFileRef.current,
      });
    }
    setIsLoading(true);
    setHasLoadedOnce(false);
    setIsExpanded(nextExpanded);
  };

  const handleIframeLoad = () => {
    setIsLoading(false);
    setHasLoadedOnce(true);
  };

  const previewImageUrl = mobileImageUrl || imageUrl;
  const previewTitle = title || spec.appTitle;

  const renderRoleBar = (expandedMode: boolean) => (
    <div className="flex items-center justify-between gap-2 border-b border-zinc-950/[0.08] bg-[#FCFCFB] px-2.5 py-2 dark:border-white/[0.09] dark:bg-[#0D0D10] sm:flex-wrap sm:px-3">
      <div
        className="flex min-w-0 flex-1 flex-nowrap items-center gap-1 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:flex-initial sm:flex-wrap sm:overflow-visible"
        role="tablist"
        aria-label="User role"
      >
        {spec.roles.map((role) => {
          const isSelected = role.id === activeRole.id;
          const roleUrl = `/demos/${spec.projectId}/${role.entryFile}`;
          const handlePrefetch = () => {
            if (!isSelected) {
              prefetchDemoUrl(roleUrl);
            }
          };
          return (
            <button
              key={role.id}
              type="button"
              role="tab"
              aria-selected={isSelected}
              onClick={() => handleSelectRole(role.id)}
              onMouseEnter={handlePrefetch}
              onFocus={handlePrefetch}
              className={`min-h-[30px] shrink-0 whitespace-nowrap rounded-md px-2.5 text-[11px] font-medium transition-colors sm:min-h-[28px] ${
                isSelected
                  ? 'bg-zinc-950 text-white dark:bg-zinc-100 dark:text-zinc-950'
                  : 'bg-white text-zinc-600 ring-1 ring-zinc-950/[0.08] hover:text-zinc-950 dark:bg-[#141417] dark:text-zinc-400 dark:ring-white/[0.1] dark:hover:text-zinc-100'
              }`}
            >
              {role.label}
            </button>
          );
        })}
      </div>

      <div className="flex shrink-0 items-center gap-1.5">
        <span className="hidden items-center gap-1 rounded bg-zinc-950/[0.05] px-2 py-1 font-mono text-[10px] text-zinc-600 dark:bg-white/[0.08] dark:text-zinc-400 sm:inline-flex">
          <Lock className="h-2.5 w-2.5" aria-hidden="true" />
          <span>Read-Only</span>
        </span>
        {expandedMode ? (
          <button
            type="button"
            onClick={() => handleToggleExpand(false)}
            aria-label="Close expanded interactive preview"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-white text-zinc-700 ring-1 ring-zinc-950/[0.12] transition-colors hover:text-zinc-950 dark:bg-[#141417] dark:text-zinc-300 dark:ring-white/[0.14] dark:hover:text-zinc-50 sm:h-7 sm:w-7"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        ) : (
          !isMobile && (
            <button
              type="button"
              onClick={() => handleToggleExpand(true)}
              aria-label="Expand interactive preview fullscreen"
              className="inline-flex min-h-[28px] items-center gap-1 rounded-md bg-white px-2 font-mono text-[10px] font-medium text-zinc-700 ring-1 ring-zinc-950/[0.1] transition-colors hover:bg-zinc-50 hover:text-zinc-950 dark:bg-[#141417] dark:text-zinc-300 dark:ring-white/[0.12] dark:hover:bg-zinc-900 dark:hover:text-zinc-50"
            >
              <Maximize2 className="h-3 w-3" aria-hidden="true" />
              <span>Expand</span>
            </button>
          )
        )}
      </div>
    </div>
  );

  return (
    <div className="flex flex-col bg-[#FCFCFB] dark:bg-[#0D0D10]">
      {renderRoleBar(false)}

      {isMobile ? (
        <div className="flex flex-col gap-3 bg-[#FCFCFB] p-3 dark:bg-[#0D0D10]">
          <div className="relative aspect-[16/10] w-full overflow-hidden rounded-md bg-white ring-1 ring-zinc-950/[0.08] dark:bg-[#141417] dark:ring-white/[0.1]">
            {previewImageUrl ? (
              <img
                src={previewImageUrl}
                alt={`${previewTitle} — ${activeRole.label} preview`}
                className="h-full w-full object-cover object-top"
              />
            ) : (
              <div className="flex h-full w-full flex-col items-center justify-center gap-1 px-4 text-center">
                <span className="text-xs font-medium text-zinc-900 dark:text-zinc-100">
                  {previewTitle}
                </span>
                <span className="font-mono text-[10px] text-zinc-500 dark:text-zinc-400">
                  {activeRole.label}
                </span>
              </div>
            )}
          </div>
          <button
            type="button"
            onClick={() => handleToggleExpand(true)}
            className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-md bg-zinc-950 px-4 text-xs font-medium text-white transition-colors hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-950 dark:hover:bg-zinc-200"
          >
            <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Launch Interactive Preview</span>
          </button>
        </div>
      ) : (
        <div
          ref={stageWrapRef}
          style={{ height: `${COMPACT_STAGE_HEIGHT}px` }}
          className="relative w-full overflow-hidden bg-white"
        >
          {!isExpanded && (
            <>
              <DemoLoadingChrome
                isLoading={isLoading}
                hasLoadedOnce={hasLoadedOnce}
              />
              <iframe
                key={spec.projectId}
                ref={compactIframeRef}
                src={iframeSrc}
                onLoad={handleIframeLoad}
                title={`${spec.appTitle} — ${activeRole.label} preview`}
                sandbox="allow-scripts allow-same-origin"
                style={{
                  width: `${DESKTOP_CANVAS_WIDTH}px`,
                  height: `${scaledIframeHeight}px`,
                  transform: `scale(${scale})`,
                  transformOrigin: 'top left',
                }}
                className={`block border-0 bg-white transition-opacity duration-150 motion-reduce:transition-none ${
                  isLoading && hasLoadedOnce ? 'opacity-65' : 'opacity-100'
                }`}
              />
            </>
          )}
        </div>
      )}

      <dialog
        ref={dialogRef}
        aria-label={`${spec.appTitle} interactive preview`}
        className="m-0 h-[100dvh] w-screen max-h-none max-w-none overflow-hidden rounded-none bg-[#FCFCFB] p-0 text-zinc-950 shadow-[0_24px_64px_-12px_rgba(9,9,11,0.32)] ring-1 ring-zinc-950/[0.12] backdrop:bg-zinc-950/55 sm:m-auto sm:h-[min(90vh,860px)] sm:w-[min(96vw,1320px)] sm:rounded-lg dark:bg-[#0D0D10] dark:text-zinc-50 dark:shadow-[0_24px_64px_-12px_rgba(0,0,0,0.82)] dark:ring-white/[0.14] dark:backdrop:bg-black/75"
      >
        {isExpanded && (
          <div className="flex h-full flex-col">
            {renderRoleBar(true)}
            <div
              className={`relative min-h-0 flex-1 bg-white ${
                isMobile ? 'overflow-auto overscroll-contain touch-auto' : ''
              }`}
            >
              <DemoLoadingChrome
                isLoading={isLoading}
                hasLoadedOnce={hasLoadedOnce}
              />
              <iframe
                key={`expanded-${spec.projectId}`}
                ref={expandedIframeRef}
                src={iframeSrc}
                onLoad={handleIframeLoad}
                title={`${spec.appTitle} — ${activeRole.label} preview (expanded)`}
                sandbox="allow-scripts allow-same-origin"
                className={`block h-full w-full border-0 bg-white transition-opacity duration-150 motion-reduce:transition-none ${
                  isLoading && hasLoadedOnce ? 'opacity-65' : 'opacity-100'
                }`}
              />
            </div>
          </div>
        )}
      </dialog>
    </div>
  );
}
