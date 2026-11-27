import { useEffect, useRef, useState, type FormEvent } from 'react';
import { ArrowLeft, Eye, EyeOff, Lock } from 'lucide-react';
import {
  getExpectedKeyHash,
  getRemainingCooldownSeconds,
  recordFailedAttempt,
  resetLockoutState,
  setUnlockedHash,
  verifyAccessKey,
} from '../../utils/auth';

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
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#FCFCFB] px-4 py-10 text-[#09090B] sm:px-6">
      <div className="w-full max-w-md rounded-lg bg-white p-6 ring-1 ring-zinc-950/[0.08] sm:p-8">
        <div className="flex items-center justify-between border-b border-zinc-950/[0.08] pb-5">
          <div className="inline-flex items-center gap-3">
            <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-[#09090B] text-white">
              <Lock className="h-4 w-4" aria-hidden="true" />
            </span>
            <div>
              <p className="font-mono text-[11px] uppercase tracking-wider text-zinc-600">
                /kurtaccess
              </p>
              <h1 className="text-base font-semibold tracking-tight text-[#09090B]">
                Portfolio Editor Access
              </h1>
            </div>
          </div>
        </div>

        {!hasConfiguredHash ? (
          <div className="mt-6 space-y-5">
            <p className="text-sm leading-relaxed text-zinc-700">
              No access key hash is configured for this environment. Set{' '}
              <code className="rounded border border-zinc-950/[0.12] bg-[#FCFCFB] px-1.5 py-0.5 font-mono text-xs text-[#09090B]">
                VITE_ADMIN_KEY_HASH
              </code>{' '}
              in <code className="font-mono text-xs">.env.local</code>.
            </p>
            <button
              type="button"
              onClick={onBackHome}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-md bg-white px-4 py-2 text-xs font-medium text-[#09090B] ring-1 ring-zinc-950/[0.14] transition-colors hover:ring-[#09090B]"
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
                className="block text-xs font-medium text-[#09090B]"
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
                  className={`block min-h-[44px] w-full rounded-md border bg-white py-2.5 pr-12 pl-3 font-mono text-base text-[#09090B] placeholder:text-zinc-500 focus:border-[#09090B] disabled:cursor-not-allowed disabled:bg-zinc-100 sm:text-sm ${
                    error
                      ? 'border-red-700 bg-red-50/40'
                      : 'border-zinc-950/[0.14]'
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowKey((prev) => !prev)}
                  aria-label={showKey ? 'Hide access key' : 'Show access key'}
                  aria-pressed={showKey}
                  className="absolute inset-y-0 right-0 inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-r-md text-zinc-600 transition-colors hover:text-[#09090B]"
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
                  className="mt-2 flex items-center justify-between gap-2 rounded-md bg-amber-50 px-2.5 py-1.5 text-xs text-amber-900 ring-1 ring-amber-900/15"
                >
                  <span>Leading or trailing spaces detected.</span>
                  <button
                    type="button"
                    onClick={() => {
                      setKeyInput((prev) => prev.trim());
                      inputRef.current?.focus();
                    }}
                    className="inline-flex min-h-[44px] shrink-0 items-center px-2 font-mono text-[11px] font-semibold underline underline-offset-2 hover:text-[#09090B] sm:min-h-[32px]"
                  >
                    Trim
                  </button>
                </div>
              )}

              {error && (
                <p
                  id="kurtaccess-error"
                  role="alert"
                  className="mt-2 text-xs font-medium text-red-700"
                >
                  {error}
                </p>
              )}

              {cooldownLeft > 0 && (
                <p
                  id="kurtaccess-cooldown"
                  aria-live="polite"
                  className="mt-1.5 font-mono text-xs tabular-nums text-zinc-700"
                >
                  Cooldown active: retry in {cooldownLeft}s
                </p>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <button
                type="button"
                onClick={onBackHome}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-md px-3 py-2 text-xs font-medium text-zinc-700 ring-1 ring-zinc-950/[0.14] transition-colors hover:text-[#09090B] hover:ring-[#09090B]"
              >
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Back to site</span>
              </button>

              <button
                type="submit"
                disabled={checking || cooldownLeft > 0}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-md bg-[#09090B] px-5 py-2.5 text-xs font-medium text-white transition-colors hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <span>{checking ? 'Verifying...' : 'Unlock Editor'}</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
