import { useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react';
import type { ProjectCategory, ProjectItem } from '../../data/portfolio';
import { AdminFieldError, getAdminInputClass } from './adminShared';
import { ListTextarea } from './ListTextarea';

interface ProjectsEditorProps {
  projects: ProjectItem[];
  onChange: (nextProjects: ProjectItem[]) => void;
  errors?: Record<string, string>;
}

const CATEGORIES: ProjectCategory[] = ['Full-Stack', 'Frontend', 'Developer Tools'];
const ICON_BTN_CLASS =
  'inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-md border border-zinc-950/[0.14] bg-white text-zinc-700 transition-colors hover:border-[#09090B] hover:text-[#09090B] disabled:cursor-not-allowed disabled:opacity-40 sm:min-h-[34px] sm:min-w-[34px]';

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
  return (
    <div>
      <label htmlFor={id} className="block text-xs font-medium text-[#09090B]">
        {label}
        {required && <span className="text-red-700"> *</span>}
      </label>
      <input
        id={id}
        type={type}
        required={required}
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${id}-error` : hintId}
        className={getAdminInputClass(Boolean(error), extraClass)}
      />
      {hint && (
        <p id={hintId} className="mt-1 text-xs text-zinc-600">
          {hint}
        </p>
      )}
      <AdminFieldError error={error} inputId={id} />
    </div>
  );
}

export function ProjectsEditor({
  projects,
  onChange,
  errors = {},
}: ProjectsEditorProps) {
  const [announcement, setAnnouncement] = useState('');
  const addBtnRef = useRef<HTMLButtonElement>(null);
  const pendingFocusRef = useRef<
    | { kind: 'add'; id: string }
    | { kind: 'remove'; index: number }
    | { kind: 'move'; id: string; direction: -1 | 1; target: number }
    | null
  >(null);

  useEffect(() => {
    const pending = pendingFocusRef.current;
    if (!pending) return;
    pendingFocusRef.current = null;

    if (pending.kind === 'add') {
      document.getElementById(`proj-${pending.id}-title`)?.focus();
      return;
    }
    if (pending.kind === 'move') {
      const atTopBoundary = pending.direction === -1 && pending.target === 0;
      const atBottomBoundary =
        pending.direction === 1 && pending.target === projects.length - 1;
      const nextControlId = atTopBoundary
        ? `proj-${pending.id}-move-down`
        : atBottomBoundary
          ? `proj-${pending.id}-move-up`
          : pending.direction === -1
            ? `proj-${pending.id}-move-up`
            : `proj-${pending.id}-move-down`;
      const targetBtn =
        document.getElementById(nextControlId) ??
        document.getElementById(`proj-${pending.id}-delete`) ??
        addBtnRef.current;
      targetBtn?.focus();
      return;
    }
    if (projects.length === 0) {
      addBtnRef.current?.focus();
      return;
    }
    const targetProject = projects[Math.min(pending.index, projects.length - 1)];
    const deleteBtn = targetProject
      ? document.getElementById(`proj-${targetProject.id}-delete`)
      : null;
    (deleteBtn ?? addBtnRef.current)?.focus();
  }, [projects]);

  const updateProject = (idx: number, patch: Partial<ProjectItem>) => {
    onChange(projects.map((p, i) => (i === idx ? { ...p, ...patch } : p)));
  };

  const addProject = () => {
    const nextNum = String(projects.length + 1).padStart(2, '0');
    const created: ProjectItem = {
      id: `project-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      index: nextNum,
      year: String(new Date().getFullYear()),
      category: 'Full-Stack',
      title: 'New Project — Short Subtitle',
      summary: 'One-sentence overview of what this project does and who it helps.',
      role: 'Full-Stack Developer',
      timeline: '4 weeks',
      imageUrl: '',
      stack: ['React', 'TypeScript'],
      outcome: 'Key measurable result or milestone achieved',
      problem: 'Describe the problem you solved.',
      approach: 'Describe how you designed and built the solution.',
      highlights: ['Key engineering highlight 1', 'Key engineering highlight 2'],
      liveUrl: '',
      repoUrl: '',
    };
    pendingFocusRef.current = { kind: 'add', id: created.id };
    setAnnouncement(`Added project ${nextNum}.`);
    onChange([...projects, created]);
  };

  const removeProject = (idx: number) => {
    const removedTitle = projects[idx]?.title ?? `#${idx + 1}`;
    pendingFocusRef.current = { kind: 'remove', index: idx };
    setAnnouncement(`Removed project ${removedTitle}.`);
    onChange(projects.filter((_, i) => i !== idx));
  };

  const moveProject = (idx: number, direction: -1 | 1) => {
    const target = idx + direction;
    if (target < 0 || target >= projects.length) return;
    const copy = [...projects];
    const [moved] = copy.splice(idx, 1);
    copy.splice(target, 0, moved);
    pendingFocusRef.current = { kind: 'move', id: moved.id, direction, target };
    setAnnouncement(
      `Moved ${moved.title} ${direction === -1 ? 'up' : 'down'} to position ${target + 1}.`
    );
    onChange(copy);
  };

  return (
    <div className="space-y-6">
      <div role="status" aria-live="polite" className="sr-only">
        {announcement}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-950/[0.08] pb-4">
        <div>
          <h2 className="text-lg font-semibold tracking-tight text-[#09090B]">
            Featured Projects{' '}
            <span className="font-mono text-xs font-normal tabular-nums text-zinc-600">
              ({projects.length})
            </span>
          </h2>
          <p className="mt-1 text-xs text-zinc-600">
            Add, reorder, or edit your project cards and full case study drawers.
          </p>
        </div>
        <button
          ref={addBtnRef}
          type="button"
          onClick={addProject}
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-md bg-[#09090B] px-3.5 py-2 text-xs font-medium text-white transition-colors hover:bg-zinc-800 sm:min-h-[36px]"
        >
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Add Project</span>
        </button>
      </div>

      {projects.length === 0 ? (
        <div className="rounded-lg bg-[#FCFCFB] p-6 text-center ring-1 ring-zinc-950/[0.08]">
          <p className="text-sm font-medium text-[#09090B]">No projects added</p>
          <p className="mt-1 text-xs text-zinc-600">
            Use Add Project above to create your first case study card.
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {projects.map((project, idx) => {
            const base = `proj-${project.id}`;
            const pre = `projects.${idx}`;
            return (
              <div
                key={project.id}
                className="space-y-4 rounded-lg bg-[#FCFCFB] p-4 ring-1 ring-zinc-950/[0.08] sm:p-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-950/[0.08] pb-3">
                  <span className="font-mono text-xs font-semibold tabular-nums text-[#09090B]">
                    #{idx + 1} — {project.title || 'Untitled Project'}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      id={`${base}-move-up`}
                      type="button"
                      onClick={() => moveProject(idx, -1)}
                      disabled={idx === 0}
                      aria-label={`Move project ${idx + 1} (${project.title}) up`}
                      className={ICON_BTN_CLASS}
                    >
                      <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                    <button
                      id={`${base}-move-down`}
                      type="button"
                      onClick={() => moveProject(idx, 1)}
                      disabled={idx === projects.length - 1}
                      aria-label={`Move project ${idx + 1} (${project.title}) down`}
                      className={ICON_BTN_CLASS}
                    >
                      <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                    <button
                      id={`${base}-delete`}
                      type="button"
                      onClick={() => removeProject(idx)}
                      aria-label={`Delete project ${idx + 1} (${project.title})`}
                      className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-md border border-zinc-950/[0.14] bg-white text-zinc-700 transition-colors hover:border-red-700 hover:bg-red-700 hover:text-white sm:min-h-[34px] sm:min-w-[34px]"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <ProjectInputField
                    id={`${base}-index`}
                    label="Index (optional)"
                    value={project.index ?? ''}
                    onChange={(index) => updateProject(idx, { index })}
                    extraClass="font-mono tabular-nums"
                  />
                  <ProjectInputField
                    id={`${base}-year`}
                    label="Year"
                    required
                    value={project.year}
                    onChange={(year) => updateProject(idx, { year })}
                    error={errors[`${pre}.year`]}
                    extraClass="font-mono tabular-nums"
                  />
                  <div>
                    <label htmlFor={`${base}-category`} className="block text-xs font-medium text-[#09090B]">
                      Category
                    </label>
                    <select
                      id={`${base}-category`}
                      value={project.category}
                      onChange={(e) =>
                        updateProject(idx, { category: e.target.value as ProjectCategory })
                      }
                      className={getAdminInputClass(false)}
                    >
                      {CATEGORIES.map((c) => (
                        <option key={c} value={c}>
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
                      onChange={(title) => updateProject(idx, { title })}
                      error={errors[`${pre}.title`]}
                    />
                  </div>
                  <ProjectInputField
                    id={`${base}-timeline`}
                    label="Timeline"
                    value={project.timeline}
                    onChange={(timeline) => updateProject(idx, { timeline })}
                  />
                </div>

                <ProjectInputField
                  id={`${base}-image`}
                  label="Screenshot Path or Image URL (optional)"
                  placeholder="/projects/my-app.png or https://..."
                  value={project.imageUrl ?? ''}
                  onChange={(imageUrl) => updateProject(idx, { imageUrl })}
                  hint="Overrides the fallback wireframe when provided."
                  error={errors[`${pre}.imageUrl`]}
                  extraClass="font-mono sm:text-xs"
                />

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <ProjectInputField
                    id={`${base}-role`}
                    label="Your Role"
                    required
                    value={project.role}
                    onChange={(role) => updateProject(idx, { role })}
                    error={errors[`${pre}.role`]}
                  />
                  <ProjectInputField
                    id={`${base}-outcome`}
                    label="Outcome Metric"
                    value={project.outcome}
                    onChange={(outcome) => updateProject(idx, { outcome })}
                  />
                </div>

                <div>
                  <label htmlFor={`${base}-summary`} className="block text-xs font-medium text-[#09090B]">
                    Card Summary <span className="text-red-700">*</span>
                  </label>
                  <textarea
                    id={`${base}-summary`}
                    rows={2}
                    required
                    value={project.summary}
                    onChange={(e) => updateProject(idx, { summary: e.target.value })}
                    aria-invalid={Boolean(errors[`${pre}.summary`])}
                    aria-describedby={errors[`${pre}.summary`] ? `${base}-summary-error` : undefined}
                    className={getAdminInputClass(Boolean(errors[`${pre}.summary`]))}
                  />
                  <AdminFieldError error={errors[`${pre}.summary`]} inputId={`${base}-summary`} />
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor={`${base}-problem`} className="block text-xs font-medium text-[#09090B]">
                      Problem (Case Study)
                    </label>
                    <textarea
                      id={`${base}-problem`}
                      rows={3}
                      value={project.problem}
                      onChange={(e) => updateProject(idx, { problem: e.target.value })}
                      className={getAdminInputClass(false)}
                    />
                  </div>
                  <div>
                    <label htmlFor={`${base}-approach`} className="block text-xs font-medium text-[#09090B]">
                      Engineering Approach (Case Study)
                    </label>
                    <textarea
                      id={`${base}-approach`}
                      rows={3}
                      value={project.approach}
                      onChange={(e) => updateProject(idx, { approach: e.target.value })}
                      className={getAdminInputClass(false)}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor={`${base}-highlights`} className="block text-xs font-medium text-[#09090B]">
                      Highlights (one per line)
                    </label>
                    <ListTextarea
                      id={`${base}-highlights`}
                      rows={3}
                      separator="newline"
                      items={project.highlights}
                      onChange={(highlights) => updateProject(idx, { highlights })}
                      className={getAdminInputClass(false)}
                    />
                  </div>
                  <div>
                    <label htmlFor={`${base}-stack`} className="block text-xs font-medium text-[#09090B]">
                      Tech Stack (comma-separated)
                    </label>
                    <ListTextarea
                      id={`${base}-stack`}
                      rows={3}
                      separator="comma"
                      items={project.stack}
                      onChange={(stack) => updateProject(idx, { stack })}
                      className={getAdminInputClass(false, 'font-mono sm:text-xs')}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <ProjectInputField
                    id={`${base}-live`}
                    label="Live Demo URL (leave blank if private)"
                    placeholder="https://example.com"
                    value={project.liveUrl ?? ''}
                    onChange={(liveUrl) => updateProject(idx, { liveUrl })}
                    error={errors[`${pre}.liveUrl`]}
                    extraClass="font-mono sm:text-xs"
                  />
                  <ProjectInputField
                    id={`${base}-repo`}
                    label="GitHub Repo URL (leave blank if private/NDA)"
                    type="url"
                    placeholder="https://github.com/..."
                    value={project.repoUrl ?? ''}
                    onChange={(repoUrl) => updateProject(idx, { repoUrl })}
                    error={errors[`${pre}.repoUrl`]}
                    extraClass="font-mono sm:text-xs"
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
