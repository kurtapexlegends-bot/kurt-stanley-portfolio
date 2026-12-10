import { getSafeFormEndpoint, isExternalHttpUrl, safeHref } from '../utils/url';

export type ProjectCategory = 'Full-Stack' | 'Frontend' | 'Developer Tools';
export type PreviewType = 'dashboard' | 'commerce' | 'cli' | 'workflow';

export interface ProjectMediaItem {
  label: string;
  src: string;
  caption?: string;
  mobileSrc?: string;
}

export interface ProjectItem {
  id: string;
  index?: string;
  featured?: boolean;
  year: string;
  category: ProjectCategory;
  title: string;
  summary: string;
  role: string;
  timeline: string;
  previewType?: PreviewType;
  imageUrl?: string;
  mobileImageUrl?: string;
  gallery?: ProjectMediaItem[];
  walkthroughUrl?: string;
  stack: string[];
  outcome: string;
  problem: string;
  approach: string;
  highlights: string[];
  liveUrl?: string;
  repoUrl?: string;
}

export interface ServiceItem {
  index: string;
  title: string;
  description: string;
  deliverables: string[];
  timeline: string;
}

export interface ProcessStep {
  step: string;
  title: string;
  description: string;
}

export interface ExperienceItem {
  period: string;
  role: string;
  organization: string;
  location: string;
  summary: string;
  achievements: string[];
}

export interface SkillGroup {
  category: string;
  items: string[];
}

export interface PortfolioData {
  profile: {
    name: string;
    initials: string;
    role: string;
    location: string;
    timezone: string;
    availabilityLabel: string;
    headline: string;
    intro: string;
    resumeUrl: string;
    resumeFileName: string;
    focusSummary: string;
  };
  projects: ProjectItem[];
  services: ServiceItem[];
  process: ProcessStep[];
  experience: ExperienceItem[];
  skills: SkillGroup[];
  contact: {
    heading: string;
    subtext: string;
    email: string;
    formEndpoint: string;
    githubUrl: string;
    linkedinUrl: string;
    facebookUrl?: string;
    instagramUrl?: string;
  };
}

export const MAX_PORTFOLIO_BYTES = 1024 * 1024;
export const MAX_PROJECT_GALLERY_ITEMS = 12;

export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const VALID_CATEGORIES = new Set<ProjectCategory>([
  'Full-Stack',
  'Frontend',
  'Developer Tools',
]);
const VALID_PREVIEW_TYPES = new Set<PreviewType>([
  'dashboard',
  'commerce',
  'cli',
  'workflow',
]);

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function isString(value: unknown): value is string {
  return typeof value === 'string';
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every(isString);
}

const safeHttpsOrRoot = (val: string): string =>
  safeHref(val, { httpsOrRootOnly: true });

function sanitizeOptionalUrl(
  raw: unknown,
  validator: (val: string) => string
): { ok: true; value: string | undefined } | { ok: false } {
  if (raw === undefined) return { ok: true, value: undefined };
  if (!isString(raw)) return { ok: false };
  if (!raw.trim()) return { ok: true, value: '' };
  const safe = validator(raw);
  return safe ? { ok: true, value: safe } : { ok: false };
}

function sanitizeHttpsOrRootFields<T extends string>(
  raw: Record<string, unknown>,
  fields: readonly T[],
  labelPrefix: string
):
  | { ok: true; values: Partial<Record<T, string>> }
  | { ok: false; error: string } {
  const values: Partial<Record<T, string>> = {};
  for (const field of fields) {
    const res = sanitizeOptionalUrl(raw[field], safeHttpsOrRoot);
    if (!res.ok) {
      return {
        ok: false,
        error: `${labelPrefix} ${field} must be an https:// URL or root path (/...).`,
      };
    }
    if (res.value !== undefined) values[field] = res.value;
  }
  return { ok: true, values };
}

function sanitizeProjectGallery(
  raw: unknown,
  projectIdx: number
): { ok: true; data: ProjectMediaItem[] | undefined } | { ok: false; error: string } {
  if (raw === undefined) return { ok: true, data: undefined };
  if (!Array.isArray(raw)) {
    return { ok: false, error: `Project #${projectIdx + 1} gallery must be an array.` };
  }
  if (raw.length > MAX_PROJECT_GALLERY_ITEMS) {
    return {
      ok: false,
      error: `Project #${projectIdx + 1} gallery cannot exceed ${MAX_PROJECT_GALLERY_ITEMS} items.`,
    };
  }
  const items: ProjectMediaItem[] = [];
  for (let gIdx = 0; gIdx < raw.length; gIdx += 1) {
    const item = raw[gIdx];
    const itemLabel = `Project #${projectIdx + 1} gallery item #${gIdx + 1}`;
    if (!isPlainObject(item) || !isNonEmptyString(item.label)) {
      return { ok: false, error: `${itemLabel} requires a non-empty label.` };
    }
    const safeSrc = isString(item.src) ? safeHttpsOrRoot(item.src) : '';
    if (!safeSrc) {
      return { ok: false, error: `${itemLabel} src must be an https:// URL or root path (/...).` };
    }
    if (item.caption !== undefined && !isString(item.caption)) {
      return { ok: false, error: `${itemLabel} caption must be a string.` };
    }
    const safeMobile = sanitizeOptionalUrl(item.mobileSrc, safeHttpsOrRoot);
    if (!safeMobile.ok) {
      return { ok: false, error: `${itemLabel} mobileSrc must be an https:// URL or root path (/...).` };
    }
    const sanitizedItem: ProjectMediaItem = { label: item.label, src: safeSrc };
    if (item.caption !== undefined) sanitizedItem.caption = item.caption;
    if (safeMobile.value !== undefined) sanitizedItem.mobileSrc = safeMobile.value;
    items.push(sanitizedItem);
  }
  return { ok: true, data: items };
}

function sanitizeProfile(
  raw: unknown
): { ok: true; data: PortfolioData['profile'] } | { ok: false; error: string } {
  if (!isPlainObject(raw)) {
    return { ok: false, error: 'Invalid profile section.' };
  }
  if (
    !isNonEmptyString(raw.name) ||
    !isNonEmptyString(raw.initials) ||
    raw.initials.trim().length > 4 ||
    !isNonEmptyString(raw.role) ||
    !isString(raw.location) ||
    !isString(raw.timezone) ||
    !isString(raw.availabilityLabel) ||
    !isNonEmptyString(raw.headline) ||
    !isNonEmptyString(raw.intro) ||
    !isString(raw.resumeUrl) ||
    !isString(raw.resumeFileName) ||
    !isString(raw.focusSummary)
  ) {
    return { ok: false, error: 'Profile contains missing or invalid fields.' };
  }

  const safeResumeUrl = sanitizeOptionalUrl(raw.resumeUrl, safeHttpsOrRoot);
  if (!safeResumeUrl.ok) {
    return { ok: false, error: 'Profile resumeUrl must be an https:// URL or root path (/...).' };
  }

  return {
    ok: true,
    data: {
      name: raw.name,
      initials: raw.initials,
      role: raw.role,
      location: raw.location,
      timezone: raw.timezone,
      availabilityLabel: raw.availabilityLabel,
      headline: raw.headline,
      intro: raw.intro,
      resumeUrl: safeResumeUrl.value ?? '',
      resumeFileName: raw.resumeFileName,
      focusSummary: raw.focusSummary,
    },
  };
}

function sanitizeContact(
  raw: unknown
): { ok: true; data: PortfolioData['contact'] } | { ok: false; error: string } {
  if (!isPlainObject(raw)) return { ok: false, error: 'Invalid contact section.' };
  if (
    !isNonEmptyString(raw.heading) || !isNonEmptyString(raw.subtext) ||
    !isNonEmptyString(raw.email) || !EMAIL_REGEX.test(raw.email.trim()) ||
    !isString(raw.formEndpoint) || !isString(raw.githubUrl) || !isString(raw.linkedinUrl)
  ) {
    return { ok: false, error: 'Contact contains missing or invalid fields.' };
  }
  const safeEndpoint = sanitizeOptionalUrl(raw.formEndpoint, getSafeFormEndpoint);
  if (!safeEndpoint.ok) {
    return { ok: false, error: 'Contact formEndpoint must be an https:// URL or root path (/...).' };
  }
  const checkExt = (v: unknown) =>
    v === undefined ? { ok: true as const, value: '' } : sanitizeOptionalUrl(v, (u) => (isExternalHttpUrl(u) ? safeHref(u) : ''));
  const [safeGithub, safeLinkedin, safeFacebook, safeInstagram] = [
    checkExt(raw.githubUrl), checkExt(raw.linkedinUrl), checkExt(raw.facebookUrl), checkExt(raw.instagramUrl),
  ];
  if (!safeGithub.ok || !safeLinkedin.ok || !safeFacebook.ok || !safeInstagram.ok) {
    return { ok: false, error: 'Contact social URLs must be valid http(s):// URLs.' };
  }
  return {
    ok: true,
    data: {
      heading: raw.heading, subtext: raw.subtext, email: raw.email,
      formEndpoint: safeEndpoint.value ?? '', githubUrl: safeGithub.value ?? '',
      linkedinUrl: safeLinkedin.value ?? '', facebookUrl: safeFacebook.value ?? '', instagramUrl: safeInstagram.value ?? '',
    },
  };
}

function sanitizeProject(
  raw: unknown,
  idx: number
): { ok: true; data: ProjectItem } | { ok: false; error: string } {
  if (!isPlainObject(raw)) {
    return { ok: false, error: `Invalid project at index ${idx}.` };
  }
  if (
    !isNonEmptyString(raw.id) ||
    (raw.index !== undefined && !isString(raw.index)) ||
    !isNonEmptyString(raw.year) ||
    !isString(raw.category) ||
    !VALID_CATEGORIES.has(raw.category as ProjectCategory) ||
    !isNonEmptyString(raw.title) ||
    !isNonEmptyString(raw.summary) ||
    !isNonEmptyString(raw.role) ||
    !isString(raw.timeline) ||
    (raw.previewType !== undefined &&
      (!isString(raw.previewType) ||
        !VALID_PREVIEW_TYPES.has(raw.previewType as PreviewType))) ||
    !isStringArray(raw.stack) ||
    !isString(raw.outcome) ||
    !isString(raw.problem) ||
    !isString(raw.approach) ||
    !isStringArray(raw.highlights)
  ) {
    return { ok: false, error: `Project #${idx + 1} contains missing or invalid fields.` };
  }

  const rootOrHttpsRes = sanitizeHttpsOrRootFields(
    raw,
    ['imageUrl', 'mobileImageUrl', 'walkthroughUrl'] as const,
    `Project #${idx + 1}`
  );
  if (!rootOrHttpsRes.ok) return rootOrHttpsRes;

  const safeLive = sanitizeOptionalUrl(raw.liveUrl, (v) => safeHref(v));
  if (!safeLive.ok) {
    return { ok: false, error: `Project #${idx + 1} liveUrl must be a valid http(s):// URL or root path (/...).` };
  }

  const safeRepo = sanitizeOptionalUrl(raw.repoUrl, (v) =>
    isExternalHttpUrl(v) ? safeHref(v) : ''
  );
  if (!safeRepo.ok) {
    return { ok: false, error: `Project #${idx + 1} repoUrl must be a valid http(s):// URL.` };
  }

  const galleryRes = sanitizeProjectGallery(raw.gallery, idx);
  if (!galleryRes.ok) return galleryRes;

  const sanitized: ProjectItem = {
    id: raw.id.trim(),
    year: raw.year,
    category: raw.category as ProjectCategory,
    title: raw.title,
    summary: raw.summary,
    role: raw.role,
    timeline: raw.timeline,
    stack: [...raw.stack],
    outcome: raw.outcome,
    problem: raw.problem,
    approach: raw.approach,
    highlights: [...raw.highlights],
  };

  if (raw.index !== undefined) sanitized.index = raw.index;
  if (raw.featured !== undefined) {
    if (typeof raw.featured !== 'boolean') {
      return { ok: false, error: `Project #${idx + 1} featured must be a boolean.` };
    }
    sanitized.featured = raw.featured;
  }
  if (raw.previewType !== undefined) sanitized.previewType = raw.previewType as PreviewType;
  if (rootOrHttpsRes.values.imageUrl !== undefined) {
    sanitized.imageUrl = rootOrHttpsRes.values.imageUrl;
  }
  if (rootOrHttpsRes.values.mobileImageUrl !== undefined) {
    sanitized.mobileImageUrl = rootOrHttpsRes.values.mobileImageUrl;
  }
  if (rootOrHttpsRes.values.walkthroughUrl !== undefined) {
    sanitized.walkthroughUrl = rootOrHttpsRes.values.walkthroughUrl;
  }
  if (galleryRes.data !== undefined && galleryRes.data.length > 0) {
    sanitized.gallery = galleryRes.data;
  }
  if (safeLive.value !== undefined) sanitized.liveUrl = safeLive.value;
  if (safeRepo.value !== undefined) sanitized.repoUrl = safeRepo.value;

  return { ok: true, data: sanitized };
}

export function sanitizeAndValidatePortfolio(
  value: unknown
): { ok: true; data: PortfolioData } | { ok: false; error: string } {
  if (!isPlainObject(value)) {
    return { ok: false, error: 'Portfolio payload must be an object.' };
  }

  const profileRes = sanitizeProfile(value.profile);
  if (!profileRes.ok) return profileRes;

  const contactRes = sanitizeContact(value.contact);
  if (!contactRes.ok) return contactRes;

  if (
    !Array.isArray(value.projects) ||
    !Array.isArray(value.services) ||
    !Array.isArray(value.process) ||
    !Array.isArray(value.experience) ||
    !Array.isArray(value.skills)
  ) {
    return { ok: false, error: 'Portfolio sections must be arrays.' };
  }

  const projects: ProjectItem[] = [];
  const seenProjectIds = new Set<string>();
  for (let i = 0; i < value.projects.length; i += 1) {
    const res = sanitizeProject(value.projects[i], i);
    if (!res.ok) return res;
    const normalizedId = res.data.id.trim();
    if (seenProjectIds.has(normalizedId)) {
      return {
        ok: false,
        error: `Duplicate project id "${normalizedId}" at project #${i + 1}.`,
      };
    }
    seenProjectIds.add(normalizedId);
    projects.push(res.data);
  }

  const services: ServiceItem[] = [];
  for (let i = 0; i < value.services.length; i += 1) {
    const s = value.services[i];
    if (
      !isPlainObject(s) ||
      !isString(s.index) ||
      !isNonEmptyString(s.title) ||
      !isNonEmptyString(s.description) ||
      !isStringArray(s.deliverables) ||
      !isString(s.timeline)
    ) {
      return { ok: false, error: `Service #${i + 1} has invalid fields.` };
    }
    services.push({ index: s.index, title: s.title, description: s.description, deliverables: [...s.deliverables], timeline: s.timeline });
  }

  const process: ProcessStep[] = [];
  for (let i = 0; i < value.process.length; i += 1) {
    const step = value.process[i];
    if (!isPlainObject(step) || !isNonEmptyString(step.step) || !isNonEmptyString(step.title) || !isNonEmptyString(step.description)) {
      return { ok: false, error: `Process step #${i + 1} has invalid fields.` };
    }
    process.push({ step: step.step, title: step.title, description: step.description });
  }

  const experience: ExperienceItem[] = [];
  for (let i = 0; i < value.experience.length; i += 1) {
    const e = value.experience[i];
    if (
      !isPlainObject(e) ||
      !isNonEmptyString(e.period) ||
      !isNonEmptyString(e.role) ||
      !isNonEmptyString(e.organization) ||
      !isString(e.location) ||
      !isString(e.summary) ||
      !isStringArray(e.achievements)
    ) {
      return { ok: false, error: `Experience #${i + 1} has invalid fields.` };
    }
    experience.push({ period: e.period, role: e.role, organization: e.organization, location: e.location, summary: e.summary, achievements: [...e.achievements] });
  }

  const skills: SkillGroup[] = [];
  for (let i = 0; i < value.skills.length; i += 1) {
    const g = value.skills[i];
    if (!isPlainObject(g) || !isNonEmptyString(g.category) || !isStringArray(g.items)) {
      return { ok: false, error: `Skill group #${i + 1} has invalid fields.` };
    }
    skills.push({ category: g.category, items: [...g.items] });
  }

  const sanitized: PortfolioData = {
    profile: profileRes.data,
    projects,
    services,
    process,
    experience,
    skills,
    contact: contactRes.data,
  };

  const byteSize = new TextEncoder().encode(JSON.stringify(sanitized)).length;
  if (byteSize > MAX_PORTFOLIO_BYTES) {
    return { ok: false, error: 'Portfolio data exceeds 1 MB size limit.' };
  }

  return { ok: true, data: sanitized };
}

export function isValidPortfolioData(value: unknown): value is PortfolioData {
  return sanitizeAndValidatePortfolio(value).ok;
}
