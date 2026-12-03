import { createHash, createHmac, timingSafeEqual } from 'node:crypto';

const MAX_BODY_BYTES = 8 * 1024;
const LOGIN_WINDOW_MS = 15 * 60 * 1000;
const LOGIN_MAX_FAILURES = 5;
const MAX_RATE_LIMIT_KEYS = 500;
const SESSION_TTL_SECONDS = 12 * 60 * 60;
const COOKIE_NAME = 'kurtaccess_inbox';
const VALID_STATUSES = new Set(['new', 'read', 'replied', 'archived']);
const LOGIN_FAILURES = new Map<string, number[]>();

interface InquiriesBody {
  action?: unknown;
  password?: unknown;
  id?: unknown;
  status?: unknown;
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
      Vary: 'Cookie, Sec-Fetch-Dest, Sec-Fetch-Mode, Sec-Fetch-Site',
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
    const normalizedHost = new URL(`${originUrl.protocol}//${requestHost}`).host.toLowerCase();
    return originUrl.host.toLowerCase() === normalizedHost;
  } catch {
    return false;
  }
}

function isHttpsRequest(request: Request): boolean {
  const proto = request.headers.get('x-forwarded-proto')?.split(',')[0].trim().toLowerCase();
  if (proto) return proto === 'https';
  try {
    return new URL(request.url).protocol === 'https:';
  } catch {
    return true;
  }
}

function getConfig() {
  const password =
    process.env.KURTACCESS_PASSWORD?.trim() ||
    process.env.ADMIN_PASSWORD?.trim() ||
    '';
  const sessionSecret = process.env.KURTACCESS_SESSION_SECRET?.trim() || '';
  const supabaseUrl = process.env.SUPABASE_URL?.trim() || '';
  const supabaseSecretKey =
    process.env.SUPABASE_SECRET_KEY?.trim() ||
    process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() ||
    '';

  return { password, sessionSecret, supabaseUrl, supabaseSecretKey };
}

function getSigningKey(password: string, sessionSecret: string): Buffer {
  const seed = sessionSecret || `kurtaccess-session-v1:${password}`;
  return createHash('sha256').update(seed, 'utf8').digest();
}

function safeEqualStrings(a: string, b: string): boolean {
  const hashA = createHash('sha256').update(a, 'utf8').digest();
  const hashB = createHash('sha256').update(b, 'utf8').digest();
  return timingSafeEqual(hashA, hashB);
}

function createSessionToken(signingKey: Buffer): string {
  const exp = Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS;
  const payload = `v1.${exp}`;
  const sig = createHmac('sha256', signingKey).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

function verifySessionToken(token: string, signingKey: Buffer): boolean {
  const parts = token.split('.');
  if (parts.length !== 3 || parts[0] !== 'v1') return false;
  const exp = Number(parts[1]);
  if (!Number.isSafeInteger(exp) || exp <= Math.floor(Date.now() / 1000)) {
    return false;
  }
  const payload = `${parts[0]}.${parts[1]}`;
  const expectedSig = createHmac('sha256', signingKey).update(payload).digest('base64url');
  return safeEqualStrings(parts[2], expectedSig);
}

function parseCookie(request: Request, name: string): string | null {
  const header = request.headers.get('cookie');
  if (!header) return null;
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    if (key === name) {
      return decodeURIComponent(part.slice(idx + 1).trim());
    }
  }
  return null;
}

function buildSessionCookie(token: string, maxAge: number, secure: boolean): string {
  const parts = [
    `${COOKIE_NAME}=${encodeURIComponent(token)}`,
    'Path=/api/inquiries',
    'HttpOnly',
    'SameSite=Strict',
    `Max-Age=${maxAge}`,
  ];
  if (secure) parts.push('Secure');
  return parts.join('; ');
}

function checkLoginRateLimit(ip: string): { allowed: true } | { allowed: false; retryAfter: number } {
  const now = Date.now();
  const windowStart = now - LOGIN_WINDOW_MS;
  const recent = (LOGIN_FAILURES.get(ip) ?? []).filter((ts) => ts > windowStart);
  if (recent.length >= LOGIN_MAX_FAILURES) {
    LOGIN_FAILURES.set(ip, recent);
    const retryAfter = Math.max(1, Math.ceil((recent[0] + LOGIN_WINDOW_MS - now) / 1000));
    return { allowed: false, retryAfter };
  }
  return { allowed: true };
}

function recordLoginFailure(ip: string): void {
  const now = Date.now();
  const windowStart = now - LOGIN_WINDOW_MS;
  if (LOGIN_FAILURES.size >= MAX_RATE_LIMIT_KEYS && !LOGIN_FAILURES.has(ip)) {
    for (const [key, timestamps] of LOGIN_FAILURES) {
      if (timestamps.length === 0 || timestamps[timestamps.length - 1] <= windowStart) {
        LOGIN_FAILURES.delete(key);
      }
    }
    if (LOGIN_FAILURES.size >= MAX_RATE_LIMIT_KEYS) {
      const oldest = LOGIN_FAILURES.keys().next().value;
      if (oldest !== undefined) LOGIN_FAILURES.delete(oldest);
    }
  }
  const recent = (LOGIN_FAILURES.get(ip) ?? []).filter((ts) => ts > windowStart);
  recent.push(now);
  LOGIN_FAILURES.set(ip, recent);
}

async function readJsonBody(
  request: Request
): Promise<{ ok: true; body: InquiriesBody } | { ok: false; status: number; error: string }> {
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

  try {
    const parsed = JSON.parse(new TextDecoder().decode(merged)) as unknown;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return { ok: false, status: 400, error: 'Invalid request object.' };
    }
    return { ok: true, body: parsed as InquiriesBody };
  } catch {
    return { ok: false, status: 400, error: 'Invalid JSON payload.' };
  }
}

function buildSupabaseHeaders(secretKey: string): Record<string, string> {
  return {
    apikey: secretKey,
    ...(secretKey.startsWith('sb_') ? {} : { Authorization: `Bearer ${secretKey}` }),
  };
}

async function fetchInquiriesList(supabaseUrl: string, secretKey: string): Promise<Response> {
  const base = supabaseUrl.replace(/\/+$/, '');
  const upstream = await fetch(
    `${base}/rest/v1/contact_inquiries?select=id,name,email,inquiry_type,message,status,source_origin,created_at&order=created_at.desc&limit=100`,
    {
      headers: buildSupabaseHeaders(secretKey),
      signal: AbortSignal.timeout(8_000),
    }
  );
  if (!upstream.ok) {
    const details = await upstream.text().catch(() => '');
    console.error(`Supabase inquiries list failed (${upstream.status}): ${details}`);
    return jsonResponse(
      { ok: false, error: `Supabase query failed (${upstream.status}).` },
      502
    );
  }
  const inquiries = (await upstream.json()) as unknown[];
  return jsonResponse({ ok: true, authenticated: true, inquiries }, 200);
}

async function handleGet(request: Request): Promise<Response> {
  const cfg = getConfig();
  if (!cfg.password || !cfg.supabaseUrl || !cfg.supabaseSecretKey) {
    return jsonResponse(
      {
        ok: false,
        unconfigured: true,
        error:
          'Production inbox is not configured. Set KURTACCESS_PASSWORD and SUPABASE_SECRET_KEY in Vercel Environment Variables.',
      },
      200
    );
  }

  const token = parseCookie(request, COOKIE_NAME);
  const signingKey = getSigningKey(cfg.password, cfg.sessionSecret);
  if (!token || !verifySessionToken(token, signingKey)) {
    return jsonResponse({ ok: true, authenticated: false }, 200);
  }

  return jsonResponse({ ok: true, authenticated: true }, 200);
}

async function handlePost(request: Request): Promise<Response> {
  if (!isSameOriginRequest(request)) {
    return jsonResponse({ ok: false, error: 'Cross-origin requests are not allowed.' }, 403);
  }

  const contentType = request.headers.get('content-type')?.toLowerCase() ?? '';
  if (!contentType.includes('application/json')) {
    return jsonResponse({ ok: false, error: 'Content-Type must be application/json.' }, 415);
  }

  const bodyResult = await readJsonBody(request);
  if (!bodyResult.ok) {
    return jsonResponse({ ok: false, error: bodyResult.error }, bodyResult.status);
  }

  const { body } = bodyResult;
  const action = typeof body.action === 'string' ? body.action : '';
  const secure = isHttpsRequest(request);

  if (action === 'logout') {
    return jsonResponse(
      { ok: true },
      200,
      { 'Set-Cookie': buildSessionCookie('', 0, secure) }
    );
  }

  const cfg = getConfig();
  if (!cfg.password || !cfg.supabaseUrl || !cfg.supabaseSecretKey) {
    return jsonResponse(
      {
        ok: false,
        unconfigured: true,
        error:
          'Production inbox is not configured. Set KURTACCESS_PASSWORD and SUPABASE_SECRET_KEY in Vercel Environment Variables.',
      },
      200
    );
  }

  const signingKey = getSigningKey(cfg.password, cfg.sessionSecret);

  if (action === 'login') {
    const ip = getClientIp(request);
    const rate = checkLoginRateLimit(ip);
    if (!rate.allowed) {
      return jsonResponse(
        {
          ok: false,
          retryAfterSeconds: rate.retryAfter,
          error: `Too many failed attempts. Try again in ${rate.retryAfter}s.`,
        },
        429,
        { 'Retry-After': String(rate.retryAfter) }
      );
    }

    const supplied = typeof body.password === 'string' ? body.password : '';
    if (!supplied || !safeEqualStrings(supplied, cfg.password)) {
      recordLoginFailure(ip);
      return jsonResponse({ ok: false, error: 'Invalid password.' }, 401);
    }

    LOGIN_FAILURES.delete(ip);
    const token = createSessionToken(signingKey);
    return jsonResponse(
      { ok: true },
      200,
      { 'Set-Cookie': buildSessionCookie(token, SESSION_TTL_SECONDS, secure) }
    );
  }

  const token = parseCookie(request, COOKIE_NAME);
  if (!token || !verifySessionToken(token, signingKey)) {
    return jsonResponse({ ok: false, error: 'Session expired. Please sign in again.' }, 401);
  }

  try {
    if (action === 'list') {
      return await fetchInquiriesList(cfg.supabaseUrl, cfg.supabaseSecretKey);
    }

    const id =
      typeof body.id === 'number' && Number.isSafeInteger(body.id) && body.id > 0
        ? body.id
        : null;
    if (id === null) {
      return jsonResponse({ ok: false, error: 'Valid positive inquiry id is required.' }, 400);
    }

    const base = cfg.supabaseUrl.replace(/\/+$/, '');
    const authHeaders = buildSupabaseHeaders(cfg.supabaseSecretKey);

    if (action === 'update-status') {
      const status = typeof body.status === 'string' ? body.status : '';
      if (!VALID_STATUSES.has(status)) {
        return jsonResponse({ ok: false, error: 'Invalid inquiry status.' }, 400);
      }
      const upstream = await fetch(`${base}/rest/v1/contact_inquiries?id=eq.${id}`, {
        method: 'PATCH',
        headers: {
          ...authHeaders,
          'Content-Type': 'application/json',
          Prefer: 'return=representation',
        },
        body: JSON.stringify({ status }),
        signal: AbortSignal.timeout(8_000),
      });
      if (!upstream.ok) {
        const details = await upstream.text().catch(() => '');
        console.error(`Supabase inquiry status update failed (${upstream.status}): ${details}`);
        return jsonResponse({ ok: false, error: `Failed to update status (${upstream.status}).` }, 502);
      }
      const rows = (await upstream.json()) as unknown[];
      return jsonResponse({ ok: true, inquiry: rows[0] ?? null }, 200);
    }

    if (action === 'delete') {
      const upstream = await fetch(`${base}/rest/v1/contact_inquiries?id=eq.${id}`, {
        method: 'DELETE',
        headers: authHeaders,
        signal: AbortSignal.timeout(8_000),
      });
      if (!upstream.ok) {
        const details = await upstream.text().catch(() => '');
        console.error(`Supabase inquiry delete failed (${upstream.status}): ${details}`);
        return jsonResponse({ ok: false, error: `Failed to delete inquiry (${upstream.status}).` }, 502);
      }
      return jsonResponse({ ok: true, deletedId: id }, 200);
    }

    return jsonResponse({ ok: false, error: 'Unsupported action.' }, 400);
  } catch (err) {
    console.error('Supabase inquiries request error:', err);
    return jsonResponse({ ok: false, error: 'Failed to communicate with Supabase.' }, 502);
  }
}

export default {
  async fetch(request: Request): Promise<Response> {
    const method = request.method.toUpperCase();
    if (method === 'GET') return handleGet(request);
    if (method === 'POST') return handlePost(request);
    return jsonResponse(
      { ok: false, error: 'Method not allowed.' },
      405,
      { Allow: 'GET, POST' }
    );
  },
};
