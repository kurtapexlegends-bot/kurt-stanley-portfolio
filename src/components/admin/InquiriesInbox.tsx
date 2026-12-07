import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Check, Copy, Inbox, Mail, RefreshCw, Search, Trash2 } from 'lucide-react';
import { copyTextToClipboard } from '../../utils/clipboard';
import { safeMailto } from '../../utils/url';
import {
  ADMIN_DELETE_BTN_CLASS, ADMIN_PRIMARY_BTN_CLASS, ADMIN_SECONDARY_BTN_CLASS,
  AdminSectionHeader, getAdminInputClass,
} from './adminShared';
import {
  INQUIRY_STATUSES, deleteAdminInquiry, fetchAdminInquiries, updateAdminInquiryStatus,
  type ContactInquiry, type InquiryStatus,
} from './inquiriesApi';

interface InquiriesInboxProps {
  onUnreadCountChange?: (count: number) => void;
  onUnauthorized?: () => void;
  overline?: string;
}

type StatusFilter = 'all' | InquiryStatus;

const STATUS_LABELS: Record<InquiryStatus, string> = {
  new: 'New',
  read: 'Read',
  replied: 'Replied',
  archived: 'Archived',
};

const DATE_FORMATTER = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  year: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
});

function formatTimestamp(iso: string): string {
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? iso : DATE_FORMATTER.format(date);
}

function getNextQuickStatus(
  status: InquiryStatus
): { next: InquiryStatus; label: string } | null {
  if (status === 'new') return { next: 'read', label: 'Mark Read' };
  if (status === 'read') return { next: 'replied', label: 'Mark Replied' };
  if (status === 'replied') return { next: 'archived', label: 'Archive' };
  return null;
}

/** Supabase inquiries inbox inside /kurtaccess with search, status triage, and delete. */
export function InquiriesInbox({
  onUnreadCountChange,
  onUnauthorized,
  overline = '06 · Supabase Inbox',
}: InquiriesInboxProps) {
  const [inquiries, setInquiries] = useState<ContactInquiry[]>([]);
  const [loading, setLoading] = useState(true);
  const [unconfigured, setUnconfigured] = useState(false);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState<StatusFilter>('all');
  const [search, setSearch] = useState('');
  const [busyId, setBusyId] = useState<number | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);
  const [copiedId, setCopiedId] = useState<number | null>(null);

  const onUnreadCountChangeRef = useRef(onUnreadCountChange);
  const onUnauthorizedRef = useRef(onUnauthorized);
  onUnreadCountChangeRef.current = onUnreadCountChange;
  onUnauthorizedRef.current = onUnauthorized;

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    setUnconfigured(false);
    const res = await fetchAdminInquiries();
    setLoading(false);
    if (!res.ok) {
      if (res.unauthorized) {
        onUnauthorizedRef.current?.();
        return;
      }
      if (res.unconfigured) {
        setUnconfigured(true);
        setError(res.error);
      } else {
        setError(res.error);
      }
      return;
    }
    setInquiries(res.inquiries);
    onUnreadCountChangeRef.current?.(
      res.inquiries.filter((item) => item.status === 'new').length
    );
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const counts = useMemo(() => {
    const map: Record<StatusFilter, number> = {
      all: inquiries.length,
      new: 0,
      read: 0,
      replied: 0,
      archived: 0,
    };
    for (const item of inquiries) {
      map[item.status] += 1;
    }
    return map;
  }, [inquiries]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return inquiries.filter((item) => {
      if (filter !== 'all' && item.status !== filter) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.email.toLowerCase().includes(q) ||
        item.inquiry_type.toLowerCase().includes(q) ||
        item.message.toLowerCase().includes(q)
      );
    });
  }, [inquiries, filter, search]);

  const handleStatusChange = async (id: number, nextStatus: InquiryStatus) => {
    setBusyId(id);
    setError('');
    const res = await updateAdminInquiryStatus(id, nextStatus);
    setBusyId(null);
    if (!res.ok) {
      if (res.unauthorized) {
        onUnauthorized?.();
        return;
      }
      setError(res.error);
      return;
    }
    setInquiries((prev) => {
      const updated = prev.map((item) =>
        item.id === id ? { ...item, status: nextStatus } : item
      );
      onUnreadCountChange?.(updated.filter((i) => i.status === 'new').length);
      return updated;
    });
  };

  const handleDelete = async (id: number) => {
    setBusyId(id);
    setError('');
    const res = await deleteAdminInquiry(id);
    setBusyId(null);
    setConfirmDeleteId(null);
    if (!res.ok) {
      if (res.unauthorized) {
        onUnauthorized?.();
        return;
      }
      setError(res.error);
      return;
    }
    setInquiries((prev) => {
      const updated = prev.filter((item) => item.id !== id);
      onUnreadCountChange?.(updated.filter((i) => i.status === 'new').length);
      return updated;
    });
  };

  const handleCopyEmail = async (item: ContactInquiry) => {
    const ok = await copyTextToClipboard(item.email);
    if (!ok) return;
    setCopiedId(item.id);
    window.setTimeout(() => {
      setCopiedId((prev) => (prev === item.id ? null : prev));
    }, 1800);
  };

  return (
    <div className="space-y-6">
      <AdminSectionHeader
        overline={overline}
        title="Inquiries"
        count={filtered.length}
        description="View submissions stored in Supabase contact_inquiries, reply via email, update status, or remove spam."
        actions={
          <button
            type="button"
            onClick={() => {
              void load();
            }}
            disabled={loading}
            className={ADMIN_SECONDARY_BTN_CLASS}
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
            <span>Refresh</span>
          </button>
        }
      />

      {unconfigured ? (
        <div className="rounded-lg border border-zinc-950/[0.08] bg-[#FCFCFB] p-5 dark:border-white/[0.09] dark:bg-[#0D0D10]">
          <p className="text-sm font-medium text-zinc-950 dark:text-zinc-50">
            {import.meta.env.DEV
              ? 'Local Supabase read access not configured'
              : 'Production inbox environment variables missing'}
          </p>
          <p className="mt-1.5 max-w-2xl text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
            {import.meta.env.DEV ? (
              <>
                Public submissions use insert-only RLS. Add your Supabase Secret Key to{' '}
                <code className="font-mono">.env.local</code> and restart{' '}
                <code className="font-mono">npm run dev</code>:
              </>
            ) : (
              <>
                Add <code className="font-mono">KURTACCESS_PASSWORD</code> and{' '}
                <code className="font-mono">SUPABASE_SECRET_KEY</code> in Vercel Project
                Settings → Environment Variables and redeploy:
              </>
            )}
          </p>
          <pre className="mt-3 overflow-x-auto rounded-md bg-white p-3 font-mono text-xs text-zinc-900 ring-1 ring-zinc-950/[0.08] dark:bg-[#141417] dark:text-zinc-100 dark:ring-white/[0.1]">
            {import.meta.env.DEV
              ? 'SUPABASE_SECRET_KEY=sb_secret_...'
              : 'KURTACCESS_PASSWORD=your_strong_password\nSUPABASE_SECRET_KEY=sb_secret_...'}
          </pre>
          <div className="mt-4">
            <button type="button" onClick={() => void load()} className={ADMIN_PRIMARY_BTN_CLASS}>
              Retry Connection
            </button>
          </div>
        </div>
      ) : (
        <>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div
              role="group"
              aria-label="Filter inquiries by status"
              className="flex flex-wrap items-center gap-1 rounded-lg bg-[#FCFCFB] p-1 ring-1 ring-zinc-950/[0.08] dark:bg-[#09090B] dark:ring-white/[0.1]"
            >
              {(['all', ...INQUIRY_STATUSES] as StatusFilter[]).map((key) => {
                const active = filter === key;
                const label = key === 'all' ? 'All' : STATUS_LABELS[key];
                return (
                  <button
                    key={key}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setFilter(key)}
                    className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-md px-2.5 text-xs font-medium transition-colors sm:min-h-[30px] ${
                      active
                        ? 'bg-zinc-950 text-white dark:bg-zinc-100 dark:text-zinc-950'
                        : 'text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-zinc-50'
                    }`}
                  >
                    <span>{label}</span>
                    <span className="font-mono text-[10px] tabular-nums opacity-75">
                      {counts[key]}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="relative w-full sm:w-64">
              <Search
                className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-zinc-500 dark:text-zinc-400"
                aria-hidden="true"
              />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                aria-label="Search inquiries"
                placeholder="Search sender or message..."
                className={getAdminInputClass(false, 'mt-0 pl-8')}
              />
            </div>
          </div>

          {error && (
            <div
              role="alert"
              className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-red-700/25 bg-red-50/70 px-4 py-3 text-xs text-red-800 dark:border-red-500/30 dark:bg-red-950/30 dark:text-red-300"
            >
              <span>{error}</span>
              <button
                type="button"
                onClick={() => {
                  void load();
                }}
                className={ADMIN_SECONDARY_BTN_CLASS}
              >
                Retry
              </button>
            </div>
          )}

          {loading ? (
            <div className="space-y-3" aria-busy="true" aria-label="Loading inquiries">
              {[0, 1].map((idx) => (
                <div
                  key={idx}
                  className="h-28 rounded-lg bg-[#FCFCFB] ring-1 ring-zinc-950/[0.08] dark:bg-[#0D0D10] dark:ring-white/[0.09]"
                />
              ))}
            </div>
          ) : filtered.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-zinc-950/[0.12] bg-[#FCFCFB] px-6 py-12 text-center dark:border-white/[0.12] dark:bg-[#0D0D10]">
              <Inbox
                className="h-5 w-5 text-zinc-400 dark:text-zinc-500"
                aria-hidden="true"
              />
              <p className="mt-2.5 text-sm font-medium text-zinc-950 dark:text-zinc-100">
                {inquiries.length === 0
                  ? 'No contact inquiries yet'
                  : 'No inquiries match the current filter'}
              </p>
              <p className="mt-1 max-w-sm text-xs text-zinc-500 dark:text-zinc-400">
                {inquiries.length === 0
                  ? 'Submissions from your contact form will appear here immediately.'
                  : 'Try clearing the search query or switching status filter.'}
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {filtered.map((item) => {
                const isBusy = busyId === item.id;
                const isConfirming = confirmDeleteId === item.id;
                const quick = getNextQuickStatus(item.status);
                const replyHref = safeMailto(
                  item.email,
                  `Re: [${item.inquiry_type}]`
                );

                return (
                  <article
                    key={item.id}
                    className="rounded-lg bg-[#FCFCFB] p-4 ring-1 ring-zinc-950/[0.08] dark:bg-[#0D0D10] dark:ring-white/[0.1] sm:p-5"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-sm font-medium tracking-[-0.01em] text-zinc-950 dark:text-zinc-50">
                            {item.name}
                          </h3>
                          <span
                            className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-medium uppercase tracking-[0.06em] ${
                              item.status === 'new'
                                ? 'bg-zinc-950 text-white dark:bg-zinc-100 dark:text-zinc-950'
                                : 'bg-white text-zinc-600 ring-1 ring-zinc-950/[0.1] dark:bg-[#141417] dark:text-zinc-300 dark:ring-white/[0.12]'
                            }`}
                          >
                            {STATUS_LABELS[item.status]}
                          </span>
                          <span className="rounded bg-white px-2 py-0.5 font-mono text-[11px] text-zinc-600 ring-1 ring-zinc-950/[0.08] dark:bg-[#141417] dark:text-zinc-300 dark:ring-white/[0.1]">
                            {item.inquiry_type}
                          </span>
                        </div>

                        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 font-mono text-xs text-zinc-600 dark:text-zinc-400">
                          <span className="break-all">{item.email}</span>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums">
                            {formatTimestamp(item.created_at)}
                          </span>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            void handleCopyEmail(item);
                          }}
                          className={ADMIN_SECONDARY_BTN_CLASS}
                        >
                          {copiedId === item.id ? (
                            <Check className="h-3.5 w-3.5" aria-hidden="true" />
                          ) : (
                            <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                          )}
                          <span>{copiedId === item.id ? 'Copied' : 'Copy'}</span>
                        </button>

                        <a href={replyHref} className={ADMIN_SECONDARY_BTN_CLASS}>
                          <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Reply</span>
                        </a>
                      </div>
                    </div>

                    <p className="mt-3 whitespace-pre-wrap break-words rounded-md bg-white px-3.5 py-3 text-sm leading-relaxed text-zinc-800 ring-1 ring-zinc-950/[0.06] dark:bg-[#111113] dark:text-zinc-200 dark:ring-white/[0.08]">
                      {item.message}
                    </p>

                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <select
                          aria-label={`Status for inquiry from ${item.name}`}
                          value={item.status}
                          disabled={isBusy}
                          onChange={(e) => {
                            void handleStatusChange(
                              item.id,
                              e.target.value as InquiryStatus
                            );
                          }}
                          className="min-h-[44px] rounded-md border border-zinc-950/[0.12] bg-white px-2.5 text-xs font-medium text-zinc-900 dark:border-white/[0.12] dark:bg-[#141417] dark:text-zinc-100 sm:min-h-[36px]"
                        >
                          {INQUIRY_STATUSES.map((st) => (
                            <option key={st} value={st}>
                              Status: {STATUS_LABELS[st]}
                            </option>
                          ))}
                        </select>

                        {quick && (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => void handleStatusChange(item.id, quick.next)}
                            className={ADMIN_SECONDARY_BTN_CLASS}
                          >
                            {quick.label}
                          </button>
                        )}
                      </div>

                      <div className="flex items-center gap-1.5">
                        {item.source_origin && (
                          <span className="hidden font-mono text-[11px] text-zinc-500 dark:text-zinc-400 sm:inline">
                            {item.source_origin}
                          </span>
                        )}

                        {isConfirming ? (
                          <>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => void handleDelete(item.id)}
                              className="inline-flex min-h-[44px] items-center rounded-md bg-red-700 px-3 text-xs font-medium text-white hover:bg-red-800 disabled:opacity-50 sm:min-h-[36px]"
                            >
                              Confirm Delete
                            </button>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => setConfirmDeleteId(null)}
                              className={ADMIN_SECONDARY_BTN_CLASS}
                            >
                              Cancel
                            </button>
                          </>
                        ) : (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => setConfirmDeleteId(item.id)}
                            aria-label={`Delete inquiry from ${item.name}`}
                            title="Delete inquiry"
                            className={ADMIN_DELETE_BTN_CLASS}
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </>
      )}
    </div>
  );
}
