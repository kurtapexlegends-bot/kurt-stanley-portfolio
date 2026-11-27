import type { PortfolioData } from '../../data/portfolio';
import { AdminFieldError, getAdminInputClass } from './adminShared';

interface ProfileEditorProps {
  profile: PortfolioData['profile'];
  onChange: (nextProfile: PortfolioData['profile']) => void;
  errors?: Record<string, string>;
}

export function ProfileEditor({
  profile,
  onChange,
  errors = {},
}: ProfileEditorProps) {
  const update = (field: keyof PortfolioData['profile'], value: string) => {
    onChange({ ...profile, [field]: value });
  };

  return (
    <div className="space-y-6">
      <div className="border-b border-zinc-950/[0.08] pb-4">
        <h2 className="text-lg font-semibold tracking-tight text-[#09090B]">
          Profile &amp; Hero Section
        </h2>
        <p className="mt-1 text-xs text-zinc-600">
          Controls your top navigation badge, availability status, hero headline,
          and resume download link.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
        <div className="sm:col-span-2">
          <label htmlFor="profile-name" className="block text-xs font-medium text-[#09090B]">
            Full Name <span className="text-red-700">*</span>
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
          <label htmlFor="profile-initials" className="block text-xs font-medium text-[#09090B]">
            Badge Initials (1–4 chars) <span className="text-red-700">*</span>
          </label>
          <input
            id="profile-initials"
            type="text"
            required
            maxLength={4}
            value={profile.initials}
            onChange={(e) => update('initials', e.target.value)}
            aria-invalid={Boolean(errors['profile.initials'])}
            aria-describedby={errors['profile.initials'] ? 'profile-initials-error' : undefined}
            className={getAdminInputClass(Boolean(errors['profile.initials']), 'font-mono')}
          />
          <AdminFieldError error={errors['profile.initials']} inputId="profile-initials" />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
        <div>
          <label htmlFor="profile-role" className="block text-xs font-medium text-[#09090B]">
            Role / Title <span className="text-red-700">*</span>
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
        <div>
          <label htmlFor="profile-location" className="block text-xs font-medium text-[#09090B]">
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
          <label htmlFor="profile-timezone" className="block text-xs font-medium text-[#09090B]">
            Timezone
          </label>
          <input
            id="profile-timezone"
            type="text"
            value={profile.timezone}
            onChange={(e) => update('timezone', e.target.value)}
            className={getAdminInputClass(false)}
          />
        </div>
      </div>

      <div>
        <label htmlFor="profile-availability" className="block text-xs font-medium text-[#09090B]">
          Availability Status Pill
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
        <label htmlFor="profile-headline" className="block text-xs font-medium text-[#09090B]">
          Main Hero Headline <span className="text-red-700">*</span>
        </label>
        <textarea
          id="profile-headline"
          rows={2}
          required
          value={profile.headline}
          onChange={(e) => update('headline', e.target.value)}
          aria-invalid={Boolean(errors['profile.headline'])}
          aria-describedby={errors['profile.headline'] ? 'profile-headline-error' : undefined}
          className={getAdminInputClass(Boolean(errors['profile.headline']))}
        />
        <AdminFieldError error={errors['profile.headline']} inputId="profile-headline" />
      </div>

      <div>
        <label htmlFor="profile-intro" className="block text-xs font-medium text-[#09090B]">
          Hero Intro Paragraph <span className="text-red-700">*</span>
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
        <label htmlFor="profile-focus" className="block text-xs font-medium text-[#09090B]">
          Core Focus Summary (Hero Metadata Strip)
        </label>
        <input
          id="profile-focus"
          type="text"
          value={profile.focusSummary}
          onChange={(e) => update('focusSummary', e.target.value)}
          className={getAdminInputClass(false)}
        />
      </div>

      <div className="grid grid-cols-1 gap-5 border-t border-zinc-950/[0.08] pt-5 sm:grid-cols-2">
        <div>
          <label htmlFor="profile-resume-url" className="block text-xs font-medium text-[#09090B]">
            Resume PDF Path or URL (optional)
          </label>
          <input
            id="profile-resume-url"
            type="text"
            placeholder="/resume.pdf or https://... (leave blank to hide)"
            value={profile.resumeUrl}
            onChange={(e) => update('resumeUrl', e.target.value)}
            aria-invalid={Boolean(errors['profile.resumeUrl'])}
            aria-describedby={
              errors['profile.resumeUrl'] ? 'profile-resume-url-error' : 'profile-resume-url-hint'
            }
            className={getAdminInputClass(Boolean(errors['profile.resumeUrl']), 'font-mono text-xs')}
          />
          <p id="profile-resume-url-hint" className="mt-1.5 text-xs text-zinc-600">
            Leave blank to hide Resume buttons, or enter a root path starting with{' '}
            <code className="font-mono">/</code> or an{' '}
            <code className="font-mono">https://</code> link.
          </p>
          <AdminFieldError error={errors['profile.resumeUrl']} inputId="profile-resume-url" />
        </div>
        <div>
          <label htmlFor="profile-resume-filename" className="block text-xs font-medium text-[#09090B]">
            Downloaded Resume Filename
          </label>
          <input
            id="profile-resume-filename"
            type="text"
            value={profile.resumeFileName}
            onChange={(e) => update('resumeFileName', e.target.value)}
            aria-invalid={Boolean(errors['profile.resumeFileName'])}
            aria-describedby={
              errors['profile.resumeFileName'] ? 'profile-resume-filename-error' : undefined
            }
            className={getAdminInputClass(Boolean(errors['profile.resumeFileName']), 'font-mono text-xs')}
          />
          <AdminFieldError error={errors['profile.resumeFileName']} inputId="profile-resume-filename" />
        </div>
      </div>
    </div>
  );
}
