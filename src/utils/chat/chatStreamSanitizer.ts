const CONTROL_CHARS_MULTILINE_REGEX =
  /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g;

export interface ChatHistoryInput {
  role: 'user' | 'assistant';
  text: string;
}

interface GeminiStreamChunk {
  candidates?: Array<{
    content?: { parts?: Array<{ text?: string; thought?: boolean }> };
  }>;
}

export function cleanControlText(value: unknown): string {
  return typeof value === 'string'
    ? value.replace(CONTROL_CHARS_MULTILINE_REGEX, '').trim()
    : '';
}

/**
 * Normalizes chat history for Gemini's strict role alternation:
 * - starts with a 'user' turn (strips leading assistant greetings)
 * - coalesces consecutive same-role turns
 * - ends with an 'assistant' turn so appending the new 'user' message always alternates cleanly
 */
export function normalizeHistory(
  rawHistory: unknown,
  maxItems = 8,
  maxTextChars = 600
): ChatHistoryInput[] {
  if (!Array.isArray(rawHistory)) return [];
  const merged: ChatHistoryInput[] = [];

  for (const entry of rawHistory.slice(-maxItems)) {
    if (!entry || typeof entry !== 'object') continue;
    const obj = entry as { role?: unknown; text?: unknown };
    const role =
      obj.role === 'assistant'
        ? 'assistant'
        : obj.role === 'user'
          ? 'user'
          : null;
    const text = cleanControlText(obj.text).slice(0, maxTextChars);
    if (!role || !text) continue;

    if (merged.length === 0 && role === 'assistant') {
      continue;
    }

    const prev = merged[merged.length - 1];
    if (prev && prev.role === role) {
      prev.text = `${prev.text}\n${text}`.slice(-maxTextChars);
    } else {
      merged.push({ role, text });
    }
  }

  while (merged.length > 0 && merged[merged.length - 1].role === 'user') {
    merged.pop();
  }

  return merged;
}

export function sanitizePlainText(text: string): string {
  return text
    .replace(/\r\n/g, '\n')
    .replace(/\[([^\]\n]+)\]\((https?:\/\/[^\s)]+)\)/g, '$1')
    .replace(/\*\*/g, '')
    .replace(/__/g, '')
    .replace(/`+/g, '')
    .replace(/(^|\n)#{1,6}\s+/g, '$1')
    .replace(/(^|\n)[ \t]*[-*]\s+/g, '$1• ')
    .replace(/(^|[\s(])\*([^*\n]+)\*(?=[\s.,!?;:)]|$)/g, '$1$2')
    .replace(/\n{3,}/g, '\n\n');
}

/**
 * Stateful streaming sanitizer that holds back tiny line/token boundary prefixes
 * (e.g. trailing `*`, `-`, `#`, or incomplete `[label](url)`) so split SSE chunks
 * never leak raw markdown syntax into the UI.
 */
export function createDeltaSanitizer() {
  let pending = '';
  let hasEmitted = false;
  let atLineStart = true;

  const transformSegment = (segment: string): string => {
    const prefixed = atLineStart ? `\n${segment}` : segment;
    let cleaned = sanitizePlainText(prefixed);
    if (atLineStart && cleaned.startsWith('\n')) {
      cleaned = cleaned.slice(1);
    }
    if (!hasEmitted) {
      cleaned = cleaned.trimStart();
    }
    if (cleaned.length > 0) {
      hasEmitted = true;
      atLineStart = cleaned.endsWith('\n');
    }
    return cleaned;
  };

  const holdTailIndex = (buf: string): number => {
    const linkStart = buf.lastIndexOf('[');
    if (
      linkStart !== -1 &&
      buf.length - linkStart <= 120 &&
      !buf.slice(linkStart).includes('\n')
    ) {
      const rest = buf.slice(linkStart);
      if (!/^\[[^\]\n]+\]\(https?:\/\/[^\s)]+\)/.test(rest)) {
        return linkStart;
      }
    }

    const lastNewline = buf.lastIndexOf('\n');
    const tailLine = lastNewline === -1 ? buf : buf.slice(lastNewline + 1);
    if (/^[ \t]*(?:#{1,6}|[-*]|\*{1,2})?$/.test(tailLine)) {
      return lastNewline === -1 ? 0 : lastNewline + 1;
    }

    const trailingTokenMatch = buf.match(/(?:\*{1,2}|_{1,2}|`+|\n{2,})$/);
    if (trailingTokenMatch && trailingTokenMatch.index !== undefined) {
      return trailingTokenMatch.index;
    }

    return buf.length;
  };

  return {
    push(chunk: string): string {
      if (!chunk) return '';
      const combined = pending + chunk;
      const splitIdx = holdTailIndex(combined);
      const ready = combined.slice(0, splitIdx);
      pending = combined.slice(splitIdx);
      return ready ? transformSegment(ready) : '';
    },
    flush(): string {
      if (!pending) return '';
      const remaining = pending;
      pending = '';
      return transformSegment(remaining);
    },
  };
}

export function extractGeminiChunkText(dataStr: string): string {
  if (!dataStr || dataStr === '[DONE]') return '';
  try {
    const chunk = JSON.parse(dataStr) as GeminiStreamChunk;
    return (
      chunk.candidates?.[0]?.content?.parts
        ?.filter((p) => !p.thought)
        .map((p) => p.text ?? '')
        .join('') ?? ''
    );
  } catch {
    return '';
  }
}
