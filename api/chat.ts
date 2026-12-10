import portfolioJson from '../src/data/portfolio.json';
import type { PortfolioData } from '../src/data/portfolioSchema';
import {
  buildPortfolioSystemPrompt,
  type GitHubStatsSummary,
} from '../src/utils/chat/chatResumeFacts';
import {
  cleanControlText,
  createDeltaSanitizer,
  extractGeminiChunkText,
  normalizeHistory,
} from '../src/utils/chat/chatStreamSanitizer';

const DEFAULT_GEMINI_BASE =
  'https://generativelanguage.googleapis.com/v1beta/models';
const DEFAULT_GEMINI_MODEL = 'gemini-flash-lite-latest';
const MAX_BODY_BYTES = 12 * 1024;
const MAX_MESSAGE_CHARS = 280;
const MAX_HISTORY_ITEMS = 8;
const MAX_HISTORY_TEXT_CHARS = 600;
const UPSTREAM_CONNECT_TIMEOUT_MS = 10_000;
const STREAM_IDLE_TIMEOUT_MS = 12_000;
const RATE_LIMIT_WINDOW_MS = 10 * 60 * 1000;
const RATE_LIMIT_MAX_REQUESTS = 18;
const MAX_RATE_LIMIT_KEYS = 500;
const RATE_LIMIT_BUCKETS = new Map<string, number[]>();

const PORTFOLIO_DATA = portfolioJson as unknown as PortfolioData;
const BASE_SYSTEM_PROMPT = buildPortfolioSystemPrompt(PORTFOLIO_DATA, null);
const SSE_ENCODER = new TextEncoder();

interface RawChatPayload {
  message?: unknown;
  history?: unknown;
  githubStats?: unknown;
}

function jsonResponse(
  payload: unknown,
  status: number,
  extraHeaders?: Record<string, string>
): Response {
  return Response.json(payload, {
    status,
    headers: {
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
      Vary: 'Sec-Fetch-Dest, Sec-Fetch-Mode, Sec-Fetch-Site',
      ...extraHeaders,
    },
  });
}

function encodeSseEvent(payload: unknown): Uint8Array {
  return SSE_ENCODER.encode(`data: ${JSON.stringify(payload)}\n\n`);
}

function getClientIp(request: Request): string {
  const forwarded = request.headers.get('x-forwarded-for');
  if (forwarded) {
    const first = forwarded.split(',')[0].trim();
    if (first) return first.slice(0, 64);
  }
  const realIp = request.headers.get('x-real-ip')?.trim();
  return realIp ? realIp.slice(0, 64) : 'unknown';
}

function checkRateLimit(
  clientKey: string
): { allowed: true } | { allowed: false; retryAfterSeconds: number } {
  const now = Date.now();
  const windowStart = now - RATE_LIMIT_WINDOW_MS;

  if (
    RATE_LIMIT_BUCKETS.size >= MAX_RATE_LIMIT_KEYS &&
    !RATE_LIMIT_BUCKETS.has(clientKey)
  ) {
    for (const [key, timestamps] of RATE_LIMIT_BUCKETS) {
      if (
        timestamps.length === 0 ||
        timestamps[timestamps.length - 1] <= windowStart
      ) {
        RATE_LIMIT_BUCKETS.delete(key);
      }
    }
    if (RATE_LIMIT_BUCKETS.size >= MAX_RATE_LIMIT_KEYS) {
      const oldestKey = RATE_LIMIT_BUCKETS.keys().next().value;
      if (oldestKey !== undefined) {
        RATE_LIMIT_BUCKETS.delete(oldestKey);
      }
    }
  }

  const recent = (RATE_LIMIT_BUCKETS.get(clientKey) ?? []).filter(
    (ts) => ts > windowStart
  );
  if (recent.length >= RATE_LIMIT_MAX_REQUESTS) {
    RATE_LIMIT_BUCKETS.set(clientKey, recent);
    const retryAfterSeconds = Math.max(
      1,
      Math.ceil((recent[0] + RATE_LIMIT_WINDOW_MS - now) / 1000)
    );
    return { allowed: false, retryAfterSeconds };
  }

  recent.push(now);
  RATE_LIMIT_BUCKETS.set(clientKey, recent);
  return { allowed: true };
}

function isSameOriginRequest(request: Request): boolean {
  const secFetchSite = request.headers
    .get('sec-fetch-site')
    ?.trim()
    .toLowerCase();
  if (secFetchSite && secFetchSite !== 'same-origin' && secFetchSite !== 'none') {
    return false;
  }

  const origin = request.headers.get('origin')?.trim();
  if (!origin) {
    return secFetchSite === 'same-origin' || secFetchSite === 'none';
  }

  const rawHost =
    request.headers.get('x-forwarded-host') ?? request.headers.get('host') ?? '';
  const requestHost = rawHost.split(',')[0].trim().toLowerCase();
  if (!requestHost) return false;

  try {
    const originUrl = new URL(origin);
    if (originUrl.protocol !== 'https:' && originUrl.protocol !== 'http:') {
      return false;
    }
    if (/[\s/@\\?#]/.test(requestHost)) return false;
    const normalizedRequestHost = new URL(
      `${originUrl.protocol}//${requestHost}`
    ).host.toLowerCase();
    return originUrl.host.toLowerCase() === normalizedRequestHost;
  } catch {
    return false;
  }
}

async function readRequestBodyWithLimit(
  request: Request
): Promise<
  { ok: true; text: string } | { ok: false; status: number; error: string }
> {
  if (!request.body) {
    return { ok: false, status: 400, error: 'Missing request body.' };
  }

  const reader = request.body.getReader();
  const decoder = new TextDecoder();
  let totalBytes = 0;
  let text = '';

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      totalBytes += value.byteLength;
      if (totalBytes > MAX_BODY_BYTES) {
        await reader.cancel().catch(() => {});
        return { ok: false, status: 413, error: 'Request payload too large.' };
      }
      text += decoder.decode(value, { stream: true });
    }
    text += decoder.decode();
    return { ok: true, text };
  } catch {
    await reader.cancel().catch(() => {});
    return { ok: false, status: 400, error: 'Unable to read request body.' };
  }
}

function normalizeGitHubStats(raw: unknown): GitHubStatsSummary | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const fields = ['totalContributions', 'activeDays', 'currentStreak', 'longestStreak'] as const;
  const parsed: Record<string, number> = {};
  for (const field of fields) {
    const val = obj[field];
    if (typeof val !== 'number' || !Number.isFinite(val) || val < 0) return null;
    parsed[field] = Math.round(val);
  }
  return {
    totalContributions: parsed.totalContributions,
    activeDays: parsed.activeDays,
    currentStreak: parsed.currentStreak,
    longestStreak: parsed.longestStreak,
  };
}

function createGeminiSseStream(
  upstreamBody: ReadableStream<Uint8Array>,
  upstreamAbort: AbortController,
  onCleanup: () => void
): ReadableStream<Uint8Array> {
  const reader = upstreamBody.getReader();
  const decoder = new TextDecoder();

  return new ReadableStream<Uint8Array>({
    async start(controller) {
      let buffer = '';
      let hasEmitted = false;
      const sanitizer = createDeltaSanitizer();
      let idleTimer: ReturnType<typeof setTimeout> | undefined;

      const resetIdleTimer = () => {
        if (idleTimer !== undefined) clearTimeout(idleTimer);
        idleTimer = setTimeout(() => {
          upstreamAbort.abort();
        }, STREAM_IDLE_TIMEOUT_MS);
      };

      const clearIdleTimer = () => {
        if (idleTimer !== undefined) {
          clearTimeout(idleTimer);
          idleTimer = undefined;
        }
      };

      const emit = (delta: string) => {
        if (!delta) return;
        hasEmitted = true;
        controller.enqueue(encodeSseEvent({ delta }));
      };

      const processLine = (rawLine: string) => {
        const line = rawLine.endsWith('\r') ? rawLine.slice(0, -1) : rawLine;
        if (!line.startsWith('data:')) return;
        const rawDelta = extractGeminiChunkText(line.slice(5).trim());
        if (!rawDelta) return;
        emit(sanitizer.push(rawDelta));
      };

      try {
        resetIdleTimer();
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          resetIdleTimer();
          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split('\n');
          buffer = lines.pop() ?? '';
          for (const line of lines) {
            processLine(line);
          }
        }

        clearIdleTimer();
        buffer += decoder.decode();
        if (buffer) {
          for (const line of buffer.split('\n')) {
            processLine(line);
          }
        }
        emit(sanitizer.flush());

        if (!hasEmitted) {
          controller.enqueue(encodeSseEvent({ error: 'upstream_error' }));
        } else {
          controller.enqueue(encodeSseEvent({ done: true }));
        }
        controller.close();
      } catch (err) {
        clearIdleTimer();
        if (!upstreamAbort.signal.aborted) {
          console.error('Gemini SSE stream error:', err);
        }
        try {
          controller.enqueue(encodeSseEvent({ error: 'upstream_error' }));
          controller.close();
        } catch {
          // Stream already closed by consumer
        }
      } finally {
        clearIdleTimer();
        onCleanup();
        reader.releaseLock();
      }
    },
    async cancel() {
      onCleanup();
      upstreamAbort.abort();
      await reader.cancel().catch(() => {});
    },
  });
}

export default {
  async fetch(request: Request): Promise<Response> {
    if (request.method !== 'POST') {
      return jsonResponse({ ok: false, error: 'Method not allowed.' }, 405, {
        Allow: 'POST',
      });
    }

    if (!isSameOriginRequest(request)) {
      return jsonResponse({ ok: false, error: 'Forbidden origin.' }, 403);
    }

    const contentType = request.headers.get('content-type')?.toLowerCase() ?? '';
    if (!contentType.includes('application/json')) {
      return jsonResponse(
        { ok: false, error: 'Content-Type must be application/json.' },
        415
      );
    }

    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (!apiKey) {
      return jsonResponse(
        { ok: false, code: 'unconfigured', error: 'AI chat is unavailable.' },
        503
      );
    }

    const rawResult = await readRequestBodyWithLimit(request);
    if (!rawResult.ok) {
      return jsonResponse({ ok: false, error: rawResult.error }, rawResult.status);
    }

    let body: RawChatPayload;
    try {
      body = JSON.parse(rawResult.text) as RawChatPayload;
    } catch {
      return jsonResponse({ ok: false, error: 'Invalid JSON payload.' }, 400);
    }

    const message = cleanControlText(body.message);
    if (!message || message.length > MAX_MESSAGE_CHARS) {
      return jsonResponse(
        { ok: false, error: `Message must be between 1 and ${MAX_MESSAGE_CHARS} characters.` },
        400
      );
    }

    const rateResult = checkRateLimit(getClientIp(request));
    if (!rateResult.allowed) {
      return jsonResponse(
        { ok: false, code: 'rate_limited', error: 'Too many chat requests.' },
        429,
        { 'Retry-After': String(rateResult.retryAfterSeconds) }
      );
    }

    const history = normalizeHistory(body.history, MAX_HISTORY_ITEMS, MAX_HISTORY_TEXT_CHARS);
    const githubStats = normalizeGitHubStats(body.githubStats);
    const systemPrompt = githubStats
      ? buildPortfolioSystemPrompt(PORTFOLIO_DATA, githubStats)
      : BASE_SYSTEM_PROMPT;

    const model = process.env.GEMINI_MODEL?.trim() || DEFAULT_GEMINI_MODEL;
    const baseUrl = (
      process.env.GEMINI_API_BASE_URL?.trim() || DEFAULT_GEMINI_BASE
    ).replace(/\/+$/, '');
    const endpoint = `${baseUrl}/${encodeURIComponent(model)}:streamGenerateContent?alt=sse&key=${encodeURIComponent(apiKey)}`;

    const contents = [
      ...history.map((item) => ({
        role: item.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: item.text }],
      })),
      { role: 'user', parts: [{ text: message }] },
    ];

    const upstreamAbort = new AbortController();
    const onClientAbort = () => upstreamAbort.abort();
    const cleanupAbortListener = () =>
      request.signal.removeEventListener('abort', onClientAbort);

    if (request.signal.aborted) {
      return jsonResponse({ ok: false, code: 'aborted', error: 'Request aborted.' }, 499);
    }
    request.signal.addEventListener('abort', onClientAbort, { once: true });
    const connectTimer = setTimeout(() => upstreamAbort.abort(), UPSTREAM_CONNECT_TIMEOUT_MS);

    try {
      const upstream = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemPrompt }] },
          contents,
          generationConfig: {
            temperature: 0.3,
            maxOutputTokens: 640,
          },
        }),
        signal: upstreamAbort.signal,
      });

      clearTimeout(connectTimer);

      if (!upstream.ok || !upstream.body) {
        cleanupAbortListener();
        const errText = upstream.ok ? '' : await upstream.text().catch(() => '');
        if (!upstream.ok) {
          console.error(`Gemini API error (${upstream.status}): ${errText.slice(0, 300)}`);
        }
        return jsonResponse(
          { ok: false, code: 'upstream_error', error: 'AI service unavailable.' },
          upstream.status === 429 ? 429 : 502
        );
      }

      return new Response(
        createGeminiSseStream(upstream.body, upstreamAbort, cleanupAbortListener),
        {
          status: 200,
          headers: {
            'Content-Type': 'text/event-stream; charset=utf-8',
            'Cache-Control': 'no-store',
            'X-Content-Type-Options': 'nosniff',
            Vary: 'Sec-Fetch-Dest, Sec-Fetch-Mode, Sec-Fetch-Site',
          },
        }
      );
    } catch (err) {
      clearTimeout(connectTimer);
      cleanupAbortListener();
      if (!request.signal.aborted) {
        console.error('Gemini API request failed:', err);
      }
      return jsonResponse(
        { ok: false, code: 'network_error', error: 'AI service unreachable.' },
        502
      );
    }
  },
};
