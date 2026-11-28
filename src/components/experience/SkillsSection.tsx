import { useEffect, useMemo, useRef, useState } from 'react';
import type { SkillGroup } from '../../data/portfolio';

export interface SkillsSectionProps {
  skills: SkillGroup[];
  isVisible: boolean;
  onAskSkill?: (skill: string) => void;
}

export function SkillsSection({
  skills,
  isVisible,
  onAskSkill,
}: SkillsSectionProps) {
  const [pausedBand, setPausedBand] = useState<number | null>(null);
  const [isInView, setIsInView] = useState(
    () => typeof IntersectionObserver === 'undefined'
  );
  const sectionRef = useRef<HTMLDivElement>(null);
  const isInViewRef = useRef(isInView);
  const trackRefs = useRef<Array<HTMLDivElement | null>>([]);

  useEffect(() => {
    isInViewRef.current = isInView;
  }, [isInView]);

  useEffect(() => {
    const node = sectionRef.current;
    if (!node || typeof IntersectionObserver === 'undefined') return;

    const observer = new IntersectionObserver(
      (entries) => {
        const nextVisible = entries.some((entry) => entry.isIntersecting);
        setIsInView((prev) => (prev === nextVisible ? prev : nextVisible));
      },
      { rootMargin: '120px 0px' }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq =
      typeof window.matchMedia === 'function'
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : null;

    let rafId = 0;
    let lastScrollY = window.scrollY;
    let lastScrollTime = performance.now();
    let lastFrameTime = performance.now();
    let targetRate = 1;
    let currentRate = 1;

    const applyPlaybackRate = (rate: number) => {
      for (const el of trackRefs.current) {
        if (!el || typeof el.getAnimations !== 'function') continue;
        for (const anim of el.getAnimations()) {
          if (anim.playState !== 'paused') {
            anim.playbackRate = rate;
          }
        }
      }
    };

    const tick = (now: number) => {
      rafId = 0;
      if (!isInViewRef.current || document.hidden || mq?.matches) {
        currentRate = 1;
        targetRate = 1;
        applyPlaybackRate(1);
        return;
      }

      const dtSec = Math.min(0.1, Math.max(0.008, (now - lastFrameTime) / 1000));
      lastFrameTime = now;

      const riseAlpha = 1 - Math.exp(-10 * dtSec);
      const decayAlpha = 1 - Math.exp(-5.5 * dtSec);
      currentRate += (targetRate - currentRate) * riseAlpha;
      targetRate += (1 - targetRate) * decayAlpha;

      if (Math.abs(currentRate - 1) < 0.015 && Math.abs(targetRate - 1) < 0.015) {
        currentRate = 1;
        targetRate = 1;
        applyPlaybackRate(1);
        return;
      }

      applyPlaybackRate(currentRate);
      rafId = window.requestAnimationFrame(tick);
    };

    const onScroll = () => {
      if (mq?.matches || !isInViewRef.current || document.hidden) return;
      const now = performance.now();
      const dt = Math.max(8, now - lastScrollTime);
      const velocity = Math.abs(window.scrollY - lastScrollY) / dt;
      lastScrollY = window.scrollY;
      lastScrollTime = now;

      const boosted = Math.min(2.6, 1 + velocity * 1.35);
      if (boosted > targetRate) {
        targetRate = boosted;
      }
      if (rafId === 0) {
        lastFrameTime = now;
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const onReducedMotionChange = () => {
      if (mq?.matches) {
        if (rafId !== 0) {
          window.cancelAnimationFrame(rafId);
          rafId = 0;
        }
        currentRate = 1;
        targetRate = 1;
        applyPlaybackRate(1);
      }
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    mq?.addEventListener('change', onReducedMotionChange);
    return () => {
      window.removeEventListener('scroll', onScroll);
      mq?.removeEventListener('change', onReducedMotionChange);
      if (rafId !== 0) {
        window.cancelAnimationFrame(rafId);
      }
      applyPlaybackRate(1);
    };
  }, []);

  const bands = useMemo(() => {
    const seen = new Set<string>();
    const allSkills: string[] = [];

    for (const group of skills) {
      for (const item of group.items) {
        if (seen.has(item)) continue;
        seen.add(item);
        allSkills.push(item);
      }
    }

    const midpoint = Math.ceil(allSkills.length / 2);
    return [allSkills.slice(0, midpoint), allSkills.slice(midpoint)].filter(
      (band) => band.length > 0
    );
  }, [skills]);

  if (bands.length === 0) return null;

  return (
    <div ref={sectionRef} className="mt-10 pt-8 sm:mt-12 sm:pt-10">
      <div
        aria-hidden="true"
        className="hairline-draw mb-8 h-px bg-zinc-950/[0.08] dark:bg-white/[0.09] sm:mb-10"
      />
      <h3
        id="skills-heading"
        className="pb-4 font-mono text-[11px] uppercase tracking-[0.08em] text-zinc-500 dark:text-zinc-400 sm:pb-5"
      >
        Skills
      </h3>

      <div
        className={`reveal divide-y divide-zinc-950/[0.08] border-y border-zinc-950/[0.08] dark:divide-white/[0.09] dark:border-white/[0.09] ${
          isVisible ? 'reveal-visible' : ''
        }`}
      >
        {bands.map((band, bandIdx) => {
          const trackClass =
            bandIdx % 2 === 0
              ? 'skills-marquee-track-left'
              : 'skills-marquee-track-right';

          return (
            <div
              key={`skills-band-${bandIdx}`}
              className="skills-marquee-band py-4 sm:py-5"
              data-paused={pausedBand === bandIdx || !isInView ? 'true' : undefined}
              onTouchStart={() => setPausedBand(bandIdx)}
              onTouchEnd={() => setPausedBand(null)}
              onTouchCancel={() => setPausedBand(null)}
            >
              <div
                ref={(el) => {
                  trackRefs.current[bandIdx] = el;
                }}
                className={`skills-marquee-track ${trackClass}`}
              >
                {[0, 1].map((copyIdx) => {
                  const isDuplicate = copyIdx === 1;
                  return (
                    <div
                      key={`copy-${copyIdx}`}
                      aria-hidden={isDuplicate || undefined}
                      className="skills-marquee-group"
                    >
                      {band.map((skill, skillIdx) => (
                        <div
                          key={`${skill}-${copyIdx}-${skillIdx}`}
                          className="flex shrink-0 items-center"
                        >
                          {onAskSkill ? (
                            <button
                              type="button"
                              data-chat-trigger="true"
                              tabIndex={isDuplicate ? -1 : undefined}
                              onClick={() => onAskSkill(skill)}
                              aria-label={`Ask assistant about ${skill}`}
                              className="skills-marquee-item inline-flex min-h-[44px] shrink-0 items-center whitespace-nowrap text-xl font-medium tracking-[-0.025em] text-zinc-950 transition-colors duration-200 active:opacity-60 dark:text-zinc-100 sm:min-h-[40px] sm:text-[28px] sm:leading-tight"
                            >
                              {skill}
                            </button>
                          ) : (
                            <span className="skills-marquee-item inline-flex min-h-[44px] shrink-0 items-center whitespace-nowrap text-xl font-medium tracking-[-0.025em] text-zinc-950 transition-colors duration-200 dark:text-zinc-100 sm:min-h-[40px] sm:text-[28px] sm:leading-tight">
                              {skill}
                            </span>
                          )}
                          <span
                            aria-hidden="true"
                            className="mx-4 select-none font-mono text-sm font-light text-zinc-300 dark:text-zinc-700 sm:mx-6 sm:text-base"
                          >
                            /
                          </span>
                        </div>
                      ))}
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
