import { useEffect, useRef } from 'react';
import './resumeModal.css';
import { ArrowDownToLine, ArrowUpRight, FileText, X } from 'lucide-react';
import { useDialogBackdropClose } from '../hooks/useDialogBackdropClose';
import { safeHref } from '../utils/url';

export interface ResumeModalProps {
  open: boolean;
  resumeUrl: string;
  resumeFileName: string;
  name: string;
  onClose: () => void;
}

/** Native modal dialog for previewing and downloading the public resume PDF. */
export function ResumeModal({
  open,
  resumeUrl,
  resumeFileName,
  name,
  onClose,
}: ResumeModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  const safeUrl = safeHref(resumeUrl, { httpsOrRootOnly: true });
  const fileLabel = resumeFileName || 'Kurt-Stanley-Resume.pdf';

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open) {
      if (!dialog.open) {
        const active =
          document.activeElement instanceof HTMLElement
            ? document.activeElement
            : null;
        previousFocusRef.current =
          active && !active.closest('dialog') ? active : null;
        try {
          dialog.showModal();
        } catch {
          // Ignore if already open or detached.
        }
        window.requestAnimationFrame(() => {
          closeButtonRef.current?.focus();
        });
      }
    } else if (dialog.open) {
      dialog.close();
    }
  }, [open]);

  useDialogBackdropClose(dialogRef);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const handleClose = () => {
      dialog.returnValue = '';
      onClose();
      if (!document.querySelector('dialog[open]')) {
        const prev = previousFocusRef.current;
        if (prev && prev.isConnected && !prev.closest('dialog:not([open])')) {
          window.requestAnimationFrame(() => {
            if (prev.isConnected && !document.querySelector('dialog[open]')) {
              prev.focus();
            }
          });
        }
      }
    };

    dialog.addEventListener('close', handleClose);
    return () => {
      dialog.removeEventListener('close', handleClose);
    };
  }, [onClose]);

  if (!safeUrl) return null;

  return (
    <dialog
      ref={dialogRef}
      aria-label={`${name} resume preview`}
      className="resume-modal"
      {...({ closedby: 'any' } as Record<string, string>)}
    >
      <div className="flex min-h-0 flex-1 flex-col overflow-hidden bg-white text-zinc-950 dark:bg-[#111113] dark:text-zinc-50">
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-zinc-950/[0.08] bg-[#FCFCFB] px-4 py-3 dark:border-white/[0.09] dark:bg-[#0D0D10] sm:px-5">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-white text-zinc-700 ring-1 ring-zinc-950/[0.08] dark:bg-[#141417] dark:text-zinc-300 dark:ring-white/[0.12]">
              <FileText className="h-4 w-4" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-medium tracking-[-0.015em] text-zinc-950 dark:text-zinc-50">
                Resume
              </p>
              <p className="truncate font-mono text-[11px] text-zinc-500 dark:text-zinc-400">
                {fileLabel}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <a
              href={safeUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="hidden min-h-[40px] items-center gap-1.5 rounded-md bg-white px-3 py-1.5 text-xs font-medium text-zinc-950 ring-1 ring-zinc-950/[0.1] transition-[color,background-color,box-shadow,transform] duration-150 ease-out hover:bg-zinc-50 hover:ring-zinc-950/25 active:scale-[0.98] motion-reduce:transition-none motion-reduce:transform-none dark:bg-[#111113] dark:text-zinc-100 dark:ring-white/[0.12] dark:hover:bg-zinc-900 dark:hover:ring-white/25 sm:inline-flex"
            >
              <span>Open in tab</span>
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </a>

            <a
              href={safeUrl}
              download={fileLabel}
              className="hidden min-h-[40px] items-center gap-1.5 rounded-md bg-zinc-950 px-3.5 py-1.5 text-xs font-medium text-white transition-[color,background-color,transform] duration-150 ease-out hover:bg-zinc-800 active:scale-[0.98] motion-reduce:transition-none motion-reduce:transform-none dark:bg-zinc-100 dark:text-zinc-950 dark:hover:bg-white sm:inline-flex"
            >
              <ArrowDownToLine className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Download</span>
            </a>

            <button
              ref={closeButtonRef}
              type="button"
              onClick={() => dialogRef.current?.close()}
              aria-label="Close resume preview"
              className="inline-flex h-11 w-11 items-center justify-center rounded-md bg-white text-zinc-700 ring-1 ring-zinc-950/[0.1] transition-[color,background-color,box-shadow,transform] duration-150 ease-out hover:text-zinc-950 hover:ring-zinc-950/25 active:scale-[0.98] motion-reduce:transition-none motion-reduce:transform-none dark:bg-[#141417] dark:text-zinc-400 dark:ring-white/[0.12] dark:hover:bg-zinc-900 dark:hover:text-zinc-50 dark:hover:ring-white/25 sm:h-10 sm:w-10"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="hidden flex-1 bg-zinc-100 dark:bg-zinc-950 sm:block">
          {open && (
            <iframe
              src={`${safeUrl}#view=FitH`}
              title={`${name} Resume PDF`}
              className="h-full w-full border-0"
            />
          )}
        </div>

        <div className="space-y-4 p-5 sm:hidden">
          <div className="rounded-md border border-zinc-950/[0.08] bg-[#FCFCFB] p-4 dark:border-white/[0.09] dark:bg-[#0D0D10]">
            <p className="text-sm font-medium text-zinc-950 dark:text-zinc-50">
              {name} — Resume PDF
            </p>
            <p className="mt-1.5 text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
              Mobile browsers render and zoom PDF files best in a native tab or
              downloaded copy.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-2.5">
            <a
              href={safeUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-md bg-zinc-950 px-4 py-2.5 text-xs font-medium text-white transition-[color,background-color,transform] duration-150 ease-out hover:bg-zinc-800 active:scale-[0.98] motion-reduce:transition-none motion-reduce:transform-none dark:bg-zinc-100 dark:text-zinc-950 dark:hover:bg-white"
            >
              <span>Open PDF</span>
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </a>

            <a
              href={safeUrl}
              download={fileLabel}
              className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-md bg-white px-4 py-2.5 text-xs font-medium text-zinc-950 ring-1 ring-zinc-950/[0.12] transition-[color,background-color,box-shadow,transform] duration-150 ease-out hover:bg-zinc-50 hover:ring-zinc-950/25 active:scale-[0.98] motion-reduce:transition-none motion-reduce:transform-none dark:bg-[#141417] dark:text-zinc-100 dark:ring-white/[0.12] dark:hover:bg-zinc-900 dark:hover:ring-white/25"
            >
              <ArrowDownToLine className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Download PDF</span>
            </a>
          </div>
        </div>
      </div>
    </dialog>
  );
}
