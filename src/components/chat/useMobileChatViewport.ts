import { useEffect, useState, type CSSProperties } from 'react';

/** Returns true when the active primary pointing device is coarse (touchscreen). */
export function isCoarsePointer(): boolean {
  return (
    typeof window !== 'undefined' &&
    Boolean(window.matchMedia?.('(pointer: coarse)').matches)
  );
}

/**
 * Locks background body scroll and tracks `visualViewport` on narrow mobile screens
 * so opening the virtual keyboard never pushes the chatbot header off-screen.
 */
export function useMobileChatViewport(open: boolean): CSSProperties | undefined {
  const [style, setStyle] = useState<CSSProperties | undefined>(undefined);

  useEffect(() => {
    if (!open || typeof window === 'undefined' || !window.matchMedia) {
      setStyle(undefined);
      return;
    }

    const mobileMq = window.matchMedia('(max-width: 639px)');
    let prevOverflow: string | null = null;

    const lockScroll = () => {
      if (mobileMq.matches && prevOverflow === null) {
        prevOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
      } else if (!mobileMq.matches && prevOverflow !== null) {
        document.body.style.overflow = prevOverflow;
        prevOverflow = null;
      }
    };

    const syncViewport = () => {
      lockScroll();
      if (!mobileMq.matches) {
        setStyle(undefined);
        return;
      }

      const vv = window.visualViewport;
      if (!vv) {
        setStyle(undefined);
        return;
      }

      const keyboardInset = Math.max(
        0,
        Math.round(window.innerHeight - vv.height - vv.offsetTop)
      );
      const maxHeight = `${Math.max(240, Math.floor(vv.height - 24))}px`;
      const bottom =
        keyboardInset > 24
          ? `${keyboardInset + 12}px`
          : 'max(0.75rem, env(safe-area-inset-bottom))';

      setStyle((prev) =>
        prev?.maxHeight === maxHeight && prev?.bottom === bottom
          ? prev
          : { maxHeight, bottom }
      );
    };

    syncViewport();
    mobileMq.addEventListener('change', syncViewport);
    const vv = window.visualViewport;
    vv?.addEventListener('resize', syncViewport);
    vv?.addEventListener('scroll', syncViewport);

    return () => {
      mobileMq.removeEventListener('change', syncViewport);
      vv?.removeEventListener('resize', syncViewport);
      vv?.removeEventListener('scroll', syncViewport);
      if (prevOverflow !== null) {
        document.body.style.overflow = prevOverflow;
        prevOverflow = null;
      }
      setStyle(undefined);
    };
  }, [open]);

  return style;
}
