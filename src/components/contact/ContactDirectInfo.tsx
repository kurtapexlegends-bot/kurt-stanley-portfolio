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
}: ContactDirectInfoProps) {
  return (
    <div className="space-y-5 lg:col-span-4 lg:space-y-6">
      <div>
        <h2 className="text-2xl font-medium tracking-[-0.025em] text-zinc-950 sm:text-3xl">
          {heading}
        </h2>
        <p className="mt-2.5 text-sm leading-relaxed text-zinc-600">{subtext}</p>
      </div>

      <div
        role="tablist"
        aria-label="Contact options"
        className="grid grid-cols-2 gap-1 rounded-lg bg-white p-1 ring-1 ring-zinc-950/[0.08] lg:hidden"
      >
        <button
          type="button"
          role="tab"
          aria-selected={mobileTab === 'direct'}
          onClick={() => onMobileTabChange('direct')}
          className={`min-h-[40px] rounded-md text-xs font-medium transition-colors duration-150 ${
            mobileTab === 'direct'
              ? 'bg-zinc-950 text-white'
              : 'text-zinc-600 hover:text-zinc-950'
          }`}
        >
          Direct
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mobileTab === 'form'}
          onClick={() => onMobileTabChange('form')}
          className={`min-h-[40px] rounded-md text-xs font-medium transition-colors duration-150 ${
            mobileTab === 'form'
              ? 'bg-zinc-950 text-white'
              : 'text-zinc-600 hover:text-zinc-950'
          }`}
        >
          Write a message
        </button>
      </div>

      <div className={mobileTab === 'form' ? 'hidden lg:block' : 'block'}>
        <div className="rounded-lg bg-white p-4 ring-1 ring-zinc-950/[0.08] lg:rounded-none lg:border-t lg:border-zinc-950/[0.08] lg:bg-transparent lg:p-0 lg:pt-5 lg:ring-0">
          <div className="flex items-center justify-between gap-2.5 sm:gap-3">
            <p className="min-w-0 break-all font-mono text-[12.5px] font-medium tracking-[-0.02em] text-zinc-950 sm:text-sm sm:tracking-normal">
              {email}
            </p>
            <button
              type="button"
              onClick={onCopyEmail}
              aria-label={emailCopyState === 'copied' ? 'Email copied' : 'Copy email address'}
              className={`inline-flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-md bg-white px-3 py-1.5 text-xs font-medium ring-1 transition-[color,background-color,box-shadow,transform] duration-150 ease-out hover:bg-zinc-50 active:scale-[0.98] ${
                emailCopyState === 'failed'
                  ? 'text-red-700 ring-red-300 hover:ring-red-400'
                  : 'text-zinc-950 ring-zinc-950/[0.1] hover:ring-zinc-950/25'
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
                  className={`absolute inset-0 h-3.5 w-3.5 text-red-700 transition-[transform,opacity] duration-150 motion-reduce:transition-none ${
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
            className="mt-4 inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-md bg-zinc-950 px-4 py-2.5 text-xs font-medium text-white transition-[color,background-color,box-shadow,transform] duration-150 ease-out hover:bg-zinc-800 active:scale-[0.98] lg:bg-white lg:text-zinc-950 lg:ring-1 lg:ring-zinc-950/[0.1] lg:hover:bg-zinc-50 lg:hover:ring-zinc-950/25"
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
                  className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-md bg-[#FCFCFB] px-3 py-2 text-xs font-medium text-zinc-900 ring-1 ring-zinc-950/[0.08] transition-[color,background-color,box-shadow,transform] duration-150 ease-out hover:bg-zinc-50 hover:ring-zinc-950/25 active:scale-[0.98] lg:bg-white"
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
                  className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-md bg-[#FCFCFB] px-3 py-2 text-xs font-medium text-zinc-900 ring-1 ring-zinc-950/[0.08] transition-[color,background-color,box-shadow,transform] duration-150 ease-out hover:bg-zinc-50 hover:ring-zinc-950/25 active:scale-[0.98] lg:bg-white"
                >
                  <Linkedin className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>LinkedIn</span>
                  <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                </a>
              )}
            </div>
          )}

          {emailCopyState === 'failed' && (
            <p role="status" className="mt-2.5 text-xs text-red-700">
              Clipboard unavailable — please select and copy {email}.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
