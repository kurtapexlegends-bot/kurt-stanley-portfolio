export type ContributionLevel = 0 | 1 | 2 | 3 | 4;

export interface ContributionDay {
  date: string;
  count: number;
  level: ContributionLevel;
}

export interface GitHubActivityResponse {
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

const DEFAULT_USERNAME = 'kurtapexlegends-bot';
const USERNAME_REGEX = /^[a-zA-Z0-9-]{1,39}$/;
const CACHE_TTL_MS = 10 * 60 * 1000;
const CACHE_HEADERS = {
  'Cache-Control': 'public, max-age=300, s-maxage=3600, stale-while-revalidate=86400',
  'X-Content-Type-Options': 'nosniff',
};

const warmCache = new Map<string, { expiresAt: number; payload: GitHubActivityResponse }>();

function jsonError(error: string, status: number, extraHeaders?: Record<string, string>): Response {
  return Response.json(
    { ok: false, error },
    {
      status,
      headers: {
        'Cache-Control': 'no-store',
        'X-Content-Type-Options': 'nosniff',
        ...extraHeaders,
      },
    }
  );
}

function normalizeLevel(value: unknown): ContributionLevel {
  if (typeof value === 'number' && Number.isFinite(value)) {
    const clamped = Math.max(0, Math.min(4, Math.round(value)));
    return clamped as ContributionLevel;
  }
  switch (value) {
    case 'FIRST_QUARTILE':
      return 1;
    case 'SECOND_QUARTILE':
      return 2;
    case 'THIRD_QUARTILE':
      return 3;
    case 'FOURTH_QUARTILE':
      return 4;
    default:
      return 0;
  }
}

function computeStats(days: ContributionDay[]): {
  activeDays: number;
  currentStreak: number;
  longestStreak: number;
} {
  let activeDays = 0;
  let longestStreak = 0;
  let run = 0;

  for (const day of days) {
    if (day.count > 0) {
      activeDays += 1;
      run += 1;
      if (run > longestStreak) longestStreak = run;
    } else {
      run = 0;
    }
  }

  let currentStreak = 0;
  let idx = days.length - 1;
  if (idx >= 0 && days[idx].count === 0) {
    idx -= 1;
  }
  while (idx >= 0 && days[idx].count > 0) {
    currentStreak += 1;
    idx -= 1;
  }

  return { activeDays, currentStreak, longestStreak };
}

function groupIntoWeeks(days: ContributionDay[]): ContributionDay[][] {
  const sorted = [...days].sort((a, b) => a.date.localeCompare(b.date));
  const weeks: ContributionDay[][] = [];
  let currentWeek: ContributionDay[] = [];

  for (const day of sorted) {
    const weekday = new Date(`${day.date}T00:00:00Z`).getUTCDay();
    if (weekday === 0 && currentWeek.length > 0) {
      weeks.push(currentWeek);
      currentWeek = [];
    }
    currentWeek.push(day);
  }
  if (currentWeek.length > 0) {
    weeks.push(currentWeek);
  }
  return weeks;
}

interface GraphQlPayload {
  data?: {
    user?: {
      contributionsCollection?: {
        contributionCalendar?: {
          totalContributions?: number;
          weeks?: Array<{
            contributionDays?: Array<{
              date?: string;
              contributionCount?: number;
              contributionLevel?: string;
            }>;
          }>;
        };
      };
    };
  };
}

async function fetchViaGraphQL(
  username: string,
  token: string
): Promise<GitHubActivityResponse | null> {
  const query = `
    query ($login: String!) {
      user(login: $login) {
        contributionsCollection {
          contributionCalendar {
            totalContributions
            weeks {
              contributionDays {
                date
                contributionCount
                contributionLevel
              }
            }
          }
        }
      }
    }
  `;

  const response = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      Accept: 'application/json',
      'User-Agent': 'kurt-stanley-portfolio',
    },
    body: JSON.stringify({ query, variables: { login: username } }),
    signal: AbortSignal.timeout(8_000),
  });

  if (!response.ok) return null;

  const json = (await response.json()) as GraphQlPayload;
  const calendar = json.data?.user?.contributionsCollection?.contributionCalendar;
  if (!calendar?.weeks || calendar.weeks.length === 0) return null;

  const weeks: ContributionDay[][] = [];
  const flatDays: ContributionDay[] = [];

  for (const week of calendar.weeks) {
    const days: ContributionDay[] = [];
    for (const rawDay of week.contributionDays ?? []) {
      if (!rawDay.date) continue;
      const rawCount = Number(rawDay.contributionCount ?? 0);
      const day: ContributionDay = {
        date: rawDay.date,
        count: Number.isFinite(rawCount) ? Math.max(0, rawCount) : 0,
        level: normalizeLevel(rawDay.contributionLevel),
      };
      days.push(day);
      flatDays.push(day);
    }
    if (days.length > 0) weeks.push(days);
  }

  if (flatDays.length === 0) return null;

  const stats = computeStats(flatDays);
  const total =
    typeof calendar.totalContributions === 'number' &&
    Number.isFinite(calendar.totalContributions)
      ? Math.max(0, calendar.totalContributions)
      : flatDays.reduce((sum, d) => sum + d.count, 0);

  return {
    ok: true,
    username,
    profileUrl: `https://github.com/${username}`,
    totalContributions: total,
    ...stats,
    source: 'graphql',
    weeks,
  };
}

async function fetchViaCalendarHtml(username: string): Promise<GitHubActivityResponse | null> {
  const response = await fetch(`https://github.com/users/${username}/contributions`, {
    headers: {
      Accept: 'text/html',
      'User-Agent': 'kurt-stanley-portfolio',
    },
    signal: AbortSignal.timeout(8_000),
  });

  if (!response.ok) return null;
  const html = await response.text();

  const tooltipCounts = new Map<string, number>();
  for (const match of html.matchAll(/<tool-tip\b[^>]*for="([^"]+)"[^>]*>([^<]+)</g)) {
    const text = match[2].trim();
    const numMatch = /^([0-9,]+)\s+contribution/i.exec(text);
    const parsedCount = numMatch ? Number(numMatch[1].replaceAll(',', '')) : 0;
    tooltipCounts.set(match[1], Number.isFinite(parsedCount) ? Math.max(0, parsedCount) : 0);
  }

  const parsedDays: ContributionDay[] = [];
  for (const match of html.matchAll(/<td\b[^>]*data-date="(\d{4}-\d{2}-\d{2})"[^>]*>/g)) {
    const tag = match[0];
    const date = match[1];
    const levelRaw = Number(/(?:^|\s)data-level="(\d)"/.exec(tag)?.[1] ?? 0);
    const cellId = /(?:^|\s)id="([^"]+)"/.exec(tag)?.[1] ?? '';
    const count = tooltipCounts.get(cellId) ?? 0;

    parsedDays.push({
      date,
      count,
      level: normalizeLevel(levelRaw),
    });
  }

  if (parsedDays.length === 0) return null;

  const sortedDays = [...parsedDays].sort((a, b) => a.date.localeCompare(b.date));
  const stats = computeStats(sortedDays);
  const totalMatch = /([0-9,]+)\s+contributions?\s+in the last year/i.exec(html);
  const sumCounts = sortedDays.reduce((sum, d) => sum + d.count, 0);
  const parsedTotal = totalMatch
    ? Number(totalMatch[1].replaceAll(',', ''))
    : sumCounts;
  const totalContributions = Number.isFinite(parsedTotal) ? parsedTotal : 0;

  return {
    ok: true,
    username,
    profileUrl: `https://github.com/${username}`,
    totalContributions,
    ...stats,
    source: 'calendar',
    weeks: groupIntoWeeks(sortedDays),
  };
}

async function loadGitHubActivity(username: string): Promise<GitHubActivityResponse | null> {
  const now = Date.now();
  const cached = warmCache.get(username);
  if (cached && cached.expiresAt > now) {
    return cached.payload;
  }

  const token = process.env.GITHUB_TOKEN?.trim();
  let payload: GitHubActivityResponse | null = null;

  if (token) {
    try {
      payload = await fetchViaGraphQL(username, token);
    } catch {
      payload = null;
    }
  }

  if (!payload) {
    payload = await fetchViaCalendarHtml(username);
  }

  if (payload) {
    if (warmCache.size >= 20 && !warmCache.has(username)) {
      const oldestKey = warmCache.keys().next().value;
      if (oldestKey !== undefined) warmCache.delete(oldestKey);
    }
    warmCache.set(username, { expiresAt: now + CACHE_TTL_MS, payload });
  }
  return payload;
}

export default {
  async fetch(request: Request): Promise<Response> {
    if (request.method.toUpperCase() !== 'GET') {
      return jsonError('Method not allowed.', 405, { Allow: 'GET' });
    }

    const rawUsername = process.env.GITHUB_USERNAME?.trim() || DEFAULT_USERNAME;
    if (!USERNAME_REGEX.test(rawUsername)) {
      return jsonError('Invalid GitHub username configuration.', 500);
    }

    try {
      const payload = await loadGitHubActivity(rawUsername);
      if (!payload) {
        return jsonError('Unable to load GitHub contributions.', 502);
      }
      return Response.json(payload, { status: 200, headers: CACHE_HEADERS });
    } catch (err) {
      console.error('GitHub activity handler error:', err);
      return jsonError('Unable to load GitHub contributions.', 502);
    }
  },
};
