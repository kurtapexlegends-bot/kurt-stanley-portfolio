import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowDownToLine, Plus } from 'lucide-react';
import { usePortfolio } from '../context/PortfolioContext';
import type { ExperienceItem } from '../data/portfolio';
import { useReveal } from '../hooks/useReveal';
import { isExternalHttpUrl, safeHref } from '../utils/url';
import { SkillsSection } from './experience/SkillsSection';

interface ExperienceSectionProps {
  onAskSkill?: (skill: string) => void;
}

const EDUCATION_REGEX =
  /\b(b\.s\.|b\.a\.|m\.s\.|bachelor|master|university|college|school|high school|senior high|junior high|degree)\b/i;

function isEducationEntry(item: { role: string; organization: string }) {
  return (
    EDUCATION_REGEX.test(item.role) || EDUCATION_REGEX.test(item.organization)
  );
}

function getExperienceKey(item: Pick<ExperienceItem, 'role' | 'organization' | 'period'>) {
  return `${item.role}-${item.organization}-${item.period}`;
}

export function ExperienceSection({ onAskSkill }: ExperienceSectionProps) {
  const { data: portfolio } = usePortfolio();
  const { ref: revealRef, isVisible } = useReveal<HTMLDivElement>();
  const resumeHref = safeHref(portfolio.profile.resumeUrl, {
    httpsOrRootOnly: true,
  });
  const isExternalResume = isExternalHttpUrl(resumeHref);

  const workExperience = useMemo(
    () => portfolio.experience.filter((item) => !isEducationEntry(item)),
    [portfolio.experience]
  );
  const education = useMemo(
    () => portfolio.experience.filter((item) => isEducationEntry(item)),
    [portfolio.experience]
  );

  const [expandedKeys, setExpandedKeys] = useState<Record<string, boolean>>(
    () => {
      const initial: Record<string, boolean> = {};
      const work = portfolio.experience.filter(
        (item) => !isEducationEntry(item)
      );
      const edu = portfolio.experience.filter((item) => isEducationEntry(item));
      work.forEach((item, idx) => {
        if (/present/i.test(item.period)) {
          initial[`work-${getExperienceKey(item)}-${idx}`] = true;
        }
      });
      edu.forEach((item, idx) => {
        if (/present/i.test(item.period)) {
          initial[`edu-${getExperienceKey(item)}-${idx}`] = true;
        }
      });
      return initial;
    }
  );
  const seenKeysRef = useRef<Set<string> | null>(null);

  useEffect(() => {
    const currentEntries: Array<{ key: string; isPresent: boolean }> = [];
    workExperience.forEach((item, idx) => {
      currentEntries.push({
        key: `work-${getExperienceKey(item)}-${idx}`,
        isPresent: /present/i.test(item.period),
      });
    });
    education.forEach((item, idx) => {
      currentEntries.push({
        key: `edu-${getExperienceKey(item)}-${idx}`,
        isPresent: /present/i.test(item.period),
      });
    });

    if (seenKeysRef.current === null) {
      seenKeysRef.current = new Set(currentEntries.map((entry) => entry.key));
      return;
    }

    const prevSeen = seenKeysRef.current;
    const newlyAddedPresent: string[] = [];
    for (const entry of currentEntries) {
      if (!prevSeen.has(entry.key) && entry.isPresent) {
        newlyAddedPresent.push(entry.key);
      }
    }
    seenKeysRef.current = new Set(currentEntries.map((entry) => entry.key));

    if (newlyAddedPresent.length > 0) {
      setExpandedKeys((prev) => {
        const next = { ...prev };
        for (const key of newlyAddedPresent) {
          next[key] = true;
        }
        return next;
      });
    }
  }, [workExperience, education]);

  const toggleEntry = (key: string) => {
    setExpandedKeys((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

  const renderLedgerGroup = (
    heading: string,
    items: ExperienceItem[],
    prefix: 'work' | 'edu'
  ) => (
    <div>
      <h3 className="font-mono text-[11px] uppercase tracking-[0.08em] text-zinc-500">
        {heading}
      </h3>

      <div className="mt-3 divide-y divide-zinc-950/[0.08] border-y border-zinc-950/[0.08]">
        {items.map((item, idx) => {
          const entryKey = getExperienceKey(item);
          const stateKey = `${prefix}-${entryKey}-${idx}`;
          const panelId = `experience-panel-${prefix}-${entryKey
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/^-|-$/g, '')}-${idx}`;
          const isOpen = Boolean(expandedKeys[stateKey]);

          return (
            <article key={stateKey} className="relative">
              <span
                aria-hidden="true"
                className={`pointer-events-none absolute top-4 bottom-4 left-0 w-[2px] origin-top bg-zinc-950 transition-[transform,opacity] duration-[220ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
                  isOpen ? 'scale-y-100 opacity-100' : 'scale-y-0 opacity-0'
                }`}
              />
              <button
                type="button"
                aria-expanded={isOpen}
                aria-controls={panelId}
                onClick={() => toggleEntry(stateKey)}
                className="group grid w-full min-h-[44px] grid-cols-1 gap-1.5 py-4 pr-2 pl-3 text-left transition-colors motion-reduce:transition-none hover:bg-zinc-950/[0.02] sm:grid-cols-12 sm:items-center sm:gap-6 sm:px-4 sm:py-5"
              >
                <span className="flex items-center justify-between gap-2 sm:col-span-3 sm:block">
                  <span className="font-mono text-xs tabular-nums text-zinc-500">
                    {item.period}
                    <span className="sm:hidden"> · {item.location}</span>
                  </span>
                  <Plus
                    aria-hidden="true"
                    className={`h-4 w-4 shrink-0 text-zinc-500 transition-transform duration-[220ms] ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:text-zinc-950 motion-reduce:transition-none sm:hidden ${
                      isOpen ? 'rotate-45 text-zinc-950' : 'rotate-0'
                    }`}
                  />
                </span>

                <span className="sm:col-span-6">
                  <span className="block text-base font-medium tracking-[-0.015em] text-zinc-950 sm:text-lg">
                    {item.role}
                  </span>
                  <span className="mt-0.5 block text-sm text-zinc-600">
                    {item.organization}
                  </span>
                </span>

                <span className="hidden items-center justify-end gap-3 sm:col-span-3 sm:flex">
                  <span className="font-mono text-xs text-zinc-500">
                    {item.location}
                  </span>
                  <Plus
                    aria-hidden="true"
                    className={`h-4 w-4 shrink-0 text-zinc-500 transition-transform duration-[220ms] ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:text-zinc-950 motion-reduce:transition-none ${
                      isOpen ? 'rotate-45 text-zinc-950' : 'rotate-0'
                    }`}
                  />
                </span>
              </button>

              <div
                id={panelId}
                aria-hidden={!isOpen}
                inert={!isOpen}
                className={`grid transition-[grid-template-rows] duration-[220ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
                  isOpen ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'
                }`}
              >
                <div className="min-h-0 overflow-hidden">
                  <div
                    className={`grid grid-cols-1 gap-4 pr-2 pb-6 pl-3 transition-opacity duration-[220ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none sm:grid-cols-12 sm:gap-6 sm:px-4 ${
                      isOpen ? 'opacity-100' : 'opacity-0'
                    }`}
                  >
                    <div className="sm:col-span-6 sm:col-start-4">
                      {item.summary && (
                        <p className="text-sm leading-relaxed text-zinc-600">
                          {item.summary}
                        </p>
                      )}

                      {item.achievements.length > 0 && (
                        <ul className="mt-3.5 space-y-1.5">
                          {item.achievements.map((ach, achIdx) => (
                            <li
                              key={`${ach}-${achIdx}`}
                              className="flex items-start gap-2.5 text-sm leading-relaxed text-zinc-700"
                            >
                              <span
                                className="mt-2.5 h-1 w-1 shrink-0 rounded-full bg-zinc-950"
                                aria-hidden="true"
                              />
                              <span>{ach}</span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );

  return (
    <section
      id="experience"
      className="border-b border-zinc-950/[0.08] bg-[#FCFCFB] py-12 sm:py-20"
    >
      <div
        ref={revealRef}
        className={`reveal mx-auto max-w-5xl px-5 sm:px-6 ${isVisible ? 'reveal-visible' : ''}`}
      >
        <div className="flex flex-col justify-between gap-4 pb-6 sm:flex-row sm:items-end sm:gap-6 sm:pb-8">
          <h2 className="text-2xl font-medium tracking-[-0.025em] text-zinc-950 sm:text-3xl">
            Experience
          </h2>

          {resumeHref && (
            <a
              href={resumeHref}
              download={!isExternalResume ? portfolio.profile.resumeFileName : undefined}
              target={isExternalResume ? '_blank' : undefined}
              rel={isExternalResume ? 'noopener noreferrer' : undefined}
              aria-label="Download Resume PDF"
              className="inline-flex min-h-[44px] w-fit items-center gap-2 rounded-md bg-zinc-950 px-4 py-2 text-xs font-medium text-white transition-[color,background-color,box-shadow,transform] duration-150 ease-out hover:bg-zinc-800 active:scale-[0.98] motion-reduce:transition-none motion-reduce:transform-none"
            >
              <ArrowDownToLine className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Resume PDF</span>
            </a>
          )}
        </div>

        <div className="space-y-8 sm:space-y-10">
          {workExperience.length > 0 &&
            renderLedgerGroup('Work Experience', workExperience, 'work')}

          {education.length > 0 &&
            renderLedgerGroup('Education', education, 'edu')}
        </div>

        <SkillsSection
          skills={portfolio.skills}
          isVisible={isVisible}
          onAskSkill={onAskSkill}
        />
      </div>
    </section>
  );
}
