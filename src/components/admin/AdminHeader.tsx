import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type RefObject,
} from 'react';
import {
  AlertCircle,
  Check,
  Download,
  ExternalLink,
  Lock,
  Moon,
  MoreHorizontal,
  RotateCcw,
  Save,
  Sun,
  Upload,
} from 'lucide-react';
import { getShortcutLabel } from '../../utils/platform';
import { toggleColorScheme } from '../../utils/theme';
import {
  ADMIN_PRIMARY_BTN_CLASS,
  ADMIN_SECONDARY_BTN_CLASS,
} from './adminShared';

export type EditorStatus = { kind: 'success' | 'error'; text: string } | null;

export interface AdminHeaderProps {
  initials: string;
  status: EditorStatus;
  dirty: boolean;
  saving: boolean;
  activeErrorCount: number;
  statusRef: RefObject<HTMLDivElement | null>;
  fileInputRef: RefObject<HTMLInputElement | null>;
  onSave: () => void;
  onViewSite: () => void;
  onExport: () => void;
  onImport: (e: ChangeEvent<HTMLInputElement>) => void;
  onReset: () => void;
  onLock: () => void;
}

export function AdminHeader({
  initials,
  status,
  dirty,
  saving,
  activeErrorCount,
  statusRef,
  fileInputRef,
  onSave,
  onViewSite,
  onExport,
  onImport,
  onReset,
  onLock,
}: AdminHeaderProps) {
  const [toolsOpen, setToolsOpen] = useState(false);
  const [saveShortcut] = useState(() =>
    getShortcutLabel().startsWith('⌘') ? '⌘S' : 'Ctrl+S'
  );
  const toolsContainerRef = useRef<HTMLDivElement>(null);
  const toolsButtonRef = useRef<HTMLButtonElement>(null);
  const toolsMenuRef = useRef<HTMLDivElement>(null);
  const pendingMenuFocusRef = useRef<'first' | 'last'>('first');
  const toolsMenuId = 'studio-tools-menu';

  useEffect(() => {
    if (!toolsOpen) return;

    const getMenuItems = () =>
      Array.from(
        toolsMenuRef.current?.querySelectorAll<HTMLButtonElement>('[role="menuitem"]') ?? []
      );

    const initialItems = getMenuItems();
    const initialTarget =
      pendingMenuFocusRef.current === 'last'
        ? initialItems[initialItems.length - 1]
        : initialItems[0];
    pendingMenuFocusRef.current = 'first';
    initialTarget?.focus();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setToolsOpen(false);
        toolsButtonRef.current?.focus();
        return;
      }

      if (e.key === 'Tab') {
        setToolsOpen(false);
        toolsButtonRef.current?.focus();
        return;
      }

      const menuItems = getMenuItems();
      if (menuItems.length === 0) return;

      const currentIdx = menuItems.indexOf(
        document.activeElement as HTMLButtonElement
      );

      if (e.key === 'ArrowDown') {
        e.preventDefault();
        const nextIdx = currentIdx < 0 ? 0 : (currentIdx + 1) % menuItems.length;
        menuItems[nextIdx]?.focus();
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        const prevIdx =
          currentIdx < 0
            ? menuItems.length - 1
            : (currentIdx - 1 + menuItems.length) % menuItems.length;
        menuItems[prevIdx]?.focus();
      } else if (e.key === 'Home') {
        e.preventDefault();
        menuItems[0]?.focus();
      } else if (e.key === 'End') {
        e.preventDefault();
        menuItems[menuItems.length - 1]?.focus();
      }
    };

    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as Node | null;
      if (target && !toolsContainerRef.current?.contains(target)) {
        setToolsOpen(false);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    document.addEventListener('pointerdown', onPointerDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('pointerdown', onPointerDown);
    };
  }, [toolsOpen]);

  return (
    <header className="sticky top-0 z-30 border-b border-zinc-950/[0.08] bg-[#FCFCFB]/95 backdrop-blur-md dark:border-white/[0.09] dark:bg-[#09090B]/95">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-3 px-4 sm:h-16 sm:px-6">
        <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
          <span className="inline-flex h-7 min-w-7 shrink-0 items-center justify-center rounded-md bg-zinc-950 px-1.5 font-mono text-[11px] font-medium text-white dark:bg-zinc-100 dark:text-zinc-950">
            {initials.trim() || 'KST'}
          </span>

          <div className="flex min-w-0 items-baseline gap-2">
            <h1 className="truncate text-sm font-medium tracking-[-0.015em] text-zinc-950 dark:text-zinc-50">
              Portfolio Studio
            </h1>
            <span className="hidden font-mono text-[11px] text-zinc-500 dark:text-zinc-400 sm:inline">
              /kurtaccess
            </span>
          </div>

          <div
            ref={statusRef}
            tabIndex={-1}
            role="status"
            aria-live="polite"
            className="hidden min-w-0 items-center rounded-md focus:outline-none focus-visible:ring-2 focus-visible:ring-zinc-950 dark:focus-visible:ring-zinc-100 md:inline-flex"
          >
            {status?.kind === 'error' ? (
              <span className="inline-flex max-w-[18rem] items-center gap-1.5 truncate rounded-md bg-red-50 px-2 py-0.5 font-mono text-[11px] text-red-700 ring-1 ring-red-700/20 dark:bg-red-950/40 dark:text-red-400 dark:ring-red-500/30">
                <AlertCircle className="h-3 w-3 shrink-0" aria-hidden="true" />
                <span className="truncate">{status.text}</span>
              </span>
            ) : dirty ? (
              <span className="inline-flex items-center gap-1.5 rounded-md bg-amber-50 px-2 py-0.5 font-mono text-[11px] tabular-nums text-amber-900 ring-1 ring-amber-900/15 dark:bg-amber-950/40 dark:text-amber-300 dark:ring-amber-400/25">
                <span
                  aria-hidden="true"
                  className="h-1.5 w-1.5 rounded-full bg-amber-600 dark:bg-amber-400"
                />
                <span>
                  Unsaved
                  {activeErrorCount > 0
                    ? ` · ${activeErrorCount} error${activeErrorCount === 1 ? '' : 's'}`
                    : ''}
                </span>
              </span>
            ) : status ? (
              <span className="inline-flex items-center gap-1.5 rounded-md bg-white px-2 py-0.5 font-mono text-[11px] text-zinc-700 ring-1 ring-zinc-950/[0.1] dark:bg-[#141417] dark:text-zinc-300 dark:ring-white/[0.12]">
                <Check className="h-3 w-3 shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                <span className="truncate">{status.text}</span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 px-1 font-mono text-[11px] text-zinc-500 dark:text-zinc-400">
                <span
                  aria-hidden="true"
                  className="h-1.5 w-1.5 rounded-full bg-emerald-600 dark:bg-emerald-400"
                />
                <span>Synced</span>
              </span>
            )}
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={toggleColorScheme}
            data-theme-toggle="true"
            className="inline-flex h-11 w-11 items-center justify-center rounded-md bg-white text-zinc-600 ring-1 ring-zinc-950/[0.1] transition-[color,background-color,box-shadow,transform] duration-150 ease-out hover:bg-zinc-50 hover:text-zinc-950 hover:ring-zinc-950/25 active:scale-[0.98] motion-reduce:transition-none motion-reduce:transform-none dark:bg-[#141417] dark:text-zinc-400 dark:ring-white/[0.12] dark:hover:bg-zinc-900 dark:hover:text-zinc-50 dark:hover:ring-white/25 sm:h-9 sm:w-9"
          >
            <span className="inline-flex items-center justify-center dark:hidden">
              <Moon className="h-4 w-4" aria-hidden="true" />
              <span className="sr-only">Switch to dark theme</span>
            </span>
            <span className="hidden items-center justify-center dark:inline-flex">
              <Sun className="h-4 w-4" aria-hidden="true" />
              <span className="sr-only">Switch to light theme</span>
            </span>
          </button>

          <div ref={toolsContainerRef} className="relative">
            <button
              ref={toolsButtonRef}
              type="button"
              onClick={() => {
                pendingMenuFocusRef.current = 'first';
                setToolsOpen((prev) => !prev);
              }}
              onKeyDown={(e) => {
                if (!toolsOpen && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
                  e.preventDefault();
                  pendingMenuFocusRef.current = e.key === 'ArrowUp' ? 'last' : 'first';
                  setToolsOpen(true);
                }
              }}
              aria-expanded={toolsOpen}
              aria-haspopup="menu"
              aria-controls={toolsOpen ? toolsMenuId : undefined}
              aria-label="Studio tools"
              className={`${ADMIN_SECONDARY_BTN_CLASS} h-11 w-11 px-0 sm:h-9 sm:w-auto sm:px-3`}
            >
              <MoreHorizontal className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="hidden sm:inline">Tools</span>
            </button>

            {toolsOpen && (
              <div
                ref={toolsMenuRef}
                id={toolsMenuId}
                role="menu"
                aria-label="Studio tools"
                className="absolute right-0 mt-1.5 w-52 overflow-hidden rounded-lg bg-white p-1 shadow-[0_20px_50px_rgba(9,9,11,0.14)] ring-1 ring-zinc-950/[0.1] dark:bg-[#141417] dark:shadow-[0_20px_50px_rgba(0,0,0,0.68)] dark:ring-white/[0.12]"
              >
                <button
                  type="button"
                  role="menuitem"
                  tabIndex={-1}
                  onClick={() => {
                    setToolsOpen(false);
                    toolsButtonRef.current?.focus();
                    onExport();
                  }}
                  className="flex min-h-[44px] w-full items-center gap-2.5 rounded-md px-2.5 py-1.5 text-left text-xs font-medium text-zinc-700 transition-colors hover:bg-zinc-950/[0.04] hover:text-zinc-950 dark:text-zinc-300 dark:hover:bg-white/[0.06] dark:hover:text-zinc-50 sm:min-h-[38px]"
                >
                  <Download className="h-3.5 w-3.5 text-zinc-500 dark:text-zinc-400" aria-hidden="true" />
                  <span>Export portfolio.json</span>
                </button>
                <button
                  type="button"
                  role="menuitem"
                  tabIndex={-1}
                  onClick={() => {
                    setToolsOpen(false);
                    fileInputRef.current?.click();
                  }}
                  className="flex min-h-[44px] w-full items-center gap-2.5 rounded-md px-2.5 py-1.5 text-left text-xs font-medium text-zinc-700 transition-colors hover:bg-zinc-950/[0.04] hover:text-zinc-950 dark:text-zinc-300 dark:hover:bg-white/[0.06] dark:hover:text-zinc-50 sm:min-h-[38px]"
                >
                  <Upload className="h-3.5 w-3.5 text-zinc-500 dark:text-zinc-400" aria-hidden="true" />
                  <span>Import JSON...</span>
                </button>
                <div
                  role="separator"
                  className="my-1 h-px bg-zinc-950/[0.08] dark:bg-white/[0.08]"
                />
                <button
                  type="button"
                  role="menuitem"
                  tabIndex={-1}
                  onClick={() => {
                    setToolsOpen(false);
                    onReset();
                  }}
                  className="flex min-h-[44px] w-full items-center gap-2.5 rounded-md px-2.5 py-1.5 text-left text-xs font-medium text-zinc-700 transition-colors hover:bg-red-50 hover:text-red-700 dark:text-zinc-300 dark:hover:bg-red-950/35 dark:hover:text-red-400 sm:min-h-[38px]"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Reset to Defaults</span>
                </button>
                <button
                  type="button"
                  role="menuitem"
                  tabIndex={-1}
                  onClick={() => {
                    setToolsOpen(false);
                    onLock();
                  }}
                  className="flex min-h-[44px] w-full items-center gap-2.5 rounded-md px-2.5 py-1.5 text-left text-xs font-medium text-zinc-700 transition-colors hover:bg-zinc-950/[0.04] hover:text-zinc-950 dark:text-zinc-300 dark:hover:bg-white/[0.06] dark:hover:text-zinc-50 sm:min-h-[38px]"
                >
                  <Lock className="h-3.5 w-3.5 text-zinc-500 dark:text-zinc-400" aria-hidden="true" />
                  <span>Lock Editor</span>
                </button>
              </div>
            )}
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            tabIndex={-1}
            aria-hidden="true"
            onChange={onImport}
            className="sr-only"
          />

          <button
            type="button"
            onClick={onViewSite}
            aria-label="View live site"
            className={`${ADMIN_SECONDARY_BTN_CLASS} h-11 w-11 px-0 sm:h-9 sm:w-auto sm:px-3`}
          >
            <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span className="hidden sm:inline">View Site</span>
          </button>

          <button
            type="button"
            onClick={onSave}
            disabled={saving}
            className={`${ADMIN_PRIMARY_BTN_CLASS} h-11 px-3 sm:h-9 sm:px-3.5`}
          >
            <Save className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{saving ? 'Saving...' : 'Save'}</span>
            {dirty && !saving && (
              <span
                aria-hidden="true"
                className="h-1.5 w-1.5 rounded-full bg-amber-400 dark:bg-amber-600"
              />
            )}
            <kbd className="hidden rounded border border-white/20 px-1 py-0.5 font-mono text-[10px] font-normal text-zinc-300 dark:border-zinc-950/25 dark:text-zinc-700 lg:inline">
              {saveShortcut}
            </kbd>
          </button>
        </div>
      </div>

      {(status || dirty) && (
        <div className="border-t border-zinc-950/[0.06] px-4 py-1.5 dark:border-white/[0.07] md:hidden">
          {status?.kind === 'error' ? (
            <p className="flex items-center gap-1.5 font-mono text-[11px] text-red-700 dark:text-red-400">
              <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span className="truncate">{status.text}</span>
            </p>
          ) : dirty ? (
            <p className="flex items-center gap-1.5 font-mono text-[11px] tabular-nums text-amber-800 dark:text-amber-300">
              <span className="h-1.5 w-1.5 rounded-full bg-amber-600 dark:bg-amber-400" aria-hidden="true" />
              <span>
                Unsaved changes
                {activeErrorCount > 0
                  ? ` · ${activeErrorCount} error${activeErrorCount === 1 ? '' : 's'}`
                  : ''}
              </span>
            </p>
          ) : (
            status && (
              <p className="flex items-center gap-1.5 font-mono text-[11px] text-zinc-600 dark:text-zinc-400">
                <Check className="h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                <span className="truncate">{status.text}</span>
              </p>
            )
          )}
        </div>
      )}
    </header>
  );
}
