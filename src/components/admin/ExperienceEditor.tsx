import { useEffect, useRef, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import type { ExperienceItem, SkillGroup } from '../../data/portfolio';
import {
  ADMIN_DELETE_BTN_CLASS,
  ADMIN_PRIMARY_BTN_CLASS,
  ADMIN_SECONDARY_BTN_CLASS,
  AdminFieldError,
  AdminSectionHeader,
  getAdminInputClass,
} from './adminShared';
import { ExperienceCardEditor } from './ExperienceCardEditor';
import { ListTextarea } from './ListTextarea';

interface ExperienceEditorProps {
  experience: ExperienceItem[];
  skills: SkillGroup[];
  onChangeExperience: (next: ExperienceItem[]) => void;
  onChangeSkills: (next: SkillGroup[]) => void;
  errors?: Record<string, string>;
}

const LABEL_CLASS = 'block text-xs font-medium text-zinc-950 dark:text-zinc-200';
const REQUIRED_STAR = (
  <span className="text-red-700 dark:text-red-400" aria-hidden="true">
    *
  </span>
);

let entryKeyCounter = 0;

function createStableKey(prefix: 'exp' | 'skill'): string {
  entryKeyCounter += 1;
  return `${prefix}-key-${entryKeyCounter}`;
}

function countPrefixedErrors(
  prefix: string,
  errors: Record<string, string>
): number {
  return Object.keys(errors).filter((k) => k.startsWith(prefix)).length;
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
  const [expandedExpKeys, setExpandedExpKeys] = useState<Record<string, boolean>>({});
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
    setExpandedExpKeys((prev) => ({ ...prev, [newKey]: true }));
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
    const removedKey = expKeys[idx];
    const label = experience[idx]?.role || `Entry #${idx + 1}`;
    const nextKeys = expKeys.filter((_, i) => i !== idx);
    const targetKey =
      nextKeys.length > 0 ? nextKeys[Math.min(idx, nextKeys.length - 1)] : null;
    if (removedKey) {
      setExpandedExpKeys((prev) => {
        const next = { ...prev };
        delete next[removedKey];
        return next;
      });
    }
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
    onChangeSkills([
      ...skills,
      { category: 'New Category', items: ['Skill 1', 'Skill 2'] },
    ]);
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

      <AdminSectionHeader
        overline="04 / Background"
        title="Experience & Skills"
        count={experience.length}
        description="Manage your work and education timeline alongside technical skill groups."
        actions={
          <button
            ref={addExpBtnRef}
            type="button"
            onClick={addExp}
            className={ADMIN_PRIMARY_BTN_CLASS}
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Add Experience</span>
          </button>
        }
      />

      {experience.length === 0 ? (
        <div className="rounded-lg bg-[#FCFCFB] p-8 text-center ring-1 ring-zinc-950/[0.08] dark:bg-[#09090B] dark:ring-white/[0.09]">
          <p className="text-sm font-medium text-zinc-950 dark:text-zinc-50">
            No experience entries added
          </p>
          <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
            Use Add Experience above to create your first timeline entry.
          </p>
        </div>
      ) : (
        <div className="divide-y divide-zinc-950/[0.08] overflow-hidden rounded-lg border border-zinc-950/[0.08] dark:divide-white/[0.09] dark:border-white/[0.09]">
          {experience.map((item, idx) => {
            const stableKey = expKeys[idx] ?? `exp-fallback-${idx}`;
            const pre = `experience.${idx}`;
            const errorCount = countPrefixedErrors(`${pre}.`, errors);
            const isExpanded = Boolean(expandedExpKeys[stableKey]) || errorCount > 0;

            return (
              <ExperienceCardEditor
                key={stableKey}
                item={item}
                index={idx}
                stableKey={stableKey}
                expanded={isExpanded}
                errorCount={errorCount}
                errors={errors}
                onToggleExpand={() =>
                  setExpandedExpKeys((prev) => ({
                    ...prev,
                    [stableKey]: !isExpanded,
                  }))
                }
                onUpdate={(patch) => updateExp(idx, patch)}
                onRemove={() => removeExp(idx)}
              />
            );
          })}
        </div>
      )}

      <div className="border-t border-zinc-950/[0.08] pt-6 dark:border-white/[0.09]">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-baseline gap-2">
            <h3 className="text-sm font-medium text-zinc-950 dark:text-zinc-50">
              Skill Groups
            </h3>
            <span className="font-mono text-[11px] tabular-nums text-zinc-500 dark:text-zinc-400">
              {String(skills.length).padStart(2, '0')}
            </span>
          </div>
          <button
            ref={addSkillBtnRef}
            type="button"
            onClick={addSkillGroup}
            className={ADMIN_SECONDARY_BTN_CLASS}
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
                className="space-y-3 rounded-lg bg-[#FCFCFB] p-4 ring-1 ring-zinc-950/[0.08] dark:bg-[#09090B] dark:ring-white/[0.09]"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-baseline gap-2">
                    <label htmlFor={`${stableKey}-cat`} className={LABEL_CLASS}>
                      Category Name {REQUIRED_STAR}
                    </label>
                    <span className="font-mono text-[10px] tabular-nums text-zinc-500 dark:text-zinc-400">
                      {group.items.length} items
                    </span>
                  </div>
                  <button
                    id={`${stableKey}-delete`}
                    type="button"
                    onClick={() => removeSkillGroup(idx)}
                    aria-label={`Delete skill group ${idx + 1} (${group.category})`}
                    className={ADMIN_DELETE_BTN_CLASS}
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
                    aria-describedby={
                      errors[`${pre}.category`] ? `${stableKey}-cat-error` : undefined
                    }
                    className={getAdminInputClass(Boolean(errors[`${pre}.category`]))}
                  />
                  <AdminFieldError
                    error={errors[`${pre}.category`]}
                    inputId={`${stableKey}-cat`}
                  />
                </div>
                <div>
                  <label htmlFor={`${stableKey}-items`} className={LABEL_CLASS}>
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
