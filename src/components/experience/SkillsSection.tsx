import { useState } from 'react';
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
  const [activeCategoryIdx, setActiveCategoryIdx] = useState(0);

  if (skills.length === 0) return null;

  const safeIdx = Math.min(activeCategoryIdx, skills.length - 1);
  const activeGroup = skills[safeIdx];

  return (
    <div className="mt-10 border-t border-zinc-950/[0.08] pt-8 sm:mt-12 sm:pt-10">
      <h3
        id="skills-heading"
        className="pb-4 font-mono text-[11px] uppercase tracking-[0.08em] text-zinc-500 sm:pb-5"
      >
        Skills
      </h3>

      {/* Mobile: category tab selector + single clean flat card */}
      <div className="sm:hidden">
        <div className="-mx-5 overflow-x-auto px-5 no-scrollbar">
          <div
            role="tablist"
            aria-label="Skill categories"
            className="inline-flex w-fit flex-nowrap gap-1 rounded-lg bg-white p-1 ring-1 ring-zinc-950/[0.08]"
          >
            {skills.map((group, idx) => {
              const isSelected = idx === safeIdx;
              return (
                <button
                  key={`mob-skill-tab-${group.category}-${idx}`}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => setActiveCategoryIdx(idx)}
                  className={`min-h-[36px] shrink-0 whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-medium transition-colors duration-150 ${
                    isSelected
                      ? 'bg-zinc-950 text-white'
                      : 'text-zinc-600 hover:text-zinc-950'
                  }`}
                >
                  {group.category}
                </button>
              );
            })}
          </div>
        </div>

        {activeGroup && (
          <div
            role="tabpanel"
            aria-label={activeGroup.category}
            className="mt-3 rounded-lg bg-white p-4 ring-1 ring-zinc-950/[0.08]"
          >
            <div className="flex flex-wrap gap-2">
              {activeGroup.items.map((skill, skillIdx) =>
                onAskSkill ? (
                  <button
                    key={`mob-${skill}-${skillIdx}`}
                    type="button"
                    data-chat-trigger="true"
                    onClick={() => onAskSkill(skill)}
                    aria-label={`Ask assistant about ${skill}`}
                    className="inline-flex min-h-[38px] items-center rounded-md bg-[#FCFCFB] px-3 py-1.5 font-mono text-xs text-zinc-800 ring-1 ring-zinc-950/[0.08] transition-colors duration-150 active:scale-[0.97] active:bg-zinc-950 active:text-white motion-reduce:transition-none motion-reduce:transform-none"
                  >
                    {skill}
                  </button>
                ) : (
                  <span
                    key={`mob-${skill}-${skillIdx}`}
                    className="inline-flex min-h-[38px] items-center rounded-md bg-[#FCFCFB] px-3 py-1.5 font-mono text-xs text-zinc-800 ring-1 ring-zinc-950/[0.08]"
                  >
                    {skill}
                  </span>
                )
              )}
            </div>
          </div>
        )}
      </div>

      {/* Tablet & Desktop: full 2/4-column overview grid */}
      <div
        className={`focus-dim-list reveal-stagger hidden sm:grid sm:grid-cols-2 sm:gap-8 lg:grid-cols-4 ${
          isVisible ? 'reveal-visible' : ''
        }`}
      >
        {skills.map((group, idx) => (
          <div
            key={`${group.category}-${idx}`}
            className="focus-dim-item transition-opacity duration-200 motion-reduce:transition-none"
          >
            <h4 className="border-b border-zinc-950/[0.08] pb-2.5 text-xs font-medium text-zinc-950">
              {group.category}
            </h4>

            <div className="mt-3 flex flex-wrap gap-2">
              {group.items.map((skill, skillIdx) =>
                onAskSkill ? (
                  <button
                    key={`${skill}-${skillIdx}`}
                    type="button"
                    data-chat-trigger="true"
                    onClick={() => onAskSkill(skill)}
                    title={`Ask assistant about ${skill}`}
                    aria-label={`Ask assistant about ${skill}`}
                    className="inline-flex min-h-[34px] items-center rounded-md bg-white px-2.5 py-1 font-mono text-[11px] text-zinc-700 ring-1 ring-zinc-950/[0.08] transition-[color,background-color,box-shadow,transform] duration-150 ease-out hover:bg-zinc-950 hover:text-white hover:ring-zinc-950 active:scale-[0.97] motion-reduce:transition-none motion-reduce:transform-none"
                  >
                    {skill}
                  </button>
                ) : (
                  <span
                    key={`${skill}-${skillIdx}`}
                    className="inline-flex min-h-[34px] items-center rounded-md bg-white px-2.5 py-1 font-mono text-[11px] text-zinc-700 ring-1 ring-zinc-950/[0.08]"
                  >
                    {skill}
                  </span>
                )
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
