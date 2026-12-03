export type InquiryStatus = 'new' | 'read' | 'replied' | 'archived';

export const INQUIRY_STATUSES: readonly InquiryStatus[] = [
  'new',
  'read',
  'replied',
  'archived',
];

export interface ContactInquiry {
  id: number;
  name: string;
  email: string;
  inquiry_type: string;
  message: string;
  status: InquiryStatus;
  source_origin: string | null;
  created_at: string;
}

export type InquiriesApiResult<T> =
  | ({ ok: true } & T)
  | {
      ok: false;
      unconfigured?: boolean;
      unauthorized?: boolean;
      retryAfterSeconds?: number;
      error: string;
    };

async function parseJsonSafe<T>(res: Response): Promise<T | null> {
  try {
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

async function postInquiriesAction<T>(
  payload: Record<string, unknown>
): Promise<InquiriesApiResult<T>> {
  let endpoint = '/api/inquiries';
  let requestBody: Record<string, unknown> = payload;

  if (import.meta.env.DEV) {
    const { getUnlockedHash } = await import('../../utils/auth');
    const keyHash = getUnlockedHash();
    if (!keyHash) {
      return { ok: false, unauthorized: true, error: 'Studio is locked. Unlock again to view inquiries.' };
    }
    endpoint = '/__kurtaccess/inquiries';
    requestBody = { keyHash, ...payload };
  }

  try {
    const res = await fetch(endpoint, {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(requestBody),
    });

    const json = await parseJsonSafe<
      InquiriesApiResult<T> & { unconfigured?: boolean; retryAfterSeconds?: number }
    >(res);

    if (json && json.ok) {
      return json;
    }

    return {
      ok: false,
      unconfigured: Boolean(json && !json.ok && json.unconfigured),
      unauthorized: res.status === 401,
      retryAfterSeconds:
        json && !json.ok && typeof json.retryAfterSeconds === 'number'
          ? json.retryAfterSeconds
          : undefined,
      error:
        json && !json.ok && typeof json.error === 'string' && json.error.trim()
          ? json.error
          : `Request failed (HTTP ${res.status})`,
    };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Unable to reach inquiry service.',
    };
  }
}

export async function checkProdInquiriesSession(): Promise<
  InquiriesApiResult<{ authenticated: boolean }>
> {
  try {
    const res = await fetch('/api/inquiries', {
      method: 'GET',
      credentials: 'same-origin',
    });
    const json = await parseJsonSafe<
      InquiriesApiResult<{ authenticated: boolean }> & { unconfigured?: boolean }
    >(res);

    if (json && json.ok) {
      return json;
    }

    return {
      ok: false,
      unconfigured: Boolean(json && !json.ok && json.unconfigured),
      error:
        json && !json.ok && typeof json.error === 'string' && json.error.trim()
          ? json.error
          : `Session check failed (HTTP ${res.status})`,
    };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Unable to reach inquiry service.',
    };
  }
}

export function loginProdInquiries(password: string): Promise<InquiriesApiResult<Record<string, never>>> {
  return postInquiriesAction<Record<string, never>>({ action: 'login', password });
}

export function logoutProdInquiries(): Promise<InquiriesApiResult<Record<string, never>>> {
  return postInquiriesAction<Record<string, never>>({ action: 'logout' });
}

export function fetchAdminInquiries(): Promise<
  InquiriesApiResult<{ inquiries: ContactInquiry[] }>
> {
  return postInquiriesAction<{ inquiries: ContactInquiry[] }>({ action: 'list' });
}

export function updateAdminInquiryStatus(
  id: number,
  status: InquiryStatus
): Promise<InquiriesApiResult<{ inquiry: ContactInquiry | null }>> {
  return postInquiriesAction<{ inquiry: ContactInquiry | null }>({
    action: 'update-status',
    id,
    status,
  });
}

export function deleteAdminInquiry(
  id: number
): Promise<InquiriesApiResult<{ deletedId: number }>> {
  return postInquiriesAction<{ deletedId: number }>({ action: 'delete', id });
}
