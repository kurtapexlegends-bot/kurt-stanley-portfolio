import { useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react';
import {
  MAX_PROJECT_GALLERY_ITEMS,
  type ProjectMediaItem,
} from '../../data/portfolio';
import { safeHref } from '../../utils/url';
import {
  ADMIN_DELETE_BTN_CLASS,
  ADMIN_ICON_BTN_CLASS,
  ADMIN_SECONDARY_BTN_CLASS,
  AdminFieldError,
  getAdminInputClass,
} from './adminShared';

const LABEL_CLASS = 'block text-xs font-medium text-zinc-950 dark:text-zinc-200';

interface GalleryFieldProps {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  required?: boolean;
  placeholder?: string;
  error?: string;
  extraClass?: string;
}

function GalleryField({
  id,
  label,
  value,
  onChange,
  required = false,
  placeholder,
  error,
  extraClass = '',
}: GalleryFieldProps) {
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
        type="text"
        required={required}
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${id}-error` : undefined}
        className={getAdminInputClass(Boolean(error), extraClass)}
      />
      <AdminFieldError error={error} inputId={id} />
    </div>
  );
}

interface ProjectGalleryEditorProps {
  projectId: string;
  projectIndex: number;
  gallery: ProjectMediaItem[] | undefined;
  errors: Record<string, string>;
  onChange: (next: ProjectMediaItem[] | undefined) => void;
}

export function ProjectGalleryEditor({
  projectId,
  projectIndex,
  gallery,
  errors,
  onChange,
}: ProjectGalleryEditorProps) {
  const items = gallery ?? [];
  const base = `proj-${projectId}-gallery`;
  const pre = `projects.${projectIndex}.gallery`;
  const [announcement, setAnnouncement] = useState('');
  const pendingFocusIndexRef = useRef<number | null>(null);

  useEffect(() => {
    const focusIdx = pendingFocusIndexRef.current;
    if (focusIdx === null) return;
    pendingFocusIndexRef.current = null;
    document.getElementById(`${base}-${focusIdx}-label`)?.focus();
  }, [base, items.length]);

  const updateItem = (gIdx: number, patch: Partial<ProjectMediaItem>) => {
    const next = items.map((item, i) =>
      i === gIdx ? { ...item, ...patch } : item
    );
    onChange(next);
  };

  const addItem = () => {
    if (items.length >= MAX_PROJECT_GALLERY_ITEMS) return;
    pendingFocusIndexRef.current = items.length;
    setAnnouncement(`Added gallery screen ${items.length + 1}.`);
    onChange([...items, { label: '', src: '' }]);
  };

  const removeItem = (gIdx: number) => {
    const next = items.filter((_, i) => i !== gIdx);
    setAnnouncement(`Removed gallery screen ${gIdx + 1}.`);
    onChange(next.length > 0 ? next : undefined);
  };

  const moveItem = (gIdx: number, direction: -1 | 1) => {
    const target = gIdx + direction;
    if (target < 0 || target >= items.length) return;
    const next = [...items];
    const [moved] = next.splice(gIdx, 1);
    next.splice(target, 0, moved);
    setAnnouncement(
      `Moved gallery screen ${gIdx + 1} ${direction === -1 ? 'up' : 'down'}.`
    );
    onChange(next);
  };

  const galleryError = errors[pre];

  return (
    <div className="space-y-3 rounded-md border border-zinc-950/[0.08] bg-white p-3.5 dark:border-white/[0.09] dark:bg-[#111113] sm:p-4">
      <div role="status" aria-live="polite" className="sr-only">
        {announcement}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="flex items-baseline gap-2">
            <span className="text-xs font-medium text-zinc-950 dark:text-zinc-200">
              Media Gallery (optional)
            </span>
            <span className="font-mono text-[11px] tabular-nums text-zinc-500 dark:text-zinc-400">
              {String(items.length).padStart(2, '0')} / {MAX_PROJECT_GALLERY_ITEMS}
            </span>
          </div>
          <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
            Ordered screenshots or screens shown in the project drawer gallery.
          </p>
        </div>

        <button
          type="button"
          onClick={addItem}
          disabled={items.length >= MAX_PROJECT_GALLERY_ITEMS}
          className={ADMIN_SECONDARY_BTN_CLASS}
        >
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Add Screen</span>
        </button>
      </div>

      <AdminFieldError error={galleryError} inputId={base} />

      {items.length === 0 ? (
        <p className="rounded-md border border-dashed border-zinc-950/[0.12] bg-[#FCFCFB] px-3 py-2.5 text-xs text-zinc-500 dark:border-white/[0.12] dark:bg-[#09090B] dark:text-zinc-400">
          No gallery screens configured. Single screenshot or fallback wireframe will be used.
        </p>
      ) : (
        <div className="divide-y divide-zinc-950/[0.08] overflow-hidden rounded-md border border-zinc-950/[0.08] dark:divide-white/[0.08] dark:border-white/[0.09]">
          {items.map((item, gIdx) => {
            const itemBase = `${base}-${gIdx}`;
            const itemPre = `${pre}.${gIdx}`;
            const thumbSrc = safeHref(item.src, { httpsOrRootOnly: true });

            return (
              <div
                key={gIdx}
                className="space-y-3 bg-[#FCFCFB]/60 p-3 dark:bg-[#09090B]/55 sm:p-3.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span className="flex h-6 w-9 shrink-0 items-center justify-center overflow-hidden rounded-[3px] bg-white ring-1 ring-zinc-950/[0.08] dark:bg-[#111113] dark:ring-white/[0.1]">
                      {thumbSrc ? (
                        <img
                          src={thumbSrc}
                          alt=""
                          loading="lazy"
                          className="h-full w-full object-cover object-top"
                        />
                      ) : (
                        <span className="font-mono text-[10px] tabular-nums text-zinc-500 dark:text-zinc-400">
                          {String(gIdx + 1).padStart(2, '0')}
                        </span>
                      )}
                    </span>
                    <span className="truncate font-mono text-xs tabular-nums text-zinc-500 dark:text-zinc-400">
                      Screen {String(gIdx + 1).padStart(2, '0')}
                      {item.label.trim() ? ` · ${item.label.trim()}` : ''}
                    </span>
                  </div>

                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      onClick={() => moveItem(gIdx, -1)}
                      disabled={gIdx === 0}
                      aria-label={`Move gallery screen ${gIdx + 1} up`}
                      className={ADMIN_ICON_BTN_CLASS}
                    >
                      <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => moveItem(gIdx, 1)}
                      disabled={gIdx === items.length - 1}
                      aria-label={`Move gallery screen ${gIdx + 1} down`}
                      className={ADMIN_ICON_BTN_CLASS}
                    >
                      <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => removeItem(gIdx)}
                      aria-label={`Remove gallery screen ${gIdx + 1}`}
                      className={ADMIN_DELETE_BTN_CLASS}
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <GalleryField
                    id={`${itemBase}-label`}
                    label="Screen Label"
                    required
                    placeholder="Admin Dashboard"
                    value={item.label}
                    onChange={(label) => updateItem(gIdx, { label })}
                    error={errors[`${itemPre}.label`]}
                  />
                  <GalleryField
                    id={`${itemBase}-src`}
                    label="Desktop Image Path or URL"
                    required
                    placeholder="/projects/app-admin.webp or https://..."
                    value={item.src}
                    onChange={(src) => updateItem(gIdx, { src })}
                    error={errors[`${itemPre}.src`]}
                    extraClass="font-mono sm:text-xs"
                  />
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <GalleryField
                    id={`${itemBase}-mobile`}
                    label="Mobile Image Path or URL (optional)"
                    placeholder="/projects/app-mobile.webp or https://..."
                    value={item.mobileSrc ?? ''}
                    onChange={(mobileSrc) =>
                      updateItem(gIdx, { mobileSrc: mobileSrc || undefined })
                    }
                    error={errors[`${itemPre}.mobileSrc`]}
                    extraClass="font-mono sm:text-xs"
                  />
                  <GalleryField
                    id={`${itemBase}-caption`}
                    label="Caption (optional)"
                    placeholder="Concise description for this screen."
                    value={item.caption ?? ''}
                    onChange={(caption) =>
                      updateItem(gIdx, { caption: caption || undefined })
                    }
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
