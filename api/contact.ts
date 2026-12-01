const MAX_BODY_BYTES = 16 * 1024;
const RATE_LIMIT_WINDOW_MS = 10 * 60 * 1000;
const RATE_LIMIT_MAX_REQUESTS = 5;
const MAX_RATE_LIMIT_KEYS = 500;
const EMAIL_REGEX = /^[^\s@<>,;"']+@[^\s@<>,;"']+\.[^\s@<>,;"']{2,}$/;
const CONTROL_CHARS_INLINE_REGEX = /[\u0000-\u001f\u007f]/g;
const CONTROL_CHARS_MULTILINE_REGEX = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g;
const RATE_LIMIT_BUCKETS = new Map<string, number[]>();
const DEFAULT_NOTIFY_EMAIL = 'kurtstanleytalastas@gmail.com';
const DEFAULT_FROM_EMAIL = 'Kurt Portfolio <onboarding@resend.dev>';

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

interface ValidatedInquiry {
  name: string;
  email: string;
  inquiry_type: string;
  message: string;
}

/** Sends a best-effort email notification via Resend without failing the persisted inquiry. */
async function sendInquiryNotification(
  inquiry: ValidatedInquiry,
  sourceOrigin: string | null
): Promise<boolean> {
  const resendKey = process.env.RESEND_API_KEY?.trim();
  if (!resendKey) return false;

  const to = process.env.CONTACT_NOTIFY_EMAIL?.trim() || DEFAULT_NOTIFY_EMAIL;
  const from = process.env.RESEND_FROM_EMAIL?.trim() || DEFAULT_FROM_EMAIL;
  const subject = `[Portfolio] ${inquiry.inquiry_type} — ${inquiry.name}`;
  const originLine = sourceOrigin ? `\nSource: ${sourceOrigin}` : '';

  const text = [
    'New portfolio inquiry received:',
    '',
    `Name: ${inquiry.name}`,
    `Email: ${inquiry.email}`,
    `Topic: ${inquiry.inquiry_type}${originLine}`,
    '',
    'Message:',
    inquiry.message,
  ].join('\n');

  const html = `
    <div style="font-family:Inter,system-ui,-apple-system,sans-serif;max-width:560px;margin:0 auto;padding:24px;color:#09090b;background:#fcfcfb;border:1px solid rgba(9,9,11,0.08);border-radius:8px;">
      <p style="margin:0 0 8px;font-family:monospace;font-size:11px;letter-spacing:0.08em;text-transform:uppercase;color:#52525b;">New Portfolio Inquiry</p>
      <h2 style="margin:0 0 16px;font-size:18px;font-weight:600;color:#09090b;">${escapeHtml(inquiry.inquiry_type)}</h2>
      <div style="background:#ffffff;border:1px solid rgba(9,9,11,0.08);border-radius:6px;padding:16px;margin-bottom:16px;">
        <p style="margin:0 0 6px;font-size:13px;"><strong>From:</strong> ${escapeHtml(inquiry.name)} &lt;${escapeHtml(inquiry.email)}&gt;</p>
        ${sourceOrigin ? `<p style="margin:0 0 12px;font-size:12px;color:#52525b;"><strong>Source:</strong> ${escapeHtml(sourceOrigin)}</p>` : '<div style="height:6px;"></div>'}
        <p style="margin:0;font-size:14px;line-height:1.6;white-space:pre-wrap;color:#18181b;">${escapeHtml(inquiry.message)}</p>
      </div>
      <p style="margin:0;font-size:12px;color:#71717a;">Reply directly to respond to ${escapeHtml(inquiry.name)} (${escapeHtml(inquiry.email)}).</p>
    </div>
  `.trim();

  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${resendKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from,
        to: [to],
        reply_to: inquiry.email,
        subject,
        text,
        html,
      }),
      signal: AbortSignal.timeout(3_000),
    });

    if (!res.ok) {
      const details = await res.text().catch(() => '');
      console.error(`Resend email notification failed (${res.status}): ${details}`);
      return false;
    }
    return true;
  } catch (err) {
    console.error('Resend email notification error:', err);
    return false;
  }
}

interface InquiryBody {
  name?: unknown;
  email?: unknown;
  inquiryType?: unknown;
  message?: unknown;
  website?: unknown;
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

function getClientIp(request: Request): string {
  const forwarded = request.headers.get('x-forwarded-for');
  if (forwarded) {
    const first = forwarded.split(',')[0].trim();
    if (first) return first.slice(0, 64);
  }
  const realIp = request.headers.get('x-real-ip')?.trim();
  return realIp ? realIp.slice(0, 64) : 'unknown';
}

function checkRateLimit(clientKey: string): { allowed: true } | { allowed: false; retryAfterSeconds: number } {
  const now = Date.now();
  const windowStart = now - RATE_LIMIT_WINDOW_MS;

  if (RATE_LIMIT_BUCKETS.size >= MAX_RATE_LIMIT_KEYS && !RATE_LIMIT_BUCKETS.has(clientKey)) {
    for (const [key, timestamps] of RATE_LIMIT_BUCKETS) {
      if (timestamps.length === 0 || timestamps[timestamps.length - 1] <= windowStart) {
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

  const recent = (RATE_LIMIT_BUCKETS.get(clientKey) ?? []).filter((ts) => ts > windowStart);
  if (recent.length >= RATE_LIMIT_MAX_REQUESTS) {
    RATE_LIMIT_BUCKETS.set(clientKey, recent);
    const retryAfterSeconds = Math.max(1, Math.ceil((recent[0] + RATE_LIMIT_WINDOW_MS - now) / 1000));
    return { allowed: false, retryAfterSeconds };
  }

  recent.push(now);
  RATE_LIMIT_BUCKETS.set(clientKey, recent);
  return { allowed: true };
}

function cleanSingleLine(value: unknown): string {
  return typeof value === 'string'
    ? value.replace(CONTROL_CHARS_INLINE_REGEX, ' ').trim()
    : '';
}

function cleanMultiline(value: unknown): string {
  return typeof value === 'string'
    ? value.replace(CONTROL_CHARS_MULTILINE_REGEX, '').trim()
    : '';
}

function isSameOriginRequest(request: Request): boolean {
  const secFetchSite = request.headers.get('sec-fetch-site')?.trim().toLowerCase();
  if (secFetchSite && secFetchSite !== 'same-origin' && secFetchSite !== 'none') {
    return false;
  }

  const origin = request.headers.get('origin')?.trim();
  if (!origin) {
    return secFetchSite === 'same-origin';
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
    if (/[\s/@\\?#]/.test(requestHost)) {
      return false;
    }
    const normalizedRequestHost = new URL(
      `${originUrl.protocol}//${requestHost}`
    ).host.toLowerCase();
    return originUrl.host.toLowerCase() === normalizedRequestHost;
  } catch {
    return false;
  }
}

function validateInquiryPayload(body: InquiryBody):
  | {
      ok: true;
      data: {
        name: string;
        email: string;
        inquiry_type: string;
        message: string;
      };
    }
  | { ok: false; error: string } {
  const name = cleanSingleLine(body.name);
  if (name.length < 2 || name.length > 120) {
    return { ok: false, error: 'Name must be between 2 and 120 characters.' };
  }

  const email = cleanSingleLine(body.email);
  if (email.length < 5 || email.length > 254 || !EMAIL_REGEX.test(email)) {
    return { ok: false, error: 'Please provide a valid email address.' };
  }

  const inquiryType = cleanSingleLine(body.inquiryType);
  if (inquiryType.length < 2 || inquiryType.length > 120) {
    return { ok: false, error: 'Please choose a valid inquiry type.' };
  }

  const message = cleanMultiline(body.message);
  if (message.length < 10 || message.length > 5000) {
    return { ok: false, error: 'Message must be between 10 and 5000 characters.' };
  }

  return {
    ok: true,
    data: {
      name,
      email,
      inquiry_type: inquiryType,
      message,
    },
  };
}

async function readRequestBodyWithLimit(request: Request): Promise<
  | { ok: true; text: string }
  | { ok: false; status: number; error: string }
> {
  if (!request.body) {
    return { ok: false, status: 400, error: 'Request body is required.' };
  }

  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let totalBytes = 0;

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (!value) continue;
      totalBytes += value.byteLength;
      if (totalBytes > MAX_BODY_BYTES) {
        await reader.cancel().catch(() => {});
        return { ok: false, status: 413, error: 'Request payload too large.' };
      }
      chunks.push(value);
    }
  } catch {
    return { ok: false, status: 400, error: 'Failed to read request body.' };
  }

  const merged = new Uint8Array(totalBytes);
  let offset = 0;
  for (const chunk of chunks) {
    merged.set(chunk, offset);
    offset += chunk.byteLength;
  }

  return { ok: true, text: new TextDecoder().decode(merged) };
}

/** Handles contact form POST submissions and persists inquiries into Supabase. */
async function handlePost(request: Request): Promise<Response> {
  if (!isSameOriginRequest(request)) {
    return jsonResponse(
      { ok: false, error: 'Cross-origin requests are not allowed.' },
      403
    );
  }

  const rate = checkRateLimit(getClientIp(request));
  if (!rate.allowed) {
    return jsonResponse(
      { ok: false, error: `Too many inquiries. Please try again in ${rate.retryAfterSeconds}s.` },
      429,
      { 'Retry-After': String(rate.retryAfterSeconds) }
    );
  }

  const contentType = request.headers.get('content-type')?.toLowerCase() ?? '';
  if (!contentType.includes('application/json')) {
    return jsonResponse(
      { ok: false, error: 'Content-Type must be application/json.' },
      415
    );
  }

  const bodyResult = await readRequestBodyWithLimit(request);
  if (!bodyResult.ok) {
    return jsonResponse({ ok: false, error: bodyResult.error }, bodyResult.status);
  }

  let parsedBody: unknown;
  try {
    parsedBody = JSON.parse(bodyResult.text);
  } catch {
    return jsonResponse({ ok: false, error: 'Invalid JSON payload.' }, 400);
  }

  if (!parsedBody || typeof parsedBody !== 'object' || Array.isArray(parsedBody)) {
    return jsonResponse({ ok: false, error: 'Invalid request object.' }, 400);
  }

  const bodyObj = parsedBody as InquiryBody;
  if (typeof bodyObj.website === 'string' && bodyObj.website.trim().length > 0) {
    return jsonResponse({ ok: true }, 201);
  }

  const validation = validateInquiryPayload(bodyObj);
  if (!validation.ok) {
    return jsonResponse({ ok: false, error: validation.error }, 400);
  }

  const supabaseUrl = process.env.SUPABASE_URL?.trim();
  const supabaseKey = process.env.SUPABASE_PUBLISHABLE_KEY?.trim();
  if (!supabaseUrl || !supabaseKey) {
    console.error('Contact handler missing SUPABASE_URL or SUPABASE_PUBLISHABLE_KEY');
    return jsonResponse(
      { ok: false, error: 'Contact service is not configured.' },
      500
    );
  }

  const rawOrigin = request.headers.get('origin') ?? request.headers.get('referer');
  const sourceOrigin = rawOrigin ? cleanSingleLine(rawOrigin).slice(0, 300) : null;

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    apikey: supabaseKey,
    Prefer: 'return=minimal',
  };
  if (!supabaseKey.startsWith('sb_')) {
    headers.Authorization = `Bearer ${supabaseKey}`;
  }

  const endpoint = `${supabaseUrl.replace(/\/+$/, '')}/rest/v1/contact_inquiries`;
  try {
    const upstream = await fetch(endpoint, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        ...validation.data,
        source_origin: sourceOrigin,
      }),
      signal: AbortSignal.timeout(5_500),
    });

    if (!upstream.ok) {
      const details = await upstream.text().catch(() => '');
      console.error(`Supabase contact insert failed (${upstream.status}): ${details}`);
      return jsonResponse(
        { ok: false, error: 'Unable to store inquiry right now.' },
        502
      );
    }

    const ctx = (
      globalThis as unknown as Record<
        symbol,
        { get?: () => { waitUntil?: (p: Promise<unknown>) => void } }
      >
    )[Symbol.for('@vercel/request-context')]?.get?.();
    if (ctx?.waitUntil) {
      ctx.waitUntil(
        sendInquiryNotification(validation.data, sourceOrigin).catch(() => false)
      );
      return jsonResponse({ ok: true, emailed: true }, 201);
    }

    const emailed = await sendInquiryNotification(validation.data, sourceOrigin);
    return jsonResponse({ ok: true, emailed }, 201);
  } catch (err) {
    console.error('Supabase contact request error:', err);
    return jsonResponse(
      { ok: false, error: 'Unable to store inquiry right now.' },
      502
    );
  }
}

export default {
  async fetch(request: Request): Promise<Response> {
    if (request.method.toUpperCase() !== 'POST') {
      return jsonResponse(
        { ok: false, error: 'Method not allowed.' },
        405,
        { Allow: 'POST' }
      );
    }
    return handlePost(request);
  },
};
