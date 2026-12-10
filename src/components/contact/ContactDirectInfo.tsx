import { useRef, type KeyboardEvent as ReactKeyboardEvent } from 'react';
import { AlertCircle, ArrowUpRight, Check, Copy, Github, Linkedin, Mail } from 'lucide-react';

export type CopyState = 'idle' | 'copied' | 'failed';

export interface ContactDirectInfoProps {
  heading: string;
  subtext: string;
  email: string;
  directMailHref: string;
  githubHref: string | null;
  linkedinHref: string | null;
  emailCopyState: CopyState;
  onCopyEmail: () => void;
  mobileTab: 'direct' | 'form';
  onMobileTabChange: (tab: 'direct' | 'form') => void;
  isMobileTabs: boolean;
  isVisible?: boolean;
}

export function ContactDirectInfo({
  heading,
  subtext,
  email,
  directMailHref,
  githubHref,
  linkedinHref,
  emailCopyState,
  onCopyEmail,
  mobileTab,
  onMobileTabChange,
  isMobileTabs,
  isVisible = true,
}: ContactDirectInfoProps) {
  const directTabRef = useRef<HTMLButtonElement>(null);
  const formTabRef = useRef<HTMLButtonElement>(null);

  const handleTabKeyDown = (
    e: ReactKeyboardEvent<HTMLButtonElement>,
    current: 'direct' | 'form'
  ) => {
    let next: 'direct' | 'form' | null = null;
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      next = current === 'direct' ? 'form' : 'direct';
    } else if (e.key === 'Home') {
      next = 'direct';
    } else if (e.key === 'End') {
      next = 'form';
    }

    if (next) {
      e.preventDefault();
      onMobileTabChange(next);
      (next === 'direct' ? directTabRef : formTabRef).current?.focus();
    }
  };

  return (
    <div
      className={`scroll-converge-lead space-y-5 md:col-span-5 lg:col-span-4 lg:space-y-6 ${
        isVisible ? 'reveal-visible' : ''
      }`}
    >
      <div>
        <h2 className="reveal-heading text-2xl font-medium tracking-[-0.025em] text-zinc-950 dark:text-zinc-50 sm:text-3xl">
          {heading}
        </h2>
        <p className="mt-2.5 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">{subtext}</p>
      </div>

      <div
        role="tablist"
        aria-label="Contact options"
        className="grid grid-cols-2 gap-1 rounded-lg bg-zinc-950/[0.04] p-1 ring-1 ring-zinc-950/[0.08] dark:bg-white/[0.045] dark:ring-white/[0.1] md:hidden"
      >
        <button
          ref={directTabRef}
          id="contact-tab-direct"
          type="button"
          role="tab"
          aria-selected={mobileTab === 'direct'}
          aria-controls="contact-panel-direct"
          tabIndex={mobileTab === 'direct' ? 0 : -1}
          onClick={() => onMobileTabChange('direct')}
          onKeyDown={(e) => handleTabKeyDown(e, 'direct')}
          className={`min-h-[44px] rounded-md text-xs font-medium transition-colors duration-150 ${
            mobileTab === 'direct'
              ? 'bg-zinc-950 text-white dark:bg-zinc-100 dark:text-zinc-950'
              : 'text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-zinc-50'
          }`}
        >
          Direct
        </button>
        <button
          ref={formTabRef}
          id="contact-tab-form"
          type="button"
          role="tab"
          aria-selected={mobileTab === 'form'}
          aria-controls="contact-panel-form"
          tabIndex={mobileTab === 'form' ? 0 : -1}
          onClick={() => onMobileTabChange('form')}
          onKeyDown={(e) => handleTabKeyDown(e, 'form')}
          className={`min-h-[44px] rounded-md text-xs font-medium transition-colors duration-150 ${
            mobileTab === 'form'
              ? 'bg-zinc-950 text-white dark:bg-zinc-100 dark:text-zinc-950'
              : 'text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-zinc-50'
          }`}
        >
          Write a message
        </button>
      </div>

      <div
        id="contact-panel-direct"
        role={isMobileTabs ? 'tabpanel' : undefined}
        aria-labelledby={isMobileTabs ? 'contact-tab-direct' : undefined}
        className={mobileTab === 'form' ? 'hidden md:block' : 'block'}
      >
        <div className="rounded-lg bg-white p-4 ring-1 ring-zinc-950/[0.08] dark:bg-[#111113] dark:ring-white/[0.1] md:rounded-none md:border-t md:border-zinc-950/[0.08] md:bg-transparent md:p-0 md:pt-5 md:ring-0 md:dark:border-white/[0.09] md:dark:bg-transparent">
          <div className="flex items-center justify-between gap-2.5 sm:gap-3 md:gap-2">
            <p className="min-w-0 break-all font-mono text-[12px] font-medium tracking-[-0.02em] text-zinc-950 dark:text-zinc-50 sm:text-sm sm:tracking-normal md:text-[11.5px] md:tracking-[-0.025em] xl:text-[12.5px]">
              {email}
            </p>
            <button
              type="button"
              onClick={onCopyEmail}
              aria-label={emailCopyState === 'copied' ? 'Email copied' : 'Copy email address'}
              className={`surface-card inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-md bg-white px-2.5 py-1.5 text-xs font-medium ring-1 transition-[color,background-color,box-shadow,transform] duration-150 ease-out hover:bg-zinc-50 active:scale-[0.98] motion-reduce:transition-none motion-reduce:transform-none dark:bg-[#141417] dark:hover:bg-[#1C1C21] sm:px-3 md:min-h-[38px] md:px-2.5 ${
                emailCopyState === 'failed'
                  ? 'text-red-700 ring-red-300 hover:ring-red-400 dark:text-red-400 dark:ring-red-500/40 dark:hover:ring-red-500/60'
                  : 'text-zinc-950 ring-zinc-950/[0.11] hover:ring-zinc-950/25 dark:text-zinc-100 dark:ring-white/[0.12] dark:hover:ring-white/25'
              }`}
            >
              <span className="relative h-3.5 w-3.5 shrink-0" aria-hidden="true">
                <Copy
                  className={`absolute inset-0 h-3.5 w-3.5 transition-[transform,opacity] duration-150 motion-reduce:transition-none ${
                    emailCopyState === 'idle'
                      ? 'scale-100 opacity-100'
                      : 'scale-75 opacity-0'
                  }`}
                />
                <Check
                  className={`absolute inset-0 h-3.5 w-3.5 transition-[transform,opacity] duration-150 motion-reduce:transition-none ${
                    emailCopyState === 'copied'
                      ? 'scale-100 opacity-100'
                      : 'scale-75 opacity-0'
                  }`}
                />
                <AlertCircle
                  className={`absolute inset-0 h-3.5 w-3.5 text-red-700 transition-[transform,opacity] duration-150 motion-reduce:transition-none dark:text-red-400 ${
                    emailCopyState === 'failed'
                      ? 'scale-100 opacity-100'
                      : 'scale-75 opacity-0'
                  }`}
                />
              </span>
              <span>
                {emailCopyState === 'copied'
                  ? 'Copied'
                  : emailCopyState === 'failed'
                    ? 'Failed'
                    : 'Copy'}
              </span>
            </button>
          </div>

          <a
            href={directMailHref}
            className="surface-card mt-4 inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-md bg-zinc-950 px-4 py-2.5 text-xs font-medium text-white transition-[color,background-color,box-shadow,transform] duration-150 ease-out hover:bg-zinc-800 active:scale-[0.98] dark:bg-zinc-100 dark:text-zinc-950 dark:hover:bg-white md:bg-white md:text-zinc-950 md:ring-1 md:ring-zinc-950/[0.11] md:hover:bg-zinc-50 md:hover:ring-zinc-950/25 md:dark:bg-[#141417] md:dark:text-zinc-100 md:dark:ring-white/[0.12] md:dark:hover:bg-[#1C1C21] md:dark:hover:ring-white/25"
          >
            <Mail className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Email Directly</span>
          </a>

          {(githubHref || linkedinHref) && (
            <div className="mt-2.5 grid grid-cols-2 gap-2">
              {githubHref && (
                <a
                  href={githubHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="surface-card inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-md bg-[#FCFCFB] px-3 py-2 text-xs font-medium text-zinc-900 ring-1 ring-zinc-950/[0.09] transition-[color,background-color,box-shadow,transform] duration-150 ease-out hover:bg-zinc-50 hover:ring-zinc-950/25 active:scale-[0.98] motion-reduce:transition-none motion-reduce:transform-none dark:bg-[#141417] dark:text-zinc-100 dark:ring-white/[0.12] dark:hover:bg-[#1C1C21] dark:hover:ring-white/25 sm:min-h-[42px] md:bg-white md:dark:bg-[#141417]"
                >
                  <Github className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>GitHub</span>
                  <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                </a>
              )}
              {linkedinHref && (
                <a
                  href={linkedinHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="surface-card inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-md bg-[#FCFCFB] px-3 py-2 text-xs font-medium text-zinc-900 ring-1 ring-zinc-950/[0.09] transition-[color,background-color,box-shadow,transform] duration-150 ease-out hover:bg-zinc-50 hover:ring-zinc-950/25 active:scale-[0.98] motion-reduce:transition-none motion-reduce:transform-none dark:bg-[#141417] dark:text-zinc-100 dark:ring-white/[0.12] dark:hover:bg-[#1C1C21] dark:hover:ring-white/25 sm:min-h-[42px] md:bg-white md:dark:bg-[#141417]"
                >
                  <Linkedin className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>LinkedIn</span>
                  <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                </a>
              )}
            </div>
          )}

          {emailCopyState === 'failed' && (
            <p role="status" className="mt-2.5 text-xs text-red-700 dark:text-red-400">
              Clipboard unavailable — please select and copy {email}.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
