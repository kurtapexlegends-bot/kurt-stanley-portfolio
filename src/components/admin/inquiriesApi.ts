import { getUnlockedHash } from '../../utils/auth';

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
  | { ok: false; unconfigured?: boolean; error: string };

async function postInquiriesAction<T>(
  payload: Record<string, unknown>
): Promise<InquiriesApiResult<T>> {
  if (!import.meta.env.DEV) {
    return { ok: false, error: 'Inquiries inbox is only available in local dev mode.' };
  }

  const keyHash = getUnlockedHash();
  if (!keyHash) {
    return { ok: false, error: 'Studio is locked. Unlock again to view inquiries.' };
  }

  try {
    const res = await fetch('/__kurtaccess/inquiries', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ keyHash, ...payload }),
    });

    let json: (InquiriesApiResult<T> & { unconfigured?: boolean }) | null = null;
    try {
      json = (await res.json()) as InquiriesApiResult<T> & { unconfigured?: boolean };
    } catch {
      json = null;
    }

    if (json && json.ok) {
      return json;
    }

    return {
      ok: false,
      unconfigured: Boolean(json && !json.ok && json.unconfigured),
      error:
        json && !json.ok && typeof json.error === 'string' && json.error.trim()
          ? json.error
          : `Request failed (HTTP ${res.status})`,
    };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Unable to reach dev inquiry service.',
    };
  }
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
