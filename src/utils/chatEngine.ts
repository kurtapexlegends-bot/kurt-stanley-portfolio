import type { ExperienceItem, PortfolioData } from '../data/portfolio';
import { safeHref } from './url';
import {
  formatBioAvailabilityReply,
  formatContactReply,
  formatExperienceReply,
  formatGreetingReply,
  formatProjectsOverviewReply,
  formatRemoteReadinessReply,
  formatResumeReply,
  formatServicesReply,
  formatSingleProjectReply,
  formatSkillGapReply,
  formatTechStackReply,
  formatThanksReply,
} from './chat/chatFormatters';
import {
  buildSkillCatalog,
  EXTERNAL_TECH_GAPS,
  EXTRA_SHORT_STOP_WORDS,
  findMatchingProjectsByName,
  fuzzyHasToken,
  getFirstName,
  hasAnyKeyword,
  hasTerm,
  projectMatchesTerms,
  shortProjectTitle,
  STOP_WORDS,
  type ChatAction,
  type ChatConversationContext,
  type ChatResponse,
} from './chat/chatTypes';

export type {
  ChatAction,
  ChatConversationContext,
  ChatResponse,
} from './chat/chatTypes';

const GREETING_ONLY_REGEX =
  /^(?:hi|hello|hey|yo|sup|kumusta|good\s+(?:morning|afternoon|evening))[\s!?.]*$/i;

const THANKS_ONLY_REGEX =
  /^(?:thanks|thank\s+you|ty|cool|nice|awesome|got\s+it|great|ok|okay|noted)[\s!?.]*$/i;

function extractQueryTokens(queryLower: string): string[] {
  return queryLower
    .replace(/[^a-z0-9\s-]/g, ' ')
    .split(/\s+/)
    .filter(
      (token) =>
        token.length >= 3 &&
        !STOP_WORDS.has(token) &&
        !EXTRA_SHORT_STOP_WORDS.has(token)
    );
}

function findMatchingExperience(
  tokens: string[],
  experience: ExperienceItem[]
): ExperienceItem[] {
  if (tokens.length === 0) return [];
  return experience.filter((item) => {
    const corpus = [
      item.role,
      item.organization,
      item.location,
      item.period,
      item.summary,
      ...item.achievements,
    ]
      .join(' ')
      .toLowerCase();
    return tokens.some((token) => hasTerm(corpus, token));
  });
}

function searchCorpusFallback(
  query: string,
  tokens: string[],
  data: PortfolioData
): ChatResponse | null {
  if (tokens.length === 0) return null;

  const matchedProjects = data.projects.filter((project) => {
    const galleryCorpus = (project.gallery ?? []).flatMap((g) => [
      g.label,
      g.caption ?? '',
    ]);
    const corpus = [
      project.title,
      project.category,
      project.summary,
      project.problem,
      project.approach,
      project.outcome,
      ...project.stack,
      ...project.highlights,
      ...galleryCorpus,
      project.walkthroughUrl ? 'walkthrough video demo' : '',
    ]
      .join(' ')
      .toLowerCase();
    return tokens.some((token) => hasTerm(corpus, token));
  });

  if (matchedProjects.length > 0) {
    if (matchedProjects.length === 1) {
      return formatSingleProjectReply(matchedProjects[0], data, 'overview');
    }
    return {
      text: `Related case studies for "${query.trim()}":\n\n${matchedProjects
        .slice(0, 3)
        .map((p) => `• ${p.title} (${p.category}) — ${p.outcome}.`)
        .join('\n')}`,
      actions: matchedProjects.slice(0, 3).map((p) => ({
        type: 'project',
        projectId: p.id,
        label: `View ${shortProjectTitle(p.title)}`,
      })),
      nextContext: { lastTopic: 'project' },
    };
  }

  const matchedExperience = findMatchingExperience(tokens, data.experience);
  if (matchedExperience.length > 0) {
    return formatExperienceReply(data, false, matchedExperience);
  }

  const matchedServices = data.services.filter((service) => {
    const corpus = [
      service.title,
      service.description,
      service.timeline,
      ...service.deliverables,
    ]
      .join(' ')
      .toLowerCase();
    return tokens.some((token) => hasTerm(corpus, token));
  });

  if (matchedServices.length > 0) {
    return formatServicesReply(data, false, false, matchedServices);
  }

  return null;
}

export function generateChatReply(
  query: string,
  data: PortfolioData,
  context?: ChatConversationContext
): ChatResponse {
  const firstName = getFirstName(data.profile.name);
  const q = query.trim().toLowerCase();

  if (!q || GREETING_ONLY_REGEX.test(q)) {
    return formatGreetingReply(data);
  }

  if (THANKS_ONLY_REGEX.test(q)) {
    return formatThanksReply(data);
  }

  const namedProjects = findMatchingProjectsByName(q, data.projects);

  // Contextual follow-up on active project when no different project is named
  if (namedProjects.length === 0 && context?.lastProjectId) {
    const activeProject = data.projects.find(
      (p) => p.id === context.lastProjectId
    );
    if (activeProject) {
      if (
        hasAnyKeyword(q, [
          'other projects', 'what else', 'more projects',
          'another', 'other builds', 'next project', 'others',
        ])
      ) {
        return formatProjectsOverviewReply(data, activeProject.id);
      }
      if (
        hasAnyKeyword(q, [
          'stack', 'tech', 'built with', 'used', 'tools',
          'technologies', 'framework', 'frameworks', 'language',
          'languages', 'database', 'backend', 'frontend',
        ])
      ) {
        return formatSingleProjectReply(activeProject, data, 'stack');
      }
      if (
        hasAnyKeyword(q, [
          'problem', 'approach', 'how', 'architecture',
          'details', 'highlight', 'highlights', 'why',
          'challenge', 'features', 'outcome',
          'screens', 'screenshots', 'gallery', 'preview', 'mobile',
          'walkthrough', 'video',
        ])
      ) {
        return formatSingleProjectReply(activeProject, data, 'details');
      }
      if (
        hasAnyKeyword(q, [
          'live', 'demo', 'url', 'link', 'links',
          'github', 'repo', 'source', 'deployed', 'website', 'visit',
        ])
      ) {
        return formatSingleProjectReply(activeProject, data, 'links');
      }
    }
  }

  // Flagship / superlative build queries
  if (
    hasAnyKeyword(q, [
      'flagship', 'best project', 'most complex', 'top project',
      'featured build', 'main project', 'capstone project',
    ]) &&
    data.projects.length > 0
  ) {
    return formatSingleProjectReply(data.projects[0], data, 'overview');
  }

  // Direct or fuzzy project match
  if (namedProjects.length > 0) {
    if (namedProjects.length === 1) {
      return formatSingleProjectReply(namedProjects[0], data, 'overview');
    }
    const actions: ChatAction[] = namedProjects.slice(0, 3).map((p) => ({
      type: 'project',
      projectId: p.id,
      label: `Open ${shortProjectTitle(p.title)}`,
    }));
    return {
      text: namedProjects
        .slice(0, 3)
        .map((p) => `• ${p.title} (${p.category}) — ${p.outcome}.`)
        .join('\n'),
      actions,
      nextContext: { lastTopic: 'project' },
    };
  }

  // Explicit contact / social link queries before skill matcher so GitHub isn't shadowed by "Git & GitHub"
  const asksSocialOrContactLink =
    hasAnyKeyword(q, ['github', 'linkedin', 'email', 'mail', 'contact']) &&
    !hasAnyKeyword(q, ['git workflow', 'version control']) &&
    (hasAnyKeyword(q, [
      'link', 'links', 'url', 'profile', 'reach', 'contact', 'email',
      'mail', 'account', 'handle', 'what is', 'where is', 'share',
    ]) ||
      ['github', 'linkedin', 'email'].includes(q));
  if (asksSocialOrContactLink) {
    return formatContactReply(data);
  }

  // Specific skill match (exact or fuzzy)
  const catalog = buildSkillCatalog(data);
  const queryTokens = extractQueryTokens(q);
  const matchedSkills = catalog.filter(
    (entry) =>
      entry.terms.some((term) => hasTerm(q, term)) ||
      entry.terms.some((term) => fuzzyHasToken(queryTokens, term))
  );

  const isOverviewStackQuery = hasAnyKeyword(q, [
    'tech stack', 'toolkit', 'all skills', 'skill set', 'technologies',
  ]);

  if (matchedSkills.length > 0 && !isOverviewStackQuery) {
    const primaryNames = matchedSkills.map((s) => s.label);
    const matchingProjects = data.projects.filter((project) =>
      matchedSkills.some((skill) => projectMatchesTerms(project, skill.terms))
    );
    const categoryDetails = matchedSkills
      .filter((s) => s.category)
      .map((s) => `${s.label} (${s.category})`);

    const introLine =
      categoryDetails.length > 0
        ? `${firstName} works with ${categoryDetails.join(', ')} as part of the ${data.profile.role} toolkit.`
        : `${firstName} uses ${primaryNames.join(', ')} in production project work.`;

    const projectLines =
      matchingProjects.length > 0
        ? `Used in:\n${matchingProjects
            .map(
              (p) =>
                `• ${shortProjectTitle(p.title)} (${p.year}) — ${p.outcome}.`
            )
            .join('\n')}`
        : `Core focus: ${data.profile.focusSummary}.`;

    const actions: ChatAction[] = matchingProjects.slice(0, 3).map((p) => ({
      type: 'project',
      projectId: p.id,
      label: `View ${shortProjectTitle(p.title)}`,
    }));
    actions.push({
      type: 'scroll',
      sectionId: 'experience',
      label: 'View Tech Stack',
    });

    return {
      text: `${introLine}\n\n${projectLines}`,
      actions,
      nextContext: { lastTopic: 'stack', lastSkill: primaryNames[0] },
    };
  }

  // Honest external technology gap check
  for (const gap of EXTERNAL_TECH_GAPS) {
    const mentioned = hasAnyKeyword(q, gap.terms);
    const inPortfolio = catalog.some((entry) =>
      gap.terms.some((term) => entry.terms.some((t) => hasTerm(t, term)))
    );
    if (mentioned && !inPortfolio) {
      return formatSkillGapReply(gap.label, data);
    }
  }

  // Combined resume & contact shortcut
  if (
    hasAnyKeyword(q, ['contact', 'email', 'reach']) &&
    hasAnyKeyword(q, ['resume', 'cv'])
  ) {
    return formatContactReply(data);
  }

  // Dedicated resume / CV intent
  if (
    hasAnyKeyword(q, ['resume', 'cv']) &&
    !hasAnyKeyword(q, [
      'education', 'degree', 'university', 'college', 'school',
      'work history', 'experience', 'ncst', 'pcu', 'dnnhs',
    ])
  ) {
    return formatResumeReply(data);
  }

  // Tech stack overview
  if (
    hasAnyKeyword(q, [
      'tech stack', 'stack', 'skills', 'skill', 'toolkit',
      'technologies', 'tools', 'languages', 'frameworks',
    ])
  ) {
    return formatTechStackReply(data);
  }

  // Experience & Education
  if (
    hasAnyKeyword(q, [
      'experience', 'background', 'work history', 'career', 'history',
      'jobs', 'job', 'company', 'companies', 'education', 'degree',
      'university', 'college', 'school', 'graduated', 'ncst', 'pcu',
      'dnnhs', 'bsit', 'student', '4th year', 'capstone', 'resume', 'cv',
    ])
  ) {
    const educationOnly = hasAnyKeyword(q, [
      'education', 'degree', 'university', 'college', 'school', 'graduated',
      'ncst', 'pcu', 'dnnhs', 'bsit',
    ]);
    return formatExperienceReply(data, educationOnly);
  }

  // Remote readiness / work authorization / English
  if (
    hasAnyKeyword(q, [
      'work authorization', 'authorization', 'authorized', 'visa', 'sponsorship',
      'sponsor', 'eor', 'deel', 'remote.com', 'entity', 'w-8ben', 'w8ben',
      'invoice', 'invoicing', 'english', 'fluent', 'language',
    ])
  ) {
    return formatRemoteReadinessReply(data);
  }

  // Experience-focused freelance queries
  const asksFreelanceExperience =
    hasTerm(q, 'freelance') &&
    hasAnyKeyword(q, ['work', 'background', 'history', 'past', 'tell me about']) &&
    !hasAnyKeyword(q, [
      'service', 'services', 'rate', 'rates', 'price', 'pricing', 'cost',
      'budget', 'hire', 'hiring', 'available', 'availability', 'timeline', 'process',
    ]);
  if (asksFreelanceExperience) {
    const freelanceExp = findMatchingExperience(['freelance'], data.experience);
    if (freelanceExp.length > 0) {
      return formatExperienceReply(data, false, freelanceExp);
    }
  }

  // Services / Freelance / Process / Timeline
  const asksNotice = hasAnyKeyword(q, [
    'notice', 'start date', 'when can you start', 'immediately',
    'how soon', 'available to start', 'availability to start',
  ]);
  const asksRecruiterScreening =
    asksNotice ||
    hasAnyKeyword(q, [
      'ojt', 'intern', 'internship', 'practicum', 'full-time', 'full time',
      'role', 'roles', 'salary', 'compensation', 'allowance', 'stipend',
      'overlap', 'us hours', 'eu hours', 'apac', 'remote',
      'timezone', 'time zone', 'utc', 'availability', 'available', 'open to work',
    ]);

  if (
    !asksRecruiterScreening &&
    hasAnyKeyword(q, [
      'services', 'service', 'freelance', 'consulting', 'audit', 'rescue',
      'pricing', 'price', 'cost', 'rate', 'rates', 'budget',
      'process', 'workflow', 'timeline', 'deliverables', 'inquiry', 'how projects run',
    ])
  ) {
    const asksPricing = hasAnyKeyword(q, ['pricing', 'price', 'cost', 'rate', 'rates', 'budget']);
    const asksProcess = hasAnyKeyword(q, ['process', 'workflow', 'how projects run']);
    return formatServicesReply(data, asksPricing, asksProcess);
  }

  // Recruiter Availability / Hiring / Overlap / Notice / Bio
  if (
    asksRecruiterScreening ||
    hasAnyKeyword(q, [
      'hire', 'hiring', 'contract', 'location', 'based',
      'where are you', 'where is he', 'where is she', 'who is',
      'bio', 'biography', 'intro', 'profile', 'status',
    ])
  ) {
    return formatBioAvailabilityReply(data, {
      asksNotice,
      asksCompensation: hasAnyKeyword(q, ['salary', 'compensation', 'rate', 'rates']),
      asksOverlap: hasAnyKeyword(q, [
        'overlap', 'timezone', 'time zone', 'utc', 'us hours', 'eu hours', 'apac', 'remote',
      ]),
      asksFullTimeOrContract: hasAnyKeyword(q, [
        'full-time', 'full time', 'role', 'roles', 'contract', 'hire', 'hiring',
      ]),
    });
  }

  // General projects / work / case studies (before generic experience corpus match)
  if (
    hasAnyKeyword(q, [
      'key projects', 'projects', 'project', 'work', 'portfolio',
      'case studies', 'case study', 'built', 'examples', 'demo',
      'demos', 'repos', 'repositories', 'builds',
    ])
  ) {
    return formatProjectsOverviewReply(data);
  }

  // Specific employer / role match before generic contact & corpus fallback
  const matchedExperience = findMatchingExperience(queryTokens, data.experience);
  if (matchedExperience.length > 0) {
    return formatExperienceReply(data, false, matchedExperience);
  }

  // Contact / Email / GitHub / LinkedIn
  if (
    hasAnyKeyword(q, [
      'contact', 'email', 'mail', 'reach', 'message',
      'github', 'linkedin', 'social', 'links', 'connect', 'talk',
    ])
  ) {
    return formatContactReply(data);
  }

  // Keyword match against projects, experience, and services corpus
  const corpusReply = searchCorpusFallback(query, queryTokens, data);
  if (corpusReply) {
    return corpusReply;
  }

  // Out-of-scope guardrail
  const fallbackActions: ChatAction[] = [
    { type: 'scroll', sectionId: 'work', label: 'Browse Work' },
    { type: 'scroll', sectionId: 'contact', label: 'Contact' },
  ];
  if (safeHref(data.profile.resumeUrl, { httpsOrRootOnly: true })) {
    fallbackActions.push({ type: 'resume', label: 'Preview Resume' });
  }
  return {
    text: `I only answer questions based on ${firstName}'s portfolio — projects, tech stack, experience, services, and OJT/freelance availability. Pick a topic below or reach out directly via Contact.`,
    actions: fallbackActions,
  };
}
