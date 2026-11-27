/** Smooth-scroll to the contact form and focus the message field after drawer dismissal. */
export function scrollToContactMessage(): void {
  if (typeof window === 'undefined') return;
  const reducedMotion = window.matchMedia(
    '(prefers-reduced-motion: reduce)'
  ).matches;
  window.requestAnimationFrame(() => {
    window.requestAnimationFrame(() => {
      document
        .getElementById('contact')
        ?.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth' });
      document
        .getElementById('contact-message')
        ?.focus({ preventScroll: true });
    });
  });
}
