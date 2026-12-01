import type { RefObject } from 'react';
import { isExternalHttpUrl, safeHref } from '../../utils/url';
import type { ChatMessage } from './ChatMessageList';

const MAX_CHAT_MESSAGES = 60;

export function trimChatHistory(next: ChatMessage[]): ChatMessage[] {
  return next.length > MAX_CHAT_MESSAGES ? next.slice(-MAX_CHAT_MESSAGES) : next;
}

export function clearTimer(ref: { current: number | undefined }) {
  window.clearTimeout(ref.current);
  ref.current = undefined;
}

export function prefersReducedMotion(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function isElementVisible(el: HTMLElement | null | undefined): el is HTMLElement {
  return Boolean(
    el &&
      el.isConnected &&
      el.getClientRects().length > 0 &&
      window.getComputedStyle(el).visibility !== 'hidden'
  );
}

export function restoreFocusOnClose(
  triggerRef: RefObject<HTMLButtonElement | null> | undefined,
  previousFocusRef: { current: HTMLElement | null }
) {
  if (document.querySelector('dialog[open]')) return;
  if (isElementVisible(triggerRef?.current)) {
    triggerRef.current.focus();
    return;
  }
  if (isElementVisible(previousFocusRef.current)) {
    previousFocusRef.current.focus({ preventScroll: true });
    return;
  }
  const fallback = document.querySelector<HTMLElement>(
    'header button[aria-label="Open command menu"], header a[href="#top"]'
  );
  if (isElementVisible(fallback)) {
    fallback.focus({ preventScroll: true });
  }
}

export function scrollToSectionById(sectionId: string) {
  const target = document.getElementById(sectionId);
  if (!target) return;
  target.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
  window.requestAnimationFrame(() => {
    if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
    target.focus({ preventScroll: true });
  });
}

export function triggerResumeDownload(resumeUrl: string, resumeFileName: string) {
  const resumeHref = safeHref(resumeUrl, { httpsOrRootOnly: true });
  if (!resumeHref) return;
  const anchor = document.createElement('a');
  anchor.href = resumeHref;
  if (isExternalHttpUrl(resumeHref)) anchor.target = '_blank';
  else anchor.download = resumeFileName || 'resume.pdf';
  anchor.rel = 'noopener noreferrer';
  anchor.setAttribute('data-chat-trigger', 'true');
  anchor.style.display = 'none';
  document.body.appendChild(anchor);
  anchor.click();
  window.setTimeout(() => anchor.remove(), 150);
}
