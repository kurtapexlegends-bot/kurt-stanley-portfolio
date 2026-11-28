import { ChevronDown, Trash2 } from 'lucide-react';
import type { ExperienceItem } from '../../data/portfolio';
import {
  ADMIN_DELETE_BTN_CLASS,
  AdminFieldError,
  getAdminInputClass,
} from './adminShared';
import { ListTextarea } from './ListTextarea';

const LABEL_CLASS = 'block text-xs font-medium text-zinc-950 dark:text-zinc-200';
const REQUIRED_STAR = (
  <span className="text-red-700 dark:text-red-400" aria-hidden="true">
    *
  </span>
);

interface ExperienceCardEditorProps {
  item: ExperienceItem;
  index: number;
  stableKey: string;
  expanded: boolean;
  errorCount: number;
  errors: Record<string, string>;
  onToggleExpand: () => void;
  onUpdate: (patch: Partial<ExperienceItem>) => void;
  onRemove: () => void;
}

/**
 * Expandable editor row for a single experience timeline entry.
 */
export function ExperienceCardEditor({
  item,
  index,
  stableKey,
  expanded,
  errorCount,
  errors,
  onToggleExpand,
  onUpdate,
  onRemove,
}: ExperienceCardEditorProps) {
  const pre = `experience.${index}`;
  const panelId = `${stableKey}-panel`;

  return (
    <div className="bg-white dark:bg-[#111113]">
      <div className="flex items-center justify-between gap-3 px-4 py-3 sm:px-5">
        <button
          type="button"
          aria-expanded={expanded}
          aria-controls={panelId}
          onClick={onToggleExpand}
          className="group flex min-h-[44px] min-w-0 flex-1 items-center gap-3 rounded-md py-1 text-left focus-visible:outline-2 focus-visible:outline-offset-2 sm:min-h-0"
        >
          <span className="hidden w-28 shrink-0 truncate font-mono text-[11px] tabular-nums text-zinc-500 dark:text-zinc-400 sm:inline">
            {item.period || 'Period'}
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <span className="truncate text-sm font-medium text-zinc-950 group-hover:underline dark:text-zinc-50">
                {item.role || 'Untitled Role'}
              </span>
              {errorCount > 0 && (
                <span className="shrink-0 rounded bg-red-50 px-1.5 py-0.5 font-mono text-[10px] font-semibold tabular-nums text-red-700 ring-1 ring-red-700/20 dark:bg-red-950/50 dark:text-red-400 dark:ring-red-500/30">
                  {errorCount} err
                </span>
              )}
            </div>
            <p className="mt-0.5 truncate text-xs text-zinc-500 dark:text-zinc-400">
              {item.organization || 'Organization'}
              {item.location ? ` · ${item.location}` : ''}
              <span className="font-mono sm:hidden">
                {item.period ? ` · ${item.period}` : ''}
              </span>
            </p>
          </div>
          <ChevronDown
            aria-hidden="true"
            className={`h-4 w-4 shrink-0 text-zinc-500 transition-transform duration-200 dark:text-zinc-400 ${
              expanded ? 'rotate-180 text-zinc-950 dark:text-zinc-100' : ''
            }`}
          />
        </button>

        <button
          id={`${stableKey}-delete`}
          type="button"
          onClick={onRemove}
          aria-label={`Delete experience entry ${index + 1} (${item.role})`}
          className={ADMIN_DELETE_BTN_CLASS}
        >
          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>

      {expanded && (
        <div
          id={panelId}
          className="space-y-4 border-t border-zinc-950/[0.08] bg-[#FCFCFB]/60 p-4 dark:border-white/[0.08] dark:bg-[#09090B]/55 sm:p-5"
        >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor={`${stableKey}-period`} className={LABEL_CLASS}>
                Period {REQUIRED_STAR}
              </label>
              <input
                id={`${stableKey}-period`}
                type="text"
                required
                value={item.period}
                onChange={(e) => onUpdate({ period: e.target.value })}
                aria-invalid={Boolean(errors[`${pre}.period`])}
                aria-describedby={
                  errors[`${pre}.period`] ? `${stableKey}-period-error` : undefined
                }
                className={getAdminInputClass(
                  Boolean(errors[`${pre}.period`]),
                  'font-mono tabular-nums'
                )}
              />
              <AdminFieldError
                error={errors[`${pre}.period`]}
                inputId={`${stableKey}-period`}
              />
            </div>
            <div>
              <label htmlFor={`${stableKey}-location`} className={LABEL_CLASS}>
                Location
              </label>
              <input
                id={`${stableKey}-location`}
                type="text"
                value={item.location}
                onChange={(e) => onUpdate({ location: e.target.value })}
                className={getAdminInputClass(false)}
              />
            </div>
            <div>
              <label htmlFor={`${stableKey}-role`} className={LABEL_CLASS}>
                Role / Degree {REQUIRED_STAR}
              </label>
              <input
                id={`${stableKey}-role`}
                type="text"
                required
                value={item.role}
                onChange={(e) => onUpdate({ role: e.target.value })}
                aria-invalid={Boolean(errors[`${pre}.role`])}
                aria-describedby={
                  errors[`${pre}.role`] ? `${stableKey}-role-error` : undefined
                }
                className={getAdminInputClass(Boolean(errors[`${pre}.role`]))}
              />
              <AdminFieldError
                error={errors[`${pre}.role`]}
                inputId={`${stableKey}-role`}
              />
            </div>
            <div>
              <label htmlFor={`${stableKey}-org`} className={LABEL_CLASS}>
                Organization {REQUIRED_STAR}
              </label>
              <input
                id={`${stableKey}-org`}
                type="text"
                required
                value={item.organization}
                onChange={(e) => onUpdate({ organization: e.target.value })}
                aria-invalid={Boolean(errors[`${pre}.organization`])}
                aria-describedby={
                  errors[`${pre}.organization`] ? `${stableKey}-org-error` : undefined
                }
                className={getAdminInputClass(Boolean(errors[`${pre}.organization`]))}
              />
              <AdminFieldError
                error={errors[`${pre}.organization`]}
                inputId={`${stableKey}-org`}
              />
            </div>
          </div>

          <div>
            <label htmlFor={`${stableKey}-summary`} className={LABEL_CLASS}>
              Summary
            </label>
            <textarea
              id={`${stableKey}-summary`}
              rows={2}
              value={item.summary}
              onChange={(e) => onUpdate({ summary: e.target.value })}
              className={getAdminInputClass(false)}
            />
          </div>

          <div>
            <label htmlFor={`${stableKey}-achievements`} className={LABEL_CLASS}>
              Achievements (one per line)
            </label>
            <ListTextarea
              id={`${stableKey}-achievements`}
              rows={3}
              separator="newline"
              items={item.achievements}
              onChange={(achievements) => onUpdate({ achievements })}
              className={getAdminInputClass(false)}
            />
          </div>
        </div>
      )}
    </div>
  );
}
