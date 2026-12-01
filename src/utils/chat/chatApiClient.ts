import { fetchGitHubActivity } from '../githubClient';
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
  onDelta?: (accumulatedText: string) => void;
}

interface SseEventPayload {
  delta?: unknown;
  done?: unknown;
  error?: unknown;
}

/** Lazily fetches live GitHub summary stats via the shared /api/github cache without duplicating requests. */
export async function fetchCachedGitHubStats(): Promise<GitHubStatsSummary | null> {
  try {
    const data = await fetchGitHubActivity();
    return {
      totalContributions: data.totalContributions,
      activeDays: data.activeDays,
      currentStreak: data.currentStreak,
      longestStreak: data.longestStreak,
      username: typeof data.username === 'string' ? data.username : undefined,
      profileUrl: typeof data.profileUrl === 'string' ? data.profileUrl : undefined,
    };
  } catch {
    return null;
  }
}

function parseSseDataFrame(frame: string): SseEventPayload | null {
  const dataLines: string[] = [];
  for (const line of frame.split('\n')) {
    if (!line.startsWith('data:')) continue;
    const raw = line.slice(5);
    dataLines.push(raw.startsWith(' ') ? raw.slice(1) : raw);
  }
  if (dataLines.length === 0) return null;
  const joined = dataLines.join('\n').trim();
  if (!joined || joined === '[DONE]') return { done: true };
  try {
    return JSON.parse(joined) as SseEventPayload;
  } catch {
    return null;
  }
}

async function consumeSseChatStream(
  body: ReadableStream<Uint8Array>,
  onDelta?: (accumulatedText: string) => void,
  signal?: AbortSignal
): Promise<{ ok: true; text: string } | null> {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  let accumulated = '';
  let streamErrored = false;

  const processFrame = (frame: string): boolean => {
    const payload = parseSseDataFrame(frame);
    if (!payload) return false;
    if (typeof payload.error === 'string') {
      streamErrored = true;
      return true;
    }
    if (typeof payload.delta === 'string' && payload.delta.length > 0) {
      accumulated += payload.delta;
      onDelta?.(accumulated);
    }
    return payload.done === true;
  };

  try {
    while (true) {
      const { value, done } = await reader.read();
      if (value) {
        buffer += decoder.decode(value, { stream: !done }).replace(/\r\n/g, '\n');
      } else if (done) {
        buffer += decoder.decode().replace(/\r\n/g, '\n');
      }

      let boundaryIdx = buffer.indexOf('\n\n');
      let shouldStop = false;
      while (boundaryIdx !== -1) {
        const frame = buffer.slice(0, boundaryIdx);
        buffer = buffer.slice(boundaryIdx + 2);
        if (processFrame(frame)) {
          shouldStop = true;
          break;
        }
        boundaryIdx = buffer.indexOf('\n\n');
      }

      if (shouldStop) {
        await reader.cancel().catch(() => {});
        break;
      }

      if (done) {
        if (buffer.trim()) {
          processFrame(buffer);
        }
        break;
      }
    }
  } catch {
    if (signal?.aborted) return null;
    streamErrored = true;
  } finally {
    reader.releaseLock();
  }

  if (signal?.aborted) return null;
  const trimmed = accumulated.trim();
  if (!trimmed || (streamErrored && !trimmed)) return null;
  return { ok: true, text: trimmed };
}

/** Sends a bounded conversation turn to /api/chat (SSE streaming with JSON fallback), returning null on fallback. */
export async function fetchAiChatReply({
  message,
  history,
  githubStats,
  signal,
  onDelta,
}: FetchAiChatParams): Promise<{ ok: true; text: string } | null> {
  try {
    const combinedSignal = signal
      ? AbortSignal.any([signal, AbortSignal.timeout(15_000)])
      : AbortSignal.timeout(15_000);

    const res = await fetch('/api/chat', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'text/event-stream, application/json',
      },
      body: JSON.stringify({
        message,
        history: history.slice(-6),
        ...(githubStats ? { githubStats } : {}),
      }),
      signal: combinedSignal,
    });

    if (!res.ok) return null;

    const contentType = res.headers.get('content-type') ?? '';
    if (contentType.includes('text/event-stream') && res.body) {
      return await consumeSseChatStream(res.body, onDelta, signal);
    }

    const data = (await res.json()) as { ok?: boolean; text?: unknown };
    if (data?.ok && typeof data.text === 'string' && data.text.trim()) {
      return { ok: true, text: data.text.trim() };
    }
    return null;
  } catch {
    return null;
  }
}
