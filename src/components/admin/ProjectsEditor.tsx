import { useEffect, useRef, useState } from 'react';
import { Plus } from 'lucide-react';
import type { ProjectItem } from '../../data/portfolio';
import {
  ADMIN_PRIMARY_BTN_CLASS,
  ADMIN_SECONDARY_BTN_CLASS,
  AdminSectionHeader,
} from './adminShared';
import { ProjectCardEditor } from './ProjectCardEditor';

interface ProjectsEditorProps {
  projects: ProjectItem[];
  onChange: (nextProjects: ProjectItem[]) => void;
  errors?: Record<string, string>;
}

function countProjectErrors(
  index: number,
  errors: Record<string, string>
): number {
  const prefix = `projects.${index}.`;
  return Object.keys(errors).filter((k) => k.startsWith(prefix)).length;
}

export function ProjectsEditor({
  projects,
  onChange,
  errors = {},
}: ProjectsEditorProps) {
  const [announcement, setAnnouncement] = useState('');
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});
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
    setExpandedIds((prev) => ({ ...prev, [created.id]: true }));
    pendingFocusRef.current = { kind: 'add', id: created.id };
    setAnnouncement(`Added project ${nextNum}.`);
    onChange([...projects, created]);
  };

  const removeProject = (idx: number) => {
    const target = projects[idx];
    const removedTitle = target?.title ?? `#${idx + 1}`;
    if (target) {
      setExpandedIds((prev) => {
        const next = { ...prev };
        delete next[target.id];
        return next;
      });
    }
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

  const allExpanded =
    projects.length > 0 &&
    projects.every(
      (p, idx) => Boolean(expandedIds[p.id]) || countProjectErrors(idx, errors) > 0
    );

  const toggleAll = () => {
    if (allExpanded) {
      setExpandedIds({});
      return;
    }
    const next: Record<string, boolean> = {};
    for (const p of projects) next[p.id] = true;
    setExpandedIds(next);
  };

  return (
    <div className="space-y-6">
      <div role="status" aria-live="polite" className="sr-only">
        {announcement}
      </div>

      <AdminSectionHeader
        overline="02 / Case Studies"
        title="Featured Projects"
        count={projects.length}
        description="Reorder, add, or expand individual project cards and case study details."
        actions={
          <>
            {projects.length > 1 && (
              <button
                type="button"
                onClick={toggleAll}
                className={ADMIN_SECONDARY_BTN_CLASS}
              >
                {allExpanded ? 'Collapse all' : 'Expand all'}
              </button>
            )}
            <button
              ref={addBtnRef}
              type="button"
              onClick={addProject}
              className={ADMIN_PRIMARY_BTN_CLASS}
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Add Project</span>
            </button>
          </>
        }
      />

      {projects.length === 0 ? (
        <div className="rounded-lg bg-[#FCFCFB] p-8 text-center ring-1 ring-zinc-950/[0.08] dark:bg-[#09090B] dark:ring-white/[0.09]">
          <p className="text-sm font-medium text-zinc-950 dark:text-zinc-50">
            No projects added
          </p>
          <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
            Use Add Project above to create your first case study entry.
          </p>
        </div>
      ) : (
        <div className="divide-y divide-zinc-950/[0.08] overflow-hidden rounded-lg border border-zinc-950/[0.08] dark:divide-white/[0.09] dark:border-white/[0.09]">
          {projects.map((project, idx) => {
            const errorCount = countProjectErrors(idx, errors);
            const isExpanded = Boolean(expandedIds[project.id]) || errorCount > 0;
            return (
              <ProjectCardEditor
                key={project.id}
                project={project}
                index={idx}
                totalCount={projects.length}
                expanded={isExpanded}
                errorCount={errorCount}
                errors={errors}
                onToggleExpand={() =>
                  setExpandedIds((prev) => ({
                    ...prev,
                    [project.id]: !isExpanded,
                  }))
                }
                onUpdate={(patch) => updateProject(idx, patch)}
                onMove={(dir) => moveProject(idx, dir)}
                onRemove={() => removeProject(idx)}
              />
            );
          })}
        </div>
      )}
    </div>
  );
}
