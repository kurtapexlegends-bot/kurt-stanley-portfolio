import type { PortfolioData } from '../../data/portfolio';
import {
  AdminFieldError,
  AdminSectionHeader,
  getAdminInputClass,
} from './adminShared';

interface ProfileEditorProps {
  profile: PortfolioData['profile'];
  onChange: (nextProfile: PortfolioData['profile']) => void;
  errors?: Record<string, string>;
}

const LABEL_CLASS = 'block text-xs font-medium text-zinc-950 dark:text-zinc-200';
const REQUIRED_STAR = (
  <span className="text-red-700 dark:text-red-400" aria-hidden="true">
    *
  </span>
);

export function ProfileEditor({
  profile,
  onChange,
  errors = {},
}: ProfileEditorProps) {
  const update = (field: keyof PortfolioData['profile'], value: string) => {
    onChange({ ...profile, [field]: value });
  };

  return (
    <div className="space-y-7">
      <AdminSectionHeader
        overline="01 / Identity & Hero"
        title="Profile & Hero"
        description="Controls your navigation monogram, availability status, hero statement, and optional resume download link."
      />

      {/* Live identity strip */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-md bg-[#FCFCFB] px-4 py-3 ring-1 ring-zinc-950/[0.08] dark:bg-[#09090B] dark:ring-white/[0.09]">
        <div className="flex min-w-0 items-center gap-3">
          <span className="inline-flex h-8 min-w-8 shrink-0 items-center justify-center rounded-md bg-zinc-950 px-1.5 font-mono text-xs font-medium text-white dark:bg-zinc-100 dark:text-zinc-950">
            {profile.initials.trim() || 'KST'}
          </span>
          <div className="min-w-0">
            <p className="truncate text-sm font-medium text-zinc-950 dark:text-zinc-50">
              {profile.name.trim() || 'Your Name'}{' '}
              <span className="font-normal text-zinc-500 dark:text-zinc-400">
                · {profile.role.trim() || 'Role'}
              </span>
            </p>
            <p className="mt-0.5 flex items-center gap-1.5 truncate font-mono text-[11px] text-zinc-600 dark:text-zinc-400">
              <span
                aria-hidden="true"
                className="h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-600 dark:bg-emerald-400"
              />
              <span className="truncate">
                {profile.availabilityLabel.trim() || 'Availability hidden'}
              </span>
            </p>
          </div>
        </div>
        <span className="font-mono text-[11px] tabular-nums text-zinc-500 dark:text-zinc-400">
          {[profile.location.trim(), profile.timezone.trim()].filter(Boolean).join(' · ')}
        </span>
      </div>

      {/* Group 1: Identity */}
      <div className="space-y-5">
        <p className="font-mono text-[10px] uppercase tracking-[0.08em] text-zinc-500 dark:text-zinc-400">
          Identity
        </p>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="sm:col-span-2">
            <label htmlFor="profile-name" className={LABEL_CLASS}>
              Full Name {REQUIRED_STAR}
            </label>
            <input
              id="profile-name"
              type="text"
              required
              value={profile.name}
              onChange={(e) => update('name', e.target.value)}
              aria-invalid={Boolean(errors['profile.name'])}
              aria-describedby={errors['profile.name'] ? 'profile-name-error' : undefined}
              className={getAdminInputClass(Boolean(errors['profile.name']))}
            />
            <AdminFieldError error={errors['profile.name']} inputId="profile-name" />
          </div>
          <div>
            <label htmlFor="profile-initials" className={LABEL_CLASS}>
              Badge Initials (1–4) {REQUIRED_STAR}
            </label>
            <input
              id="profile-initials"
              type="text"
              required
              maxLength={4}
              value={profile.initials}
              onChange={(e) => update('initials', e.target.value)}
              aria-invalid={Boolean(errors['profile.initials'])}
              aria-describedby={
                errors['profile.initials'] ? 'profile-initials-error' : undefined
              }
              className={getAdminInputClass(
                Boolean(errors['profile.initials']),
                'font-mono'
              )}
            />
            <AdminFieldError
              error={errors['profile.initials']}
              inputId="profile-initials"
            />
          </div>
        </div>

        <div>
          <label htmlFor="profile-role" className={LABEL_CLASS}>
            Role / Title {REQUIRED_STAR}
          </label>
          <input
            id="profile-role"
            type="text"
            required
            value={profile.role}
            onChange={(e) => update('role', e.target.value)}
            aria-invalid={Boolean(errors['profile.role'])}
            aria-describedby={errors['profile.role'] ? 'profile-role-error' : undefined}
            className={getAdminInputClass(Boolean(errors['profile.role']))}
          />
          <AdminFieldError error={errors['profile.role']} inputId="profile-role" />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="sm:col-span-2">
            <label htmlFor="profile-location" className={LABEL_CLASS}>
              Location
            </label>
            <input
              id="profile-location"
              type="text"
              value={profile.location}
              onChange={(e) => update('location', e.target.value)}
              className={getAdminInputClass(false)}
            />
          </div>
          <div>
            <label htmlFor="profile-timezone" className={LABEL_CLASS}>
              Timezone
            </label>
            <input
              id="profile-timezone"
              type="text"
              value={profile.timezone}
              onChange={(e) => update('timezone', e.target.value)}
              className={getAdminInputClass(false, 'font-mono tabular-nums')}
            />
          </div>
        </div>
      </div>

      {/* Group 2: Hero Copy */}
      <div className="space-y-5 border-t border-zinc-950/[0.08] pt-6 dark:border-white/[0.09]">
        <p className="font-mono text-[10px] uppercase tracking-[0.08em] text-zinc-500 dark:text-zinc-400">
          Hero Copy
        </p>

        <div>
          <label htmlFor="profile-availability" className={LABEL_CLASS}>
            Availability Status
          </label>
          <input
            id="profile-availability"
            type="text"
            value={profile.availabilityLabel}
            onChange={(e) => update('availabilityLabel', e.target.value)}
            className={getAdminInputClass(false)}
          />
        </div>

        <div>
          <label htmlFor="profile-headline" className={LABEL_CLASS}>
            Main Hero Headline {REQUIRED_STAR}
          </label>
          <textarea
            id="profile-headline"
            rows={2}
            required
            value={profile.headline}
            onChange={(e) => update('headline', e.target.value)}
            aria-invalid={Boolean(errors['profile.headline'])}
            aria-describedby={
              errors['profile.headline'] ? 'profile-headline-error' : undefined
            }
            className={getAdminInputClass(Boolean(errors['profile.headline']))}
          />
          <AdminFieldError
            error={errors['profile.headline']}
            inputId="profile-headline"
          />
        </div>

        <div>
          <label htmlFor="profile-intro" className={LABEL_CLASS}>
            Hero Intro Paragraph {REQUIRED_STAR}
          </label>
          <textarea
            id="profile-intro"
            rows={3}
            required
            value={profile.intro}
            onChange={(e) => update('intro', e.target.value)}
            aria-invalid={Boolean(errors['profile.intro'])}
            aria-describedby={errors['profile.intro'] ? 'profile-intro-error' : undefined}
            className={getAdminInputClass(Boolean(errors['profile.intro']))}
          />
          <AdminFieldError error={errors['profile.intro']} inputId="profile-intro" />
        </div>

        <div>
          <label htmlFor="profile-focus" className={LABEL_CLASS}>
            Core Focus Summary (Metadata Strip)
          </label>
          <input
            id="profile-focus"
            type="text"
            value={profile.focusSummary}
            onChange={(e) => update('focusSummary', e.target.value)}
            className={getAdminInputClass(false)}
          />
        </div>
      </div>

      {/* Group 3: Resume */}
      <div className="space-y-4 border-t border-zinc-950/[0.08] pt-6 dark:border-white/[0.09]">
        <p className="font-mono text-[10px] uppercase tracking-[0.08em] text-zinc-500 dark:text-zinc-400">
          Resume PDF
        </p>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="profile-resume-url" className={LABEL_CLASS}>
              Resume Path or URL (optional)
            </label>
            <input
              id="profile-resume-url"
              type="text"
              placeholder="/resume.pdf or https://... (blank hides UI)"
              value={profile.resumeUrl}
              onChange={(e) => update('resumeUrl', e.target.value)}
              aria-invalid={Boolean(errors['profile.resumeUrl'])}
              aria-describedby={
                [
                  'profile-resume-url-hint',
                  errors['profile.resumeUrl'] ? 'profile-resume-url-error' : '',
                ]
                  .filter(Boolean)
                  .join(' ')
              }
              className={getAdminInputClass(
                Boolean(errors['profile.resumeUrl']),
                'font-mono text-xs'
              )}
            />
            <p
              id="profile-resume-url-hint"
              className="mt-1.5 text-xs text-zinc-500 dark:text-zinc-400"
            >
              Leave blank to hide Resume buttons, or enter a root path (
              <code className="font-mono">/</code>) or{' '}
              <code className="font-mono">https://</code> URL.
            </p>
            <AdminFieldError
              error={errors['profile.resumeUrl']}
              inputId="profile-resume-url"
            />
          </div>
          <div>
            <label htmlFor="profile-resume-filename" className={LABEL_CLASS}>
              Downloaded Filename
            </label>
            <input
              id="profile-resume-filename"
              type="text"
              placeholder="resume.pdf"
              value={profile.resumeFileName}
              onChange={(e) => update('resumeFileName', e.target.value)}
              aria-invalid={Boolean(errors['profile.resumeFileName'])}
              aria-describedby={
                [
                  'profile-resume-filename-hint',
                  errors['profile.resumeFileName']
                    ? 'profile-resume-filename-error'
                    : '',
                ]
                  .filter(Boolean)
                  .join(' ')
              }
              className={getAdminInputClass(
                Boolean(errors['profile.resumeFileName']),
                'font-mono text-xs'
              )}
            />
            <p
              id="profile-resume-filename-hint"
              className="mt-1.5 text-xs text-zinc-500 dark:text-zinc-400"
            >
              Optional filename for local downloads (defaults to{' '}
              <code className="font-mono">resume.pdf</code> if blank).
            </p>
            <AdminFieldError
              error={errors['profile.resumeFileName']}
              inputId="profile-resume-filename"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
