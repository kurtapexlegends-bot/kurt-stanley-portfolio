import { ArrowUp } from 'lucide-react';
import { usePortfolio } from '../context/PortfolioContext';
import { safeHref } from '../utils/url';
import { FooterWordmark } from './footer/FooterWordmark';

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
      className="section-deferred [--section-intrinsic-h:220px] relative bg-[#FCFCFB] pt-7 pb-[calc(5.25rem+env(safe-area-inset-bottom))] dark:bg-[#09090B] sm:pt-8 sm:pb-10"
    >
      <span
        aria-hidden="true"
        className="scroll-divider-draw pointer-events-none absolute top-0 right-0 left-0 h-px bg-zinc-950/[0.08] dark:bg-white/[0.09]"
      />
      <div className="mx-auto flex max-w-5xl flex-col gap-3 px-5 sm:flex-row sm:items-center sm:justify-between sm:px-6 xl:max-w-6xl xl:px-8 2xl:max-w-[1320px]">
        <p className="font-mono text-xs tabular-nums text-zinc-600 dark:text-zinc-400">
          &copy; {year} {portfolio.profile.name}.
        </p>

        <div className="flex w-full items-center justify-between gap-4 sm:w-auto sm:justify-end sm:gap-5">
          <div className="flex items-center gap-4 sm:gap-5">
            {githubHref && (
              <a
                href={githubHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[44px] items-center text-xs text-zinc-600 transition-colors hover:text-zinc-950 motion-reduce:transition-none dark:text-zinc-400 dark:hover:text-zinc-50"
              >
                GitHub
              </a>
            )}
            {linkedinHref && (
              <a
                href={linkedinHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[44px] items-center text-xs text-zinc-600 transition-colors hover:text-zinc-950 motion-reduce:transition-none dark:text-zinc-400 dark:hover:text-zinc-50"
              >
                LinkedIn
              </a>
            )}
          </div>
          <a
            href="#top"
            className="group inline-flex min-h-[44px] items-center gap-1 text-xs font-medium text-zinc-950 underline-offset-4 transition-transform duration-150 hover:underline active:scale-[0.96] motion-reduce:transition-none motion-reduce:transform-none dark:text-zinc-100"
          >
            <span>Back to top</span>
            <ArrowUp
              className="h-3.5 w-3.5 transition-transform duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] group-hover:-translate-y-0.5 motion-reduce:transition-none motion-reduce:group-hover:translate-y-0"
              aria-hidden="true"
            />
          </a>
        </div>
      </div>

      <div className="relative mx-auto mt-5 max-w-5xl overflow-x-clip px-5 pt-2 sm:mt-6 sm:px-6 sm:pt-3 xl:max-w-6xl xl:px-8 2xl:max-w-[1320px]">
        <span
          aria-hidden="true"
          className="scroll-divider-draw pointer-events-none absolute top-0 right-5 left-5 h-px bg-zinc-950/[0.08] dark:bg-white/[0.09] sm:right-6 sm:left-6 xl:right-8 xl:left-8"
        />
        <FooterWordmark name={portfolio.profile.name} />
      </div>
    </footer>
  );
}
