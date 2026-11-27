import { useEffect, useRef, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import type { ProcessStep, ServiceItem } from '../../data/portfolio';
import { AdminFieldError, getAdminInputClass } from './adminShared';
import { ListTextarea } from './ListTextarea';

interface ServicesEditorProps {
  services: ServiceItem[];
  process: ProcessStep[];
  onChangeServices: (next: ServiceItem[]) => void;
  onChangeProcess: (next: ProcessStep[]) => void;
  errors?: Record<string, string>;
}

let serviceKeyCounter = 0;

function createServiceKey(): string {
  serviceKeyCounter += 1;
  return `svc-key-${serviceKeyCounter}`;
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
    const label = services[idx]?.title || `Service #${idx + 1}`;
    const nextKeys = serviceKeys.filter((_, i) => i !== idx);
    const targetKey =
      nextKeys.length > 0 ? nextKeys[Math.min(idx, nextKeys.length - 1)] : null;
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

      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-950/[0.08] pb-4">
        <div>
          <h2 className="text-lg font-semibold tracking-tight text-[#09090B]">
            Services &amp; Working Process
          </h2>
          <p className="mt-1 text-xs text-zinc-600">
            Edit your freelance offerings and client workflow steps.
          </p>
        </div>
        <button
          ref={addBtnRef}
          type="button"
          onClick={addService}
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-md bg-[#09090B] px-3.5 py-2 text-xs font-medium text-white transition-colors hover:bg-zinc-800 sm:min-h-[36px]"
        >
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Add Service</span>
        </button>
      </div>

      {services.length === 0 ? (
        <div className="rounded-lg bg-[#FCFCFB] p-6 text-center ring-1 ring-zinc-950/[0.08]">
          <p className="text-sm font-medium text-[#09090B]">No services added</p>
          <p className="mt-1 text-xs text-zinc-600">
            Use Add Service above to add an offering.
          </p>
        </div>
      ) : (
        <div className="space-y-5">
          {services.map((service, idx) => {
            const stableKey = serviceKeys[idx] ?? `svc-fallback-${idx}`;
            const pre = `services.${idx}`;
            return (
              <div
                key={stableKey}
                className="space-y-4 rounded-lg bg-[#FCFCFB] p-4 ring-1 ring-zinc-950/[0.08] sm:p-5"
              >
                <div className="flex items-center justify-between border-b border-zinc-950/[0.08] pb-2.5">
                  <span className="font-mono text-xs font-semibold tabular-nums text-[#09090B]">
                    Service #{idx + 1}
                  </span>
                  <button
                    id={`${stableKey}-delete`}
                    type="button"
                    onClick={() => removeService(idx)}
                    aria-label={`Delete service ${idx + 1} (${service.title})`}
                    className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-md border border-zinc-950/[0.14] bg-white text-zinc-700 transition-colors hover:border-red-700 hover:bg-red-700 hover:text-white sm:min-h-[34px] sm:min-w-[34px]"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
                  <div>
                    <label htmlFor={`${stableKey}-index`} className="block text-xs font-medium text-[#09090B]">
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
                    <label htmlFor={`${stableKey}-title`} className="block text-xs font-medium text-[#09090B]">
                      Service Title <span className="text-red-700">*</span>
                    </label>
                    <input
                      id={`${stableKey}-title`}
                      type="text"
                      required
                      value={service.title}
                      onChange={(e) => updateService(idx, { title: e.target.value })}
                      aria-invalid={Boolean(errors[`${pre}.title`])}
                      aria-describedby={errors[`${pre}.title`] ? `${stableKey}-title-error` : undefined}
                      className={getAdminInputClass(Boolean(errors[`${pre}.title`]))}
                    />
                    <AdminFieldError error={errors[`${pre}.title`]} inputId={`${stableKey}-title`} />
                  </div>
                  <div>
                    <label htmlFor={`${stableKey}-timeline`} className="block text-xs font-medium text-[#09090B]">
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
                  <label htmlFor={`${stableKey}-desc`} className="block text-xs font-medium text-[#09090B]">
                    Description <span className="text-red-700">*</span>
                  </label>
                  <textarea
                    id={`${stableKey}-desc`}
                    rows={2}
                    required
                    value={service.description}
                    onChange={(e) => updateService(idx, { description: e.target.value })}
                    aria-invalid={Boolean(errors[`${pre}.description`])}
                    aria-describedby={errors[`${pre}.description`] ? `${stableKey}-desc-error` : undefined}
                    className={getAdminInputClass(Boolean(errors[`${pre}.description`]))}
                  />
                  <AdminFieldError error={errors[`${pre}.description`]} inputId={`${stableKey}-desc`} />
                </div>

                <div>
                  <label htmlFor={`${stableKey}-deliverables`} className="block text-xs font-medium text-[#09090B]">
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
            );
          })}
        </div>
      )}

      <div className="border-t border-zinc-950/[0.08] pt-6">
        <h3 className="text-sm font-semibold text-[#09090B]">Working Process</h3>
        <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-3">
          {process.map((step, idx) => {
            const pre = `process.${idx}`;
            return (
              <div
                key={`step-${idx}`}
                className="space-y-3 rounded-lg bg-[#FCFCFB] p-4 ring-1 ring-zinc-950/[0.08]"
              >
                <div>
                  <label htmlFor={`step-${idx}-label`} className="block text-xs font-medium text-[#09090B]">
                    Step Label <span className="text-red-700">*</span>
                  </label>
                  <input
                    id={`step-${idx}-label`}
                    type="text"
                    required
                    value={step.step}
                    onChange={(e) => updateStep(idx, { step: e.target.value })}
                    aria-invalid={Boolean(errors[`${pre}.step`])}
                    aria-describedby={errors[`${pre}.step`] ? `step-${idx}-label-error` : undefined}
                    className={getAdminInputClass(Boolean(errors[`${pre}.step`]), 'font-mono text-xs tabular-nums')}
                  />
                  <AdminFieldError error={errors[`${pre}.step`]} inputId={`step-${idx}-label`} />
                </div>
                <div>
                  <label htmlFor={`step-${idx}-title`} className="block text-xs font-medium text-[#09090B]">
                    Title <span className="text-red-700">*</span>
                  </label>
                  <input
                    id={`step-${idx}-title`}
                    type="text"
                    required
                    value={step.title}
                    onChange={(e) => updateStep(idx, { title: e.target.value })}
                    aria-invalid={Boolean(errors[`${pre}.title`])}
                    aria-describedby={errors[`${pre}.title`] ? `step-${idx}-title-error` : undefined}
                    className={getAdminInputClass(Boolean(errors[`${pre}.title`]))}
                  />
                  <AdminFieldError error={errors[`${pre}.title`]} inputId={`step-${idx}-title`} />
                </div>
                <div>
                  <label htmlFor={`step-${idx}-desc`} className="block text-xs font-medium text-[#09090B]">
                    Description <span className="text-red-700">*</span>
                  </label>
                  <textarea
                    id={`step-${idx}-desc`}
                    rows={3}
                    required
                    value={step.description}
                    onChange={(e) => updateStep(idx, { description: e.target.value })}
                    aria-invalid={Boolean(errors[`${pre}.description`])}
                    aria-describedby={errors[`${pre}.description`] ? `step-${idx}-desc-error` : undefined}
                    className={getAdminInputClass(Boolean(errors[`${pre}.description`]))}
                  />
                  <AdminFieldError error={errors[`${pre}.description`]} inputId={`step-${idx}-desc`} />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
