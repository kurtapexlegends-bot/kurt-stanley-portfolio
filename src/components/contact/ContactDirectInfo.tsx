import { AlertCircle, ArrowUpRight, Check, Copy, Github, Linkedin, Mail } from 'lucide-react';

export type CopyState = 'idle' | 'copied' | 'failed';

export interface ContactDirectInfoProps {
  heading: string;
  subtext: string;
  email: string;
  location: string;
  timezone: string;
  directMailHref: string;
  githubHref: string | null;
  linkedinHref: string | null;
  emailCopyState: CopyState;
  onCopyEmail: () => void;
}

export function ContactDirectInfo({
  heading,
  subtext,
  email,
  location,
  timezone,
  directMailHref,
  githubHref,
  linkedinHref,
  emailCopyState,
  onCopyEmail,
}: ContactDirectInfoProps) {
  return (
    <div className="space-y-6 lg:col-span-4">
      <div>
        <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-zinc-500">
          Contact
        </p>
        <h2 className="mt-2.5 text-2xl font-medium tracking-[-0.025em] text-zinc-950 sm:text-3xl">
          {heading}
        </h2>
        <p className="mt-3 text-sm leading-relaxed text-zinc-600">{subtext}</p>
      </div>

      <div className="divide-y divide-zinc-950/[0.08] border-y border-zinc-950/[0.08]">
        <div className="py-5">
          <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-zinc-500">
            Direct Email
          </p>
          <p className="mt-1.5 break-all font-mono text-sm font-medium text-zinc-950">
            {email}
          </p>

          <div className="mt-4 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={onCopyEmail}
              className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-md bg-white px-3.5 py-2 text-xs font-medium ring-1 transition-[color,background-color,box-shadow,transform] duration-150 ease-out hover:bg-zinc-50 active:scale-[0.98] ${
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
                    ? 'Copy failed'
                    : 'Copy Email'}
              </span>
            </button>

            <a
              href={directMailHref}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-md bg-white px-3.5 py-2 text-xs font-medium text-zinc-950 ring-1 ring-zinc-950/[0.1] transition-[color,background-color,box-shadow,transform] duration-150 ease-out hover:bg-zinc-50 hover:ring-zinc-950/25 active:scale-[0.98]"
            >
              <Mail className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Email Directly</span>
            </a>
          </div>
          {emailCopyState === 'failed' && (
            <p role="status" className="mt-2 text-xs text-red-700">
              Clipboard unavailable — please select and copy {email}.
            </p>
          )}
        </div>

        <div className="py-5">
          <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-zinc-500">
            Profiles &amp; Availability
          </p>
          <p className="mt-1.5 text-xs text-zinc-600">
            Based in {location} ({timezone})
          </p>
          {(githubHref || linkedinHref) && (
            <div className="mt-4 flex flex-wrap gap-2">
              {githubHref && (
                <a
                  href={githubHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-md bg-white px-3.5 py-2 text-xs font-medium text-zinc-900 ring-1 ring-zinc-950/[0.1] transition-[color,background-color,box-shadow,transform] duration-150 ease-out hover:bg-zinc-50 hover:ring-zinc-950/25 active:scale-[0.98]"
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
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-md bg-white px-3.5 py-2 text-xs font-medium text-zinc-900 ring-1 ring-zinc-950/[0.1] transition-[color,background-color,box-shadow,transform] duration-150 ease-out hover:bg-zinc-50 hover:ring-zinc-950/25 active:scale-[0.98]"
                >
                  <Linkedin className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>LinkedIn</span>
                  <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                </a>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
