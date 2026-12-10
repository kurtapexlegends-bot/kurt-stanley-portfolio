import type { RefObject } from 'react';
import { AlertCircle, Check, Copy, Mail } from 'lucide-react';
import type { CopyState } from './ContactDirectInfo';
import type { SubmittedPayload } from './useContactFormValidation';

export interface ContactFallbackViewProps {
  status: 'sent' | 'fallback_ready' | 'error';
  submitted: SubmittedPayload | null;
  errorMessage: string;
  preparedMailHref: string;
  formattedInquiry: string;
  inquiryCopyState: CopyState;
  statusHeadingRef: RefObject<HTMLHeadingElement | null>;
  onCopyInquiry: () => void;
  onEditMessage: () => void;
  onResetForm: () => void;
}

export function ContactFallbackView({
  status,
  submitted,
  errorMessage,
  preparedMailHref,
  formattedInquiry,
  inquiryCopyState,
  statusHeadingRef,
  onCopyInquiry,
  onEditMessage,
  onResetForm,
}: ContactFallbackViewProps) {
  if (status === 'sent') {
    return (
      <div className="space-y-5 py-4">
        <div className="inline-flex h-9 w-9 items-center justify-center rounded-md bg-zinc-950 text-white dark:bg-zinc-100 dark:text-zinc-950">
          <Check className="h-4 w-4" aria-hidden="true" />
        </div>
        <div>
          <h3
            ref={statusHeadingRef}
            tabIndex={-1}
            className="text-lg font-medium tracking-[-0.015em] text-zinc-950 dark:text-zinc-50"
          >
            Message sent
          </h3>
          <p className="mt-1.5 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
            Thanks, {submitted?.name}. Your message has been delivered and I will
            get back to you within 24 hours.
          </p>
        </div>

        {submitted && (
          <dl className="grid grid-cols-1 gap-2 rounded-md bg-[#FCFCFB] p-3.5 text-xs ring-1 ring-zinc-950/[0.08] dark:bg-[#0B0B0E] dark:ring-white/[0.09] sm:grid-cols-2">
            <div>
              <dt className="font-mono text-[10px] uppercase tracking-[0.08em] text-zinc-500 dark:text-zinc-400">
                Topic
              </dt>
              <dd className="mt-0.5 font-medium text-zinc-900 dark:text-zinc-100">
                {submitted.inquiryType}
              </dd>
            </div>
            <div>
              <dt className="font-mono text-[10px] uppercase tracking-[0.08em] text-zinc-500 dark:text-zinc-400">
                Reply to
              </dt>
              <dd className="mt-0.5 truncate font-mono text-zinc-900 dark:text-zinc-100">
                {submitted.email}
              </dd>
            </div>
          </dl>
        )}

        <button
          type="button"
          onClick={onResetForm}
          className="inline-flex min-h-[44px] items-center rounded-md bg-white px-4 py-2 text-xs font-medium text-zinc-950 ring-1 ring-zinc-950/[0.1] transition-[color,background-color,box-shadow,transform] duration-150 ease-out hover:bg-zinc-50 hover:ring-zinc-950/25 active:scale-[0.98] dark:bg-[#141417] dark:text-zinc-100 dark:ring-white/[0.12] dark:hover:bg-[#1C1C21] dark:hover:ring-white/25"
        >
          Send another message
        </button>
      </div>
    );
  }

  if (!submitted) return null;

  return (
    <div className="space-y-5">
      <div
        className={`border-b pb-4 ${
          status === 'error'
            ? 'border-red-200 dark:border-red-500/30'
            : 'border-zinc-950/[0.08] dark:border-white/[0.09]'
        }`}
      >
        <p
          className={`font-mono text-[11px] uppercase tracking-[0.08em] ${
            status === 'error'
              ? 'text-red-700 dark:text-red-400'
              : 'text-zinc-500 dark:text-zinc-400'
          }`}
        >
          {status === 'error' ? 'Delivery Fallback' : 'Message Prepared'}
        </p>
        <h3
          ref={statusHeadingRef}
          tabIndex={-1}
          className="mt-1.5 text-lg font-medium text-zinc-950 dark:text-zinc-50"
        >
          Ready to send via your email app
        </h3>
        <p
          className={`mt-1.5 text-sm ${
            status === 'error'
              ? 'text-red-700 dark:text-red-400'
              : 'text-zinc-600 dark:text-zinc-400'
          }`}
        >
          {status === 'error'
            ? errorMessage
            : 'Your inquiry is formatted below. Open your email client to send it immediately, or copy the message to paste anywhere.'}
        </p>
      </div>

      <pre className="whitespace-pre-wrap break-words rounded-md bg-zinc-50 p-4 font-mono text-xs leading-relaxed text-zinc-800 ring-1 ring-zinc-950/[0.08] dark:bg-[#09090B] dark:text-zinc-200 dark:ring-white/[0.1]">
        {formattedInquiry}
      </pre>

      <div className="flex flex-wrap items-center gap-3">
        <a
          href={preparedMailHref}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-md bg-zinc-950 px-4 py-2 text-xs font-medium text-white transition-[color,background-color,box-shadow,transform] duration-150 ease-out hover:bg-zinc-800 active:scale-[0.98] dark:bg-zinc-100 dark:text-zinc-950 dark:hover:bg-white"
        >
          <Mail className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Open in Email App</span>
        </a>

        <button
          type="button"
          onClick={onCopyInquiry}
          className={`inline-flex min-h-[44px] items-center gap-2 rounded-md bg-white px-4 py-2 text-xs font-medium ring-1 transition-[color,background-color,box-shadow,transform] duration-150 ease-out hover:bg-zinc-50 active:scale-[0.98] dark:bg-[#09090B] dark:hover:bg-zinc-900 ${
            inquiryCopyState === 'failed'
              ? 'text-red-700 ring-red-300 hover:ring-red-400 dark:text-red-400 dark:ring-red-500/40 dark:hover:ring-red-500/60'
              : 'text-zinc-950 ring-zinc-950/[0.1] hover:ring-zinc-950/25 dark:text-zinc-100 dark:ring-white/[0.12] dark:hover:ring-white/25'
          }`}
        >
          <span className="relative h-3.5 w-3.5 shrink-0" aria-hidden="true">
            <Copy
              className={`absolute inset-0 h-3.5 w-3.5 transition-[transform,opacity] duration-150 motion-reduce:transition-none ${
                inquiryCopyState === 'idle'
                  ? 'scale-100 opacity-100'
                  : 'scale-75 opacity-0'
              }`}
            />
            <Check
              className={`absolute inset-0 h-3.5 w-3.5 transition-[transform,opacity] duration-150 motion-reduce:transition-none ${
                inquiryCopyState === 'copied'
                  ? 'scale-100 opacity-100'
                  : 'scale-75 opacity-0'
              }`}
            />
            <AlertCircle
              className={`absolute inset-0 h-3.5 w-3.5 text-red-700 transition-[transform,opacity] duration-150 motion-reduce:transition-none dark:text-red-400 ${
                inquiryCopyState === 'failed'
                  ? 'scale-100 opacity-100'
                  : 'scale-75 opacity-0'
              }`}
            />
          </span>
          <span>
            {inquiryCopyState === 'copied'
              ? 'Message Copied'
              : inquiryCopyState === 'failed'
                ? 'Copy failed'
                : 'Copy Formatted Message'}
          </span>
        </button>

        <button
          type="button"
          onClick={onEditMessage}
          className="inline-flex min-h-[44px] items-center rounded-md px-3 py-2 text-xs font-medium text-zinc-600 underline underline-offset-4 transition-colors hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-zinc-50"
        >
          Edit message
        </button>
      </div>
      {inquiryCopyState === 'failed' && (
        <p role="status" className="text-xs text-red-700 dark:text-red-400">
          Clipboard unavailable — please select and copy the message above.
        </p>
      )}
    </div>
  );
}
