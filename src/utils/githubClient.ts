export type ContributionLevel = 0 | 1 | 2 | 3 | 4;

export interface ContributionDay {
  date: string;
  count: number;
  level: ContributionLevel;
}

export interface GitHubActivityPayload {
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

const FAILURE_COOLDOWN_MS = 60_000;
const REQUEST_TIMEOUT_MS = 6_500;

let cachedActivity: GitHubActivityPayload | null = null;
let inFlightActivity: Promise<GitHubActivityPayload> | null = null;
let lastFailureAt = 0;
let lastError: Error | null = null;

function isValidGitHubActivityPayload(value: unknown): value is GitHubActivityPayload {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as Partial<GitHubActivityPayload>;
  return (
    candidate.ok === true &&
    Array.isArray(candidate.weeks) &&
    typeof candidate.totalContributions === 'number' &&
    typeof candidate.activeDays === 'number' &&
    typeof candidate.currentStreak === 'number' &&
    typeof candidate.longestStreak === 'number' &&
    typeof candidate.username === 'string' &&
    typeof candidate.profileUrl === 'string'
  );
}

/** Returns the cached GitHub activity payload synchronously if already loaded this session. */
export function getCachedGitHubActivity(): GitHubActivityPayload | null {
  return cachedActivity;
}

/**
 * Shared module-level cached and in-flight-deduped fetcher for `GET /api/github`.
 * Ensures Experience heatmap and PortfolioChatbot share a single network request.
 */
export function fetchGitHubActivity(): Promise<GitHubActivityPayload> {
  if (cachedActivity) {
    return Promise.resolve(cachedActivity);
  }
  if (inFlightActivity) {
    return inFlightActivity;
  }
  if (lastError && Date.now() - lastFailureAt < FAILURE_COOLDOWN_MS) {
    return Promise.reject(lastError);
  }

  inFlightActivity = (async () => {
    try {
      const res = await fetch('/api/github', {
        method: 'GET',
        headers: { Accept: 'application/json' },
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      });
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      const json: unknown = await res.json();
      if (!isValidGitHubActivityPayload(json)) {
        throw new Error('Malformed GitHub activity response');
      }
      cachedActivity = json;
      lastError = null;
      lastFailureAt = 0;
      return json;
    } catch (err) {
      const error = err instanceof Error ? err : new Error(String(err));
      lastError = error;
      lastFailureAt = Date.now();
      throw error;
    } finally {
      inFlightActivity = null;
    }
  })();

  return inFlightActivity;
}
