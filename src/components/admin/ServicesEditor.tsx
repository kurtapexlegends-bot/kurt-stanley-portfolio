import { useEffect, useRef, useState } from 'react';
import { ChevronDown, Plus, Trash2 } from 'lucide-react';
import type { ProcessStep, ServiceItem } from '../../data/portfolio';
import {
  ADMIN_DELETE_BTN_CLASS,
  ADMIN_PRIMARY_BTN_CLASS,
  AdminFieldError,
  AdminSectionHeader,
  getAdminInputClass,
} from './adminShared';
import { ListTextarea } from './ListTextarea';

interface ServicesEditorProps {
  services: ServiceItem[];
  process: ProcessStep[];
  onChangeServices: (next: ServiceItem[]) => void;
  onChangeProcess: (next: ProcessStep[]) => void;
  errors?: Record<string, string>;
}

const LABEL_CLASS = 'block text-xs font-medium text-zinc-950 dark:text-zinc-200';
const REQUIRED_STAR = (
  <span className="text-red-700 dark:text-red-400" aria-hidden="true">
    *
  </span>
);

let serviceKeyCounter = 0;

function createServiceKey(): string {
  serviceKeyCounter += 1;
  return `svc-key-${serviceKeyCounter}`;
}

function countPrefixedErrors(
  prefix: string,
  errors: Record<string, string>
): number {
  return Object.keys(errors).filter((k) => k.startsWith(prefix)).length;
}

export function ServicesEditor({
  services,
  process,
  onChangeServices,
  onChangeProcess,
  errors = {},
}: ServicesEditorProps) {
  const [announcement, setAnnouncement] = useState('');
  const [serviceKeys, setServiceKeys] = useState<string[]>(() =>
    services.map(() => createServiceKey())
  );
  const [expandedKeys, setExpandedKeys] = useState<Record<string, boolean>>({});
  const addBtnRef = useRef<HTMLButtonElement>(null);
  const pendingFocusRef = useRef<
    { kind: 'add'; key: string } | { kind: 'remove'; targetKey: string | null } | null
  >(null);

  useEffect(() => {
    setServiceKeys((prev) => {
      if (prev.length === services.length) return prev;
      if (prev.length > services.length) return prev.slice(0, services.length);
      const next = [...prev];
      while (next.length < services.length) {
        next.push(createServiceKey());
      }
      return next;
    });
  }, [services.length]);

  useEffect(() => {
    const pending = pendingFocusRef.current;
    if (!pending) return;
    pendingFocusRef.current = null;

    if (pending.kind === 'add') {
      document.getElementById(`${pending.key}-title`)?.focus();
      return;
    }
    if (services.length === 0) {
      addBtnRef.current?.focus();
      return;
    }
    const deleteBtn = pending.targetKey
      ? document.getElementById(`${pending.targetKey}-delete`)
      : null;
    (deleteBtn ?? addBtnRef.current)?.focus();
  }, [services]);

  const updateService = (idx: number, patch: Partial<ServiceItem>) => {
    onChangeServices(services.map((s, i) => (i === idx ? { ...s, ...patch } : s)));
  };

  const addService = () => {
    const newKey = createServiceKey();
    pendingFocusRef.current = { kind: 'add', key: newKey };
    setServiceKeys((prev) => [...prev, newKey]);
    setExpandedKeys((prev) => ({ ...prev, [newKey]: true }));
    setAnnouncement(`Added service #${services.length + 1}.`);
    onChangeServices([
      ...services,
      {
        index: String(services.length + 1).padStart(2, '0'),
        title: 'New Service Offering',
        description: 'Clear summary of what clients receive.',
        deliverables: ['Deliverable 1', 'Deliverable 2'],
        timeline: '2 – 4 weeks',
      },
    ]);
  };

  const removeService = (idx: number) => {
    const removedKey = serviceKeys[idx];
    const label = services[idx]?.title || `Service #${idx + 1}`;
    const nextKeys = serviceKeys.filter((_, i) => i !== idx);
    const targetKey =
      nextKeys.length > 0 ? nextKeys[Math.min(idx, nextKeys.length - 1)] : null;
    if (removedKey) {
      setExpandedKeys((prev) => {
        const next = { ...prev };
        delete next[removedKey];
        return next;
      });
    }
    pendingFocusRef.current = { kind: 'remove', targetKey };
    setServiceKeys(nextKeys);
    setAnnouncement(`Removed ${label}.`);
    onChangeServices(services.filter((_, i) => i !== idx));
  };

  const updateStep = (idx: number, patch: Partial<ProcessStep>) => {
    onChangeProcess(process.map((st, i) => (i === idx ? { ...st, ...patch } : st)));
  };

  return (
    <div className="space-y-8">
      <div role="status" aria-live="polite" className="sr-only">
        {announcement}
      </div>

      <AdminSectionHeader
        overline="03 / Capabilities"
        title="Services & Process"
        count={services.length}
        description="Edit expandable service offerings and the workflow process steps."
        actions={
          <button
            ref={addBtnRef}
            type="button"
            onClick={addService}
            className={ADMIN_PRIMARY_BTN_CLASS}
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Add Service</span>
          </button>
        }
      />

      {services.length === 0 ? (
        <div className="rounded-lg bg-[#FCFCFB] p-8 text-center ring-1 ring-zinc-950/[0.08] dark:bg-[#09090B] dark:ring-white/[0.09]">
          <p className="text-sm font-medium text-zinc-950 dark:text-zinc-50">
            No services added
          </p>
          <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
            Use Add Service above to add an offering.
          </p>
        </div>
      ) : (
        <div className="divide-y divide-zinc-950/[0.08] overflow-hidden rounded-lg border border-zinc-950/[0.08] dark:divide-white/[0.09] dark:border-white/[0.09]">
          {services.map((service, idx) => {
            const stableKey = serviceKeys[idx] ?? `svc-fallback-${idx}`;
            const pre = `services.${idx}`;
            const errorCount = countPrefixedErrors(`${pre}.`, errors);
            const isExpanded = Boolean(expandedKeys[stableKey]) || errorCount > 0;
            const panelId = `${stableKey}-panel`;

            return (
              <div key={stableKey} className="bg-white dark:bg-[#111113]">
                <div className="flex items-center justify-between gap-3 px-4 py-3 sm:px-5">
                  <button
                    type="button"
                    aria-expanded={isExpanded}
                    aria-controls={panelId}
                    onClick={() =>
                      setExpandedKeys((prev) => ({
                        ...prev,
                        [stableKey]: !isExpanded,
                      }))
                    }
                    className="group flex min-h-[44px] min-w-0 flex-1 items-center gap-3 rounded-md py-1 text-left focus-visible:outline-2 focus-visible:outline-offset-2 sm:min-h-0"
                  >
                    <span className="font-mono text-xs tabular-nums text-zinc-500 dark:text-zinc-400">
                      {service.index || String(idx + 1).padStart(2, '0')}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="truncate text-sm font-medium text-zinc-950 group-hover:underline dark:text-zinc-50">
                          {service.title || 'Untitled Service'}
                        </span>
                        {errorCount > 0 && (
                          <span className="shrink-0 rounded bg-red-50 px-1.5 py-0.5 font-mono text-[10px] font-semibold tabular-nums text-red-700 ring-1 ring-red-700/20 dark:bg-red-950/50 dark:text-red-400 dark:ring-red-500/30">
                            {errorCount} err
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 truncate font-mono text-[11px] tabular-nums text-zinc-500 dark:text-zinc-400">
                        {service.timeline || 'Flexible timeline'} · {service.deliverables.length} deliverables
                      </p>
                    </div>
                    <ChevronDown
                      aria-hidden="true"
                      className={`h-4 w-4 shrink-0 text-zinc-500 transition-transform duration-200 dark:text-zinc-400 ${
                        isExpanded ? 'rotate-180 text-zinc-950 dark:text-zinc-100' : ''
                      }`}
                    />
                  </button>

                  <button
                    id={`${stableKey}-delete`}
                    type="button"
                    onClick={() => removeService(idx)}
                    aria-label={`Delete service ${idx + 1} (${service.title})`}
                    className={ADMIN_DELETE_BTN_CLASS}
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>

                {isExpanded && (
                  <div
                    id={panelId}
                    className="space-y-4 border-t border-zinc-950/[0.08] bg-[#FCFCFB]/60 p-4 dark:border-white/[0.08] dark:bg-[#09090B]/55 sm:p-5"
                  >
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
                      <div>
                        <label htmlFor={`${stableKey}-index`} className={LABEL_CLASS}>
                          Index
                        </label>
                        <input
                          id={`${stableKey}-index`}
                          type="text"
                          value={service.index}
                          onChange={(e) => updateService(idx, { index: e.target.value })}
                          className={getAdminInputClass(false, 'font-mono tabular-nums')}
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label htmlFor={`${stableKey}-title`} className={LABEL_CLASS}>
                          Service Title {REQUIRED_STAR}
                        </label>
                        <input
                          id={`${stableKey}-title`}
                          type="text"
                          required
                          value={service.title}
                          onChange={(e) => updateService(idx, { title: e.target.value })}
                          aria-invalid={Boolean(errors[`${pre}.title`])}
                          aria-describedby={
                            errors[`${pre}.title`] ? `${stableKey}-title-error` : undefined
                          }
                          className={getAdminInputClass(Boolean(errors[`${pre}.title`]))}
                        />
                        <AdminFieldError
                          error={errors[`${pre}.title`]}
                          inputId={`${stableKey}-title`}
                        />
                      </div>
                      <div>
                        <label htmlFor={`${stableKey}-timeline`} className={LABEL_CLASS}>
                          Timeline
                        </label>
                        <input
                          id={`${stableKey}-timeline`}
                          type="text"
                          value={service.timeline}
                          onChange={(e) => updateService(idx, { timeline: e.target.value })}
                          className={getAdminInputClass(false)}
                        />
                      </div>
                    </div>

                    <div>
                      <label htmlFor={`${stableKey}-desc`} className={LABEL_CLASS}>
                        Description {REQUIRED_STAR}
                      </label>
                      <textarea
                        id={`${stableKey}-desc`}
                        rows={2}
                        required
                        value={service.description}
                        onChange={(e) => updateService(idx, { description: e.target.value })}
                        aria-invalid={Boolean(errors[`${pre}.description`])}
                        aria-describedby={
                          errors[`${pre}.description`]
                            ? `${stableKey}-desc-error`
                            : undefined
                        }
                        className={getAdminInputClass(
                          Boolean(errors[`${pre}.description`])
                        )}
                      />
                      <AdminFieldError
                        error={errors[`${pre}.description`]}
                        inputId={`${stableKey}-desc`}
                      />
                    </div>

                    <div>
                      <label htmlFor={`${stableKey}-deliverables`} className={LABEL_CLASS}>
                        Deliverables (one per line)
                      </label>
                      <ListTextarea
                        id={`${stableKey}-deliverables`}
                        rows={3}
                        separator="newline"
                        items={service.deliverables}
                        onChange={(deliverables) => updateService(idx, { deliverables })}
                        className={getAdminInputClass(false)}
                      />
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      <div className="border-t border-zinc-950/[0.08] pt-6 dark:border-white/[0.09]">
        <div className="flex items-baseline justify-between">
          <h3 className="text-sm font-medium text-zinc-950 dark:text-zinc-50">
            Working Process
          </h3>
          <span className="font-mono text-[11px] tabular-nums text-zinc-500 dark:text-zinc-400">
            {String(process.length).padStart(2, '0')} steps
          </span>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-3">
          {process.map((step, idx) => {
            const pre = `process.${idx}`;
            return (
              <div
                key={`step-${idx}`}
                className="space-y-3 rounded-lg bg-[#FCFCFB] p-4 ring-1 ring-zinc-950/[0.08] dark:bg-[#09090B] dark:ring-white/[0.09]"
              >
                <div>
                  <label htmlFor={`step-${idx}-label`} className={LABEL_CLASS}>
                    Step Label {REQUIRED_STAR}
                  </label>
                  <input
                    id={`step-${idx}-label`}
                    type="text"
                    required
                    value={step.step}
                    onChange={(e) => updateStep(idx, { step: e.target.value })}
                    aria-invalid={Boolean(errors[`${pre}.step`])}
                    aria-describedby={
                      errors[`${pre}.step`] ? `step-${idx}-label-error` : undefined
                    }
                    className={getAdminInputClass(
                      Boolean(errors[`${pre}.step`]),
                      'font-mono text-xs tabular-nums'
                    )}
                  />
                  <AdminFieldError
                    error={errors[`${pre}.step`]}
                    inputId={`step-${idx}-label`}
                  />
                </div>
                <div>
                  <label htmlFor={`step-${idx}-title`} className={LABEL_CLASS}>
                    Title {REQUIRED_STAR}
                  </label>
                  <input
                    id={`step-${idx}-title`}
                    type="text"
                    required
                    value={step.title}
                    onChange={(e) => updateStep(idx, { title: e.target.value })}
                    aria-invalid={Boolean(errors[`${pre}.title`])}
                    aria-describedby={
                      errors[`${pre}.title`] ? `step-${idx}-title-error` : undefined
                    }
                    className={getAdminInputClass(Boolean(errors[`${pre}.title`]))}
                  />
                  <AdminFieldError
                    error={errors[`${pre}.title`]}
                    inputId={`step-${idx}-title`}
                  />
                </div>
                <div>
                  <label htmlFor={`step-${idx}-desc`} className={LABEL_CLASS}>
                    Description {REQUIRED_STAR}
                  </label>
                  <textarea
                    id={`step-${idx}-desc`}
                    rows={3}
                    required
                    value={step.description}
                    onChange={(e) => updateStep(idx, { description: e.target.value })}
                    aria-invalid={Boolean(errors[`${pre}.description`])}
                    aria-describedby={
                      errors[`${pre}.description`] ? `step-${idx}-desc-error` : undefined
                    }
                    className={getAdminInputClass(
                      Boolean(errors[`${pre}.description`])
                    )}
                  />
                  <AdminFieldError
                    error={errors[`${pre}.description`]}
                    inputId={`step-${idx}-desc`}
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
