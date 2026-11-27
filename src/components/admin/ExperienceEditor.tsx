import { useEffect, useRef, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import type { ExperienceItem, SkillGroup } from '../../data/portfolio';
import { AdminFieldError, getAdminInputClass } from './adminShared';
import { ListTextarea } from './ListTextarea';

interface ExperienceEditorProps {
  experience: ExperienceItem[];
  skills: SkillGroup[];
  onChangeExperience: (next: ExperienceItem[]) => void;
  onChangeSkills: (next: SkillGroup[]) => void;
  errors?: Record<string, string>;
}

const DELETE_BTN_CLASS =
  'inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-md border border-zinc-950/[0.14] bg-white text-zinc-700 transition-colors hover:border-red-700 hover:bg-red-700 hover:text-white sm:min-h-[34px] sm:min-w-[34px]';

let entryKeyCounter = 0;

function createStableKey(prefix: 'exp' | 'skill'): string {
  entryKeyCounter += 1;
  return `${prefix}-key-${entryKeyCounter}`;
}

export function ExperienceEditor({
  experience,
  skills,
  onChangeExperience,
  onChangeSkills,
  errors = {},
}: ExperienceEditorProps) {
  const [announcement, setAnnouncement] = useState('');
  const [expKeys, setExpKeys] = useState<string[]>(() =>
    experience.map(() => createStableKey('exp'))
  );
  const [skillKeys, setSkillKeys] = useState<string[]>(() =>
    skills.map(() => createStableKey('skill'))
  );
  const addExpBtnRef = useRef<HTMLButtonElement>(null);
  const addSkillBtnRef = useRef<HTMLButtonElement>(null);
  const pendingExpFocusRef = useRef<
    { kind: 'add'; key: string } | { kind: 'remove'; targetKey: string | null } | null
  >(null);
  const pendingSkillFocusRef = useRef<
    { kind: 'add'; key: string } | { kind: 'remove'; targetKey: string | null } | null
  >(null);

  useEffect(() => {
    setExpKeys((prev) => {
      if (prev.length === experience.length) return prev;
      if (prev.length > experience.length) return prev.slice(0, experience.length);
      const next = [...prev];
      while (next.length < experience.length) {
        next.push(createStableKey('exp'));
      }
      return next;
    });
  }, [experience.length]);

  useEffect(() => {
    setSkillKeys((prev) => {
      if (prev.length === skills.length) return prev;
      if (prev.length > skills.length) return prev.slice(0, skills.length);
      const next = [...prev];
      while (next.length < skills.length) {
        next.push(createStableKey('skill'));
      }
      return next;
    });
  }, [skills.length]);

  useEffect(() => {
    const pending = pendingExpFocusRef.current;
    if (!pending) return;
    pendingExpFocusRef.current = null;
    if (pending.kind === 'add') {
      document.getElementById(`${pending.key}-role`)?.focus();
      return;
    }
    if (experience.length === 0) {
      addExpBtnRef.current?.focus();
      return;
    }
    const deleteBtn = pending.targetKey
      ? document.getElementById(`${pending.targetKey}-delete`)
      : null;
    (deleteBtn ?? addExpBtnRef.current)?.focus();
  }, [experience]);

  useEffect(() => {
    const pending = pendingSkillFocusRef.current;
    if (!pending) return;
    pendingSkillFocusRef.current = null;
    if (pending.kind === 'add') {
      document.getElementById(`${pending.key}-cat`)?.focus();
      return;
    }
    if (skills.length === 0) {
      addSkillBtnRef.current?.focus();
      return;
    }
    const deleteBtn = pending.targetKey
      ? document.getElementById(`${pending.targetKey}-delete`)
      : null;
    (deleteBtn ?? addSkillBtnRef.current)?.focus();
  }, [skills]);

  const updateExp = (idx: number, patch: Partial<ExperienceItem>) => {
    onChangeExperience(
      experience.map((item, i) => (i === idx ? { ...item, ...patch } : item))
    );
  };

  const addExp = () => {
    const newKey = createStableKey('exp');
    pendingExpFocusRef.current = { kind: 'add', key: newKey };
    setExpKeys((prev) => [newKey, ...prev]);
    setAnnouncement('Added new experience entry.');
    onChangeExperience([
      {
        period: '2026 — Present',
        role: 'Software Developer',
        organization: 'Company or Client Name',
        location: 'Remote',
        summary: 'Brief summary of your responsibilities.',
        achievements: ['Key measurable impact or project shipped.'],
      },
      ...experience,
    ]);
  };

  const removeExp = (idx: number) => {
    const label = experience[idx]?.role || `Entry #${idx + 1}`;
    const nextKeys = expKeys.filter((_, i) => i !== idx);
    const targetKey =
      nextKeys.length > 0 ? nextKeys[Math.min(idx, nextKeys.length - 1)] : null;
    pendingExpFocusRef.current = { kind: 'remove', targetKey };
    setExpKeys(nextKeys);
    setAnnouncement(`Removed experience entry ${label}.`);
    onChangeExperience(experience.filter((_, i) => i !== idx));
  };

  const updateSkillGroup = (idx: number, patch: Partial<SkillGroup>) => {
    onChangeSkills(skills.map((g, i) => (i === idx ? { ...g, ...patch } : g)));
  };

  const addSkillGroup = () => {
    const newKey = createStableKey('skill');
    pendingSkillFocusRef.current = { kind: 'add', key: newKey };
    setSkillKeys((prev) => [...prev, newKey]);
    setAnnouncement('Added new skill group.');
    onChangeSkills([...skills, { category: 'New Category', items: ['Skill 1', 'Skill 2'] }]);
  };

  const removeSkillGroup = (idx: number) => {
    const label = skills[idx]?.category || `Group #${idx + 1}`;
    const nextKeys = skillKeys.filter((_, i) => i !== idx);
    const targetKey =
      nextKeys.length > 0 ? nextKeys[Math.min(idx, nextKeys.length - 1)] : null;
    pendingSkillFocusRef.current = { kind: 'remove', targetKey };
    setSkillKeys(nextKeys);
    setAnnouncement(`Removed skill group ${label}.`);
    onChangeSkills(skills.filter((_, i) => i !== idx));
  };

  return (
    <div className="space-y-8">
      <div role="status" aria-live="polite" className="sr-only">
        {announcement}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-950/[0.08] pb-4">
        <div>
          <h2 className="text-lg font-semibold tracking-tight text-[#09090B]">
            Experience &amp; Skills
          </h2>
          <p className="mt-1 text-xs text-zinc-600">
            Manage your work/education timeline and categorized technical stack.
          </p>
        </div>
        <button
          ref={addExpBtnRef}
          type="button"
          onClick={addExp}
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-md bg-[#09090B] px-3.5 py-2 text-xs font-medium text-white transition-colors hover:bg-zinc-800 sm:min-h-[36px]"
        >
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Add Experience</span>
        </button>
      </div>

      {experience.length === 0 ? (
        <div className="rounded-lg bg-[#FCFCFB] p-6 text-center ring-1 ring-zinc-950/[0.08]">
          <p className="text-sm font-medium text-[#09090B]">No experience entries added</p>
          <p className="mt-1 text-xs text-zinc-600">
            Use Add Experience above to create your first timeline entry.
          </p>
        </div>
      ) : (
        <div className="space-y-5">
          {experience.map((item, idx) => {
            const stableKey = expKeys[idx] ?? `exp-fallback-${idx}`;
            const pre = `experience.${idx}`;
            return (
              <div
                key={stableKey}
                className="space-y-4 rounded-lg bg-[#FCFCFB] p-4 ring-1 ring-zinc-950/[0.08] sm:p-5"
              >
                <div className="flex items-center justify-between gap-2 border-b border-zinc-950/[0.08] pb-2.5">
                  <span className="font-mono text-xs font-semibold tabular-nums text-[#09090B]">
                    Entry #{idx + 1} — {item.role || 'Untitled Role'}
                  </span>
                  <button
                    id={`${stableKey}-delete`}
                    type="button"
                    onClick={() => removeExp(idx)}
                    aria-label={`Delete experience entry ${idx + 1} (${item.role})`}
                    className={DELETE_BTN_CLASS}
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor={`${stableKey}-period`} className="block text-xs font-medium text-[#09090B]">
                      Period <span className="text-red-700">*</span>
                    </label>
                    <input
                      id={`${stableKey}-period`}
                      type="text"
                      required
                      value={item.period}
                      onChange={(e) => updateExp(idx, { period: e.target.value })}
                      aria-invalid={Boolean(errors[`${pre}.period`])}
                      aria-describedby={errors[`${pre}.period`] ? `${stableKey}-period-error` : undefined}
                      className={getAdminInputClass(Boolean(errors[`${pre}.period`]), 'font-mono tabular-nums')}
                    />
                    <AdminFieldError error={errors[`${pre}.period`]} inputId={`${stableKey}-period`} />
                  </div>
                  <div>
                    <label htmlFor={`${stableKey}-location`} className="block text-xs font-medium text-[#09090B]">
                      Location
                    </label>
                    <input
                      id={`${stableKey}-location`}
                      type="text"
                      value={item.location}
                      onChange={(e) => updateExp(idx, { location: e.target.value })}
                      className={getAdminInputClass(false)}
                    />
                  </div>
                  <div>
                    <label htmlFor={`${stableKey}-role`} className="block text-xs font-medium text-[#09090B]">
                      Role / Degree <span className="text-red-700">*</span>
                    </label>
                    <input
                      id={`${stableKey}-role`}
                      type="text"
                      required
                      value={item.role}
                      onChange={(e) => updateExp(idx, { role: e.target.value })}
                      aria-invalid={Boolean(errors[`${pre}.role`])}
                      aria-describedby={errors[`${pre}.role`] ? `${stableKey}-role-error` : undefined}
                      className={getAdminInputClass(Boolean(errors[`${pre}.role`]))}
                    />
                    <AdminFieldError error={errors[`${pre}.role`]} inputId={`${stableKey}-role`} />
                  </div>
                  <div>
                    <label htmlFor={`${stableKey}-org`} className="block text-xs font-medium text-[#09090B]">
                      Organization <span className="text-red-700">*</span>
                    </label>
                    <input
                      id={`${stableKey}-org`}
                      type="text"
                      required
                      value={item.organization}
                      onChange={(e) => updateExp(idx, { organization: e.target.value })}
                      aria-invalid={Boolean(errors[`${pre}.organization`])}
                      aria-describedby={errors[`${pre}.organization`] ? `${stableKey}-org-error` : undefined}
                      className={getAdminInputClass(Boolean(errors[`${pre}.organization`]))}
                    />
                    <AdminFieldError error={errors[`${pre}.organization`]} inputId={`${stableKey}-org`} />
                  </div>
                </div>

                <div>
                  <label htmlFor={`${stableKey}-summary`} className="block text-xs font-medium text-[#09090B]">
                    Summary
                  </label>
                  <textarea
                    id={`${stableKey}-summary`}
                    rows={2}
                    value={item.summary}
                    onChange={(e) => updateExp(idx, { summary: e.target.value })}
                    className={getAdminInputClass(false)}
                  />
                </div>

                <div>
                  <label htmlFor={`${stableKey}-achievements`} className="block text-xs font-medium text-[#09090B]">
                    Achievements (one per line)
                  </label>
                  <ListTextarea
                    id={`${stableKey}-achievements`}
                    rows={3}
                    separator="newline"
                    items={item.achievements}
                    onChange={(achievements) => updateExp(idx, { achievements })}
                    className={getAdminInputClass(false)}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}

      <div className="border-t border-zinc-950/[0.08] pt-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-sm font-semibold text-[#09090B]">Skill Groups</h3>
          <button
            ref={addSkillBtnRef}
            type="button"
            onClick={addSkillGroup}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-md bg-white px-3.5 py-1.5 text-xs font-medium text-[#09090B] ring-1 ring-zinc-950/[0.14] transition-colors hover:ring-[#09090B] sm:min-h-[36px]"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Add Group</span>
          </button>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
          {skills.map((group, idx) => {
            const stableKey = skillKeys[idx] ?? `skill-fallback-${idx}`;
            const pre = `skills.${idx}`;
            return (
              <div
                key={stableKey}
                className="space-y-3 rounded-lg bg-[#FCFCFB] p-4 ring-1 ring-zinc-950/[0.08]"
              >
                <div className="flex items-center justify-between gap-2">
                  <label htmlFor={`${stableKey}-cat`} className="text-xs font-medium text-[#09090B]">
                    Category Name <span className="text-red-700">*</span>
                  </label>
                  <button
                    id={`${stableKey}-delete`}
                    type="button"
                    onClick={() => removeSkillGroup(idx)}
                    aria-label={`Delete skill group ${idx + 1} (${group.category})`}
                    className={DELETE_BTN_CLASS}
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
                <div>
                  <input
                    id={`${stableKey}-cat`}
                    type="text"
                    required
                    value={group.category}
                    onChange={(e) => updateSkillGroup(idx, { category: e.target.value })}
                    aria-invalid={Boolean(errors[`${pre}.category`])}
                    aria-describedby={errors[`${pre}.category`] ? `${stableKey}-cat-error` : undefined}
                    className={getAdminInputClass(Boolean(errors[`${pre}.category`]))}
                  />
                  <AdminFieldError error={errors[`${pre}.category`]} inputId={`${stableKey}-cat`} />
                </div>
                <div>
                  <label htmlFor={`${stableKey}-items`} className="block text-xs font-medium text-[#09090B]">
                    Skills (comma-separated)
                  </label>
                  <ListTextarea
                    id={`${stableKey}-items`}
                    rows={2}
                    separator="comma"
                    items={group.items}
                    onChange={(items) => updateSkillGroup(idx, { items })}
                    className={getAdminInputClass(false, 'font-mono text-xs')}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
