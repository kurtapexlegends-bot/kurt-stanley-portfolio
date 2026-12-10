import type { FormEvent, KeyboardEvent as ReactKeyboardEvent, RefObject } from 'react';
import { AlertCircle, Loader2, Mail, Send, X } from 'lucide-react';
import { INQUIRY_OPTIONS } from './useContactFormValidation';

export interface ContactInquiryFormProps {
  formRef: RefObject<HTMLFormElement | null>;
  nameInputRef: RefObject<HTMLInputElement | null>;
  messageInputRef: RefObject<HTMLTextAreaElement | null>;
  firstName: string;
  name: string;
  email: string;
  inquiryType: string;
  message: string;
  isSubmitting: boolean;
  hasDirectEndpoint: boolean;
  prefillSourceLabel?: string | null;
  onDismissPrefill?: () => void;
  onNameChange: (value: string) => void;
  onEmailChange: (value: string) => void;
  onInquiryTypeChange: (value: string) => void;
  onMessageChange: (value: string) => void;
  onSubmit: (e: FormEvent<HTMLFormElement>) => void;
}

const TOPIC_SHORT_LABELS: Record<string, string> = {
  'Full-Time / Junior Role': 'Full-Time Role',
  'Role or Project Inquiry': 'General',
  'Freelance Web Application': 'Web App',
  'Website Redesign / Landing Page': 'Redesign',
  'Codebase Audit / Feature Work': 'Audit / Fix',
};

const MESSAGE_PLACEHOLDERS: Record<string, string> = {
  'Full-Time / Junior Role':
    'Share the role, team stack, and expected start timeline...',
  'Role or Project Inquiry':
    'Tell me about the role or project you have in mind...',
  'Freelance Web Application':
    'Outline what you are building, key scope, and target timeline...',
  'Website Redesign / Landing Page':
    'Share your current site URL, goals, and target launch window...',
  'Codebase Audit / Feature Work':
    'Describe your stack and the issues or features you need tackled...',
};

const FIELD_CLASS =
  'portfolio-field mt-1.5 block w-full rounded-md border border-zinc-950/[0.11] bg-[#FCFCFB] px-3 py-2 text-base text-zinc-950 placeholder:text-zinc-400 aria-[invalid=true]:placeholder:text-zinc-600 transition-[color,background-color,border-color,box-shadow] duration-150 motion-reduce:transition-none hover:border-zinc-950/25 focus:border-zinc-950/40 focus:bg-white focus:ring-2 focus:ring-zinc-950/[0.06] focus:outline-none dark:border-white/[0.11] dark:bg-[#0B0B0E] dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:aria-[invalid=true]:placeholder:text-zinc-400 dark:hover:border-white/25 dark:focus:border-white/35 dark:focus:bg-[#141418] dark:focus:ring-white/[0.07] sm:text-sm';

export function ContactInquiryForm({
  formRef,
  nameInputRef,
  messageInputRef,
  firstName,
  name,
  email,
  inquiryType,
  message,
  isSubmitting,
  hasDirectEndpoint,
  prefillSourceLabel,
  onDismissPrefill,
  onNameChange,
  onEmailChange,
  onInquiryTypeChange,
  onMessageChange,
  onSubmit,
}: ContactInquiryFormProps) {
  const trimmedMsgLen = message.trim().length;
  const isReadyToSend =
    name.trim().length >= 2 &&
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) &&
    trimmedMsgLen >= 10;

  const placeholder =
    MESSAGE_PLACEHOLDERS[inquiryType] ??
    `Hi ${firstName}, we are looking for...`;

  const handleMessageKeyDown = (e: ReactKeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter' && !isSubmitting) {
      e.preventDefault();
      formRef.current?.requestSubmit();
    }
  };

  return (
    <form ref={formRef} onSubmit={onSubmit} noValidate className="reveal-stagger flex h-full flex-col justify-between gap-5">
      <div className="space-y-4">
        {/* Proper card header anchoring the composer */}
        <div className="flex items-center justify-between gap-2 border-b border-zinc-950/[0.07] pb-3.5 dark:border-white/[0.08]">
          <h3 className="text-sm font-medium tracking-[-0.01em] text-zinc-950 dark:text-zinc-50">
            Send a message
          </h3>
          {prefillSourceLabel ? (
            <span className="inline-flex max-w-[60%] items-center gap-1 rounded bg-zinc-950/[0.04] px-2 py-0.5 font-mono text-[10.5px] text-zinc-600 dark:bg-white/[0.06] dark:text-zinc-300">
              <span className="truncate">Draft: {prefillSourceLabel}</span>
              {onDismissPrefill && (
                <button
                  type="button"
                  onClick={onDismissPrefill}
                  aria-label="Clear prefilled draft"
                  className="ml-0.5 text-zinc-400 transition-colors hover:text-zinc-950 dark:hover:text-zinc-100"
                >
                  <X className="h-3 w-3" aria-hidden="true" />
                </button>
              )}
            </span>
          ) : (
            <span className="font-mono text-[10.5px] text-zinc-400 dark:text-zinc-500">
              Direct to inbox
            </span>
          )}
        </div>

        {/* Refined tonal topic selector — single swipeable row on mobile (zero orphan chip), wraps cleanly on sm+ */}
        <fieldset className="min-w-0">
          <legend className="block text-xs font-medium text-zinc-700 dark:text-zinc-300">
            Topic
          </legend>
          <div
            role="radiogroup"
            aria-label="Inquiry topic"
            className="-mx-4 mt-2 flex flex-nowrap gap-1.5 overflow-x-auto px-4 py-0.5 no-scrollbar sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:py-0"
          >
            {INQUIRY_OPTIONS.map((option) => {
              const selected = inquiryType === option;
              return (
                <button
                  key={option}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => onInquiryTypeChange(option)}
                  className={`inline-flex min-h-[38px] shrink-0 items-center whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-medium transition-[color,background-color,box-shadow,transform] duration-150 active:scale-[0.98] motion-reduce:transition-none motion-reduce:transform-none sm:min-h-[34px] sm:px-2.5 sm:py-1 ${
                    selected
                      ? 'bg-zinc-950/[0.08] text-zinc-950 ring-1 ring-zinc-950/25 dark:bg-white/[0.12] dark:text-zinc-50 dark:ring-white/25'
                      : 'bg-transparent text-zinc-500 ring-1 ring-zinc-950/[0.08] hover:bg-zinc-950/[0.03] hover:text-zinc-900 hover:ring-zinc-950/15 dark:text-zinc-400 dark:ring-white/[0.09] dark:hover:bg-white/[0.04] dark:hover:text-zinc-200 dark:hover:ring-white/15'
                  }`}
                >
                  {TOPIC_SHORT_LABELS[option] ?? option}
                </button>
              );
            })}
          </div>
        </fieldset>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="contact-name"
              className="block text-xs font-medium text-zinc-700 dark:text-zinc-300"
            >
              Name
            </label>
            <input
              ref={nameInputRef}
              id="contact-name"
              name="name"
              type="text"
              required
              minLength={2}
              autoComplete="name"
              value={name}
              onChange={(e) => onNameChange(e.target.value)}
              data-error="contact-name-error"
              placeholder="Your name"
              className={`${FIELD_CLASS} min-h-[44px] sm:min-h-[42px]`}
            />
            <div
              id="contact-name-error"
              className="field-error mt-1.5 items-center gap-1.5 text-xs text-red-700 dark:text-red-400"
            >
              <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Enter your name (2+ characters).</span>
            </div>
          </div>

          <div>
            <label
              htmlFor="contact-email"
              className="block text-xs font-medium text-zinc-700 dark:text-zinc-300"
            >
              Email
            </label>
            <input
              id="contact-email"
              name="email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => onEmailChange(e.target.value)}
              data-error="contact-email-error"
              placeholder="you@company.com"
              className={`${FIELD_CLASS} min-h-[44px] sm:min-h-[42px]`}
            />
            <div
              id="contact-email-error"
              className="field-error mt-1.5 items-center gap-1.5 text-xs text-red-700 dark:text-red-400"
            >
              <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Enter a valid email address.</span>
            </div>
          </div>
        </div>

        <div>
          <div className="flex items-baseline justify-between gap-2">
            <label
              htmlFor="contact-message"
              className="block text-xs font-medium text-zinc-700 dark:text-zinc-300"
            >
              Message
            </label>
            {trimmedMsgLen > 0 && trimmedMsgLen < 10 && (
              <span className="font-mono text-[11px] tabular-nums text-zinc-500 dark:text-zinc-400">
                {trimmedMsgLen}/10 min
              </span>
            )}
          </div>
          <textarea
            ref={messageInputRef}
            id="contact-message"
            name="message"
            rows={3}
            required
            minLength={10}
            value={message}
            onChange={(e) => onMessageChange(e.target.value)}
            onKeyDown={handleMessageKeyDown}
            data-error="contact-message-error"
            placeholder={placeholder}
            className={`${FIELD_CLASS} min-h-[100px] max-h-[220px] resize-y [field-sizing:content]`}
          />
          <div
            id="contact-message-error"
            className="field-error mt-1.5 items-center gap-1.5 text-xs text-red-700 dark:text-red-400"
          >
            <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>Include at least 10 characters so I have context to reply.</span>
          </div>
        </div>
      </div>

      {/* Proper anchored submit footer */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-zinc-950/[0.07] pt-4 dark:border-white/[0.08]">
        <button
          type="submit"
          disabled={isSubmitting}
          className="group inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-md bg-zinc-950 px-5 py-2.5 text-sm font-medium text-white transition-[color,background-color,transform] duration-150 ease-out hover:bg-zinc-800 disabled:opacity-60 active:scale-[0.98] motion-reduce:transition-none motion-reduce:transform-none dark:bg-zinc-100 dark:text-zinc-950 dark:hover:bg-white sm:min-h-[42px] sm:w-auto sm:py-2 sm:text-xs"
        >
          {isSubmitting ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
          ) : hasDirectEndpoint ? (
            <Send
              className="h-3.5 w-3.5 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 motion-reduce:transform-none"
              aria-hidden="true"
            />
          ) : (
            <Mail className="h-3.5 w-3.5" aria-hidden="true" />
          )}
          <span>
            {isSubmitting
              ? 'Sending...'
              : hasDirectEndpoint
                ? 'Send Message'
                : 'Prepare Email Inquiry'}
          </span>
        </button>

        <span className="hidden items-center gap-1.5 font-mono text-[11px] text-zinc-500 dark:text-zinc-400 sm:inline-flex">
          {isReadyToSend && !isSubmitting ? (
            <>
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" aria-hidden="true" />
              <span className="text-zinc-700 dark:text-zinc-300">Ready to send</span>
              <span aria-hidden="true" className="opacity-40">·</span>
              <span>⌘↵</span>
            </>
          ) : (
            <span>⌘↵ to send</span>
          )}
        </span>
      </div>
    </form>
  );
}
