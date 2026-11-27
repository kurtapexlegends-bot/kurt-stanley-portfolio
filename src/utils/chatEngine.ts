import type { ExperienceItem, PortfolioData } from '../data/portfolio';
import {
  formatBioAvailabilityReply,
  formatContactReply,
  formatExperienceReply,
  formatProjectsOverviewReply,
  formatRemoteReadinessReply,
  formatServicesReply,
  formatSingleProjectReply,
  formatTechStackReply,
} from './chat/chatFormatters';
import {
  buildSkillCatalog,
  findMatchingProjectsByName,
  getFirstName,
  hasAnyKeyword,
  hasTerm,
  projectMatchesTerms,
  shortProjectTitle,
  STOP_WORDS,
  type ChatAction,
  type ChatResponse,
} from './chat/chatTypes';

export type { ChatAction, ChatResponse };

const EXTRA_SHORT_STOP_WORDS = new Set([
  'and', 'are', 'but', 'can', 'did', 'for', 'get', 'got', 'had', 'has',
  'her', 'him', 'his', 'how', 'its', 'not', 'one', 'our', 'out', 'she',
  'the', 'two', 'use', 'was', 'who', 'why', 'yes', 'you',
]);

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
      return formatSingleProjectReply(matchedProjects[0], data);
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
  data: PortfolioData
): ChatResponse {
  const firstName = getFirstName(data.profile.name);
  const q = query.trim().toLowerCase();

  if (!q) {
    return {
      text: `Ask me about ${firstName}'s projects, technical stack, experience, services, or availability.`,
      actions: [
        { type: 'scroll', sectionId: 'work', label: 'View Work' },
        { type: 'scroll', sectionId: 'contact', label: 'Contact' },
      ],
    };
  }

  // 1. Direct project match by title or id
  const namedProjects = findMatchingProjectsByName(q, data.projects);
  if (namedProjects.length > 0) {
    if (namedProjects.length === 1) {
      return formatSingleProjectReply(namedProjects[0], data);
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
    };
  }

  // 2. Specific skill / technology match
  const catalog = buildSkillCatalog(data);
  const matchedSkills = catalog.filter((entry) =>
    entry.terms.some((term) => hasTerm(q, term))
  );

  const isOverviewStackQuery = hasAnyKeyword(q, [
    'tech stack',
    'toolkit',
    'all skills',
    'skill set',
    'technologies',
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
    };
  }

  // 3. Combined resume & contact shortcut
  if (
    hasAnyKeyword(q, ['contact', 'email', 'reach']) &&
    hasAnyKeyword(q, ['resume', 'cv'])
  ) {
    return formatContactReply(data);
  }

  // 4. Tech stack overview
  if (
    hasAnyKeyword(q, [
      'tech stack', 'stack', 'skills', 'skill', 'toolkit',
      'technologies', 'tools', 'languages', 'frameworks',
    ])
  ) {
    return formatTechStackReply(data);
  }

  // 5. Experience & Education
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

  // 5b. Remote readiness / work authorization / EOR / visa / English / invoicing
  if (
    hasAnyKeyword(q, [
      'work authorization', 'authorization', 'authorized', 'visa', 'sponsorship',
      'sponsor', 'eor', 'deel', 'remote.com', 'entity', 'w-8ben', 'w8ben',
      'invoice', 'invoicing', 'english', 'fluent', 'language',
    ])
  ) {
    return formatRemoteReadinessReply(data);
  }

  // 5c. Experience-focused freelance queries before generic Services ('freelance')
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

  // 6. Services / Freelance / Process / Timeline (when not primarily a recruiter availability/compensation query)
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
      'process', 'workflow', 'timeline', 'deliverables', 'inquiry',
    ])
  ) {
    const asksPricing = hasAnyKeyword(q, ['pricing', 'price', 'cost', 'rate', 'rates', 'budget']);
    const asksProcess = hasAnyKeyword(q, ['process', 'workflow']);
    return formatServicesReply(data, asksPricing, asksProcess);
  }

  // 7. Recruiter Availability / Hiring / Contract / Overlap / Notice / Compensation / Bio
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

  // 7b. Specific employer / role match before generic 'work' -> projects
  const queryTokens = extractQueryTokens(q);
  const matchedExperience = findMatchingExperience(queryTokens, data.experience);
  if (matchedExperience.length > 0) {
    return formatExperienceReply(data, false, matchedExperience);
  }

  // 8. General projects / work / case studies
  if (
    hasAnyKeyword(q, [
      'key projects', 'projects', 'project', 'work', 'portfolio',
      'case studies', 'case study', 'built', 'examples', 'demo',
      'demos', 'repos', 'repositories',
    ])
  ) {
    return formatProjectsOverviewReply(data);
  }

  // 9. Contact / Email / GitHub / LinkedIn
  if (
    hasAnyKeyword(q, [
      'contact', 'email', 'mail', 'reach', 'message',
      'github', 'linkedin', 'social', 'links', 'connect', 'talk',
    ])
  ) {
    return formatContactReply(data);
  }

  // 10. Pure greetings (after domain intents)
  if (
    hasAnyKeyword(q, [
      'hello', 'hi', 'hey', 'greetings',
      'good morning', 'good afternoon', 'good evening',
    ])
  ) {
    return formatBioAvailabilityReply(data);
  }

  // 11. Keyword match against projects, experience, and services corpus
  const corpusReply = searchCorpusFallback(query, queryTokens, data);
  if (corpusReply) {
    return corpusReply;
  }

  // 12. Out-of-scope guardrail
  const fallbackActions: ChatAction[] = [
    { type: 'scroll', sectionId: 'work', label: 'Browse Work' },
    { type: 'scroll', sectionId: 'contact', label: 'Contact' },
  ];
  if (data.profile.resumeUrl.trim()) {
    fallbackActions.push({ type: 'resume', label: 'Download Resume' });
  }
  return {
    text: `I only answer questions based on ${firstName}'s portfolio—projects, technical stack, education, experience, services, and OJT/freelance availability. Pick a topic below or reach out directly via Contact.`,
    actions: fallbackActions,
  };
}
