import type { GitHubStatsSummary } from './chatResumeFacts';

export interface AiChatHistoryTurn {
  role: 'user' | 'assistant';
  text: string;
}

export interface FetchAiChatParams {
  message: string;
  history: AiChatHistoryTurn[];
  githubStats?: GitHubStatsSummary | null;
  signal?: AbortSignal;
}

let cachedStats: GitHubStatsSummary | null = null;
let hasFetchedStats = false;
let inFlightStats: Promise<GitHubStatsSummary | null> | null = null;

/** Lazily fetches live GitHub summary stats once per session without blocking initial chat load. */
export async function fetchCachedGitHubStats(): Promise<GitHubStatsSummary | null> {
  if (hasFetchedStats) return cachedStats;
  if (inFlightStats) return inFlightStats;

  inFlightStats = (async () => {
    try {
      const res = await fetch('/api/github', {
        method: 'GET',
        headers: { Accept: 'application/json' },
        signal: AbortSignal.timeout(4_500),
      });
      if (!res.ok) {
        hasFetchedStats = true;
        return null;
      }
      const data = (await res.json()) as Partial<GitHubStatsSummary> & { ok?: boolean };
      if (
        data?.ok &&
        typeof data.totalContributions === 'number' &&
        typeof data.activeDays === 'number' &&
        typeof data.currentStreak === 'number' &&
        typeof data.longestStreak === 'number'
      ) {
        cachedStats = {
          totalContributions: data.totalContributions,
          activeDays: data.activeDays,
          currentStreak: data.currentStreak,
          longestStreak: data.longestStreak,
          username: typeof data.username === 'string' ? data.username : undefined,
          profileUrl: typeof data.profileUrl === 'string' ? data.profileUrl : undefined,
        };
      }
      hasFetchedStats = true;
      return cachedStats;
    } catch {
      hasFetchedStats = true;
      return null;
    } finally {
      inFlightStats = null;
    }
  })();

  return inFlightStats;
}

/** Sends a bounded conversation turn to /api/chat, returning null whenever local fallback should take over. */
export async function fetchAiChatReply({
  message,
  history,
  githubStats,
  signal,
}: FetchAiChatParams): Promise<{ ok: true; text: string } | null> {
  try {
    const combinedSignal = signal
      ? AbortSignal.any([signal, AbortSignal.timeout(8_500)])
      : AbortSignal.timeout(8_500);

    const res = await fetch('/api/chat', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        message,
        history: history.slice(-6),
        ...(githubStats ? { githubStats } : {}),
      }),
      signal: combinedSignal,
    });

    if (!res.ok) return null;
    const data = (await res.json()) as { ok?: boolean; text?: unknown };
    if (data?.ok && typeof data.text === 'string' && data.text.trim()) {
      return { ok: true, text: data.text.trim() };
    }
    return null;
  } catch {
    return null;
  }
}
