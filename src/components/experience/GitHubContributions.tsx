import { memo, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { safeHref } from '../../utils/url';

type ContributionLevel = 0 | 1 | 2 | 3 | 4;

interface ContributionDay {
  date: string;
  count: number;
  level: ContributionLevel;
}

interface GitHubActivityPayload {
  ok: true;
  username: string;
  profileUrl: string;
  totalContributions: number;
  activeDays: number;
  currentStreak: number;
  longestStreak: number;
  source: 'graphql' | 'calendar';
  weeks: ContributionDay[][];
}

export interface GitHubContributionsProps {
  githubUrl?: string;
  isVisible: boolean;
}

const LEVEL_CLASSES: Record<ContributionLevel, string> = {
  0: 'bg-zinc-950/[0.05] dark:bg-white/[0.06]',
  1: 'bg-zinc-950/[0.18] dark:bg-zinc-100/[0.22]',
  2: 'bg-zinc-950/[0.40] dark:bg-zinc-100/[0.45]',
  3: 'bg-zinc-950/[0.68] dark:bg-zinc-100/[0.72]',
  4: 'bg-zinc-950 dark:bg-zinc-100',
};

const MONTH_FORMATTER = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  timeZone: 'UTC',
});

const FULL_DATE_FORMATTER = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  year: 'numeric',
  timeZone: 'UTC',
});

const SKELETON_WEEKS = Array.from({ length: 52 });
const SKELETON_DAYS = Array.from({ length: 7 });

function formatDayReadout(day: ContributionDay): string {
  const formattedDate = FULL_DATE_FORMATTER.format(new Date(`${day.date}T00:00:00Z`));
  if (day.count === 0) return `No contributions on ${formattedDate}`;
  return `${day.count} ${day.count === 1 ? 'contribution' : 'contributions'} on ${formattedDate}`;
}

interface PrecomputedDay extends ContributionDay {
  flatIdx: number;
  readout: string;
}

interface PrecomputedWeek {
  padKeys: number[];
  days: PrecomputedDay[];
}

interface ContributionGridProps {
  weeks: PrecomputedWeek[];
  monthMarkers: Array<{ colIndex: number; label: string }>;
  totalLabel: string;
  onHoverIdx: (idx: number | null) => void;
  onToggleIdx: (idx: number, cellEl: HTMLElement) => void;
}

const ContributionGrid = memo(function ContributionGrid({
  weeks,
  monthMarkers,
  totalLabel,
  onHoverIdx,
  onToggleIdx,
}: ContributionGridProps) {
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollLeft = el.scrollWidth;
  }, [weeks]);

  return (
    <div
      ref={scrollRef}
      onMouseLeave={() => onHoverIdx(null)}
      onMouseOver={(e) => {
        const target = e.target instanceof HTMLElement ? e.target : null;
        const idxAttr = target?.dataset.dayIdx;
        if (idxAttr !== undefined) {
          onHoverIdx(Number(idxAttr));
        }
      }}
      onClick={(e) => {
        const target = e.target instanceof HTMLElement ? e.target : null;
        const idxAttr = target?.dataset.dayIdx;
        if (idxAttr !== undefined && target) {
          onToggleIdx(Number(idxAttr), target);
        }
      }}
      tabIndex={0}
      role="region"
      aria-label={totalLabel}
      className="no-scrollbar overflow-x-auto overscroll-x-contain pb-1 [--gh-cell:13px] [mask-image:linear-gradient(to_right,transparent_0%,black_20px,black_100%)] sm:[--gh-cell:11px] sm:[mask-image:none]"
    >
      <div className="inline-flex flex-col gap-1.5">
        <div className="relative h-4 sm:pl-8">
          <div
            className="relative grid gap-[3px]"
            style={{
              gridTemplateColumns: `repeat(${weeks.length}, var(--gh-cell))`,
            }}
          >
            {monthMarkers.map((marker) => (
              <span
                key={`${marker.label}-${marker.colIndex}`}
                style={{ gridColumnStart: marker.colIndex + 1 }}
                className="font-mono text-[10px] leading-none text-zinc-500 dark:text-zinc-400"
              >
                {marker.label}
              </span>
            ))}
          </div>
        </div>

        <div className="flex items-start gap-2">
          <div
            aria-hidden="true"
            className="hidden w-6 shrink-0 grid-rows-7 gap-[3px] font-mono text-[10px] leading-[11px] text-zinc-500 dark:text-zinc-400 sm:grid"
          >
            <span />
            <span>Mon</span>
            <span />
            <span>Wed</span>
            <span />
            <span>Fri</span>
            <span />
          </div>

          <div className="inline-flex gap-[3px]">
            {weeks.map((week, weekIdx) => (
              <div key={weekIdx} className="grid grid-rows-7 gap-[3px]">
                {week.padKeys.map((padIdx) => (
                  <span
                    key={`pad-${padIdx}`}
                    className="h-[var(--gh-cell)] w-[var(--gh-cell)]"
                    aria-hidden="true"
                  />
                ))}
                {week.days.map((day) => (
                  <span
                    key={day.date}
                    data-day-idx={day.flatIdx}
                    title={day.readout}
                    className={`block h-[var(--gh-cell)] w-[var(--gh-cell)] cursor-pointer rounded-[2px] transition-opacity duration-100 hover:ring-1 hover:ring-zinc-950/60 data-[selected=true]:ring-1 data-[selected=true]:ring-zinc-950/70 dark:hover:ring-white/60 dark:data-[selected=true]:ring-white/75 ${LEVEL_CLASSES[day.level]}`}
                  />
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
});

/** Lazily loaded monochrome GitHub contributions heatmap paired with Experience & Skills. */
export const GitHubContributions = memo(function GitHubContributions({
  githubUrl,
  isVisible,
}: GitHubContributionsProps) {
  const sectionRef = useRef<HTMLDivElement>(null);
  const selectedCellRef = useRef<HTMLElement | null>(null);

  const [shouldFetch, setShouldFetch] = useState(
    () => typeof IntersectionObserver === 'undefined'
  );
  const [activity, setActivity] = useState<GitHubActivityPayload | null>(null);
  const [hasError, setHasError] = useState(false);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);

  const fallbackProfileHref = safeHref(githubUrl);

  useEffect(() => {
    if (shouldFetch) return;
    const node = sectionRef.current;
    if (!node || typeof IntersectionObserver === 'undefined') return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setShouldFetch(true);
          observer.disconnect();
        }
      },
      { rootMargin: '650px 0px' }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [shouldFetch]);

  useEffect(() => {
    if (!shouldFetch) return;
    const controller = new AbortController();

    void (async () => {
      try {
        const res = await fetch('/api/github', {
          headers: { Accept: 'application/json' },
          signal: controller.signal,
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const json = (await res.json()) as GitHubActivityPayload;
        if (!json?.ok || !Array.isArray(json.weeks)) {
          throw new Error('Malformed GitHub activity response');
        }
        selectedCellRef.current = null;
        setSelectedIdx(null);
        setHoveredIdx(null);
        setActivity(json);
        setHasError(false);
      } catch (err) {
        if (controller.signal.aborted) return;
        console.warn('GitHub activity unavailable:', err);
        setHasError(true);
      }
    })();

    return () => controller.abort();
  }, [shouldFetch]);

  const calendar = useMemo(() => {
    if (!activity) return null;
    const markers: Array<{ colIndex: number; label: string }> = [];
    const flatDays: PrecomputedDay[] = [];
    const weeks: PrecomputedWeek[] = [];
    let lastMonth = -1;
    let lastCol = -4;

    activity.weeks.forEach((week, colIndex) => {
      const firstDay = week[0];
      const firstWeekday = firstDay
        ? new Date(`${firstDay.date}T00:00:00Z`).getUTCDay()
        : 0;
      if (firstDay) {
        const firstDate = new Date(`${firstDay.date}T00:00:00Z`);
        const month = firstDate.getUTCMonth();
        if (month !== lastMonth) {
          if (colIndex - lastCol >= 3) {
            markers.push({
              colIndex,
              label: MONTH_FORMATTER.format(firstDate),
            });
            lastCol = colIndex;
          }
          lastMonth = month;
        }
      }

      const preDays: PrecomputedDay[] = week.map((day) => {
        const flatIdx = flatDays.length;
        const preDay: PrecomputedDay = {
          ...day,
          flatIdx,
          readout: formatDayReadout(day),
        };
        flatDays.push(preDay);
        return preDay;
      });

      weeks.push({
        padKeys: Array.from({ length: firstWeekday }, (_, i) => i),
        days: preDays,
      });
    });

    return {
      monthMarkers: markers,
      flatDays,
      weeks,
      totalLabel: `${activity.totalContributions.toLocaleString()} GitHub contributions in the last year across ${activity.activeDays} active days`,
    };
  }, [activity]);

  const handleHoverIdx = useMemo(
    () => (idx: number | null) => {
      setHoveredIdx((prev) => (prev === idx ? prev : idx));
    },
    []
  );

  const handleToggleIdx = useMemo(
    () => (idx: number, cellEl: HTMLElement) => {
      if (selectedCellRef.current && selectedCellRef.current !== cellEl) {
        delete selectedCellRef.current.dataset.selected;
      }
      if (selectedCellRef.current === cellEl) {
        delete cellEl.dataset.selected;
        selectedCellRef.current = null;
        setSelectedIdx(null);
      } else {
        cellEl.dataset.selected = 'true';
        selectedCellRef.current = cellEl;
        setSelectedIdx(idx);
      }
    },
    []
  );

  const profileHref = safeHref(activity?.profileUrl) ?? fallbackProfileHref;
  const profileHandle = activity?.username ? `github.com/${activity.username}` : 'GitHub';
  const activeDayIdx = hoveredIdx ?? selectedIdx;
  const activeDayReadout =
    calendar && activeDayIdx !== null ? calendar.flatDays[activeDayIdx]?.readout : undefined;

  return (
    <div
      ref={sectionRef}
      className="mt-10 border-t border-zinc-950/[0.08] pt-8 dark:border-white/[0.09] sm:mt-12 sm:pt-10"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2 pb-4 sm:pb-5">
        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <h3 className="font-mono text-[11px] uppercase tracking-[0.08em] text-zinc-500 dark:text-zinc-400">
            GitHub Activity
          </h3>
          {activity && (
            <span className="font-mono text-xs tabular-nums text-zinc-700 dark:text-zinc-300">
              {activity.totalContributions.toLocaleString()} contributions in the last year
            </span>
          )}
        </div>

        {profileHref && (
          <a
            href={profileHref}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[44px] items-center gap-1 font-mono text-xs text-zinc-600 transition-colors hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-zinc-50 lg:min-h-[36px]"
          >
            <span>{profileHandle}</span>
            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
          </a>
        )}
      </div>

      <div
        className={`reveal relative rounded-lg bg-white p-4 ring-1 ring-zinc-950/[0.08] dark:bg-[#111113] dark:ring-white/[0.1] sm:p-5 ${
          isVisible ? 'reveal-visible' : ''
        }`}
      >
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-2 left-2.5 select-none font-mono text-[10px] leading-none text-zinc-950/25 dark:text-white/25"
        >
          +
        </span>
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-2 right-2.5 select-none font-mono text-[10px] leading-none text-zinc-950/25 dark:text-white/25"
        >
          +
        </span>
        <span
          aria-hidden="true"
          className="pointer-events-none absolute bottom-2 left-2.5 select-none font-mono text-[10px] leading-none text-zinc-950/25 dark:text-white/25"
        >
          +
        </span>
        <span
          aria-hidden="true"
          className="pointer-events-none absolute right-2.5 bottom-2 select-none font-mono text-[10px] leading-none text-zinc-950/25 dark:text-white/25"
        >
          +
        </span>

        {hasError ? (
          <div className="flex flex-col items-start justify-between gap-3 py-4 sm:flex-row sm:items-center">
            <p className="text-sm text-zinc-600 dark:text-zinc-400">
              Live GitHub contribution calendar is temporarily unavailable.
            </p>
            {profileHref && (
              <a
                href={profileHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[44px] touch-manipulation items-center gap-1.5 rounded-md bg-[#FCFCFB] px-3 py-1.5 text-xs font-medium text-zinc-900 ring-1 ring-zinc-950/[0.1] transition-colors hover:bg-zinc-50 dark:bg-[#0D0D10] dark:text-zinc-100 dark:ring-white/[0.12] sm:min-h-[38px]"
              >
                <span>View on GitHub</span>
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            )}
          </div>
        ) : !activity ? (
          <div aria-busy="true" aria-label="Loading GitHub contribution heatmap">
            <div className="overflow-hidden pb-1 [--gh-cell:13px] sm:[--gh-cell:11px]">
              <div className="inline-flex min-w-full justify-between gap-[3px] pt-5">
                {SKELETON_WEEKS.map((_, wIdx) => (
                  <div key={wIdx} className="flex flex-col gap-[3px]">
                    {SKELETON_DAYS.map((__, dIdx) => (
                      <span
                        key={dIdx}
                        className="h-[var(--gh-cell)] w-[var(--gh-cell)] rounded-[2px] bg-zinc-950/[0.04] dark:bg-white/[0.05]"
                      />
                    ))}
                  </div>
                ))}
              </div>
            </div>
            <div className="mt-3 flex items-center justify-between border-t border-zinc-950/[0.06] pt-3 font-mono text-[11px] text-zinc-500 dark:border-white/[0.08] dark:text-zinc-400">
              <span>Loading contribution history...</span>
            </div>
          </div>
        ) : calendar && activity ? (
          <div>
            <ContributionGrid
              weeks={calendar.weeks}
              monthMarkers={calendar.monthMarkers}
              totalLabel={calendar.totalLabel}
              onHoverIdx={handleHoverIdx}
              onToggleIdx={handleToggleIdx}
            />

            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-zinc-950/[0.06] pt-3 font-mono text-[11px] tabular-nums text-zinc-500 dark:border-white/[0.08] dark:text-zinc-400">
              <span>
                {activeDayReadout ??
                  `${activity.activeDays} active days · ${activity.currentStreak}d current streak · ${activity.longestStreak}d best`}
              </span>

              <div className="flex items-center gap-2">
                <span className="text-[10px] text-zinc-400 dark:text-zinc-500 sm:hidden">
                  Swipe for earlier months
                </span>
                <div className="flex items-center gap-1.5" aria-hidden="true">
                  <span>Less</span>
                  {([0, 1, 2, 3, 4] as const).map((lvl) => (
                    <span
                      key={lvl}
                      className={`h-[10px] w-[10px] rounded-[2px] ${LEVEL_CLASSES[lvl]}`}
                    />
                  ))}
                  <span>More</span>
                </div>
              </div>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
});
