import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent,
} from 'react';
import { useReveal } from '../../hooks/useReveal';
import './footerWordmark.css';

interface FooterWordmarkProps {
  name: string;
}

const PROXIMITY_RADIUS_PX = 165;
const RIPPLE_CLEANUP_MS = 920;

/**
 * Interactive 3-layer architectural footer wordmark (Space Grotesk 700):
 * engraved CNC hairline base + ambient metallic sheen + luminous pointer/touch spotlight
 * with magnetic per-character proximity wave and tap ripple.
 */
export function FooterWordmark({ name }: FooterWordmarkProps) {
  const { ref: revealRef, isVisible: isRevealed } = useReveal<HTMLDivElement>({
    rootMargin: '0px 0px -12px 0px',
  });
  const stageRef = useRef<HTMLDivElement>(null);
  const baseCharRefs = useRef<Array<HTMLSpanElement | null>>([]);
  const charCentersRef = useRef<number[]>([]);
  const rafRef = useRef(0);
  const rippleTimerRef = useRef<number | undefined>(undefined);
  const pointerRef = useRef({ x: -999, y: -999 });
  const [isInView, setIsInView] = useState(false);
  const [rippleOrigin, setRippleOrigin] = useState<number | null>(null);

  const chars = useMemo(() => Array.from(name.trim().toUpperCase()), [name]);

  const measureCharCenters = useCallback(() => {
    const stageEl = stageRef.current;
    if (!stageEl) return;
    const stageRect = stageEl.getBoundingClientRect();
    const centers: number[] = [];
    for (let i = 0; i < chars.length; i += 1) {
      const charEl = baseCharRefs.current[i];
      if (!charEl) {
        centers.push(-9999);
        continue;
      }
      const rect = charEl.getBoundingClientRect();
      centers.push(rect.left - stageRect.left + rect.width / 2);
    }
    charCentersRef.current = centers;
  }, [chars.length]);

  useEffect(() => {
    baseCharRefs.current.length = chars.length;
    measureCharCenters();

    let resizeRaf = 0;
    const scheduleMeasure = () => {
      if (resizeRaf !== 0) return;
      resizeRaf = window.requestAnimationFrame(() => {
        resizeRaf = 0;
        measureCharCenters();
      });
    };

    window.addEventListener('resize', scheduleMeasure, { passive: true });
    let resizeObserver: ResizeObserver | undefined;
    if (typeof ResizeObserver !== 'undefined' && stageRef.current) {
      resizeObserver = new ResizeObserver(scheduleMeasure);
      resizeObserver.observe(stageRef.current);
    }
    document.fonts?.ready?.then(scheduleMeasure);

    return () => {
      if (resizeRaf !== 0) window.cancelAnimationFrame(resizeRaf);
      window.removeEventListener('resize', scheduleMeasure);
      resizeObserver?.disconnect();
    };
  }, [chars.length, measureCharCenters]);

  useEffect(() => {
    const node = stageRef.current;
    if (!node || typeof IntersectionObserver === 'undefined') {
      setIsInView(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.some((entry) => entry.isIntersecting);
        setIsInView((prev) => (prev === visible ? prev : visible));
      },
      { rootMargin: '80px 0px' }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    return () => {
      if (rafRef.current !== 0) window.cancelAnimationFrame(rafRef.current);
      if (rippleTimerRef.current !== undefined) {
        window.clearTimeout(rippleTimerRef.current);
      }
    };
  }, []);

  const applyMagneticField = useCallback(
    (active: boolean) => {
      const el = stageRef.current;
      if (!el) return;

      if (!active) {
        el.style.setProperty('--spot-opacity', '0');
        for (let i = 0; i < chars.length; i += 1) {
          el.style.setProperty(`--l${i}`, '0');
        }
        return;
      }

      const { x, y } = pointerRef.current;
      el.style.setProperty('--fx', `${x.toFixed(1)}px`);
      el.style.setProperty('--fy', `${y.toFixed(1)}px`);
      el.style.setProperty('--spot-opacity', '1');

      const centers = charCentersRef.current;
      for (let i = 0; i < chars.length; i += 1) {
        const center = centers[i];
        if (center === undefined || center < -1000) {
          el.style.setProperty(`--l${i}`, '0');
          continue;
        }
        const dist = Math.abs(x - center);
        const raw = Math.max(0, 1 - dist / PROXIMITY_RADIUS_PX);
        const smooth = raw * raw * (3 - 2 * raw);
        el.style.setProperty(`--l${i}`, smooth.toFixed(3));
      }
    },
    [chars.length]
  );

  const handlePointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const el = stageRef.current;
    if (!el) return;
    if (charCentersRef.current.length !== chars.length) {
      measureCharCenters();
    }
    const rect = el.getBoundingClientRect();
    pointerRef.current.x = e.clientX - rect.left;
    pointerRef.current.y = e.clientY - rect.top;

    if (rafRef.current !== 0) return;
    rafRef.current = window.requestAnimationFrame(() => {
      rafRef.current = 0;
      applyMagneticField(true);
    });
  };

  const handlePointerLeave = () => {
    if (rafRef.current !== 0) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = 0;
    }
    applyMagneticField(false);
  };

  const handlePointerDown = (e: PointerEvent<HTMLDivElement>) => {
    handlePointerMove(e);
    const el = stageRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const tapX = e.clientX - rect.left;
    let closestIdx = Math.floor(chars.length / 2);
    let minDist = Number.POSITIVE_INFINITY;
    for (let i = 0; i < charCentersRef.current.length; i += 1) {
      const d = Math.abs(tapX - charCentersRef.current[i]);
      if (d < minDist) {
        minDist = d;
        closestIdx = i;
      }
    }

    if (rippleTimerRef.current !== undefined) {
      window.clearTimeout(rippleTimerRef.current);
    }
    setRippleOrigin(null);
    window.requestAnimationFrame(() => {
      setRippleOrigin(closestIdx);
      rippleTimerRef.current = window.setTimeout(() => {
        rippleTimerRef.current = undefined;
        setRippleOrigin(null);
      }, RIPPLE_CLEANUP_MS);
    });
  };

  const renderChars = (layerKey: string, registerRefs = false) =>
    chars.map((char, idx) =>
      char === ' ' ? (
        <span
          key={`${layerKey}-sp-${idx}`}
          className="w-[0.26em] shrink-0"
          aria-hidden="true"
        >
          &nbsp;
        </span>
      ) : (
        <span
          key={`${layerKey}-${idx}`}
          ref={
            registerRefs
              ? (el) => {
                  baseCharRefs.current[idx] = el;
                }
              : undefined
          }
          className="footer-wordmark-char"
          style={{ transitionDelay: `${idx * 32}ms` }}
        >
          <span
            className="footer-wordmark-char-inner"
            style={
              {
                '--lift': `var(--l${idx}, 0)`,
                '--ripple-delay':
                  rippleOrigin !== null
                    ? `${Math.abs(idx - rippleOrigin) * 36}ms`
                    : '0ms',
              } as CSSProperties
            }
          >
            {char}
          </span>
        </span>
      )
    );

  return (
    <div ref={revealRef} className="footer-wordmark-scroll">
      <div
        ref={stageRef}
        aria-hidden="true"
        data-revealed={isRevealed ? 'true' : 'false'}
        data-in-view={isInView ? 'true' : 'false'}
        data-rippling={rippleOrigin !== null ? 'true' : undefined}
        onPointerEnter={handlePointerMove}
        onPointerMove={handlePointerMove}
        onPointerDown={handlePointerDown}
        onPointerLeave={handlePointerLeave}
        onPointerUp={() => {
          if (window.matchMedia?.('(hover: none)').matches) {
            handlePointerLeave();
          }
        }}
        onPointerCancel={handlePointerLeave}
        className="footer-wordmark-stage relative"
      >
        <p className="footer-wordmark-text footer-wordmark-base relative">
          {renderChars('base', true)}
        </p>

        <p className="footer-wordmark-text footer-wordmark-sheen pointer-events-none absolute inset-x-0 top-0">
          {renderChars('sheen')}
        </p>

        <p className="footer-wordmark-text footer-wordmark-spotlight pointer-events-none absolute inset-x-0 top-0">
          {renderChars('spot')}
        </p>
      </div>
    </div>
  );
}
