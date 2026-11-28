import { useEffect, useRef, useState, type FormEvent } from 'react';
import { ArrowLeft, Eye, EyeOff, Lock, Moon, Sun } from 'lucide-react';
import {
  getExpectedKeyHash,
  getRemainingCooldownSeconds,
  recordFailedAttempt,
  resetLockoutState,
  setUnlockedHash,
  verifyAccessKey,
} from '../../utils/auth';
import { toggleColorScheme } from '../../utils/theme';

interface AdminGateProps {
  onUnlock: () => void;
  onBackHome: () => void;
}

export function AdminGate({ onUnlock, onBackHome }: AdminGateProps) {
  const [keyInput, setKeyInput] = useState('');
  const [showKey, setShowKey] = useState(false);
  const [error, setError] = useState('');
  const [checking, setChecking] = useState(false);
  const [cooldownLeft, setCooldownLeft] = useState(() =>
    getRemainingCooldownSeconds()
  );
  const inputRef = useRef<HTMLInputElement>(null);
  const submittingRef = useRef(false);

  const hasConfiguredHash = Boolean(getExpectedKeyHash());
  const hasLeadingOrTrailingSpaces =
    keyInput.length > 0 && keyInput !== keyInput.trim();
  const isCoolingDown = cooldownLeft > 0;

  useEffect(() => {
    if (!isCoolingDown) return;
    const timer = window.setInterval(() => {
      const remaining = getRemainingCooldownSeconds();
      setCooldownLeft(remaining);
      if (remaining <= 0) {
        window.clearInterval(timer);
      }
    }, 500);
    return () => window.clearInterval(timer);
  }, [isCoolingDown]);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (submittingRef.current) return;
    const currentCooldown = getRemainingCooldownSeconds();
    if (currentCooldown > 0 || checking) {
      setCooldownLeft(currentCooldown);
      return;
    }

    if (!keyInput.trim()) {
      setError('Enter your access key to continue.');
      inputRef.current?.focus();
      return;
    }

    submittingRef.current = true;
    setChecking(true);
    setError('');

    try {
      const result = await verifyAccessKey(keyInput);
      if (result.ok) {
        resetLockoutState();
        setUnlockedHash(result.hash);
        setKeyInput('');
        onUnlock();
        return;
      }

      const lockout = recordFailedAttempt();
      if (lockout.cooldownSeconds > 0) {
        setCooldownLeft(lockout.cooldownSeconds);
        setError(
          `Incorrect access key (${lockout.failedAttempts} failed attempts). Locked for ${lockout.cooldownSeconds}s.`
        );
      } else {
        setError(
          `Incorrect access key. Attempt ${lockout.failedAttempts} of 2 before cooldown.`
        );
        inputRef.current?.focus();
      }
    } finally {
      submittingRef.current = false;
      setChecking(false);
    }
  };

  const describedByIds = [
    error ? 'kurtaccess-error' : '',
    cooldownLeft > 0 ? 'kurtaccess-cooldown' : '',
    hasLeadingOrTrailingSpaces ? 'kurtaccess-whitespace-warn' : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div className="flex min-h-screen flex-col bg-[#FCFCFB] text-zinc-950 dark:bg-[#09090B] dark:text-zinc-50">
      <div className="mx-auto flex h-14 w-full max-w-5xl items-center justify-between px-5 sm:h-16 sm:px-6">
        <button
          type="button"
          onClick={onBackHome}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-md px-2 text-xs font-medium text-zinc-600 transition-colors hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-zinc-50 sm:min-h-[40px]"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Back to Portfolio</span>
        </button>

        <button
          type="button"
          onClick={toggleColorScheme}
          data-theme-toggle="true"
          className="inline-flex h-11 w-11 items-center justify-center rounded-md bg-white text-zinc-600 ring-1 ring-zinc-950/[0.1] transition-[color,background-color,box-shadow,transform] duration-150 ease-out hover:bg-zinc-50 hover:text-zinc-950 hover:ring-zinc-950/25 active:scale-[0.98] motion-reduce:transition-none motion-reduce:transform-none dark:bg-[#111113] dark:text-zinc-400 dark:ring-white/[0.12] dark:hover:bg-zinc-900 dark:hover:text-zinc-50 dark:hover:ring-white/25 sm:h-9 sm:w-9"
        >
          <span className="inline-flex items-center justify-center dark:hidden">
            <Moon className="h-4 w-4" aria-hidden="true" />
            <span className="sr-only">Switch to dark theme</span>
          </span>
          <span className="hidden items-center justify-center dark:inline-flex">
            <Sun className="h-4 w-4" aria-hidden="true" />
            <span className="sr-only">Switch to light theme</span>
          </span>
        </button>
      </div>

      <main className="flex flex-1 items-center justify-center px-4 pb-16 sm:px-6">
        <div className="w-full max-w-[420px] rounded-lg bg-white p-6 ring-1 ring-zinc-950/[0.08] dark:bg-[#111113] dark:ring-white/[0.1] sm:p-8">
          <div className="flex items-center justify-between border-b border-zinc-950/[0.08] pb-5 dark:border-white/[0.09]">
            <div className="flex items-center gap-3">
              <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-zinc-950 text-white dark:bg-zinc-100 dark:text-zinc-950">
                <Lock className="h-4 w-4" aria-hidden="true" />
              </span>
              <div>
                <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-zinc-500 dark:text-zinc-400">
                  /kurtaccess
                </p>
                <h1 className="text-base font-medium tracking-[-0.015em] text-zinc-950 dark:text-zinc-50">
                  Portfolio Studio Access
                </h1>
              </div>
            </div>
          </div>

          {!hasConfiguredHash ? (
            <div className="mt-6 space-y-5">
              <p className="text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
                No access key hash is configured for this environment. Set{' '}
                <code className="rounded border border-zinc-950/[0.1] bg-[#FCFCFB] px-1.5 py-0.5 font-mono text-xs text-zinc-950 dark:border-white/[0.12] dark:bg-[#09090B] dark:text-zinc-100">
                  VITE_ADMIN_KEY_HASH
                </code>{' '}
                in <code className="font-mono text-xs text-zinc-950 dark:text-zinc-100">.env.local</code>.
              </p>
              <button
                type="button"
                onClick={onBackHome}
                className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-md bg-white px-4 py-2 text-xs font-medium text-zinc-950 ring-1 ring-zinc-950/[0.12] transition-colors hover:bg-zinc-50 hover:ring-zinc-950/25 dark:bg-[#141417] dark:text-zinc-100 dark:ring-white/[0.12] dark:hover:bg-zinc-900 dark:hover:ring-white/25"
              >
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Back to Portfolio</span>
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-5">
              <div>
                <label
                  htmlFor="kurtaccess-key"
                  className="block text-xs font-medium text-zinc-950 dark:text-zinc-100"
                >
                  Access Key
                </label>
                <div className="relative mt-1.5">
                  <input
                    ref={inputRef}
                    id="kurtaccess-key"
                    type={showKey ? 'text' : 'password'}
                    autoComplete="current-password"
                    autoFocus
                    value={keyInput}
                    onChange={(e) => {
                      setKeyInput(e.target.value);
                      if (error) setError('');
                    }}
                    disabled={cooldownLeft > 0}
                    aria-invalid={Boolean(error)}
                    aria-describedby={describedByIds || undefined}
                    placeholder="Enter access key"
                    className={`block min-h-[44px] w-full rounded-md border py-2.5 pr-12 pl-3 font-mono text-base text-zinc-950 placeholder:text-zinc-500 transition-[color,background-color,border-color] duration-150 focus:outline-none disabled:cursor-not-allowed disabled:bg-zinc-100 dark:text-zinc-100 dark:placeholder:text-zinc-400 dark:disabled:bg-zinc-900 sm:text-sm ${
                      error
                        ? 'border-red-700 bg-red-50/50 focus:border-red-800 dark:border-red-500/70 dark:bg-red-950/20 dark:focus:border-red-400'
                        : 'border-zinc-950/[0.12] bg-[#FCFCFB] hover:border-zinc-950/25 focus:border-zinc-950 focus:bg-white dark:border-white/[0.12] dark:bg-[#09090B] dark:hover:border-white/25 dark:focus:border-zinc-100 dark:focus:bg-[#141417]'
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowKey((prev) => !prev)}
                    aria-label={showKey ? 'Hide access key' : 'Show access key'}
                    aria-pressed={showKey}
                    className="absolute inset-y-0 right-0 inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-r-md text-zinc-500 transition-colors hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-zinc-50"
                  >
                    {showKey ? (
                      <EyeOff className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Eye className="h-4 w-4" aria-hidden="true" />
                    )}
                  </button>
                </div>

                {hasLeadingOrTrailingSpaces && (
                  <div
                    id="kurtaccess-whitespace-warn"
                    className="mt-2 flex items-center justify-between gap-2 rounded-md bg-amber-50 px-2.5 py-1.5 text-xs text-amber-900 ring-1 ring-amber-900/15 dark:bg-amber-950/40 dark:text-amber-300 dark:ring-amber-400/25"
                  >
                    <span>Leading or trailing spaces detected.</span>
                    <button
                      type="button"
                      onClick={() => {
                        setKeyInput((prev) => prev.trim());
                        inputRef.current?.focus();
                      }}
                      className="inline-flex min-h-[44px] shrink-0 items-center px-2 font-mono text-[11px] font-semibold underline underline-offset-2 hover:text-zinc-950 dark:hover:text-white sm:min-h-[32px]"
                    >
                      Trim
                    </button>
                  </div>
                )}

                {error && (
                  <p
                    id="kurtaccess-error"
                    role="alert"
                    className="mt-2 text-xs font-medium text-red-700 dark:text-red-400"
                  >
                    {error}
                  </p>
                )}

                {cooldownLeft > 0 && (
                  <p
                    id="kurtaccess-cooldown"
                    aria-live="polite"
                    className="mt-1.5 font-mono text-xs tabular-nums text-zinc-600 dark:text-zinc-400"
                  >
                    Cooldown active: retry in {cooldownLeft}s
                  </p>
                )}
              </div>

              <button
                type="submit"
                disabled={checking || cooldownLeft > 0}
                className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-md bg-zinc-950 px-5 py-2.5 text-xs font-medium text-white transition-[background-color,opacity,transform] duration-150 hover:bg-zinc-800 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 motion-reduce:transition-none motion-reduce:transform-none dark:bg-zinc-100 dark:text-zinc-950 dark:hover:bg-white"
              >
                <span>{checking ? 'Verifying...' : 'Unlock Studio'}</span>
              </button>
            </form>
          )}
        </div>
      </main>
    </div>
  );
}
