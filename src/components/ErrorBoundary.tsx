import { Component, type ErrorInfo, type ReactNode } from 'react';
import { clearLocalPortfolio } from '../data/portfolio';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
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
        <div className="flex min-h-screen items-center justify-center bg-[#FCFCFB] px-6 py-12 text-[#09090B]">
          <div className="w-full max-w-md rounded-lg bg-white p-6 ring-1 ring-zinc-950/[0.08] sm:p-8">
            <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-zinc-500">
              {isDev ? 'Dev Recovery' : 'Unexpected Error'}
            </p>
            <h1 className="mt-2.5 text-lg font-medium tracking-[-0.02em] text-[#09090B]">
              {isDev
                ? 'Something went wrong rendering the portfolio'
                : 'Something went wrong loading this page.'}
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-zinc-600">
              {isDev
                ? 'A local override or edited schema value may be incompatible. You can reload or clear browser overrides to restore the default portfolio.'
                : 'Please reload the page to restore a clean session.'}
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={isDev ? this.handleResetAndReload : this.handleReload}
                className="inline-flex min-h-[44px] items-center justify-center rounded-md bg-[#09090B] px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-zinc-800 sm:min-h-[40px]"
              >
                {isDev ? 'Reset local overrides & reload' : 'Reload page'}
              </button>
              {isDev && (
                <button
                  type="button"
                  onClick={this.handleReload}
                  className="inline-flex min-h-[44px] items-center justify-center rounded-md bg-white px-4 py-2 text-xs font-medium text-[#09090B] ring-1 ring-zinc-950/[0.1] transition-colors hover:bg-zinc-50 hover:ring-zinc-950/25 sm:min-h-[40px]"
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
