export interface SafeHrefOptions {
  allowMailto?: boolean;
  httpsOrRootOnly?: boolean;
}

const CONTROL_CHARS_REGEX = /[\u0000-\u001f\u007f]/;

export function safeHref(
  raw: string | undefined,
  opts?: SafeHrefOptions
): string {
  if (typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  if (!trimmed || CONTROL_CHARS_REGEX.test(trimmed)) return '';

  // Allow relative app-root paths like "/resume.pdf" or "/projects/app.png"
  if (trimmed.startsWith('/')) {
    if (trimmed.startsWith('//') || trimmed.startsWith('/\\')) {
      return '';
    }
    return trimmed;
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.username || parsed.password) {
      return '';
    }
    if (parsed.protocol === 'https:') {
      return parsed.href;
    }
    if (parsed.protocol === 'http:') {
      return opts?.httpsOrRootOnly ? '' : parsed.href;
    }
    if (parsed.protocol === 'mailto:' && opts?.allowMailto) {
      return parsed.pathname.trim() ? parsed.href : '';
    }
  } catch {
    return '';
  }

  return '';
}

export function isExternalHttpUrl(href: string): boolean {
  if (typeof href !== 'string') return false;
  const trimmed = href.trim();
  if (!trimmed || CONTROL_CHARS_REGEX.test(trimmed)) return false;
  try {
    const parsed = new URL(trimmed);
    if (parsed.username || parsed.password) return false;
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function getSafeFormEndpoint(raw: string | undefined): string {
  return safeHref(raw, { httpsOrRootOnly: true });
}

const MAX_MAILTO_QUERY_LENGTH = 1800;

function truncateForMailtoParam(raw: string, maxEncodedLength: number): string {
  if (maxEncodedLength <= 0) return '';
  if (encodeURIComponent(raw).length <= maxEncodedLength) return raw;

  // Binary search by Unicode code points so UTF-16 surrogate pairs and multi-byte
  // percent-encoded UTF-8 sequences are never split mid-character.
  const codePoints = Array.from(raw);
  let low = 0;
  let high = codePoints.length;
  while (low < high) {
    const mid = Math.ceil((low + high) / 2);
    const candidate = codePoints.slice(0, mid).join('');
    if (encodeURIComponent(candidate).length <= maxEncodedLength) {
      low = mid;
    } else {
      high = mid - 1;
    }
  }
  return codePoints.slice(0, low).join('');
}

export function safeMailto(
  email: string,
  subject?: string,
  body?: string
): string {
  const cleanEmail = email.trim();
  const safeEmail = /^[^\s@]+@[^\s@]+$/.test(cleanEmail)
    ? cleanEmail.split('@').map(encodeURIComponent).join('@')
    : encodeURIComponent(cleanEmail);

  const queryParts: string[] = [];
  let remainingBudget = MAX_MAILTO_QUERY_LENGTH;

  if (subject) {
    const safeSubject = truncateForMailtoParam(
      subject,
      remainingBudget - 'subject='.length
    );
    const encodedSubject = `subject=${encodeURIComponent(safeSubject)}`;
    queryParts.push(encodedSubject);
    remainingBudget -= encodedSubject.length;
  }

  if (body) {
    const separatorLen = queryParts.length > 0 ? 1 : 0;
    const bodyBudget = remainingBudget - separatorLen - 'body='.length;
    if (bodyBudget > 0) {
      const safeBody = truncateForMailtoParam(body, bodyBudget);
      queryParts.push(`body=${encodeURIComponent(safeBody)}`);
    }
  }

  const safeQuery = queryParts.join('&');
  return `mailto:${safeEmail}${safeQuery ? `?${safeQuery}` : ''}`;
}
