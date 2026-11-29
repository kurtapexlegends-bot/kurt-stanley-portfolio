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
    <div
      ref={sectionRef}
      className="mt-10 border-t border-zinc-950/[0.08] pt-8 dark:border-white/[0.09] sm:mt-12 sm:pt-10"
    >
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
              <div className={`skills-marquee-track ${trackClass}`}>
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
