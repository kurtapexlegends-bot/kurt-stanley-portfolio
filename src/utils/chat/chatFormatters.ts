import type {
  ExperienceItem,
  PortfolioData,
  ProjectItem,
  ServiceItem,
} from '../../data/portfolio';
import { safeHref } from '../url';
import {
  EDUCATION_REGEX,
  getFirstName,
  shortProjectTitle,
  type ChatAction,
  type ChatResponse,
} from './chatTypes';

export function formatSingleProjectReply(
  project: ProjectItem,
  data: PortfolioData
): ChatResponse {
  const shortTitle = shortProjectTitle(project.title);
  const lines = [
    `${project.title} (${project.category} · ${project.year})`,
    `${project.summary}`,
  ];

  if (project.problem.trim()) {
    lines.push(`Problem: ${project.problem.trim()}`);
  }
  if (project.approach.trim()) {
    lines.push(`Approach: ${project.approach.trim()}`);
  }

  lines.push(
    `Role & timeline: ${project.role}, ${project.timeline}.`,
    `Outcome: ${project.outcome}.`,
    `Stack: ${project.stack.join(', ')}.`
  );

  if (project.highlights.length > 0) {
    lines.push(`Key highlight: ${project.highlights[0]}.`);
  }

  const actions: ChatAction[] = [
    { type: 'project', projectId: project.id, label: `Open ${shortTitle}` },
  ];

  if (data.services.length > 0) {
    actions.push({
      type: 'inquire',
      serviceTitle: `Role or project similar to ${shortTitle}`,
      label: 'Inquire about similar work',
    });
  }

  return { text: lines.join('\n\n'), actions };
}

export interface AvailabilityQueryFlags {
  asksNotice?: boolean;
  asksCompensation?: boolean;
  asksOverlap?: boolean;
  asksFullTimeOrContract?: boolean;
}

const OVERLAP_WINDOW_TEXT =
  'Core APAC/EU overlap (9am–7pm UTC+8), plus evening flexibility for US East mornings (8am–11am EST / 9pm–12am PHT)';

const PRICING_SUMMARY_TEXT =
  'Open to OJT / Internship opportunities as well as scope-based freelance and remote project engagements.';

function buildContactActions(data: PortfolioData): ChatAction[] {
  const actions: ChatAction[] = [];
  if (safeHref(data.profile.resumeUrl, { httpsOrRootOnly: true })) {
    actions.push({ type: 'resume', label: 'Download Resume' });
  }
  actions.push(
    { type: 'copy-email', label: 'Copy Email' },
    { type: 'scroll', sectionId: 'contact', label: 'Go to Contact' }
  );
  return actions;
}

export function formatBioAvailabilityReply(
  data: PortfolioData,
  flags: AvailabilityQueryFlags = {}
): ChatResponse {
  const { profile } = data;
  const lines = [
    `${profile.name} is a ${profile.role} and 4th-year BSIT student based in ${profile.location} (${profile.timezone}).`,
    `Availability: ${profile.availabilityLabel}.`,
    `Timezone overlap (${profile.timezone}): ${OVERLAP_WINDOW_TEXT}.`,
  ];

  if (flags.asksNotice) {
    lines.push(
      `Start date: Currently completing 4th-year BSIT coursework at NCST and available to begin OJT / Internship or remote project onboarding immediately.`
    );
  }

  if (flags.asksCompensation) {
    lines.push(
      `OJT & freelance terms: ${PRICING_SUMMARY_TEXT} Rates or internship allowances are discussed transparently based on schedule and scope.`
    );
  }

  if (!flags.asksNotice && !flags.asksCompensation && !flags.asksOverlap) {
    lines.push(
      `${profile.headline} ${profile.intro}`,
      `Core focus: ${profile.focusSummary}.`
    );
  } else if (flags.asksFullTimeOrContract && !flags.asksNotice && !flags.asksCompensation) {
    lines.push(`Core focus: ${profile.focusSummary}.`);
  }

  return {
    text: lines.join('\n\n'),
    actions: buildContactActions(data),
  };
}

export function formatRemoteReadinessReply(data: PortfolioData): ChatResponse {
  const { profile } = data;
  const firstName = getFirstName(profile.name);
  const lines = [
    `Remote & OJT readiness: ${firstName} is based in ${profile.location} (${profile.timezone}) and works seamlessly with local Cavite/Manila teams (hybrid/on-site for OJT) or async remote engineering teams.`,
    `Collaboration & overlap: Fluent in written and spoken English for PR reviews, technical docs, and standups. ${OVERLAP_WINDOW_TEXT}.`,
  ];

  return {
    text: lines.join('\n\n'),
    actions: buildContactActions(data),
  };
}

export function formatTechStackReply(data: PortfolioData): ChatResponse {
  const groupsText = data.skills
    .map((group) => `• ${group.category}: ${group.items.join(', ')}`)
    .join('\n');

  const text = [
    `Core focus: ${data.profile.focusSummary}.`,
    groupsText,
  ].join('\n\n');

  const actions: ChatAction[] = [];
  if (safeHref(data.profile.resumeUrl, { httpsOrRootOnly: true })) {
    actions.push({ type: 'resume', label: 'Download Resume' });
  }
  actions.push({
    type: 'scroll',
    sectionId: 'experience',
    label: 'View Skills & Experience',
  });

  return { text, actions };
}

export function formatExperienceReply(
  data: PortfolioData,
  educationOnly: boolean,
  matchedEntries?: ExperienceItem[]
): ChatResponse {
  const firstName = getFirstName(data.profile.name);
  const entries = matchedEntries
    ? matchedEntries
    : educationOnly
      ? data.experience.filter(
          (item) =>
            EDUCATION_REGEX.test(item.role) ||
            EDUCATION_REGEX.test(item.organization)
        )
      : data.experience;

  const list = entries.length > 0 ? entries : data.experience;
  const formattedEntries = list
    .map((item) => {
      const topAchievement = item.achievements[0]
        ? ` — ${item.achievements[0]}`
        : '';
      return `• ${item.role} at ${item.organization} (${item.period}, ${item.location}): ${item.summary}${topAchievement}`;
    })
    .join('\n\n');

  const heading = matchedEntries
    ? `Matching background for ${firstName}:`
    : educationOnly
      ? `${firstName}'s academic background:`
      : `${firstName}'s ${data.profile.role} experience (${data.profile.focusSummary}) — ${data.profile.intro}`;

  const resumeAvailable = Boolean(
    safeHref(data.profile.resumeUrl, { httpsOrRootOnly: true })
  );
  const actions: ChatAction[] = resumeAvailable
    ? [
        { type: 'resume', label: 'Download Resume' },
        { type: 'scroll', sectionId: 'experience', label: 'Go to Experience' },
      ]
    : [
        { type: 'copy-email', label: 'Copy Email' },
        { type: 'scroll', sectionId: 'experience', label: 'Go to Experience' },
      ];

  return {
    text: resumeAvailable
      ? `${heading}\n\n${formattedEntries}`
      : `${heading}\n\n${formattedEntries}\n\nResume PDF is available on request via ${data.contact.email}.`,
    actions,
  };
}

export function formatProjectsOverviewReply(data: PortfolioData): ChatResponse {
  const firstName = getFirstName(data.profile.name);
  const featured = data.projects.slice(0, 4);
  const listText = featured
    .map((p) => `• ${p.title} (${p.category}, ${p.year}) — ${p.outcome}.`)
    .join('\n');

  const actions: ChatAction[] = featured.map((p) => ({
    type: 'project',
    projectId: p.id,
    label: shortProjectTitle(p.title),
  }));
  actions.push({ type: 'scroll', sectionId: 'work', label: 'Scroll to Work' });

  return {
    text: `Here are ${firstName}'s featured case studies:\n\n${listText}`,
    actions,
  };
}

export function formatServicesReply(
  data: PortfolioData,
  asksPricing: boolean,
  asksProcess: boolean,
  matchedServices?: ServiceItem[]
): ChatResponse {
  const serviceList =
    matchedServices && matchedServices.length > 0
      ? matchedServices
      : data.services;
  const servicesText = serviceList
    .map((s) => `• ${s.title} (${s.timeline}): ${s.description}`)
    .join('\n');

  const processText = data.process
    .map((step) => `• ${step.step} — ${step.title}: ${step.description}`)
    .join('\n');

  const sections: string[] = [];
  if (asksPricing) {
    sections.push(`Pricing & contracts: ${PRICING_SUMMARY_TEXT}`);
  }
  if (!asksProcess || asksPricing || matchedServices) {
    sections.push(`Services & typical timelines:\n${servicesText}`);
  }
  if (!matchedServices && (asksProcess || data.process.length > 0)) {
    sections.push(`How projects run:\n${processText}`);
  }
  sections.push(
    `Availability & overlap (${data.profile.timezone}): ${data.profile.availabilityLabel}. ${OVERLAP_WINDOW_TEXT}.`
  );

  const actions: ChatAction[] = serviceList.slice(0, 3).map((s) => ({
    type: 'inquire',
    serviceTitle: s.title,
    label: `Inquire: ${s.title}`,
  }));
  actions.push({ type: 'scroll', sectionId: 'services', label: 'View Services' });

  return { text: sections.join('\n\n'), actions };
}

export function formatContactReply(data: PortfolioData): ChatResponse {
  const { contact, profile } = data;
  const githubHref = safeHref(contact.githubUrl);
  const linkedinHref = safeHref(contact.linkedinUrl);

  const linkLines: string[] = [`Email: ${contact.email}`];
  if (githubHref) linkLines.push(`GitHub: ${githubHref}`);
  if (linkedinHref) linkLines.push(`LinkedIn: ${linkedinHref}`);

  const resumeAvailable = Boolean(
    safeHref(data.profile.resumeUrl, { httpsOrRootOnly: true })
  );
  const text = [
    `${profile.availabilityLabel}. ${contact.subtext}`,
    linkLines.join('\n'),
    ...(resumeAvailable ? [] : ['Resume PDF: Available on request via email or LinkedIn.']),
  ].join('\n\n');

  return {
    text,
    actions: buildContactActions(data),
  };
}
