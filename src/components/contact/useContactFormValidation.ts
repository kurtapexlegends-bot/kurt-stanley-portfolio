import { useEffect, useRef, type RefObject } from 'react';

export interface SubmittedPayload {
  name: string;
  email: string;
  inquiryType: string;
  message: string;
}

export const INQUIRY_OPTIONS = [
  'Full-Time / Junior Role',
  'Role or Project Inquiry',
  'Freelance Web Application',
  'Website Redesign / Landing Page',
  'Codebase Audit / Feature Work',
];

export function formatInquiryText(payload: SubmittedPayload): string {
  return `Inquiry Type: ${payload.inquiryType}\nName: ${payload.name}\nReply Email: ${payload.email}\n\nMessage:\n${payload.message}`;
}

function applyTrimmedValidity(
  el: HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
): void {
  if (el instanceof HTMLSelectElement) return;
  if (el.name === 'name') {
    const trimmedLen = el.value.trim().length;
    el.setCustomValidity(
      el.value.length > 0 && trimmedLen < 2
        ? 'Please enter your name (at least 2 characters).'
        : ''
    );
  } else if (el.name === 'message') {
    const trimmedLen = el.value.trim().length;
    el.setCustomValidity(
      el.value.length > 0 && trimmedLen < 10
        ? 'Please include a short message (at least 10 characters).'
        : ''
    );
  } else {
    el.setCustomValidity('');
  }
}

export function useContactFormValidation(
  formRef: RefObject<HTMLFormElement | null>,
  isFormVisible: boolean,
  announceTimerRef: { current: number | undefined },
  setAnnouncement: (text: string) => void,
  rebindKey?: string
): void {
  const announcedFieldRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!isFormVisible) return;
    const form = formRef.current;
    if (!form) return;

    const flagged = new WeakSet<Element>();
    const announced = new WeakSet<Element>();
    const dirtyState = new WeakMap<
      Element,
      { hasInteracted: boolean; hasBlurred: boolean }
    >();
    const supportsUserInvalid = CSS.supports('selector(:user-invalid)');

    const linkError = (el: HTMLElement, shown: boolean) => {
      const errorId = el.dataset.error;
      if (!errorId) return;
      const baseHint = el.dataset.hint ?? '';
      const parts = baseHint ? [baseHint] : [];
      if (shown) parts.push(errorId);
      if (parts.length > 0) {
        el.setAttribute('aria-describedby', parts.join(' '));
      } else {
        el.removeAttribute('aria-describedby');
      }
    };

    const announceError = (el: HTMLElement) => {
      const errorId = el.dataset.error;
      if (!errorId) return;
      const errorNode = document.getElementById(errorId);
      if (!errorNode) return;
      const labelEl = el.id
        ? form.querySelector(`label[for="${CSS.escape(el.id)}"]`)
        : null;
      const labelText = labelEl?.textContent?.trim() ?? '';
      const errText = errorNode.textContent?.replace(/\s+/g, ' ').trim() ?? '';
      window.clearTimeout(announceTimerRef.current);
      setAnnouncement('');
      announcedFieldRef.current = el;
      announceTimerRef.current = window.setTimeout(() => {
        setAnnouncement(labelText ? `${labelText}: ${errText}` : errText);
      }, 400);
    };

    const syncAria = (el: EventTarget | null, shouldAnnounce = false) => {
      if (
        !(
          el instanceof HTMLInputElement ||
          el instanceof HTMLTextAreaElement ||
          el instanceof HTMLSelectElement
        )
      ) {
        return;
      }

      const invalid =
        (supportsUserInvalid && el.matches(':user-invalid')) ||
        el.classList.contains('user-invalid-fallback');

      if (invalid) {
        if (shouldAnnounce && !announced.has(el)) {
          announceError(el);
          announced.add(el);
        }
        el.setAttribute('aria-invalid', 'true');
        linkError(el, true);
        flagged.add(el);
      } else if (
        flagged.has(el) ||
        el.getAttribute('aria-invalid') !== 'false'
      ) {
        el.setAttribute('aria-invalid', 'false');
        linkError(el, false);
        flagged.delete(el);
        announced.delete(el);
        if (announcedFieldRef.current === el) {
          window.clearTimeout(announceTimerRef.current);
          setAnnouncement('');
        }
      }
    };

    form
      .querySelectorAll('input, select, textarea')
      .forEach((el) => syncAria(el));

    const onBlur = (e: FocusEvent) => {
      const target = e.target;
      if (
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        target instanceof HTMLSelectElement
      ) {
        applyTrimmedValidity(target);
        const state = dirtyState.get(target) ?? {
          hasInteracted: false,
          hasBlurred: false,
        };
        state.hasBlurred = true;
        dirtyState.set(target, state);

        if (target.validity.valid) {
          target.classList.remove('user-invalid-fallback');
        } else if (state.hasInteracted && !supportsUserInvalid) {
          target.classList.add('user-invalid-fallback');
        } else if (
          state.hasInteracted &&
          !target.matches(':user-invalid')
        ) {
          target.classList.add('user-invalid-fallback');
        }
      }
      syncAria(target, true);
    };

    const onInput = (e: Event) => {
      const target = e.target;
      if (
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        target instanceof HTMLSelectElement
      ) {
        applyTrimmedValidity(target);
        const state = dirtyState.get(target) ?? {
          hasInteracted: false,
          hasBlurred: false,
        };
        state.hasInteracted = true;
        dirtyState.set(target, state);

        if (target.validity.valid) {
          target.classList.remove('user-invalid-fallback');
        } else if (state.hasBlurred) {
          target.classList.add('user-invalid-fallback');
        }
      }
      syncAria(target);
    };

    const onInvalid = (e: Event) => {
      const target = e.target;
      if (
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        target instanceof HTMLSelectElement
      ) {
        dirtyState.set(target, { hasInteracted: true, hasBlurred: true });
        target.classList.add('user-invalid-fallback');
        announced.add(target);
        syncAria(target);
      }
    };

    form.addEventListener('blur', onBlur, true);
    form.addEventListener('input', onInput);
    form.addEventListener('invalid', onInvalid, true);

    return () => {
      form.removeEventListener('blur', onBlur, true);
      form.removeEventListener('input', onInput);
      form.removeEventListener('invalid', onInvalid, true);
    };
  }, [formRef, isFormVisible, announceTimerRef, setAnnouncement, rebindKey]);
}
