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
import { toast } from '../../utils/toast';
import './footerWordmark.css';
import {
  applyWordmarkDomFrame,
  createWordmarkField,
  reassembleWordmark,
  scheduleShockwaveImpulse,
  SECRET_MOTTOS,
  startGlyphScramble,
  stepWordmarkPhysics,
  syncSpringCount,
  triggerGravityBounce,
} from './wordmarkPhysics';

interface FooterWordmarkProps {
  name: string;
}

type EggMode = 'supernova' | 'banana' | null;

const CLICK_COMBO_WINDOW_MS = 650;
const HOVER_WHISPER_DELAY_MS = 1600;

/**
 * Interactive 3-layer architectural footer wordmark (Space Grotesk 700):
 * - 120fps dt-normalized damped spring physics per character (zero idle CPU)
 * - Nano Banana monochrome liquid-chrome foil spotlight with cursor parallax
 * - Click shockwaves, 3× glyph-decode motto scramble, 5× gravity bounce, and secret keyboard codes (`kurt`, `banana`)
 */
export function FooterWordmark({ name }: FooterWordmarkProps) {
  const { ref: revealRef, isVisible: isRevealed } = useReveal<HTMLDivElement>({
    rootMargin: '0px 0px -12px 0px',
  });
  const baseText = useMemo(() => name.trim().toUpperCase(), [name]);
  const [displayText, setDisplayText] = useState(baseText);
  const [isInView, setIsInView] = useState(false);
  const [eggMode, setEggMode] = useState<EggMode>(null);
  const [whisper, setWhisper] = useState<string>('');
  const [whisperVisible, setWhisperVisible] = useState(false);
  const [pulseState, setPulseState] = useState<{ id: number; x: number; y: number } | null>(null);

  const chars = useMemo(() => Array.from(displayText), [displayText]);
  const stageRef = useRef<HTMLDivElement>(null);
  const baseCharRefs = useRef<Array<HTMLSpanElement | null>>([]);
  const innerLayerRefs = useRef<Array<Array<HTMLSpanElement | null>>>([[], [], []]);
  const charCentersRef = useRef<number[]>([]);
  const fieldRef = useRef(createWordmarkField(baseText.length));
  const rafRef = useRef(0);
  const lastFrameRef = useRef(0);
  const timersRef = useRef<number[]>([]);
  const cancelScrambleRef = useRef<(() => void) | null>(null);
  const restoreTimerRef = useRef<number | undefined>(undefined);
  const reassembleTimerRef = useRef<number | undefined>(undefined);
  const isBrokenRef = useRef(false);
  const hoverHintTimerRef = useRef<number | undefined>(undefined);
  const clickComboRef = useRef({ count: 0, lastAt: 0 });
  const mottoIdxRef = useRef(0);
  const keyBufferRef = useRef('');
  const reducedMotionRef = useRef(false);

  useEffect(() => {
    setDisplayText(baseText);
  }, [baseText]);

  useEffect(() => {
    reducedMotionRef.current =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  }, []);

  const clearScheduledTimers = useCallback(() => {
    for (const id of timersRef.current) window.clearTimeout(id);
    timersRef.current = [];
  }, []);

  const scheduleTimer = useCallback((fn: () => void, ms: number) => {
    const id = window.setTimeout(() => {
      timersRef.current = timersRef.current.filter((t) => t !== id);
      fn();
    }, ms);
    timersRef.current.push(id);
    return id;
  }, []);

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

  const applyFrameToDom = useCallback(() => {
    const stageEl = stageRef.current;
    if (!stageEl) return;
    applyWordmarkDomFrame(stageEl, fieldRef.current, innerLayerRefs.current);
  }, []);

  const wakePhysicsLoop = useCallback(() => {
    if (reducedMotionRef.current || rafRef.current !== 0) return;
    lastFrameRef.current = performance.now();

    const tick = (now: number) => {
      const dt = (now - lastFrameRef.current) / 1000;
      lastFrameRef.current = now;
      const keepRunning = stepWordmarkPhysics(fieldRef.current, charCentersRef.current, dt);
      applyFrameToDom();

      if (keepRunning) {
        rafRef.current = window.requestAnimationFrame(tick);
      } else {
        rafRef.current = 0;
      }
    };

    rafRef.current = window.requestAnimationFrame(tick);
  }, [applyFrameToDom]);

  const scrambleToText = useCallback((target: string, durationMs = 520) => {
    cancelScrambleRef.current?.();
    cancelScrambleRef.current = null;
    if (reducedMotionRef.current) {
      setDisplayText(target);
      return;
    }
    cancelScrambleRef.current = startGlyphScramble(
      target,
      durationMs,
      setDisplayText,
      () => {
        cancelScrambleRef.current = null;
      }
    );
  }, []);

  const flashWhisper = useCallback(
    (text: string, autoHideMs?: number) => {
      setWhisper(text);
      setWhisperVisible(true);
      if (autoHideMs) {
        scheduleTimer(() => setWhisperVisible(false), autoHideMs);
      }
    },
    [scheduleTimer]
  );

  useEffect(() => {
    baseCharRefs.current.length = chars.length;
    for (let l = 0; l < 3; l += 1) {
      innerLayerRefs.current[l].length = chars.length;
    }
    syncSpringCount(fieldRef.current, chars.length);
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
      { rootMargin: '120px 0px' }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  // Secret keyboard easter eggs while footer is in view (`kurt` or `banana`)
  useEffect(() => {
    if (!isInView) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || e.key.length !== 1) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable)
      ) {
        return;
      }

      keyBufferRef.current = (keyBufferRef.current + e.key.toLowerCase()).slice(-10);

      if (keyBufferRef.current.endsWith('banana')) {
        keyBufferRef.current = '';
        setEggMode('banana');
        scrambleToText('NANO BANANA', 560);
        isBrokenRef.current = true;
        triggerGravityBounce(fieldRef.current, wakePhysicsLoop, 1.05);
        flashWhisper('nano banana foil unlocked · reassembling shortly', 3600);
        toast.success('Nano Banana foil unlocked', { id: 'wordmark-egg' });
        window.clearTimeout(reassembleTimerRef.current);
        reassembleTimerRef.current = window.setTimeout(() => {
          isBrokenRef.current = false;
          reassembleWordmark(fieldRef.current, wakePhysicsLoop);
        }, 2800);
        window.clearTimeout(restoreTimerRef.current);
        restoreTimerRef.current = window.setTimeout(() => {
          scrambleToText(baseText, 520);
          setEggMode(null);
        }, 3600);
      } else if (keyBufferRef.current.endsWith('kurt')) {
        keyBufferRef.current = '';
        setEggMode('supernova');
        scheduleShockwaveImpulse(
          fieldRef.current,
          Math.floor(chars.length / 2),
          timersRef.current,
          wakePhysicsLoop
        );
        flashWhisper('chrome supernova · craft mode', 2600);
        scheduleTimer(() => setEggMode(null), 2400);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isInView, baseText, chars.length, scrambleToText, wakePhysicsLoop, flashWhisper, scheduleTimer]);

  useEffect(() => {
    return () => {
      if (rafRef.current !== 0) window.cancelAnimationFrame(rafRef.current);
      cancelScrambleRef.current?.();
      window.clearTimeout(restoreTimerRef.current);
      window.clearTimeout(reassembleTimerRef.current);
      window.clearTimeout(hoverHintTimerRef.current);
      clearScheduledTimers();
    };
  }, [clearScheduledTimers]);

  const handlePointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const el = stageRef.current;
    if (!el) return;
    if (charCentersRef.current.length !== chars.length) {
      measureCharCenters();
    }
    const rect = el.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const now = performance.now();
    const state = fieldRef.current;

    if (state.pointerActive && state.lastPointerTime > 0) {
      const dtSec = Math.max(0.004, (now - state.lastPointerTime) / 1000);
      const rawVx = (x - state.lastPointerX) / dtSec;
      state.pointerVx = state.pointerVx * 0.65 + Math.max(-2200, Math.min(2200, rawVx)) * 0.35;
    } else {
      state.pointerVx = 0;
    }
    state.lastPointerX = x;
    state.lastPointerTime = now;
    state.targetX = x;
    state.targetY = y;
    state.pointerActive = true;

    wakePhysicsLoop();
  };

  const handlePointerEnter = (e: PointerEvent<HTMLDivElement>) => {
    handlePointerMove(e);
    if (e.pointerType === 'mouse' && !eggMode) {
      window.clearTimeout(hoverHintTimerRef.current);
      hoverHintTimerRef.current = window.setTimeout(() => {
        setWhisper('click to ripple · 3× decode · 5× break');
        setWhisperVisible(true);
      }, HOVER_WHISPER_DELAY_MS);
    }
  };

  const handlePointerLeave = () => {
    fieldRef.current.pointerActive = false;
    window.clearTimeout(hoverHintTimerRef.current);
    if (!eggMode) setWhisperVisible(false);
    wakePhysicsLoop();
  };

  const handlePointerDown = (e: PointerEvent<HTMLDivElement>) => {
    handlePointerMove(e);
    const el = stageRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const tapX = e.clientX - rect.left;
    const tapY = e.clientY - rect.top;

    let closestIdx = Math.floor(chars.length / 2);
    let minDist = Number.POSITIVE_INFINITY;
    for (let i = 0; i < charCentersRef.current.length; i += 1) {
      const d = Math.abs(tapX - charCentersRef.current[i]);
      if (d < minDist) {
        minDist = d;
        closestIdx = i;
      }
    }

    setPulseState({ id: Date.now(), x: tapX, y: tapY });
    scheduleTimer(() => setPulseState(null), 650);

    const now = performance.now();
    const combo = clickComboRef.current;
    combo.count = now - combo.lastAt <= CLICK_COMBO_WINDOW_MS ? combo.count + 1 : 1;
    combo.lastAt = now;

    // If already broken ("sirang letters"), spamming clicks keeps tossing & scattering the letters!
    if (isBrokenRef.current) {
      triggerGravityBounce(fieldRef.current, wakePhysicsLoop, 1.15);
      flashWhisper('still broken · stop clicking to reassemble', 2600);
      window.clearTimeout(reassembleTimerRef.current);
      reassembleTimerRef.current = window.setTimeout(() => {
        isBrokenRef.current = false;
        reassembleWordmark(fieldRef.current, wakePhysicsLoop);
        flashWhisper('reassembled.', 1400);
      }, 2600);
      return;
    }

    if (combo.count >= 5) {
      combo.count = 0;
      cancelScrambleRef.current?.();
      cancelScrambleRef.current = null;
      window.clearTimeout(restoreTimerRef.current);
      setDisplayText(baseText);
      syncSpringCount(fieldRef.current, baseText.length);
      isBrokenRef.current = true;
      triggerGravityBounce(fieldRef.current, wakePhysicsLoop, 1.1);
      flashWhisper('oops, you broke it · keep clicking or wait to reassemble', 3200);
      toast.success('Easter egg unlocked', {
        id: 'wordmark-egg',
        description: 'You broke the wordmark! Spam to toss or wait to repair.',
      });
      window.clearTimeout(reassembleTimerRef.current);
      reassembleTimerRef.current = window.setTimeout(() => {
        isBrokenRef.current = false;
        reassembleWordmark(fieldRef.current, wakePhysicsLoop);
        flashWhisper('reassembled.', 1400);
      }, 3000);
      return;
    }

    if (combo.count === 3) {
      const motto = SECRET_MOTTOS[mottoIdxRef.current % SECRET_MOTTOS.length];
      mottoIdxRef.current += 1;
      scrambleToText(motto, 480);
      scheduleShockwaveImpulse(fieldRef.current, closestIdx, timersRef.current, wakePhysicsLoop);
      flashWhisper(`decoded: ${motto.toLowerCase()} · click 5× to break`, 2800);
      window.clearTimeout(restoreTimerRef.current);
      restoreTimerRef.current = window.setTimeout(() => scrambleToText(baseText, 480), 2600);
      return;
    }

    scheduleShockwaveImpulse(fieldRef.current, closestIdx, timersRef.current, wakePhysicsLoop);
  };

  const totalChars = Math.max(1, chars.length - 1);
  const wordmarkScale =
    chars.length > 12 ? Math.max(0.72, 12 / chars.length) : 1;

  const renderChars = (layerIdx: 0 | 1 | 2, layerKey: string) =>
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
            layerIdx === 0
              ? (el) => {
                  baseCharRefs.current[idx] = el;
                }
              : undefined
          }
          className="footer-wordmark-char"
          style={{ transitionDelay: `${idx * 28}ms` }}
        >
          <span
            ref={(el) => {
              innerLayerRefs.current[layerIdx][idx] = el;
            }}
            className="footer-wordmark-char-inner"
            style={{ '--char-ratio': (idx / totalChars).toFixed(3) } as CSSProperties}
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
        data-egg={eggMode ?? undefined}
        onPointerEnter={handlePointerEnter}
        onPointerMove={handlePointerMove}
        onPointerDown={handlePointerDown}
        onPointerLeave={handlePointerLeave}
        onPointerUp={(e) => {
          if (e.pointerType !== 'mouse') handlePointerLeave();
        }}
        onPointerCancel={handlePointerLeave}
        style={{ '--wordmark-scale': wordmarkScale.toFixed(3) } as CSSProperties}
        className="footer-wordmark-stage relative"
      >
        {pulseState && (
          <span
            key={pulseState.id}
            className="footer-wordmark-pulse"
            style={
              {
                '--pulse-x': `${pulseState.x.toFixed(1)}px`,
                '--pulse-y': `${pulseState.y.toFixed(1)}px`,
              } as CSSProperties
            }
          />
        )}

        <p className="footer-wordmark-text footer-wordmark-base relative">
          {renderChars(0, 'base')}
        </p>

        <p className="footer-wordmark-text footer-wordmark-sheen pointer-events-none absolute inset-x-0 top-0">
          {renderChars(1, 'sheen')}
        </p>

        <p className="footer-wordmark-text footer-wordmark-spotlight pointer-events-none absolute inset-x-0 top-0">
          {renderChars(2, 'spot')}
        </p>
      </div>

      <p
        aria-hidden="true"
        data-visible={whisperVisible && Boolean(whisper) ? 'true' : 'false'}
        className="footer-wordmark-whisper mt-1"
      >
        {whisper || '\u00A0'}
      </p>
    </div>
  );
}
