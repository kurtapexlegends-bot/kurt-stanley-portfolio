import { ArrowUp } from 'lucide-react';
import { usePortfolio } from '../context/PortfolioContext';
import { safeHref } from '../utils/url';

export interface FooterProps {
  inert?: boolean;
}

export function Footer({ inert = false }: FooterProps) {
  const { data: portfolio } = usePortfolio();
  const year = new Date().getFullYear();
  const githubHref = safeHref(portfolio.contact.githubUrl);
  const linkedinHref = safeHref(portfolio.contact.linkedinUrl);

  return (
    <footer
      inert={inert}
      className="section-deferred [--section-intrinsic-h:240px] border-t border-zinc-950/[0.08] bg-[#FCFCFB] pt-8 pb-[calc(5.5rem+env(safe-area-inset-bottom))] dark:border-white/[0.09] dark:bg-[#09090B] sm:pt-10 sm:pb-12"
    >
      <div className="mx-auto flex max-w-5xl flex-col items-start justify-between gap-4 px-5 sm:flex-row sm:items-center sm:px-6">
        <p className="font-mono text-xs tabular-nums text-zinc-600 dark:text-zinc-400">
          &copy; {year} {portfolio.profile.name}.
        </p>

        <div className="-ml-2 flex flex-wrap items-center gap-3 sm:ml-0 sm:gap-5">

          {githubHref && (
            <a
              href={githubHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center px-2 py-2.5 text-xs text-zinc-600 transition-colors hover:text-zinc-950 motion-reduce:transition-none dark:text-zinc-400 dark:hover:text-zinc-50"
            >
              GitHub
            </a>
          )}
          {linkedinHref && (
            <a
              href={linkedinHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center px-2 py-2.5 text-xs text-zinc-600 transition-colors hover:text-zinc-950 motion-reduce:transition-none dark:text-zinc-400 dark:hover:text-zinc-50"
            >
              LinkedIn
            </a>
          )}
          <a
            href="#top"
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-1 px-2 py-2.5 text-xs font-medium text-zinc-950 underline-offset-4 hover:underline dark:text-zinc-100"
          >
            <span>Back to top</span>
            <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
          </a>
        </div>
      </div>

      <div className="mx-auto mt-8 max-w-5xl overflow-hidden border-t border-zinc-950/[0.08] px-5 pt-6 dark:border-white/[0.09] sm:mt-10 sm:px-6 sm:pt-8">
        <p
          aria-hidden="true"
          className="select-none text-center text-[clamp(2.5rem,11vw,7.25rem)] font-medium uppercase leading-[0.88] tracking-[-0.045em] text-zinc-950/[0.06] dark:text-white/[0.065]"
        >
          {portfolio.profile.name.toUpperCase()}
        </p>
      </div>
    </footer>
  );
}
