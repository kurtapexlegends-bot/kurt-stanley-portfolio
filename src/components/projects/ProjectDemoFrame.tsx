import { useEffect, useMemo, useRef, useState } from 'react';
import { Lock, Maximize2, X } from 'lucide-react';
import { useDialogBackdropClose } from '../../hooks/useDialogBackdropClose';
import { toast } from '../../utils/toast';

export interface DemoRoleSpec {
  id: string;
  label: string;
  entryFile: string;
}

export interface ProjectDemoSpec {
  projectId: string;
  appTitle: string;
  roles: DemoRoleSpec[];
}

const DEMO_SPECS: Record<string, ProjectDemoSpec> = {
  'likhang-kamay': {
    projectId: 'likhang-kamay',
    appTitle: 'LikhangKamay',
    roles: [
      { id: 'guest', label: 'Guest', entryFile: 'guest/storefront.html' },
      { id: 'buyer', label: 'Buyer', entryFile: 'buyer/storefront.html' },
      { id: 'artisan', label: 'Artisan', entryFile: 'artisan/dashboard.html' },
      { id: 'staff', label: 'Staff', entryFile: 'staff/dashboard.html' },
      { id: 'supplier', label: 'Supplier', entryFile: 'supplier/dashboard.html' },
      { id: 'super-admin', label: 'Super Admin', entryFile: 'super-admin/dashboard.html' },
    ],
  },
  'pastil-ni-liling': {
    projectId: 'pastil-ni-liling',
    appTitle: 'Pastil ni Liling',
    roles: [
      { id: 'guest', label: 'Guest', entryFile: 'guest/storefront.html' },
      { id: 'customer', label: 'Customer', entryFile: 'customer/dashboard.html' },
      { id: 'franchisee', label: 'Branch / POS', entryFile: 'franchisee/pos-cashier.html' },
      { id: 'admin', label: 'Super Admin', entryFile: 'admin/analytics.html' },
    ],
  },
  'linggit-event-suite': {
    projectId: 'linggit-event-suite',
    appTitle: 'Linggit Event Suite',
    roles: [
      { id: 'guest', label: 'Guest', entryFile: 'guest/invitation.html' },
    ],
  },
};

export function hasProjectDemo(projectId: string): boolean {
  return Boolean(DEMO_SPECS[projectId]);
}

export interface ProjectDemoFrameProps {
  projectId: string;
}

const DESKTOP_CANVAS_WIDTH = 1280;
const COMPACT_STAGE_HEIGHT = 420;

/** Interactive frozen real-app viewer with Role Switcher, native app sidebar navigation, read-only toast bridge, and fullscreen Expand modal. */
export function ProjectDemoFrame({ projectId }: ProjectDemoFrameProps) {
  const spec = DEMO_SPECS[projectId];
  const [roleId, setRoleId] = useState(spec?.roles[0]?.id ?? '');
  const [activeFile, setActiveFile] = useState(spec?.roles[0]?.entryFile ?? '');
  const [isExpanded, setIsExpanded] = useState(false);
  const [containerWidth, setContainerWidth] = useState(560);

  const stageWrapRef = useRef<HTMLDivElement>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const first = spec?.roles[0];
    setRoleId(first?.id ?? '');
    setActiveFile(first?.entryFile ?? '');
    setIsExpanded(false);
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
  }, []);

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
    const onClose = () => setIsExpanded(false);
    dialog.addEventListener('close', onClose);
    return () => dialog.removeEventListener('close', onClose);
  }, []);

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
        if (payload.file) setActiveFile(payload.file);
        return;
      }

      if (payload.type === 'demo:ready' && payload.role) {
        setRoleId(payload.role);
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

  const iframeSrc = `/demos/${spec.projectId}/${activeFile || activeRole.entryFile}`;
  const scale = Math.min(1, containerWidth / DESKTOP_CANVAS_WIDTH);
  const scaledIframeHeight = Math.round(COMPACT_STAGE_HEIGHT / scale);

  const handleSelectRole = (nextRoleId: string) => {
    const target = spec.roles.find((r) => r.id === nextRoleId);
    if (!target) return;
    setRoleId(target.id);
    setActiveFile(target.entryFile);
  };

  const renderRoleBar = (expandedMode: boolean) => (
    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-950/[0.08] bg-[#FCFCFB] px-3 py-2 dark:border-white/[0.09] dark:bg-[#0D0D10]">
      <div
        className="flex min-w-0 flex-wrap items-center gap-1"
        role="tablist"
        aria-label="User role"
      >
        {spec.roles.map((role) => {
          const isSelected = role.id === activeRole.id;
          return (
            <button
              key={role.id}
              type="button"
              role="tab"
              aria-selected={isSelected}
              onClick={() => handleSelectRole(role.id)}
              className={`min-h-[28px] rounded-md px-2.5 text-[11px] font-medium transition-colors ${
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

      <div className="flex items-center gap-1.5">
        <span className="inline-flex items-center gap-1 rounded bg-zinc-950/[0.05] px-2 py-1 font-mono text-[10px] text-zinc-600 dark:bg-white/[0.08] dark:text-zinc-400">
          <Lock className="h-2.5 w-2.5" aria-hidden="true" />
          <span>Read-Only</span>
        </span>
        {expandedMode ? (
          <button
            type="button"
            onClick={() => setIsExpanded(false)}
            aria-label="Close expanded interactive preview"
            className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-white text-zinc-600 ring-1 ring-zinc-950/[0.1] transition-colors hover:text-zinc-950 dark:bg-[#141417] dark:text-zinc-300 dark:ring-white/[0.12] dark:hover:text-zinc-50"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setIsExpanded(true)}
            aria-label="Expand interactive preview fullscreen"
            className="inline-flex min-h-[28px] items-center gap-1 rounded-md bg-white px-2 font-mono text-[10px] font-medium text-zinc-700 ring-1 ring-zinc-950/[0.1] transition-colors hover:bg-zinc-50 hover:text-zinc-950 dark:bg-[#141417] dark:text-zinc-300 dark:ring-white/[0.12] dark:hover:bg-zinc-900 dark:hover:text-zinc-50"
          >
            <Maximize2 className="h-3 w-3" aria-hidden="true" />
            <span>Expand</span>
          </button>
        )}
      </div>
    </div>
  );

  return (
    <div className="flex flex-col bg-[#FCFCFB] dark:bg-[#0D0D10]">
      {renderRoleBar(false)}

      <div
        ref={stageWrapRef}
        style={{ height: `${COMPACT_STAGE_HEIGHT}px` }}
        className="relative w-full overflow-hidden bg-white"
      >
        {!isExpanded && (
          <iframe
            key={iframeSrc}
            src={iframeSrc}
            title={`${spec.appTitle} — ${activeRole.label} preview`}
            sandbox="allow-scripts allow-same-origin"
            style={{
              width: `${DESKTOP_CANVAS_WIDTH}px`,
              height: `${scaledIframeHeight}px`,
              transform: `scale(${scale})`,
              transformOrigin: 'top left',
            }}
            className="block border-0 bg-white"
          />
        )}
      </div>

      <dialog
        ref={dialogRef}
        aria-label={`${spec.appTitle} interactive preview`}
        className="m-auto h-[min(90vh,860px)] w-[min(96vw,1320px)] max-w-none overflow-hidden rounded-lg bg-[#FCFCFB] p-0 text-zinc-950 shadow-[0_24px_64px_-12px_rgba(9,9,11,0.32)] ring-1 ring-zinc-950/[0.12] backdrop:bg-zinc-950/55 dark:bg-[#0D0D10] dark:text-zinc-50 dark:shadow-[0_24px_64px_-12px_rgba(0,0,0,0.82)] dark:ring-white/[0.14] dark:backdrop:bg-black/75"
      >
        {isExpanded && (
          <div className="flex h-full flex-col">
            {renderRoleBar(true)}
            <div className="min-h-0 flex-1 bg-white">
              <iframe
                key={`expanded-${iframeSrc}`}
                src={iframeSrc}
                title={`${spec.appTitle} — ${activeRole.label} preview (expanded)`}
                sandbox="allow-scripts allow-same-origin"
                className="block h-full w-full border-0 bg-white"
              />
            </div>
          </div>
        )}
      </dialog>
    </div>
  );
}
