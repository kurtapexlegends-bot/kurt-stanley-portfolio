import type {
  ExperienceItem,
  PortfolioData,
  ServiceItem,
} from '../../data/portfolio';
import { safeHref } from '../url';
import { buildInquiryDraft, getFollowUpsForContext } from './chatFollowUps';
import {
  RESUME_FACTS,
  type GitHubStatsSummary,
} from './chatResumeFacts';
import {
  EDUCATION_REGEX,
  getFirstName,
  shortProjectTitle,
  type ChatAction,
  type ChatResponse,
} from './chatTypes';

const PRICING_SUMMARY_TEXT =
  `Open to ${RESUME_FACTS.ojtHours}-hour OJT / Internship (from ${RESUME_FACTS.ojtStart}) and scope-based freelance or remote builds.`;

function buildContactActions(data: PortfolioData, draftTopic?: string): ChatAction[] {
  const actions: ChatAction[] = [];
  if (safeHref(data.profile.resumeUrl, { httpsOrRootOnly: true })) {
    actions.push({ type: 'resume', label: 'Preview Resume' });
  }
  actions.push(
    {
      type: 'inquire',
      serviceTitle: 'OJT / Full-Stack Inquiry',
      customMessage: buildInquiryDraft(draftTopic ?? 'OJT or project collaboration'),
      label: 'Draft Inquiry',
    },
    { type: 'copy-email', label: 'Copy Email' },
    { type: 'scroll', sectionId: 'contact', label: 'Go to Contact' }
  );
  return actions;
}

function finalizeResponse(
  response: Omit<ChatResponse, 'followUps'>,
  data: PortfolioData
): ChatResponse {
  return {
    ...response,
    followUps: getFollowUpsForContext(response.nextContext, data),
  };
}

export function formatGreetingReply(data: PortfolioData): ChatResponse {
  const firstName = getFirstName(data.profile.name);
  return finalizeResponse(
    {
      text: `Hey — ask me anything about ${firstName}'s projects, system architectures, tech stack, or ${RESUME_FACTS.ojtHours}-hour OJT availability.`,
      nextContext: {},
    },
    data
  );
}

export function formatThanksReply(data: PortfolioData): ChatResponse {
  const firstName = getFirstName(data.profile.name);
  return finalizeResponse(
    {
      text: `Anytime! Let me know if you want to inspect another system diagram or reach out to ${firstName} directly.`,
      actions: [
        { type: 'copy-email', label: 'Copy Email' },
        { type: 'scroll', sectionId: 'contact', label: 'Go to Contact' },
      ],
      nextContext: { lastTopic: 'contact' },
    },
    data
  );
}

export function formatWhyHireReply(
  data: PortfolioData,
  githubStats?: GitHubStatsSummary | null
): ChatResponse {
  const firstName = getFirstName(data.profile.name);
  const githubLine = githubStats
    ? `• Active Shipping Cadence: ${githubStats.totalContributions} GitHub contributions across ${githubStats.activeDays} active days (${githubStats.longestStreak}-day longest streak).`
    : '• Active Shipping Cadence: Verified multi-repo full-stack builds plus VS Code/Electron developer tools.';

  const text = [
    `Why ${firstName} fits an OJT / Full-Stack Engineering team:`,
    `• Solo End-to-End Execution: Engineered LikhangKamay as ${RESUME_FACTS.capstoneRole} — 490 automated tests (3,281 assertions) live on Vercel + Neon PostgreSQL.`,
    '• Production Engineering Discipline: Built strict hub_id multi-tenancy, Spatie RBAC, FIFO inventory/payroll ACID transactions, and 128 passing tests in Pastil ni Liling.',
    githubLine,
    `• Ready for Onboarding: Seeking a ${RESUME_FACTS.ojtHours}-hour OJT starting ${RESUME_FACTS.ojtStart} (${RESUME_FACTS.workModes}).`,
  ].join('\n');

  return finalizeResponse(
    {
      text,
      actions: buildContactActions(data, `${RESUME_FACTS.ojtHours}-hour OJT / Full-Stack engineering fit`),
      nextContext: { lastTopic: 'why-hire' },
    },
    data
  );
}

export function formatGitHubActivityReply(
  data: PortfolioData,
  githubStats?: GitHubStatsSummary | null
): ChatResponse {
  const firstName = getFirstName(data.profile.name);
  const githubHref = safeHref(data.contact.githubUrl);
  const text = githubStats
    ? `${firstName}'s live GitHub activity (@${githubStats.username || 'kurtapexlegends-bot'}): ${githubStats.totalContributions} contributions across ${githubStats.activeDays} active days over the past year (current streak: ${githubStats.currentStreak} days, longest streak: ${githubStats.longestStreak} days).`
    : `You can inspect ${firstName}'s commits, repositories, and contribution graph directly in the Experience section or on GitHub.`;

  const actions: ChatAction[] = [
    { type: 'scroll', sectionId: 'experience', label: 'View Activity Graph' },
  ];
  if (githubHref) {
    actions.push({ type: 'external', url: githubHref, label: 'GitHub Profile' });
  }
  return finalizeResponse(
    { text, actions, nextContext: { lastTopic: 'github' } },
    data
  );
}

export function formatTechStackReply(data: PortfolioData): ChatResponse {
  const groupsText = data.skills
    .map((group) => `• ${group.category}: ${group.items.join(', ')}`)
    .join('\n');
  const actions: ChatAction[] = [];
  if (safeHref(data.profile.resumeUrl, { httpsOrRootOnly: true })) {
    actions.push({ type: 'resume', label: 'Preview Resume' });
  }
  actions.push({ type: 'scroll', sectionId: 'experience', label: 'View Skills & Experience' });

  return finalizeResponse(
    {
      text: `Core focus: ${data.profile.focusSummary}.\n\n${groupsText}`,
      actions,
      nextContext: { lastTopic: 'stack' },
    },
    data
  );
}

export function formatSkillGapReply(
  missingTech: string,
  data: PortfolioData
): ChatResponse {
  const firstName = getFirstName(data.profile.name);
  const coreHighlights = data.skills
    .flatMap((g) => g.items.slice(0, 2))
    .slice(0, 6)
    .join(', ');
  return finalizeResponse(
    {
      text: `${missingTech} isn't listed in ${firstName}'s current portfolio stack.\n\nHis production work centers on ${data.profile.focusSummary} (${coreHighlights}).`,
      actions: buildContactActions(data, `Question about ${missingTech} & stack fit`),
      nextContext: { lastTopic: 'stack' },
    },
    data
  );
}

export interface AvailabilityQueryFlags {
  asksNotice?: boolean;
  asksCompensation?: boolean;
  asksOverlap?: boolean;
  asksFullTimeOrContract?: boolean;
}

export function formatBioAvailabilityReply(
  data: PortfolioData,
  flags: AvailabilityQueryFlags = {}
): ChatResponse {
  const { profile } = data;
  const lines = [
    `${RESUME_FACTS.fullName} is a ${profile.role} and ${RESUME_FACTS.degree} student at ${RESUME_FACTS.school} (Expected graduation: ${RESUME_FACTS.expectedGraduation}).`,
    `Status: Seeking a ${RESUME_FACTS.ojtHours}-hour OJT/Internship starting ${RESUME_FACTS.ojtStart} — ${RESUME_FACTS.workModes}.\nOverlap (${profile.timezone}): ${RESUME_FACTS.overlapWindow}.`,
  ];

  if (flags.asksNotice) {
    lines.push(
      `Start date: Ready for ${RESUME_FACTS.ojtHours}-hour OJT onboarding starting ${RESUME_FACTS.ojtStart} or immediate part-time/project scoping.`
    );
  }
  if (flags.asksCompensation) {
    lines.push(`Terms: ${PRICING_SUMMARY_TEXT}`);
  }
  if (flags.asksFullTimeOrContract && !flags.asksNotice && !flags.asksCompensation) {
    lines.push(`Target roles: ${RESUME_FACTS.targetRoles.join(', ')}.`);
  }

  return finalizeResponse(
    {
      text: lines.join('\n\n'),
      actions: buildContactActions(data, `${RESUME_FACTS.ojtHours}-hour OJT / Internship availability`),
      nextContext: { lastTopic: 'availability' },
    },
    data
  );
}

export function formatRemoteReadinessReply(data: PortfolioData): ChatResponse {
  const firstName = getFirstName(data.profile.name);
  return finalizeResponse(
    {
      text: `${firstName} is based in ${data.profile.location} (${data.profile.timezone}) — available for ${RESUME_FACTS.workModes}.\n\nCommunication & overlap: Fluent written/spoken English, ${RESUME_FACTS.overlapWindow}.`,
      actions: buildContactActions(data, 'Remote / hybrid collaboration'),
      nextContext: { lastTopic: 'availability' },
    },
    data
  );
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
      const topAchievement = item.achievements[0] ? ` — ${item.achievements[0]}` : '';
      return `• ${item.role} at ${item.organization} (${item.period}): ${item.summary}${topAchievement}`;
    })
    .join('\n\n');

  const extraSection = educationOnly
    ? `\n\nCoursework: ${RESUME_FACTS.coursework.join(', ')}.\n2026 Seminars: ${RESUME_FACTS.seminars.join('; ')}.`
    : `\n\n2026 Seminars: ${RESUME_FACTS.seminars.join('; ')}.`;

  const heading = matchedEntries
    ? `Matching background for ${firstName}:`
    : educationOnly
      ? `${firstName}'s academic background (Expected ${RESUME_FACTS.expectedGraduation}):`
      : `${firstName}'s ${data.profile.role} experience (${RESUME_FACTS.capstoneRole}):`;

  const resumeAvailable = Boolean(safeHref(data.profile.resumeUrl, { httpsOrRootOnly: true }));
  const actions: ChatAction[] = resumeAvailable
    ? [
        { type: 'resume', label: 'Preview Resume' },
        { type: 'scroll', sectionId: 'experience', label: 'Go to Experience' },
      ]
    : [
        { type: 'copy-email', label: 'Copy Email' },
        { type: 'scroll', sectionId: 'experience', label: 'Go to Experience' },
      ];

  return finalizeResponse(
    {
      text: `${heading}\n\n${formattedEntries}${extraSection}`,
      actions,
      nextContext: { lastTopic: 'experience' },
    },
    data
  );
}

export function formatServicesReply(
  data: PortfolioData,
  asksPricing: boolean,
  asksProcess: boolean,
  matchedServices?: ServiceItem[]
): ChatResponse {
  const serviceList =
    matchedServices && matchedServices.length > 0 ? matchedServices : data.services;
  const servicesText = serviceList
    .map((s) => `• ${s.title} (${s.timeline}): ${s.description}`)
    .join('\n');
  const processText = data.process
    .map((step) => `• ${step.step} — ${step.title}: ${step.description}`)
    .join('\n');

  const sections: string[] = [];
  if (asksPricing) sections.push(`Terms: ${PRICING_SUMMARY_TEXT}`);
  if (!asksProcess || asksPricing || matchedServices) {
    sections.push(`Services & timelines:\n${servicesText}`);
  }
  if (!matchedServices && asksProcess && data.process.length > 0) {
    sections.push(`Workflow:\n${processText}`);
  }

  const actions: ChatAction[] = serviceList.slice(0, 2).map((s) => ({
    type: 'inquire',
    serviceTitle: s.title,
    customMessage: buildInquiryDraft(s.title),
    label: `Inquire: ${s.title}`,
  }));
  actions.push({ type: 'scroll', sectionId: 'services', label: 'View Services' });

  return finalizeResponse(
    { text: sections.join('\n\n'), actions, nextContext: { lastTopic: 'services' } },
    data
  );
}

export function formatContactReply(data: PortfolioData): ChatResponse {
  const { contact } = data;
  const githubHref = safeHref(contact.githubUrl);
  const linkedinHref = safeHref(contact.linkedinUrl);
  const linkLines: string[] = [`Email: ${contact.email}`];
  if (githubHref) linkLines.push(`GitHub: ${githubHref}`);
  if (linkedinHref) linkLines.push(`LinkedIn: ${linkedinHref}`);

  const actions = buildContactActions(data, 'OJT or project inquiry');
  if (githubHref) actions.push({ type: 'external', url: githubHref, label: 'GitHub' });
  if (linkedinHref && actions.length < 4) {
    actions.push({ type: 'external', url: linkedinHref, label: 'LinkedIn' });
  }

  return finalizeResponse(
    {
      text: `Open for ${RESUME_FACTS.ojtHours}-hour OJT (${RESUME_FACTS.ojtStart}) & select freelance builds.\n\n${linkLines.join('\n')}`,
      actions: actions.slice(0, 4),
      nextContext: { lastTopic: 'contact' },
    },
    data
  );
}

export function formatResumeReply(data: PortfolioData): ChatResponse {
  const { profile, projects } = data;
  const topProject = projects[0];
  const summaryLines = [
    `${RESUME_FACTS.fullName} — ${profile.role} (${RESUME_FACTS.degree}, ${RESUME_FACTS.school}, Expected ${RESUME_FACTS.expectedGraduation}).`,
    `OJT Readiness: ${RESUME_FACTS.ojtHours} hours starting ${RESUME_FACTS.ojtStart} (${RESUME_FACTS.workModes}). Core stack: ${profile.focusSummary}.`,
  ];
  if (topProject) {
    summaryLines.push(
      `Capstone (${RESUME_FACTS.capstoneRole}): ${shortProjectTitle(topProject.title)} — ${topProject.outcome}.`
    );
  }

  const actions: ChatAction[] = [];
  if (safeHref(profile.resumeUrl, { httpsOrRootOnly: true })) {
    actions.push({ type: 'resume', label: 'Preview Resume' });
  }
  actions.push(
    {
      type: 'inquire',
      serviceTitle: 'OJT / Internship Opportunity',
      customMessage: buildInquiryDraft(`${RESUME_FACTS.ojtHours}-hour OJT resume review`),
      label: 'Send OJT Inquiry',
    },
    { type: 'copy-email', label: 'Copy Email' }
  );

  return finalizeResponse(
    {
      text: summaryLines.join('\n\n'),
      actions,
      nextContext: { lastTopic: 'experience' },
    },
    data
  );
}
