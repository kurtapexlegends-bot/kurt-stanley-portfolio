import type { ChangeEvent, RefObject } from 'react';
import {
  AlertCircle,
  Check,
  Download,
  ExternalLink,
  Lock,
  RotateCcw,
  Save,
  Upload,
} from 'lucide-react';

export type EditorStatus = { kind: 'success' | 'error'; text: string } | null;

export interface AdminHeaderProps {
  status: EditorStatus;
  dirty: boolean;
  saving: boolean;
  activeErrorCount: number;
  secondaryBtnClass: string;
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
  status,
  dirty,
  saving,
  activeErrorCount,
  secondaryBtnClass,
  statusRef,
  fileInputRef,
  onSave,
  onViewSite,
  onExport,
  onImport,
  onReset,
  onLock,
}: AdminHeaderProps) {
  return (
    <header className="border-b border-zinc-950/[0.08] bg-white sm:sticky sm:top-0 sm:z-30 sm:bg-white/95 sm:backdrop-blur-sm">
      <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-3 sm:px-6 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="rounded-md bg-[#09090B] px-2 py-0.5 font-mono text-[11px] font-medium text-white">
            /kurtaccess
          </span>
          <h1 className="text-sm font-semibold tracking-tight text-[#09090B]">
            Portfolio Editor
          </h1>
          <div
            ref={statusRef}
            tabIndex={-1}
            role="status"
            aria-live="polite"
            className="flex flex-wrap items-center gap-2 rounded-md focus:outline-none focus-visible:ring-2 focus-visible:ring-[#09090B]"
          >
            {status?.kind === 'error' ? (
              <span className="inline-flex items-center gap-1.5 rounded-md bg-red-50 px-2.5 py-1 font-mono text-[11px] font-medium text-red-700 ring-1 ring-red-700/20">
                <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{status.text}</span>
              </span>
            ) : dirty ? (
              <span className="inline-flex items-center gap-1.5 rounded-md bg-amber-50 px-2.5 py-1 font-mono text-[11px] font-medium tabular-nums text-amber-900 ring-1 ring-amber-900/20">
                <span>
                  Unsaved changes
                  {activeErrorCount > 0
                    ? ` · ${activeErrorCount} error${activeErrorCount === 1 ? '' : 's'}`
                    : ''}
                </span>
              </span>
            ) : (
              status && (
                <span className="inline-flex items-center gap-1.5 rounded-md bg-[#FCFCFB] px-2.5 py-1 font-mono text-[11px] text-[#09090B] ring-1 ring-zinc-950/[0.12]">
                  <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>{status.text}</span>
                </span>
              )
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onSave}
            disabled={saving}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-md bg-[#09090B] px-3.5 py-1.5 text-xs font-medium text-white transition-colors hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-50 sm:min-h-[36px]"
          >
            <Save className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{saving ? 'Saving...' : 'Save Changes'}</span>
          </button>

          <button type="button" onClick={onViewSite} className={secondaryBtnClass}>
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            <span>View Live Page</span>
          </button>

          <button type="button" onClick={onExport} className={secondaryBtnClass}>
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Export JSON</span>
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className={secondaryBtnClass}
          >
            <Upload className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Import JSON</span>
          </button>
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
            onClick={onReset}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-md bg-white px-3 py-1.5 text-xs font-medium text-zinc-700 ring-1 ring-zinc-950/[0.14] transition-colors hover:text-red-700 hover:ring-red-700/50 sm:min-h-[36px]"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Reset</span>
          </button>

          <button
            type="button"
            onClick={onLock}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-md bg-white px-3 py-1.5 text-xs font-medium text-zinc-700 ring-1 ring-zinc-950/[0.14] transition-colors hover:text-[#09090B] hover:ring-[#09090B] sm:min-h-[36px]"
          >
            <Lock className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Lock</span>
          </button>
        </div>
      </div>
    </header>
  );
}
