import type { RefObject } from 'react';
import {
  MAX_PORTFOLIO_BYTES,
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
  | 'contact';

export type AdminDialogKind = 'reset' | 'leave-view' | 'leave-lock' | null;

export function getAdminInputClass(hasError: boolean, extra = ''): string {
  return `mt-1.5 block min-h-[44px] w-full rounded-md border bg-white px-3 py-2 text-base text-[#09090B] placeholder:text-zinc-500 focus:border-[#09090B] sm:min-h-[38px] sm:text-sm ${
    hasError ? 'border-red-700 bg-red-50/40' : 'border-zinc-950/[0.14]'
  } ${extra}`.trim();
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
      className="mt-1.5 text-xs font-medium text-red-700"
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
    !data.profile.resumeFileName.trim()
  ) {
    errors['profile.resumeFileName'] =
      'Resume filename is required when a Resume URL is set.';
  }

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
    if (
      (p.imageUrl ?? '').trim() &&
      !safeHref(p.imageUrl, { httpsOrRootOnly: true })
    ) {
      errors[`${pre}.imageUrl`] =
        'Enter a root path (/projects/...) or an https:// URL.';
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
      className="m-auto w-[calc(100vw-2rem)] max-w-md rounded-lg bg-white p-0 text-[#09090B] ring-1 ring-zinc-950/[0.12] backdrop:bg-zinc-950/40"
    >
      <div className="p-6">
        {dialogKind === 'reset' && (
          <div className="space-y-4">
            <h2 id="admin-dialog-title" className="text-base font-semibold text-[#09090B]">
              Reset portfolio to defaults?
            </h2>
            <p className="text-xs leading-relaxed text-zinc-600">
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
                className="min-h-[44px] rounded-md bg-red-700 px-4 py-2 text-xs font-medium text-white hover:bg-red-800 sm:min-h-[36px]"
              >
                Reset to Defaults
              </button>
            </div>
          </div>
        )}

        {(dialogKind === 'leave-view' || dialogKind === 'leave-lock') && (
          <div className="space-y-4">
            <h2 id="admin-dialog-title" className="text-base font-semibold text-[#09090B]">
              You have unsaved changes
            </h2>
            <p className="text-xs leading-relaxed text-zinc-600">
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
                className="min-h-[44px] rounded-md bg-white px-3.5 py-2 text-xs font-medium text-red-700 ring-1 ring-red-700/30 hover:bg-red-50 sm:min-h-[36px]"
              >
                Discard Changes
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => onSaveAndLeave(dialogKind)}
                className="min-h-[44px] rounded-md bg-[#09090B] px-4 py-2 text-xs font-medium text-white hover:bg-zinc-800 disabled:opacity-50 sm:min-h-[36px]"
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
