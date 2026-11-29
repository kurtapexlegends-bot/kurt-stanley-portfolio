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

export type ProjectReplyAspect = 'overview' | 'stack' | 'details' | 'links';

const OVERLAP_WINDOW_TEXT =
  '9am–7pm UTC+8 (APAC/EU) with evening flexibility for US East mornings.';

const PRICING_SUMMARY_TEXT =
  'Open to OJT / Internship opportunities and scope-based freelance or remote builds.';

function buildContactActions(data: PortfolioData): ChatAction[] {
  const actions: ChatAction[] = [];
  if (safeHref(data.profile.resumeUrl, { httpsOrRootOnly: true })) {
    actions.push({ type: 'resume', label: 'Preview Resume' });
  }
  actions.push(
    { type: 'copy-email', label: 'Copy Email' },
    { type: 'scroll', sectionId: 'contact', label: 'Go to Contact' }
  );
  return actions;
}

export function formatGreetingReply(data: PortfolioData): ChatResponse {
  const firstName = getFirstName(data.profile.name);
  return {
    text: `Hey — ask me anything about ${firstName}'s projects, tech stack, experience, or OJT availability.`,
    nextContext: {},
  };
}

export function formatThanksReply(data: PortfolioData): ChatResponse {
  const firstName = getFirstName(data.profile.name);
  return {
    text: `Anytime! Let me know if you'd like to inspect another build or reach out to ${firstName} directly.`,
    actions: [
      { type: 'copy-email', label: 'Copy Email' },
      { type: 'scroll', sectionId: 'contact', label: 'Go to Contact' },
    ],
  };
}

function describeProjectMedia(project: ProjectItem): string | null {
  const galleryCount = project.gallery?.length ?? 0;
  const hasWalkthrough = Boolean(
    safeHref(project.walkthroughUrl, { httpsOrRootOnly: true })
  );
  if (galleryCount > 1 && hasWalkthrough) {
    return `${galleryCount} interactive screens & a walkthrough video`;
  }
  if (galleryCount > 1) {
    return `${galleryCount} interactive screens`;
  }
  if (hasWalkthrough) {
    return 'interactive walkthrough video';
  }
  return null;
}

export function formatSingleProjectReply(
  project: ProjectItem,
  data: PortfolioData,
  aspect: ProjectReplyAspect = 'overview'
): ChatResponse {
  const shortTitle = shortProjectTitle(project.title);
  const liveHref = safeHref(project.liveUrl);
  const repoHref = safeHref(project.repoUrl);
  const mediaSummary = describeProjectMedia(project);

  const actions: ChatAction[] = [
    { type: 'project', projectId: project.id, label: `Open ${shortTitle}` },
  ];
  if (liveHref) {
    actions.push({ type: 'external', url: liveHref, label: 'Live Demo' });
  }
  if (repoHref) {
    actions.push({ type: 'external', url: repoHref, label: 'GitHub' });
  }
  if (aspect === 'details' && data.services.length > 0) {
    actions.push({
      type: 'inquire',
      serviceTitle: `Role or project similar to ${shortTitle}`,
      label: 'Inquire Similar Work',
    });
  }

  if (aspect === 'stack') {
    return {
      text: `${shortTitle} (${project.category} · ${project.year}) uses ${project.stack.length} technologies:\n${project.stack.join(', ')}.`,
      actions,
      nextContext: { lastProjectId: project.id, lastTopic: 'project' },
    };
  }

  if (aspect === 'details') {
    const lines: string[] = [`${shortTitle} architecture & build notes:`];
    if (project.problem.trim()) {
      lines.push(`Problem: ${project.problem.trim()}`);
    }
    if (project.approach.trim()) {
      lines.push(`Approach: ${project.approach.trim()}`);
    }
    const highlights = project.highlights.slice(0, 3).filter(Boolean);
    if (highlights.length > 0) {
      lines.push(
        `Highlights:\n${highlights.map((item) => `• ${item}`).join('\n')}`
      );
    }
    if (project.gallery && project.gallery.length > 1) {
      lines.push(
        `Screens (${project.gallery.length}): ${project.gallery.map((g) => g.label).join(', ')}.`
      );
    }
    if (safeHref(project.walkthroughUrl, { httpsOrRootOnly: true })) {
      lines.push('Walkthrough: Includes an interactive walkthrough video in the case study drawer.');
    }
    return {
      text: lines.join('\n\n'),
      actions,
      nextContext: { lastProjectId: project.id, lastTopic: 'project' },
    };
  }

  if (aspect === 'links') {
    const lines: string[] = [
      liveHref
        ? `${shortTitle} is deployed live.`
        : `Links & source details for ${shortTitle}:`,
      `Live Site: ${liveHref || 'Private / local showcase'}`,
      `Repository: ${repoHref || 'Available on request'}`,
    ];
    if (mediaSummary) {
      lines.push(`Drawer Preview: ${mediaSummary}`);
    }
    return {
      text: lines.join('\n'),
      actions,
      nextContext: { lastProjectId: project.id, lastTopic: 'project' },
    };
  }

  const metaLines = [
    `Role: ${project.role} (${project.timeline})`,
    `Outcome: ${project.outcome}`,
    `Stack: ${project.stack.join(', ')}`,
  ];
  if (mediaSummary) {
    metaLines.push(`Preview: ${mediaSummary} in the case study drawer.`);
  }

  return {
    text: [
      `${project.title} (${project.category} · ${project.year})`,
      project.summary,
      metaLines.join('\n'),
    ].join('\n\n'),
    actions,
    nextContext: { lastProjectId: project.id, lastTopic: 'project' },
  };
}

export function formatProjectsOverviewReply(
  data: PortfolioData,
  excludeProjectId?: string
): ChatResponse {
  const firstName = getFirstName(data.profile.name);
  const pool = excludeProjectId
    ? data.projects.filter((p) => p.id !== excludeProjectId)
    : data.projects;
  const featured = pool.slice(0, 6);
  const listText = featured
    .map((p) => `• ${p.title} (${p.category}, ${p.year}) — ${p.outcome}.`)
    .join('\n');

  const actions: ChatAction[] = featured.map((p) => ({
    type: 'project',
    projectId: p.id,
    label: shortProjectTitle(p.title),
  }));
  actions.push({ type: 'scroll', sectionId: 'work', label: 'Browse Work' });

  return {
    text: excludeProjectId
      ? `Here are ${firstName}'s other featured builds:\n\n${listText}`
      : `Here are ${firstName}'s featured builds:\n\n${listText}`,
    actions,
    nextContext: { lastTopic: 'project' },
  };
}

export function formatTechStackReply(data: PortfolioData): ChatResponse {
  const groupsText = data.skills
    .map((group) => `• ${group.category}: ${group.items.join(', ')}`)
    .join('\n');

  const actions: ChatAction[] = [];
  if (safeHref(data.profile.resumeUrl, { httpsOrRootOnly: true })) {
    actions.push({ type: 'resume', label: 'Preview Resume' });
  }
  actions.push({
    type: 'scroll',
    sectionId: 'experience',
    label: 'View Skills & Experience',
  });

  return {
    text: `Core focus: ${data.profile.focusSummary}.\n\n${groupsText}`,
    actions,
    nextContext: { lastTopic: 'stack' },
  };
}

export function formatSkillGapReply(
  missingTech: string,
  data: PortfolioData
): ChatResponse {
  const firstName = getFirstName(data.profile.name);
  return {
    text: `${missingTech} isn't listed in ${firstName}'s current portfolio stack.\n\nHis production work centers on ${data.profile.focusSummary} (Laravel 12, React/Next.js, TypeScript, Node.js, PostgreSQL, and Supabase).`,
    actions: buildContactActions(data),
  };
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
    `${profile.name} is a ${profile.role} and 4th-year BSIT student based in ${profile.location} (${profile.timezone}).`,
    `Status: ${profile.availabilityLabel}\nOverlap (${profile.timezone}): ${OVERLAP_WINDOW_TEXT}`,
  ];

  if (flags.asksNotice) {
    lines.push(
      'Start date: Completing 4th-year BSIT coursework at NCST and ready to start OJT / internship or remote project onboarding immediately.'
    );
  }
  if (flags.asksCompensation) {
    lines.push(
      `Terms: ${PRICING_SUMMARY_TEXT} Rates or internship allowances depend on schedule and scope.`
    );
  }
  if (flags.asksFullTimeOrContract && !flags.asksNotice && !flags.asksCompensation) {
    lines.push(`Core focus: ${profile.focusSummary}.`);
  }

  return {
    text: lines.join('\n\n'),
    actions: buildContactActions(data),
    nextContext: { lastTopic: 'availability' },
  };
}

export function formatRemoteReadinessReply(data: PortfolioData): ChatResponse {
  const { profile } = data;
  const firstName = getFirstName(profile.name);
  return {
    text: `${firstName} is based in ${profile.location} (${profile.timezone}) — available on-site/hybrid in Cavite & Metro Manila for OJT or remotely for async teams.\n\nCommunication & overlap: Fluent written/spoken English, ${OVERLAP_WINDOW_TEXT}`,
    actions: buildContactActions(data),
    nextContext: { lastTopic: 'availability' },
  };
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
      return `• ${item.role} at ${item.organization} (${item.period}): ${item.summary}${topAchievement}`;
    })
    .join('\n\n');

  const heading = matchedEntries
    ? `Matching background for ${firstName}:`
    : educationOnly
      ? `${firstName}'s academic background:`
      : `${firstName}'s ${data.profile.role} experience (${data.profile.focusSummary}):`;

  const resumeAvailable = Boolean(
    safeHref(data.profile.resumeUrl, { httpsOrRootOnly: true })
  );
  const actions: ChatAction[] = resumeAvailable
    ? [
        { type: 'resume', label: 'Preview Resume' },
        { type: 'scroll', sectionId: 'experience', label: 'Go to Experience' },
      ]
    : [
        { type: 'copy-email', label: 'Copy Email' },
        { type: 'scroll', sectionId: 'experience', label: 'Go to Experience' },
      ];

  return {
    text: `${heading}\n\n${formattedEntries}`,
    actions,
    nextContext: { lastTopic: 'experience' },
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
    sections.push(`Terms: ${PRICING_SUMMARY_TEXT}`);
  }
  if (!asksProcess || asksPricing || matchedServices) {
    sections.push(`Services & timelines:\n${servicesText}`);
  }
  if (!matchedServices && asksProcess && data.process.length > 0) {
    sections.push(`Workflow:\n${processText}`);
  }

  const actions: ChatAction[] = serviceList.slice(0, 2).map((s) => ({
    type: 'inquire',
    serviceTitle: s.title,
    label: `Inquire: ${s.title}`,
  }));
  actions.push({ type: 'scroll', sectionId: 'services', label: 'View Services' });

  return {
    text: sections.join('\n\n'),
    actions,
    nextContext: { lastTopic: 'services' },
  };
}

export function formatContactReply(data: PortfolioData): ChatResponse {
  const { contact, profile } = data;
  const githubHref = safeHref(contact.githubUrl);
  const linkedinHref = safeHref(contact.linkedinUrl);

  const linkLines: string[] = [`Email: ${contact.email}`];
  if (githubHref) linkLines.push(`GitHub: ${githubHref}`);
  if (linkedinHref) linkLines.push(`LinkedIn: ${linkedinHref}`);

  const actions = buildContactActions(data);
  if (githubHref) actions.push({ type: 'external', url: githubHref, label: 'GitHub' });
  if (linkedinHref) actions.push({ type: 'external', url: linkedinHref, label: 'LinkedIn' });

  return {
    text: `${profile.availabilityLabel}. ${contact.subtext}\n\n${linkLines.join('\n')}`,
    actions,
    nextContext: { lastTopic: 'contact' },
  };
}

export function formatResumeReply(data: PortfolioData): ChatResponse {
  const { profile, projects } = data;
  const topProject = projects[0];
  const summaryLines = [
    `${profile.name} — ${profile.role} based in ${profile.location} (${profile.timezone}).`,
    `${profile.availabilityLabel}. Core stack: ${profile.focusSummary}.`,
  ];
  if (topProject) {
    summaryLines.push(
      `Featured build: ${shortProjectTitle(topProject.title)} — ${topProject.outcome}.`
    );
  }

  const actions: ChatAction[] = [];
  if (safeHref(profile.resumeUrl, { httpsOrRootOnly: true })) {
    actions.push({ type: 'resume', label: 'Preview Resume' });
  }
  actions.push(
    { type: 'copy-email', label: 'Copy Email' },
    { type: 'scroll', sectionId: 'experience', label: 'View Experience' }
  );

  return {
    text: summaryLines.join('\n\n'),
    actions,
    nextContext: { lastTopic: 'experience' },
  };
}
