import type { ReactNode, RefObject } from 'react';
import {
  MAX_PORTFOLIO_BYTES,
  MAX_PROJECT_GALLERY_ITEMS,
  isValidPortfolioData,
  sanitizeAndValidatePortfolio,
  type PortfolioData,
} from '../../data/portfolio';
import { EMAIL_REGEX } from '../../data/portfolioSchema';
import { useDialogBackdropClose } from '../../hooks/useDialogBackdropClose';
import {
  getSafeFormEndpoint,
  isExternalHttpUrl,
  safeHref,
} from '../../utils/url';

export type EditorTab =
  | 'profile'
  | 'projects'
  | 'services'
  | 'experience'
  | 'contact'
  | 'inquiries';

export type AdminDialogKind = 'reset' | 'leave-view' | 'leave-lock' | null;

export const ADMIN_PRIMARY_BTN_CLASS =
  'inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-md bg-zinc-950 px-3.5 py-2 text-xs font-medium text-white transition-[color,background-color,transform] duration-150 ease-out hover:bg-zinc-800 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 motion-reduce:transition-none motion-reduce:transform-none dark:bg-zinc-100 dark:text-zinc-950 dark:hover:bg-white sm:min-h-[36px]';

export const ADMIN_SECONDARY_BTN_CLASS =
  'inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-md bg-white px-3 py-1.5 text-xs font-medium text-zinc-950 ring-1 ring-zinc-950/[0.12] transition-[color,background-color,box-shadow,transform] duration-150 ease-out hover:bg-zinc-50 hover:ring-zinc-950/25 active:scale-[0.98] motion-reduce:transition-none motion-reduce:transform-none dark:bg-[#141417] dark:text-zinc-100 dark:ring-white/[0.12] dark:hover:bg-zinc-900 dark:hover:ring-white/25 sm:min-h-[36px]';

export const ADMIN_ICON_BTN_CLASS =
  'inline-flex h-11 w-11 items-center justify-center rounded-md bg-white text-zinc-600 ring-1 ring-zinc-950/[0.1] transition-[color,background-color,box-shadow,transform] duration-150 ease-out hover:bg-zinc-50 hover:text-zinc-950 hover:ring-zinc-950/25 active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-40 motion-reduce:transition-none motion-reduce:transform-none dark:bg-[#141417] dark:text-zinc-400 dark:ring-white/[0.12] dark:hover:bg-zinc-900 dark:hover:text-zinc-50 dark:hover:ring-white/25 sm:h-8 sm:w-8';

export const ADMIN_DELETE_BTN_CLASS =
  'inline-flex h-11 w-11 items-center justify-center rounded-md bg-white text-zinc-500 ring-1 ring-zinc-950/[0.1] transition-[color,background-color,box-shadow,transform] duration-150 ease-out hover:bg-red-700 hover:text-white hover:ring-red-700 active:scale-[0.97] motion-reduce:transition-none motion-reduce:transform-none dark:bg-[#141417] dark:text-zinc-400 dark:ring-white/[0.12] dark:hover:bg-red-600 dark:hover:text-white dark:hover:ring-red-500 sm:h-8 sm:w-8';

export function getAdminInputClass(hasError: boolean, extra = ''): string {
  return `mt-1.5 block min-h-[44px] w-full rounded-md border px-3 py-2 text-base text-zinc-950 placeholder:text-zinc-500 transition-[color,background-color,border-color] duration-150 focus:outline-none motion-reduce:transition-none dark:text-zinc-100 dark:placeholder:text-zinc-400 sm:min-h-[38px] sm:text-sm ${
    hasError
      ? 'border-red-700 bg-red-50/50 focus:border-red-800 dark:border-red-500/70 dark:bg-red-950/20 dark:focus:border-red-400'
      : 'border-zinc-950/[0.12] bg-[#FCFCFB] hover:border-zinc-950/25 focus:border-zinc-950 focus:bg-white dark:border-white/[0.12] dark:bg-[#09090B] dark:hover:border-white/25 dark:focus:border-zinc-100 dark:focus:bg-[#141417]'
  } ${extra}`.trim();
}

export function AdminSectionHeader({
  overline,
  title,
  count,
  description,
  actions,
}: {
  overline: string;
  title: string;
  count?: number;
  description: string;
  actions?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4 border-b border-zinc-950/[0.08] pb-5 dark:border-white/[0.09]">
      <div className="min-w-0">
        <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-zinc-500 dark:text-zinc-400">
          {overline}
        </p>
        <div className="mt-1 flex items-baseline gap-2.5">
          <h2 className="text-xl font-medium tracking-[-0.025em] text-zinc-950 dark:text-zinc-50 sm:text-2xl">
            {title}
          </h2>
          {count !== undefined && (
            <span className="font-mono text-xs tabular-nums text-zinc-500 dark:text-zinc-400">
              {String(count).padStart(2, '0')}
            </span>
          )}
        </div>
        <p className="mt-1 max-w-xl text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
          {description}
        </p>
      </div>
      {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function AdminFieldError({
  error,
  inputId,
}: {
  error?: string;
  inputId: string;
}) {
  if (!error) return null;
  return (
    <p
      id={`${inputId}-error`}
      role="alert"
      className="mt-1.5 text-xs font-medium text-red-700 dark:text-red-400"
    >
      {error}
    </p>
  );
}

export function validatePortfolioDraft(
  data: PortfolioData
): Record<string, string> {
  const errors: Record<string, string> = {};
  const req = (key: string, val: string | undefined, label: string) => {
    if (!(val ?? '').trim()) errors[key] = `${label} is required.`;
  };

  req('profile.name', data.profile.name, 'Full name');
  if (!data.profile.initials.trim()) {
    errors['profile.initials'] = 'Initials are required.';
  } else if (data.profile.initials.trim().length > 4) {
    errors['profile.initials'] = 'Use 1–4 characters.';
  }
  req('profile.role', data.profile.role, 'Role / Title');
  req('profile.headline', data.profile.headline, 'Hero headline');
  req('profile.intro', data.profile.intro, 'Hero intro');

  if (
    data.profile.resumeUrl.trim() &&
    !safeHref(data.profile.resumeUrl, { httpsOrRootOnly: true })
  ) {
    errors['profile.resumeUrl'] =
      'Enter a root path (/resume.pdf) or an https:// URL.';
  }

  data.projects.forEach((p, idx) => {
    const pre = `projects.${idx}`;
    req(`${pre}.year`, p.year, 'Year');
    req(`${pre}.title`, p.title, 'Project title');
    req(`${pre}.summary`, p.summary, 'Card summary');
    req(`${pre}.role`, p.role, 'Role');

    const rootOrHttpsFields: Array<
      ['imageUrl' | 'mobileImageUrl' | 'walkthroughUrl', string | undefined]
    > = [
      ['imageUrl', p.imageUrl],
      ['mobileImageUrl', p.mobileImageUrl],
      ['walkthroughUrl', p.walkthroughUrl],
    ];
    for (const [field, val] of rootOrHttpsFields) {
      if ((val ?? '').trim() && !safeHref(val, { httpsOrRootOnly: true })) {
        errors[`${pre}.${field}`] =
          'Enter a root path (/projects/...) or an https:// URL.';
      }
    }

    if (p.gallery && p.gallery.length > 0) {
      if (p.gallery.length > MAX_PROJECT_GALLERY_ITEMS) {
        errors[`${pre}.gallery`] =
          `Maximum ${MAX_PROJECT_GALLERY_ITEMS} gallery screens allowed.`;
      }
      p.gallery.forEach((item, gIdx) => {
        const gPre = `${pre}.gallery.${gIdx}`;
        req(`${gPre}.label`, item.label, 'Screen label');
        if (!(item.src ?? '').trim()) {
          errors[`${gPre}.src`] = 'Media path or URL is required.';
        } else if (!safeHref(item.src, { httpsOrRootOnly: true })) {
          errors[`${gPre}.src`] =
            'Enter a root path (/projects/...) or an https:// URL.';
        }
        if (
          (item.mobileSrc ?? '').trim() &&
          !safeHref(item.mobileSrc, { httpsOrRootOnly: true })
        ) {
          errors[`${gPre}.mobileSrc`] =
            'Enter a root path (/projects/...) or an https:// URL.';
        }
      });
    }

    if ((p.liveUrl ?? '').trim() && !safeHref(p.liveUrl)) {
      errors[`${pre}.liveUrl`] =
        'Enter a valid http(s):// URL or root path (/...).';
    }
    if ((p.repoUrl ?? '').trim() && !isExternalHttpUrl(p.repoUrl ?? '')) {
      errors[`${pre}.repoUrl`] = 'Enter a valid https:// or http:// URL.';
    }
  });

  data.services.forEach((s, idx) => {
    req(`services.${idx}.title`, s.title, 'Service title');
    req(`services.${idx}.description`, s.description, 'Description');
  });

  data.process.forEach((st, idx) => {
    req(`process.${idx}.step`, st.step, 'Step label');
    req(`process.${idx}.title`, st.title, 'Title');
    req(`process.${idx}.description`, st.description, 'Description');
  });

  data.experience.forEach((item, idx) => {
    req(`experience.${idx}.period`, item.period, 'Period');
    req(`experience.${idx}.role`, item.role, 'Role / Degree');
    req(`experience.${idx}.organization`, item.organization, 'Organization');
  });

  data.skills.forEach((group, idx) => {
    req(`skills.${idx}.category`, group.category, 'Category name');
  });

  req('contact.heading', data.contact.heading, 'Section heading');
  req('contact.subtext', data.contact.subtext, 'Intro text');
  if (!data.contact.email.trim()) {
    errors['contact.email'] = 'Direct email address is required.';
  } else if (!EMAIL_REGEX.test(data.contact.email.trim())) {
    errors['contact.email'] = 'Enter a valid email address.';
  }
  if (
    data.contact.formEndpoint.trim() &&
    !getSafeFormEndpoint(data.contact.formEndpoint)
  ) {
    errors['contact.formEndpoint'] =
      'Enter an https:// URL or root path (/...).';
  }
  if (
    data.contact.githubUrl.trim() &&
    !isExternalHttpUrl(data.contact.githubUrl)
  ) {
    errors['contact.githubUrl'] = 'Enter a valid https:// or http:// URL.';
  }
  if (
    data.contact.linkedinUrl.trim() &&
    !isExternalHttpUrl(data.contact.linkedinUrl)
  ) {
    errors['contact.linkedinUrl'] = 'Enter a valid https:// or http:// URL.';
  }
  if (
    (data.contact.facebookUrl ?? '').trim() &&
    !isExternalHttpUrl(data.contact.facebookUrl ?? '')
  ) {
    errors['contact.facebookUrl'] = 'Enter a valid https:// or http:// URL.';
  }
  if (
    (data.contact.instagramUrl ?? '').trim() &&
    !isExternalHttpUrl(data.contact.instagramUrl ?? '')
  ) {
    errors['contact.instagramUrl'] = 'Enter a valid https:// or http:// URL.';
  }

  return errors;
}

export function getTabForErrorKey(key: string): EditorTab {
  if (key.startsWith('profile.')) return 'profile';
  if (key.startsWith('projects.')) return 'projects';
  if (key.startsWith('services.') || key.startsWith('process.')) return 'services';
  if (key.startsWith('experience.') || key.startsWith('skills.')) return 'experience';
  return 'contact';
}

export function hasStrictPortfolioShape(value: unknown): value is PortfolioData {
  return isValidPortfolioData(value);
}

export function normalizeImportedProjects(data: PortfolioData): PortfolioData {
  const seen = new Set<string>();
  return {
    ...data,
    projects: data.projects.map((p, idx) => {
      let id = p.id.trim() || `project-${idx + 1}`;
      while (seen.has(id)) {
        id = `${id}-${idx + 1}`;
      }
      seen.add(id);
      return { ...p, id };
    }),
  };
}

const MAX_IMPORT_BYTES = MAX_PORTFOLIO_BYTES;

export async function parsePortfolioImportFile(
  file: File
): Promise<
  | { ok: true; data: PortfolioData; errors: Record<string, string> }
  | { ok: false; error: string }
> {
  if (file.size > MAX_IMPORT_BYTES) {
    return { ok: false, error: 'Import failed: File exceeds 1 MB limit.' };
  }

  let text: string;
  try {
    text = await file.text();
  } catch {
    return { ok: false, error: 'Import failed: Unable to read file.' };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return { ok: false, error: 'Import failed: Invalid JSON syntax.' };
  }

  const sanitized = sanitizeAndValidatePortfolio(parsed);
  if (!sanitized.ok) {
    return {
      ok: false,
      error: `Import failed: ${sanitized.error}`,
    };
  }

  const normalized = normalizeImportedProjects(sanitized.data);
  return {
    ok: true,
    data: normalized,
    errors: validatePortfolioDraft(normalized),
  };
}

interface AdminConfirmDialogProps {
  dialogRef: RefObject<HTMLDialogElement | null>;
  dialogKind: AdminDialogKind;
  saving: boolean;
  secondaryBtnClass: string;
  onCancel: () => void;
  onConfirmReset: () => void;
  onDiscardLeave: (action: 'leave-view' | 'leave-lock') => void;
  onSaveAndLeave: (action: 'leave-view' | 'leave-lock') => void;
}

export function AdminConfirmDialog({
  dialogRef,
  dialogKind,
  saving,
  secondaryBtnClass,
  onCancel,
  onConfirmReset,
  onDiscardLeave,
  onSaveAndLeave,
}: AdminConfirmDialogProps) {
  useDialogBackdropClose(dialogRef);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="admin-dialog-title"
      onCancel={(e) => {
        e.preventDefault();
        onCancel();
      }}
      onClose={onCancel}
      {...({ closedby: 'any' } as Record<string, string>)}
      className="m-auto w-[calc(100vw-2rem)] max-w-md rounded-lg bg-white p-0 text-zinc-950 shadow-[0_24px_64px_-12px_rgba(9,9,11,0.2)] ring-1 ring-zinc-950/[0.12] backdrop:bg-zinc-950/45 backdrop:backdrop-blur-xs dark:bg-[#111113] dark:text-zinc-50 dark:shadow-[0_24px_64px_-12px_rgba(0,0,0,0.72)] dark:ring-white/[0.12] dark:backdrop:bg-black/70"
    >
      <div className="p-6">
        {dialogKind === 'reset' && (
          <div className="space-y-4">
            <h2 id="admin-dialog-title" className="text-base font-semibold text-zinc-950 dark:text-zinc-50">
              Reset portfolio to defaults?
            </h2>
            <p className="text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
              This restores all sections to the default template values and discards
              any unsaved changes.
            </p>
            <div className="flex flex-wrap justify-end gap-2 pt-2">
              <button type="button" onClick={onCancel} className={secondaryBtnClass}>
                Cancel
              </button>
              <button
                type="button"
                onClick={onConfirmReset}
                className="min-h-[44px] rounded-md bg-red-700 px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-red-800 dark:bg-red-600 dark:hover:bg-red-500 sm:min-h-[36px]"
              >
                Reset to Defaults
              </button>
            </div>
          </div>
        )}

        {(dialogKind === 'leave-view' || dialogKind === 'leave-lock') && (
          <div className="space-y-4">
            <h2 id="admin-dialog-title" className="text-base font-semibold text-zinc-950 dark:text-zinc-50">
              You have unsaved changes
            </h2>
            <p className="text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
              Save your edits before{' '}
              {dialogKind === 'leave-view'
                ? 'viewing the live portfolio'
                : 'locking the editor'}
              , or discard them.
            </p>
            <div className="flex flex-wrap justify-end gap-2 pt-2">
              <button type="button" onClick={onCancel} className={secondaryBtnClass}>
                Keep Editing
              </button>
              <button
                type="button"
                onClick={() => onDiscardLeave(dialogKind)}
                className="min-h-[44px] rounded-md bg-white px-3.5 py-2 text-xs font-medium text-red-700 ring-1 ring-red-700/30 transition-colors hover:bg-red-50 dark:bg-[#141417] dark:text-red-400 dark:ring-red-500/40 dark:hover:bg-red-950/30 sm:min-h-[36px]"
              >
                Discard Changes
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => onSaveAndLeave(dialogKind)}
                className="min-h-[44px] rounded-md bg-zinc-950 px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-zinc-800 disabled:opacity-50 dark:bg-zinc-100 dark:text-zinc-950 dark:hover:bg-white sm:min-h-[36px]"
              >
                {saving ? 'Saving...' : 'Save & Continue'}
              </button>
            </div>
          </div>
        )}
      </div>
    </dialog>
  );
}
