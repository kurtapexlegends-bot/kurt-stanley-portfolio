import type { PortfolioData } from '../../data/portfolio';
import {
  AdminFieldError,
  AdminSectionHeader,
  getAdminInputClass,
} from './adminShared';

interface ContactEditorProps {
  contact: PortfolioData['contact'];
  onChange: (nextContact: PortfolioData['contact']) => void;
  errors?: Record<string, string>;
}

const LABEL_CLASS = 'block text-xs font-medium text-zinc-950 dark:text-zinc-200';
const REQUIRED_STAR = (
  <span className="text-red-700 dark:text-red-400" aria-hidden="true">
    *
  </span>
);

export function ContactEditor({
  contact,
  onChange,
  errors = {},
}: ContactEditorProps) {
  const update = (field: keyof PortfolioData['contact'], value: string) => {
    onChange({ ...contact, [field]: value });
  };

  return (
    <div className="space-y-7">
      <AdminSectionHeader
        overline="05 / Contact"
        title="Contact & Social Links"
        description="Update your contact heading, direct email, optional form endpoint, and social profile URLs."
      />

      {/* Section Copy */}
      <div className="space-y-5">
        <p className="font-mono text-[10px] uppercase tracking-[0.08em] text-zinc-500 dark:text-zinc-400">
          Section Copy
        </p>

        <div>
          <label htmlFor="contact-heading-input" className={LABEL_CLASS}>
            Section Heading {REQUIRED_STAR}
          </label>
          <input
            id="contact-heading-input"
            type="text"
            required
            value={contact.heading}
            onChange={(e) => update('heading', e.target.value)}
            aria-invalid={Boolean(errors['contact.heading'])}
            aria-describedby={
              errors['contact.heading'] ? 'contact-heading-input-error' : undefined
            }
            className={getAdminInputClass(Boolean(errors['contact.heading']))}
          />
          <AdminFieldError
            error={errors['contact.heading']}
            inputId="contact-heading-input"
          />
        </div>

        <div>
          <label htmlFor="contact-subtext-input" className={LABEL_CLASS}>
            Intro Text {REQUIRED_STAR}
          </label>
          <textarea
            id="contact-subtext-input"
            rows={3}
            required
            value={contact.subtext}
            onChange={(e) => update('subtext', e.target.value)}
            aria-invalid={Boolean(errors['contact.subtext'])}
            aria-describedby={
              errors['contact.subtext'] ? 'contact-subtext-input-error' : undefined
            }
            className={getAdminInputClass(Boolean(errors['contact.subtext']))}
          />
          <AdminFieldError
            error={errors['contact.subtext']}
            inputId="contact-subtext-input"
          />
        </div>
      </div>

      {/* Delivery */}
      <div className="space-y-5 border-t border-zinc-950/[0.08] pt-6 dark:border-white/[0.09]">
        <p className="font-mono text-[10px] uppercase tracking-[0.08em] text-zinc-500 dark:text-zinc-400">
          Delivery
        </p>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="contact-email-input" className={LABEL_CLASS}>
              Direct Email Address {REQUIRED_STAR}
            </label>
            <input
              id="contact-email-input"
              type="email"
              required
              value={contact.email}
              onChange={(e) => update('email', e.target.value)}
              aria-invalid={Boolean(errors['contact.email'])}
              aria-describedby={
                errors['contact.email'] ? 'contact-email-input-error' : undefined
              }
              className={getAdminInputClass(Boolean(errors['contact.email']), 'font-mono')}
            />
            <AdminFieldError
              error={errors['contact.email']}
              inputId="contact-email-input"
            />
          </div>
          <div>
            <label htmlFor="contact-endpoint-input" className={LABEL_CLASS}>
              Form Endpoint (optional)
            </label>
            <input
              id="contact-endpoint-input"
              type="text"
              placeholder="/api/contact or https://formspree.io/f/your-id"
              value={contact.formEndpoint}
              onChange={(e) => update('formEndpoint', e.target.value)}
              aria-invalid={Boolean(errors['contact.formEndpoint'])}
              aria-describedby={
                [
                  'contact-endpoint-input-hint',
                  errors['contact.formEndpoint']
                    ? 'contact-endpoint-input-error'
                    : '',
                ]
                  .filter(Boolean)
                  .join(' ')
              }
              className={getAdminInputClass(
                Boolean(errors['contact.formEndpoint']),
                'font-mono text-xs'
              )}
            />
            <p
              id="contact-endpoint-input-hint"
              className="mt-1.5 text-xs text-zinc-500 dark:text-zinc-400"
            >
              Leave blank to use the built-in Email App + Copy Message flow.
            </p>
            <AdminFieldError
              error={errors['contact.formEndpoint']}
              inputId="contact-endpoint-input"
            />
          </div>
        </div>
      </div>

      {/* Social Profiles */}
      <div className="space-y-5 border-t border-zinc-950/[0.08] pt-6 dark:border-white/[0.09]">
        <p className="font-mono text-[10px] uppercase tracking-[0.08em] text-zinc-500 dark:text-zinc-400">
          Social Profiles
        </p>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="contact-github-input" className={LABEL_CLASS}>
              GitHub URL
            </label>
            <input
              id="contact-github-input"
              type="url"
              placeholder="https://github.com/username"
              value={contact.githubUrl}
              onChange={(e) => update('githubUrl', e.target.value)}
              aria-invalid={Boolean(errors['contact.githubUrl'])}
              aria-describedby={
                errors['contact.githubUrl'] ? 'contact-github-input-error' : undefined
              }
              className={getAdminInputClass(
                Boolean(errors['contact.githubUrl']),
                'font-mono text-xs'
              )}
            />
            <AdminFieldError
              error={errors['contact.githubUrl']}
              inputId="contact-github-input"
            />
          </div>
          <div>
            <label htmlFor="contact-linkedin-input" className={LABEL_CLASS}>
              LinkedIn URL
            </label>
            <input
              id="contact-linkedin-input"
              type="url"
              placeholder="https://linkedin.com/in/username"
              value={contact.linkedinUrl}
              onChange={(e) => update('linkedinUrl', e.target.value)}
              aria-invalid={Boolean(errors['contact.linkedinUrl'])}
              aria-describedby={
                errors['contact.linkedinUrl']
                  ? 'contact-linkedin-input-error'
                  : undefined
              }
              className={getAdminInputClass(
                Boolean(errors['contact.linkedinUrl']),
                'font-mono text-xs'
              )}
            />
            <AdminFieldError
              error={errors['contact.linkedinUrl']}
              inputId="contact-linkedin-input"
            />
          </div>
          <div>
            <label htmlFor="contact-facebook-input" className={LABEL_CLASS}>
              Facebook URL
            </label>
            <input
              id="contact-facebook-input"
              type="url"
              placeholder="https://facebook.com/username"
              value={contact.facebookUrl ?? ''}
              onChange={(e) => update('facebookUrl', e.target.value)}
              aria-invalid={Boolean(errors['contact.facebookUrl'])}
              aria-describedby={
                errors['contact.facebookUrl']
                  ? 'contact-facebook-input-error'
                  : undefined
              }
              className={getAdminInputClass(
                Boolean(errors['contact.facebookUrl']),
                'font-mono text-xs'
              )}
            />
            <AdminFieldError
              error={errors['contact.facebookUrl']}
              inputId="contact-facebook-input"
            />
          </div>
          <div>
            <label htmlFor="contact-instagram-input" className={LABEL_CLASS}>
              Instagram URL
            </label>
            <input
              id="contact-instagram-input"
              type="url"
              placeholder="https://instagram.com/username"
              value={contact.instagramUrl ?? ''}
              onChange={(e) => update('instagramUrl', e.target.value)}
              aria-invalid={Boolean(errors['contact.instagramUrl'])}
              aria-describedby={
                errors['contact.instagramUrl']
                  ? 'contact-instagram-input-error'
                  : undefined
              }
              className={getAdminInputClass(
                Boolean(errors['contact.instagramUrl']),
                'font-mono text-xs'
              )}
            />
            <AdminFieldError
              error={errors['contact.instagramUrl']}
              inputId="contact-instagram-input"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
