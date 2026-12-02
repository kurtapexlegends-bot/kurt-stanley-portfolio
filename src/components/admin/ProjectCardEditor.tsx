import { ArrowDown, ArrowUp, ChevronDown, Trash2 } from 'lucide-react';
import type { ProjectCategory, ProjectItem } from '../../data/portfolio';
import { safeHref } from '../../utils/url';
import {
  ADMIN_DELETE_BTN_CLASS,
  ADMIN_ICON_BTN_CLASS,
  AdminFieldError,
  getAdminInputClass,
} from './adminShared';
import { ListTextarea } from './ListTextarea';
import { ProjectGalleryEditor } from './ProjectGalleryEditor';

const CATEGORIES: ProjectCategory[] = ['Full-Stack', 'Frontend', 'Developer Tools'];
const LABEL_CLASS = 'block text-xs font-medium text-zinc-950 dark:text-zinc-200';

interface ProjectInputFieldProps {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  required?: boolean;
  type?: 'text' | 'url';
  placeholder?: string;
  hint?: string;
  error?: string;
  extraClass?: string;
}

function ProjectInputField({
  id,
  label,
  value,
  onChange,
  required = false,
  type = 'text',
  placeholder,
  hint,
  error,
  extraClass = '',
}: ProjectInputFieldProps) {
  const hintId = hint ? `${id}-hint` : undefined;
  const describedBy =
    [hintId, error ? `${id}-error` : undefined].filter(Boolean).join(' ') ||
    undefined;
  return (
    <div>
      <label htmlFor={id} className={LABEL_CLASS}>
        {label}
        {required && (
          <span className="text-red-700 dark:text-red-400" aria-hidden="true">
            {' '}
            *
          </span>
        )}
      </label>
      <input
        id={id}
        type={type}
        required={required}
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-invalid={Boolean(error)}
        aria-describedby={describedBy}
        className={getAdminInputClass(Boolean(error), extraClass)}
      />
      {hint && (
        <p id={hintId} className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
          {hint}
        </p>
      )}
      <AdminFieldError error={error} inputId={id} />
    </div>
  );
}

interface ProjectCardEditorProps {
  project: ProjectItem;
  index: number;
  totalCount: number;
  expanded: boolean;
  errorCount: number;
  errors: Record<string, string>;
  onToggleExpand: () => void;
  onUpdate: (patch: Partial<ProjectItem>) => void;
  onMove: (direction: -1 | 1) => void;
  onRemove: () => void;
}

export function ProjectCardEditor({
  project,
  index,
  totalCount,
  expanded,
  errorCount,
  errors,
  onToggleExpand,
  onUpdate,
  onMove,
  onRemove,
}: ProjectCardEditorProps) {
  const base = `proj-${project.id}`;
  const pre = `projects.${index}`;
  const panelId = `${base}-panel`;
  const thumbSrc = safeHref(project.imageUrl, { httpsOrRootOnly: true });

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
          <span className="flex h-7 w-11 shrink-0 items-center justify-center overflow-hidden rounded-[3px] bg-[#FCFCFB] ring-1 ring-zinc-950/[0.08] dark:bg-[#09090B] dark:ring-white/[0.1]">
            {thumbSrc ? (
              <img
                src={thumbSrc}
                alt=""
                loading="lazy"
                className="h-full w-full object-cover object-top"
              />
            ) : (
              <span className="font-mono text-[10px] tabular-nums text-zinc-500 dark:text-zinc-400">
                {String(index + 1).padStart(2, '0')}
              </span>
            )}
          </span>

          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <span className="truncate text-sm font-medium text-zinc-950 group-hover:underline dark:text-zinc-50">
                {project.title || 'Untitled Project'}
              </span>
              {errorCount > 0 && (
                <span className="shrink-0 rounded bg-red-50 px-1.5 py-0.5 font-mono text-[10px] font-semibold tabular-nums text-red-700 ring-1 ring-red-700/20 dark:bg-red-950/50 dark:text-red-400 dark:ring-red-500/30">
                  {errorCount} err
                </span>
              )}
            </div>
            <p className="mt-0.5 truncate font-mono text-[11px] tabular-nums text-zinc-500 dark:text-zinc-400">
              {project.category} · {project.year || 'Year'} · {project.stack.length} tech
            </p>
          </div>

          <ChevronDown
            aria-hidden="true"
            className={`h-4 w-4 shrink-0 text-zinc-500 transition-transform duration-200 dark:text-zinc-400 ${
              expanded ? 'rotate-180 text-zinc-950 dark:text-zinc-100' : ''
            }`}
          />
        </button>

        <div className="flex shrink-0 items-center gap-1">
          <button
            id={`${base}-move-up`}
            type="button"
            onClick={() => onMove(-1)}
            disabled={index === 0}
            aria-label={`Move project ${index + 1} (${project.title}) up`}
            className={ADMIN_ICON_BTN_CLASS}
          >
            <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
          <button
            id={`${base}-move-down`}
            type="button"
            onClick={() => onMove(1)}
            disabled={index === totalCount - 1}
            aria-label={`Move project ${index + 1} (${project.title}) down`}
            className={ADMIN_ICON_BTN_CLASS}
          >
            <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
          <button
            id={`${base}-delete`}
            type="button"
            onClick={onRemove}
            aria-label={`Delete project ${index + 1} (${project.title})`}
            className={ADMIN_DELETE_BTN_CLASS}
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>

      {expanded && (
        <div
          id={panelId}
          className="space-y-5 border-t border-zinc-950/[0.08] bg-[#FCFCFB]/60 p-4 dark:border-white/[0.08] dark:bg-[#09090B]/55 sm:p-5"
        >
          <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-zinc-700 dark:text-zinc-300">
            <input
              id={`${base}-featured`}
              type="checkbox"
              checked={project.featured !== false}
              onChange={(e) => onUpdate({ featured: e.target.checked })}
              className="h-4 w-4 rounded border-zinc-300 accent-zinc-950 dark:border-zinc-700 dark:accent-zinc-100"
            />
            <span>Featured in Hero &amp; Selected Work (uncheck for Compact Archive)</span>
          </label>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <ProjectInputField
              id={`${base}-index`}
              label="Index (optional)"
              value={project.index ?? ''}
              onChange={(val) => onUpdate({ index: val })}
              extraClass="font-mono tabular-nums"
            />
            <ProjectInputField
              id={`${base}-year`}
              label="Year"
              required
              value={project.year}
              onChange={(year) => onUpdate({ year })}
              error={errors[`${pre}.year`]}
              extraClass="font-mono tabular-nums"
            />
            <div>
              <label htmlFor={`${base}-category`} className={LABEL_CLASS}>
                Category
              </label>
              <select
                id={`${base}-category`}
                value={project.category}
                onChange={(e) =>
                  onUpdate({ category: e.target.value as ProjectCategory })
                }
                className={getAdminInputClass(false)}
              >
                {CATEGORIES.map((c) => (
                  <option
                    key={c}
                    value={c}
                    className="bg-white text-zinc-950 dark:bg-[#111113] dark:text-zinc-100"
                  >
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <ProjectInputField
                id={`${base}-title`}
                label="Project Title"
                required
                value={project.title}
                onChange={(title) => onUpdate({ title })}
                error={errors[`${pre}.title`]}
              />
            </div>
            <ProjectInputField
              id={`${base}-timeline`}
              label="Timeline"
              value={project.timeline}
              onChange={(timeline) => onUpdate({ timeline })}
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <ProjectInputField
              id={`${base}-role`}
              label="Your Role"
              required
              value={project.role}
              onChange={(role) => onUpdate({ role })}
              error={errors[`${pre}.role`]}
            />
            <ProjectInputField
              id={`${base}-outcome`}
              label="Key Challenge"
              value={project.outcome}
              onChange={(outcome) => onUpdate({ outcome })}
            />
          </div>

          <div>
            <label htmlFor={`${base}-summary`} className={LABEL_CLASS}>
              Card Summary{' '}
              <span className="text-red-700 dark:text-red-400" aria-hidden="true">
                *
              </span>
            </label>
            <textarea
              id={`${base}-summary`}
              rows={2}
              required
              value={project.summary}
              onChange={(e) => onUpdate({ summary: e.target.value })}
              aria-invalid={Boolean(errors[`${pre}.summary`])}
              aria-describedby={
                errors[`${pre}.summary`] ? `${base}-summary-error` : undefined
              }
              className={getAdminInputClass(Boolean(errors[`${pre}.summary`]))}
            />
            <AdminFieldError
              error={errors[`${pre}.summary`]}
              inputId={`${base}-summary`}
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor={`${base}-problem`} className={LABEL_CLASS}>
                Problem (Case Study)
              </label>
              <textarea
                id={`${base}-problem`}
                rows={3}
                value={project.problem}
                onChange={(e) => onUpdate({ problem: e.target.value })}
                className={getAdminInputClass(false)}
              />
            </div>
            <div>
              <label htmlFor={`${base}-approach`} className={LABEL_CLASS}>
                Engineering Approach (Case Study)
              </label>
              <textarea
                id={`${base}-approach`}
                rows={3}
                value={project.approach}
                onChange={(e) => onUpdate({ approach: e.target.value })}
                className={getAdminInputClass(false)}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor={`${base}-highlights`} className={LABEL_CLASS}>
                Highlights (one per line)
              </label>
              <ListTextarea
                id={`${base}-highlights`}
                rows={3}
                separator="newline"
                items={project.highlights}
                onChange={(highlights) => onUpdate({ highlights })}
                className={getAdminInputClass(false)}
              />
            </div>
            <div>
              <label htmlFor={`${base}-stack`} className={LABEL_CLASS}>
                Tech Stack (comma-separated)
              </label>
              <ListTextarea
                id={`${base}-stack`}
                rows={3}
                separator="comma"
                items={project.stack}
                onChange={(stack) => onUpdate({ stack })}
                className={getAdminInputClass(false, 'font-mono sm:text-xs')}
              />
            </div>
          </div>

          <ProjectInputField
            id={`${base}-image`}
            label="Screenshot Path or Image URL (optional)"
            placeholder="/projects/my-app.webp or https://..."
            value={project.imageUrl ?? ''}
            onChange={(imageUrl) => onUpdate({ imageUrl })}
            hint="Overrides the fallback wireframe when provided."
            error={errors[`${pre}.imageUrl`]}
            extraClass="font-mono sm:text-xs"
          />

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <ProjectInputField
              id={`${base}-mobile-image`}
              label="Mobile Screenshot Path or URL (optional)"
              placeholder="/projects/my-app-mobile.webp or https://..."
              value={project.mobileImageUrl ?? ''}
              onChange={(mobileImageUrl) =>
                onUpdate({ mobileImageUrl: mobileImageUrl || undefined })
              }
              hint="Shown in the docked mobile frame and mobile toggle."
              error={errors[`${pre}.mobileImageUrl`]}
              extraClass="font-mono sm:text-xs"
            />
            <ProjectInputField
              id={`${base}-walkthrough`}
              label="Walkthrough Video Path or URL (optional)"
              placeholder="/projects/my-app-walkthrough.mp4 or https://..."
              value={project.walkthroughUrl ?? ''}
              onChange={(walkthroughUrl) =>
                onUpdate({ walkthroughUrl: walkthroughUrl || undefined })
              }
              hint="Silent MP4 walkthrough clip displayed in the drawer."
              error={errors[`${pre}.walkthroughUrl`]}
              extraClass="font-mono sm:text-xs"
            />
          </div>

          <ProjectGalleryEditor
            projectId={project.id}
            projectIndex={index}
            gallery={project.gallery}
            errors={errors}
            onChange={(gallery) => onUpdate({ gallery })}
          />

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <ProjectInputField
              id={`${base}-live`}
              label="Live Demo URL (optional)"
              placeholder="https://example.com"
              value={project.liveUrl ?? ''}
              onChange={(liveUrl) => onUpdate({ liveUrl })}
              error={errors[`${pre}.liveUrl`]}
              extraClass="font-mono sm:text-xs"
            />
            <ProjectInputField
              id={`${base}-repo`}
              label="GitHub Repo URL (optional)"
              type="url"
              placeholder="https://github.com/..."
              value={project.repoUrl ?? ''}
              onChange={(repoUrl) => onUpdate({ repoUrl })}
              error={errors[`${pre}.repoUrl`]}
              extraClass="font-mono sm:text-xs"
            />
          </div>
        </div>
      )}
    </div>
  );
}
