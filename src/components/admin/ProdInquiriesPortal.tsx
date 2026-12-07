import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { ArrowLeft, Eye, EyeOff, Lock, LogOut, ShieldCheck } from 'lucide-react';
import { InquiriesInbox } from './InquiriesInbox';
import {
  checkProdInquiriesSession,
  loginProdInquiries,
  logoutProdInquiries,
} from './inquiriesApi';

interface ProdInquiriesPortalProps {
  onBackHome: () => void;
}

type AuthState = 'checking' | 'unconfigured' | 'locked' | 'authenticated';

/** Production-only /kurtaccess portal for authenticating and managing Supabase inquiries. */
export function ProdInquiriesPortal({ onBackHome }: ProdInquiriesPortalProps) {
  const [authState, setAuthState] = useState<AuthState>('checking');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [cooldownLeft, setCooldownLeft] = useState(0);
  const [unreadCount, setUnreadCount] = useState(0);

  const verifySession = useCallback(async () => {
    setAuthState('checking');
    setError('');
    const res = await checkProdInquiriesSession();
    if (!res.ok) {
      if (res.unconfigured) {
        setAuthState('unconfigured');
        setError(res.error);
        return;
      }
      setAuthState('locked');
      setError(res.error);
      return;
    }
    setAuthState(res.authenticated ? 'authenticated' : 'locked');
  }, []);

  useEffect(() => {
    void verifySession();
  }, [verifySession]);

  useEffect(() => {
    if (cooldownLeft <= 0) return;
    const timer = window.setInterval(() => {
      setCooldownLeft((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [cooldownLeft]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (submitting || cooldownLeft > 0) return;
    const trimmed = password.trim();
    if (!trimmed) {
      setError('Enter your admin password.');
      return;
    }

    setSubmitting(true);
    setError('');
    const res = await loginProdInquiries(trimmed);
    setSubmitting(false);

    if (!res.ok) {
      if (res.unconfigured) {
        setAuthState('unconfigured');
      }
      if (res.retryAfterSeconds && res.retryAfterSeconds > 0) {
        setCooldownLeft(res.retryAfterSeconds);
      }
      setError(res.error);
      return;
    }

    setPassword('');
    setShowPassword(false);
    setAuthState('authenticated');
  };

  const handleSignOut = async () => {
    await logoutProdInquiries();
    setUnreadCount(0);
    setAuthState('locked');
  };

  const handleUnauthorized = useCallback(() => {
    setUnreadCount(0);
    setError('Session expired. Sign in again.');
    setAuthState('locked');
  }, []);

  if (authState === 'checking') {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#FCFCFB] font-mono text-xs text-zinc-600 dark:bg-[#09090B] dark:text-zinc-400">
        Verifying session...
      </div>
    );
  }

  if (authState === 'authenticated') {
    return (
      <div className="min-h-screen bg-[#FCFCFB] text-zinc-950 antialiased dark:bg-[#09090B] dark:text-zinc-50">
        <header className="sticky top-0 z-20 border-b border-zinc-950/[0.08] bg-[#FCFCFB]/95 backdrop-blur-sm dark:border-white/[0.09] dark:bg-[#09090B]/95">
          <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-zinc-950 text-white dark:bg-zinc-100 dark:text-zinc-950">
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="truncate text-sm font-semibold tracking-[-0.02em]">
                    Inquiries Inbox
                  </span>
                  <span className="rounded bg-zinc-100 px-1.5 py-0.5 font-mono text-[10px] text-zinc-600 dark:bg-zinc-900 dark:text-zinc-400">
                    /kurtaccess
                  </span>
                  {unreadCount > 0 && (
                    <span className="rounded bg-zinc-950 px-1.5 py-0.5 font-mono text-[10px] font-medium tabular-nums text-white dark:bg-zinc-100 dark:text-zinc-950">
                      {unreadCount} new
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onBackHome}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-md border border-zinc-950/[0.12] bg-white px-3 text-xs font-medium text-zinc-800 transition-colors hover:border-zinc-950/30 hover:text-zinc-950 dark:border-white/[0.14] dark:bg-[#141417] dark:text-zinc-200 dark:hover:border-white/30"
              >
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">View site</span>
              </button>
              <button
                type="button"
                onClick={() => void handleSignOut()}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-md bg-zinc-950 px-3 text-xs font-medium text-white transition-colors hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-950 dark:hover:bg-zinc-200"
              >
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Sign out</span>
              </button>
            </div>
          </div>
        </header>

        <main className="mx-auto max-w-5xl px-4 py-6 sm:px-6 sm:py-8">
          <InquiriesInbox
            overline="Live Inbox · Supabase"
            onUnreadCountChange={setUnreadCount}
            onUnauthorized={handleUnauthorized}
          />
        </main>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#FCFCFB] px-4 py-12 text-zinc-950 antialiased dark:bg-[#09090B] dark:text-zinc-50">
      <div className="w-full max-w-md rounded-lg bg-white p-6 ring-1 ring-zinc-950/[0.08] dark:bg-[#111113] dark:ring-white/[0.1] sm:p-7">
        <div className="flex items-center justify-between gap-3">
          <div className="inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.14em] text-zinc-500 dark:text-zinc-400">
            <Lock className="h-3.5 w-3.5" aria-hidden="true" />
            <span>/kurtaccess</span>
          </div>
          <button
            type="button"
            onClick={onBackHome}
            className="inline-flex items-center gap-1 text-xs text-zinc-600 transition-colors hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-zinc-100"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Back</span>
          </button>
        </div>

        <h1 className="mt-4 text-lg font-semibold tracking-[-0.02em] text-zinc-950 dark:text-zinc-50">
          Inquiries Inbox
        </h1>
        <p className="mt-1 text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
          Sign in to review and manage contact form messages. Portfolio content edits remain local-only.
        </p>

        {authState === 'unconfigured' ? (
          <div className="mt-5 space-y-3 rounded-md bg-[#FCFCFB] p-4 ring-1 ring-zinc-950/[0.08] dark:bg-[#09090B] dark:ring-white/[0.1]">
            <p className="text-xs font-medium text-zinc-900 dark:text-zinc-100">
              Production inbox not configured
            </p>
            <p className="text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
              Add <code className="font-mono">KURTACCESS_PASSWORD</code> and{' '}
              <code className="font-mono">SUPABASE_SECRET_KEY</code> in Vercel Project Settings →
              Environment Variables, then redeploy.
            </p>
            <button
              type="button"
              onClick={() => void verifySession()}
              className="inline-flex min-h-[38px] items-center rounded-md bg-zinc-950 px-3.5 text-xs font-medium text-white hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-950 dark:hover:bg-zinc-200"
            >
              Retry
            </button>
          </div>
        ) : (
          <form onSubmit={(e) => void handleSubmit(e)} className="mt-5 space-y-4">
            <div>
              <label
                htmlFor="prod-kurtaccess-password"
                className="mb-1.5 block font-mono text-[11px] uppercase tracking-[0.12em] text-zinc-600 dark:text-zinc-400"
              >
                Admin Password
              </label>
              <div className="relative">
                <input
                  id="prod-kurtaccess-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  autoFocus
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  disabled={submitting || cooldownLeft > 0}
                  placeholder="Enter password"
                  className="w-full rounded-md border border-zinc-950/[0.12] bg-[#FCFCFB] py-2.5 pr-10 pl-3 text-sm text-zinc-950 placeholder:text-zinc-400 focus:border-zinc-950 focus:outline-none disabled:opacity-60 dark:border-white/[0.14] dark:bg-[#09090B] dark:text-zinc-50 dark:placeholder:text-zinc-500 dark:focus:border-zinc-200"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute top-1/2 right-2 -translate-y-1/2 rounded p-1.5 text-zinc-500 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-zinc-100"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Eye className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>

            {error && (
              <p
                role="alert"
                className="rounded-md border border-red-600/20 bg-red-50 px-3 py-2 text-xs text-red-700 dark:border-red-400/20 dark:bg-red-950/30 dark:text-red-300"
              >
                {cooldownLeft > 0 ? `Too many attempts. Try again in ${cooldownLeft}s.` : error}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting || cooldownLeft > 0 || !password.trim()}
              className="inline-flex min-h-[42px] w-full items-center justify-center rounded-md bg-zinc-950 px-4 text-xs font-medium text-white transition-colors hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-zinc-100 dark:text-zinc-950 dark:hover:bg-zinc-200"
            >
              {submitting ? 'Signing in...' : 'Unlock Inbox'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
