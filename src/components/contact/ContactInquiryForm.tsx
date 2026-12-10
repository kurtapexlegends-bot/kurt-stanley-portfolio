import type { FormEvent, RefObject } from 'react';
import { AlertCircle, ChevronDown, Loader2, Mail, Send } from 'lucide-react';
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
  onNameChange: (value: string) => void;
  onEmailChange: (value: string) => void;
  onInquiryTypeChange: (value: string) => void;
  onMessageChange: (value: string) => void;
  onSubmit: (e: FormEvent<HTMLFormElement>) => void;
}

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
  onNameChange,
  onEmailChange,
  onInquiryTypeChange,
  onMessageChange,
  onSubmit,
}: ContactInquiryFormProps) {
  const isReadyToSend =
    name.trim().length >= 2 &&
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) &&
    message.trim().length >= 10;

  return (
    <form ref={formRef} onSubmit={onSubmit} noValidate className="reveal-stagger space-y-5">
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <div>
          <label
            htmlFor="contact-name"
            className="block text-xs font-medium text-zinc-950 dark:text-zinc-100"
          >
            Your Name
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
            placeholder="John Smith"
            className="portfolio-field mt-1.5 block min-h-[44px] w-full rounded-md border border-zinc-950/[0.12] bg-[#FCFCFB] px-3 py-2 text-base text-zinc-950 placeholder:text-zinc-500 aria-[invalid=true]:placeholder:text-zinc-600 transition-[color,background-color,border-color] duration-150 motion-reduce:transition-none hover:border-zinc-950/25 focus:border-zinc-950/35 focus:bg-white dark:border-white/[0.14] dark:bg-[#0B0B0E] dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:aria-[invalid=true]:placeholder:text-zinc-400 dark:hover:border-white/30 dark:focus:border-white/35 dark:focus:bg-[#141418] sm:text-sm"
          />
          <div
            id="contact-name-error"
            className="field-error mt-1.5 items-center gap-1.5 text-xs text-red-700 dark:text-red-400"
          >
            <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>Please enter your name (at least 2 characters).</span>
          </div>
        </div>

        <div>
          <label
            htmlFor="contact-email"
            className="block text-xs font-medium text-zinc-950 dark:text-zinc-100"
          >
            Email Address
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
            placeholder="john@example.com"
            className="portfolio-field mt-1.5 block min-h-[44px] w-full rounded-md border border-zinc-950/[0.12] bg-[#FCFCFB] px-3 py-2 text-base text-zinc-950 placeholder:text-zinc-500 aria-[invalid=true]:placeholder:text-zinc-600 transition-[color,background-color,border-color] duration-150 motion-reduce:transition-none hover:border-zinc-950/25 focus:border-zinc-950/35 focus:bg-white dark:border-white/[0.14] dark:bg-[#0B0B0E] dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:aria-[invalid=true]:placeholder:text-zinc-400 dark:hover:border-white/30 dark:focus:border-white/35 dark:focus:bg-[#141418] sm:text-sm"
          />
          <div
            id="contact-email-error"
            className="field-error mt-1.5 items-center gap-1.5 text-xs text-red-700 dark:text-red-400"
          >
            <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>Enter a valid email address such as john@example.com.</span>
          </div>
        </div>
      </div>

      <div>
        <label
          htmlFor="contact-type"
          className="block text-xs font-medium text-zinc-950 dark:text-zinc-100"
        >
          What are you reaching out about?
        </label>
        <div className="relative mt-1.5">
          <select
            id="contact-type"
            name="inquiryType"
            value={inquiryType}
            onChange={(e) => onInquiryTypeChange(e.target.value)}
            className="block min-h-[44px] w-full appearance-none rounded-md border border-zinc-950/[0.12] bg-[#FCFCFB] py-2 pr-9 pl-3 text-base text-zinc-950 transition-[color,background-color,border-color] duration-150 motion-reduce:transition-none hover:border-zinc-950/25 focus:border-zinc-950/35 focus:bg-white dark:border-white/[0.14] dark:bg-[#0B0B0E] dark:text-zinc-100 dark:hover:border-white/30 dark:focus:border-white/35 dark:focus:bg-[#141418] sm:text-sm"
          >
            {INQUIRY_OPTIONS.map((option) => (
              <option
                key={option}
                value={option}
                className="bg-white text-zinc-950 dark:bg-[#111113] dark:text-zinc-100"
              >
                {option}
              </option>
            ))}
          </select>
          <ChevronDown
            className="pointer-events-none absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2 text-zinc-600 dark:text-zinc-400"
            aria-hidden="true"
          />
        </div>
      </div>

      <div>
        <label
          htmlFor="contact-message"
          className="block text-xs font-medium text-zinc-950 dark:text-zinc-100"
        >
          Message
        </label>
        <textarea
          ref={messageInputRef}
          id="contact-message"
          name="message"
          rows={4}
          required
          minLength={10}
          value={message}
          onChange={(e) => onMessageChange(e.target.value)}
          data-error="contact-message-error"
          placeholder={`Hi ${firstName}, we are looking for...`}
          className="portfolio-field mt-1.5 block w-full resize-y rounded-md border border-zinc-950/[0.12] bg-[#FCFCFB] px-3 py-2 text-base text-zinc-950 placeholder:text-zinc-500 aria-[invalid=true]:placeholder:text-zinc-600 transition-[color,background-color,border-color] duration-150 motion-reduce:transition-none hover:border-zinc-950/25 focus:border-zinc-950/35 focus:bg-white dark:border-white/[0.14] dark:bg-[#0B0B0E] dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:aria-[invalid=true]:placeholder:text-zinc-400 dark:hover:border-white/30 dark:focus:border-white/35 dark:focus:bg-[#141418] sm:text-sm"
        />
        <div
          id="contact-message-error"
          className="field-error mt-1.5 items-center gap-1.5 text-xs text-red-700 dark:text-red-400"
        >
          <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>Please include a short message (at least 10 characters).</span>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        <button
          type="submit"
          disabled={isSubmitting}
          className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-md bg-zinc-950 px-5 py-2.5 text-sm font-medium text-white transition-[color,background-color,box-shadow,transform] duration-150 ease-out hover:bg-zinc-800 disabled:opacity-60 active:scale-[0.98] motion-reduce:transition-none motion-reduce:transform-none dark:bg-zinc-100 dark:text-zinc-950 dark:hover:bg-white sm:w-auto"
        >
          {isSubmitting ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : hasDirectEndpoint ? (
            <Send className="h-4 w-4" aria-hidden="true" />
          ) : (
            <Mail className="h-4 w-4" aria-hidden="true" />
          )}
          <span>
            {isSubmitting
              ? 'Sending...'
              : hasDirectEndpoint
                ? 'Send Message'
                : 'Prepare Email Inquiry'}
          </span>
        </button>

        {isReadyToSend && !isSubmitting && (
          <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-zinc-500 dark:text-zinc-400">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" aria-hidden="true" />
            <span>Ready to send</span>
          </span>
        )}
      </div>
    </form>
  );
}
