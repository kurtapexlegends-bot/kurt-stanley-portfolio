import portfolioJson from '../src/data/portfolio.json';
import type { PortfolioData } from '../src/data/portfolioSchema';
import {
  buildPortfolioSystemPrompt,
  type GitHubStatsSummary,
} from '../src/utils/chat/chatResumeFacts';

const DEFAULT_GEMINI_BASE =
  'https://generativelanguage.googleapis.com/v1beta/models';
const DEFAULT_GEMINI_MODEL = 'gemini-flash-lite-latest';
const MAX_BODY_BYTES = 8 * 1024;
const MAX_MESSAGE_CHARS = 280;
const MAX_HISTORY_ITEMS = 6;
const MAX_HISTORY_TEXT_CHARS = 400;
const RATE_LIMIT_WINDOW_MS = 10 * 60 * 1000;
const RATE_LIMIT_MAX_REQUESTS = 15;
const MAX_RATE_LIMIT_KEYS = 500;
const CONTROL_CHARS_MULTILINE_REGEX =
  /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g;
const RATE_LIMIT_BUCKETS = new Map<string, number[]>();

const PORTFOLIO_DATA = portfolioJson as unknown as PortfolioData;

interface ChatHistoryInput {
  role: 'user' | 'assistant';
  text: string;
}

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

function cleanText(value: unknown): string {
  return typeof value === 'string'
    ? value.replace(CONTROL_CHARS_MULTILINE_REGEX, '').trim()
    : '';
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

function normalizeHistory(rawHistory: unknown): ChatHistoryInput[] {
  if (!Array.isArray(rawHistory)) return [];
  const items: ChatHistoryInput[] = [];
  for (const entry of rawHistory.slice(-MAX_HISTORY_ITEMS)) {
    if (!entry || typeof entry !== 'object') continue;
    const obj = entry as { role?: unknown; text?: unknown };
    const role = obj.role === 'assistant' ? 'assistant' : obj.role === 'user' ? 'user' : null;
    const text = cleanText(obj.text).slice(0, MAX_HISTORY_TEXT_CHARS);
    if (role && text) {
      items.push({ role, text });
    }
  }
  return items;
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

function stripMarkdownNoise(text: string): string {
  return text
    .replace(/\*\*(.*?)\*\*/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/^#{1,6}\s+/gm, '')
    .trim();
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

    const rateResult = checkRateLimit(getClientIp(request));
    if (!rateResult.allowed) {
      return jsonResponse(
        { ok: false, code: 'rate_limited', error: 'Too many chat requests.' },
        429,
        { 'Retry-After': String(rateResult.retryAfterSeconds) }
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

    const message = cleanText(body.message);
    if (!message || message.length > MAX_MESSAGE_CHARS) {
      return jsonResponse(
        { ok: false, error: `Message must be between 1 and ${MAX_MESSAGE_CHARS} characters.` },
        400
      );
    }

    const history = normalizeHistory(body.history);
    const githubStats = normalizeGitHubStats(body.githubStats);
    const systemPrompt = buildPortfolioSystemPrompt(PORTFOLIO_DATA, githubStats);

    const model = process.env.GEMINI_MODEL?.trim() || DEFAULT_GEMINI_MODEL;
    const baseUrl = (
      process.env.GEMINI_API_BASE_URL?.trim() || DEFAULT_GEMINI_BASE
    ).replace(/\/+$/, '');
    const endpoint = `${baseUrl}/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;

    const contents = [
      ...history.map((item) => ({
        role: item.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: item.text }],
      })),
      { role: 'user', parts: [{ text: message }] },
    ];

    try {
      const upstream = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemPrompt }] },
          contents,
          generationConfig: {
            temperature: 0.35,
            maxOutputTokens: 512,
          },
        }),
        signal: AbortSignal.timeout(7_500),
      });

      if (!upstream.ok) {
        const errText = await upstream.text().catch(() => '');
        console.error(`Gemini API error (${upstream.status}): ${errText.slice(0, 300)}`);
        return jsonResponse(
          { ok: false, code: 'upstream_error', error: 'AI service unavailable.' },
          upstream.status === 429 ? 429 : 502
        );
      }

      const payload = (await upstream.json()) as {
        candidates?: Array<{
          content?: { parts?: Array<{ text?: string; thought?: boolean }> };
        }>;
      };
      const rawText =
        payload.candidates?.[0]?.content?.parts
          ?.filter((p) => !p.thought)
          .map((p) => p.text ?? '')
          .join('')
          .trim() ?? '';

      const text = stripMarkdownNoise(rawText);
      if (!text) {
        return jsonResponse(
          { ok: false, code: 'empty_reply', error: 'Empty model reply.' },
          502
        );
      }

      return jsonResponse({ ok: true, text }, 200);
    } catch (err) {
      console.error('Gemini API request failed:', err);
      return jsonResponse(
        { ok: false, code: 'network_error', error: 'AI service unreachable.' },
        502
      );
    }
  },
};
