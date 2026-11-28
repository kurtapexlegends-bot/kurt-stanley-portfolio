import type { ExperienceItem, PortfolioData } from '../data/portfolio';
import { safeHref } from './url';
import {
  formatBioAvailabilityReply,
  formatContactReply,
  formatExperienceReply,
  formatGreetingReply,
  formatProjectsOverviewReply,
  formatRemoteReadinessReply,
  formatServicesReply,
  formatSingleProjectReply,
  formatSkillGapReply,
  formatTechStackReply,
  formatThanksReply,
} from './chat/chatFormatters';
import {
  buildSkillCatalog,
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

const EXTRA_SHORT_STOP_WORDS = new Set([
  'and', 'are', 'but', 'can', 'did', 'for', 'get', 'got', 'had', 'has',
  'her', 'him', 'his', 'how', 'its', 'not', 'one', 'our', 'out', 'she',
  'the', 'two', 'use', 'was', 'who', 'why', 'yes', 'you',
]);

const GREETING_ONLY_REGEX =
  /^(?:hi|hello|hey|yo|sup|kumusta|good\s+(?:morning|afternoon|evening))[\s!?.]*$/i;

const THANKS_ONLY_REGEX =
  /^(?:thanks|thank\s+you|ty|cool|nice|awesome|got\s+it|great|ok|okay|noted)[\s!?.]*$/i;

const EXTERNAL_TECH_GAPS: Array<{ terms: string[]; label: string }> = [
  { terms: ['python', 'django', 'flask', 'fastapi'], label: 'Python' },
  { terms: ['docker', 'container', 'containers'], label: 'Docker' },
  { terms: ['kubernetes', 'k8s'], label: 'Kubernetes' },
  { terms: ['aws', 'amazon web services'], label: 'AWS' },
  { terms: ['azure'], label: 'Azure' },
  { terms: ['gcp', 'google cloud'], label: 'Google Cloud' },
  { terms: ['vue', 'vuejs', 'vue.js', 'nuxt'], label: 'Vue / Nuxt' },
  { terms: ['angular'], label: 'Angular' },
  { terms: ['svelte', 'sveltekit'], label: 'Svelte' },
  { terms: ['rust'], label: 'Rust' },
  { terms: ['golang', 'go'], label: 'Go' },
  { terms: ['java', 'spring', 'spring boot'], label: 'Java / Spring' },
  { terms: ['c#', 'csharp', '.net', 'dotnet'], label: 'C# / .NET' },
  { terms: ['ruby', 'rails', 'ruby on rails'], label: 'Ruby on Rails' },
  { terms: ['flutter', 'dart'], label: 'Flutter' },
  { terms: ['swift', 'ios'], label: 'Swift / iOS' },
  { terms: ['kotlin'], label: 'Kotlin' },
  { terms: ['react native'], label: 'React Native' },
  { terms: ['mongodb', 'mongo'], label: 'MongoDB' },
  { terms: ['graphql'], label: 'GraphQL' },
  { terms: ['redis'], label: 'Redis' },
  { terms: ['wordpress'], label: 'WordPress' },
  { terms: ['shopify'], label: 'Shopify' },
];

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
    const corpus = [
      project.title,
      project.category,
      project.summary,
      project.problem,
      project.approach,
      project.outcome,
      ...project.stack,
      ...project.highlights,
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

  // Specific employer / role match before generic 'work' -> projects
  const matchedExperience = findMatchingExperience(queryTokens, data.experience);
  if (matchedExperience.length > 0) {
    return formatExperienceReply(data, false, matchedExperience);
  }

  // General projects / work / case studies
  if (
    hasAnyKeyword(q, [
      'key projects', 'projects', 'project', 'work', 'portfolio',
      'case studies', 'case study', 'built', 'examples', 'demo',
      'demos', 'repos', 'repositories', 'builds',
    ])
  ) {
    return formatProjectsOverviewReply(data);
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
    fallbackActions.push({ type: 'resume', label: 'Download Resume' });
  }
  return {
    text: `I only answer questions based on ${firstName}'s portfolio — projects, tech stack, experience, services, and OJT/freelance availability. Pick a topic below or reach out directly via Contact.`,
    actions: fallbackActions,
  };
}
