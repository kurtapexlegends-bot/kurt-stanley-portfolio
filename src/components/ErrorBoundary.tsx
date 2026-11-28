import { Component, type ErrorInfo, type ReactNode } from 'react';
import { clearLocalPortfolio } from '../data/portfolio';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string | null;
}

export class ErrorBoundary extends Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { hasError: false, errorMessage: null };

  static getDerivedStateFromError(error: unknown): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error instanceof Error ? error.message : String(error),
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Portfolio runtime error:', error, info);
  }

  private handleReload = () => {
    window.location.reload();
  };

  private handleResetAndReload = () => {
    if (import.meta.env.DEV) {
      clearLocalPortfolio();
    }
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      const isDev = import.meta.env.DEV;
      return (
        <div className="flex min-h-screen items-center justify-center bg-[#FCFCFB] px-6 py-12 text-[#09090B] dark:bg-[#09090B] dark:text-zinc-50">
          <div className="w-full max-w-md rounded-lg bg-white p-6 ring-1 ring-zinc-950/[0.08] dark:bg-[#111113] dark:ring-white/[0.1] sm:p-8">
            <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-zinc-500 dark:text-zinc-400">
              {isDev ? 'Dev Recovery' : 'Unexpected Error'}
            </p>
            <h1 className="mt-2.5 text-lg font-medium tracking-[-0.02em] text-[#09090B] dark:text-zinc-50">
              {isDev
                ? 'Something went wrong rendering the portfolio'
                : 'Something went wrong loading this page.'}
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
              {isDev
                ? 'A local override or edited schema value may be incompatible. You can reload or clear browser overrides to restore the default portfolio.'
                : 'Please reload the page to restore a clean session.'}
            </p>
            {isDev && this.state.errorMessage && (
              <pre className="mt-4 overflow-x-auto rounded-md bg-zinc-50 px-3 py-2 font-mono text-[11px] leading-relaxed text-zinc-700 ring-1 ring-zinc-950/[0.08] dark:bg-[#09090B] dark:text-zinc-300 dark:ring-white/[0.1]">
                {this.state.errorMessage}
              </pre>
            )}
            <div className="mt-6 flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={isDev ? this.handleResetAndReload : this.handleReload}
                className="inline-flex min-h-[44px] items-center justify-center rounded-md bg-[#09090B] px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-950 dark:hover:bg-white sm:min-h-[40px]"
              >
                {isDev ? 'Reset local overrides & reload' : 'Reload page'}
              </button>
              {isDev && (
                <button
                  type="button"
                  onClick={this.handleReload}
                  className="inline-flex min-h-[44px] items-center justify-center rounded-md bg-white px-4 py-2 text-xs font-medium text-[#09090B] ring-1 ring-zinc-950/[0.1] transition-colors hover:bg-zinc-50 hover:ring-zinc-950/25 dark:bg-[#09090B] dark:text-zinc-100 dark:ring-white/[0.12] dark:hover:bg-zinc-900 dark:hover:ring-white/25 sm:min-h-[40px]"
                >
                  Reload without resetting
                </button>
              )}
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
