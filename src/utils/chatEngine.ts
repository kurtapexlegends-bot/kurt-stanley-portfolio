import type { PortfolioData } from '../data/portfolio';
import { safeHref } from './url';
import {
  detectProjectAspect,
  extractQueryTokens,
  findMatchingExperience,
  searchCorpusFallback,
} from './chat/chatEngineMatchers';
import { getFollowUpsForContext } from './chat/chatFollowUps';
import {
  formatBioAvailabilityReply,
  formatContactReply,
  formatExperienceReply,
  formatGitHubActivityReply,
  formatGreetingReply,
  formatRemoteReadinessReply,
  formatResumeReply,
  formatServicesReply,
  formatSkillGapReply,
  formatTechStackReply,
  formatThanksReply,
  formatWhyHireReply,
} from './chat/chatFormatters';
import {
  formatProjectComparisonReply,
  formatProjectsOverviewReply,
  formatSingleProjectReply,
} from './chat/chatProjectFormatters';
import type { GitHubStatsSummary } from './chat/chatResumeFacts';
import {
  buildSkillCatalog,
  EXTERNAL_TECH_GAPS,
  findMatchingProjectsByName,
  fuzzyHasToken,
  getFirstName,
  hasAnyKeyword,
  hasTerm,
  projectMatchesTerms,
  shortProjectTitle,
  shouldEscalateQueryToAi,
  stripTrailingPeriod,
  type ChatAction,
  type ChatConversationContext,
  type ChatResponse,
} from './chat/chatTypes';

export type {
  ChatAction,
  ChatConversationContext,
  ChatResponse,
  ProjectDrawerTab,
} from './chat/chatTypes';

const GREETING_ONLY_REGEX =
  /^(?:hi|hello|hey|yo|sup|kumusta|kamusta|good\s+(?:morning|afternoon|evening))[\s!?.]*$/i;

const THANKS_ONLY_REGEX =
  /^(?:thanks|thank\s+you|ty|cool|nice|awesome|got\s+it|great|ok|okay|noted|salamat)[\s!?.]*$/i;

const INSTANT_CHIP_QUERIES = new Set([
  'featured builds',
  'why hire kurt?',
  'tech stack',
  'availability & roles',
  'resume & contact',
  'compare builds',
  'github activity',
  'preview resume',
  'other projects',
]);

function finalizeLocalReply(
  reply: ChatResponse,
  rawQuery: string,
  data: PortfolioData,
  escalate: boolean
): ChatResponse {
  const nextContext: ChatConversationContext = {
    ...(reply.nextContext ?? {}),
    lastQuery: rawQuery.trim(),
  };
  return {
    ...reply,
    shouldEscalateToAi: reply.shouldEscalateToAi || escalate,
    nextContext,
    followUps: getFollowUpsForContext(nextContext, data),
  };
}

export function generateChatReply(
  query: string,
  data: PortfolioData,
  context?: ChatConversationContext,
  githubStats?: GitHubStatsSummary | null
): ChatResponse {
  const firstName = getFirstName(data.profile.name);
  const q = query.trim().toLowerCase();
  const wordCount = q ? q.split(/\s+/).length : 0;

  if (!q || GREETING_ONLY_REGEX.test(q)) {
    return formatGreetingReply(data);
  }

  if (THANKS_ONLY_REGEX.test(q)) {
    return formatThanksReply(data);
  }

  const isKnownChip = INSTANT_CHIP_QUERIES.has(q);
  const wantsAi = !isKnownChip && shouldEscalateQueryToAi(q, wordCount);
  const finish = (reply: ChatResponse, allowEscalation = true): ChatResponse =>
    finalizeLocalReply(reply, query, data, allowEscalation && wantsAi);

  if (
    hasAnyKeyword(q, [
      'why hire', 'stand out', 'strengths', 'qualifications', 'good fit', 'pitch', 'why kurt',
    ])
  ) {
    return finish(formatWhyHireReply(data, githubStats));
  }

  if (
    hasAnyKeyword(q, [
      'github activity', 'commits', 'contributions', 'streak', 'active on github', 'how active',
    ])
  ) {
    return finish(formatGitHubActivityReply(data, githubStats));
  }

  const namedProjects = findMatchingProjectsByName(q, data.projects);

  if (
    (namedProjects.length >= 2 && hasAnyKeyword(q, ['vs', 'compare', 'difference', 'differ', 'between'])) ||
    hasAnyKeyword(q, ['compare builds', 'compare projects', 'compare case studies'])
  ) {
    const [a, b] =
      namedProjects.length >= 2
        ? [namedProjects[0], namedProjects[1]]
        : [data.projects[0], data.projects[1]].filter(Boolean);
    if (a && b) return finish(formatProjectComparisonReply(a, b, data));
  }

  if (namedProjects.length === 0 && context?.lastProjectId) {
    const activeProject = data.projects.find((p) => p.id === context.lastProjectId);
    if (activeProject) {
      if (
        hasAnyKeyword(q, [
          'other projects', 'what else', 'more projects', 'another', 'other builds', 'next project', 'others',
        ])
      ) {
        return finish(formatProjectsOverviewReply(data, activeProject.id), false);
      }
      const followUpAspect = detectProjectAspect(q);
      if (followUpAspect !== 'overview') {
        return finish(formatSingleProjectReply(activeProject, data, followUpAspect));
      }
    }
  }

  if (
    hasAnyKeyword(q, [
      'flagship', 'best project', 'most complex', 'top project', 'featured build', 'main project', 'capstone project',
    ]) &&
    data.projects.length > 0
  ) {
    return finish(formatSingleProjectReply(data.projects[0], data, detectProjectAspect(q)));
  }

  if (namedProjects.length > 0) {
    const aspect = detectProjectAspect(q);
    if (namedProjects.length === 1) {
      const reply = formatSingleProjectReply(namedProjects[0], data, aspect);
      return finish(reply);
    }
    const actions: ChatAction[] = namedProjects.slice(0, 3).map((p) => ({
      type: 'project',
      projectId: p.id,
      label: `Open ${shortProjectTitle(p.title)}`,
    }));
    const nextContext: ChatConversationContext = { lastTopic: 'project' };
    return finish({
      text: namedProjects
        .slice(0, 3)
        .map((p) => `• ${p.title} (${p.category}) — ${stripTrailingPeriod(p.outcome)}.`)
        .join('\n'),
      actions,
      nextContext,
    });
  }

  const asksSocialOrContactLink =
    hasAnyKeyword(q, ['github', 'linkedin', 'email', 'mail', 'contact']) &&
    !hasAnyKeyword(q, ['git workflow', 'version control']) &&
    (hasAnyKeyword(q, [
      'link', 'links', 'url', 'profile', 'reach', 'contact', 'email',
      'mail', 'account', 'handle', 'what is', 'where is', 'share',
    ]) ||
      ['github', 'linkedin', 'email', 'resume & contact'].includes(q));
  if (asksSocialOrContactLink) {
    return finish(formatContactReply(data), false);
  }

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
            .map((p) => `• ${shortProjectTitle(p.title)} (${p.year}) — ${stripTrailingPeriod(p.outcome)}.`)
            .join('\n')}`
        : `Core focus: ${data.profile.focusSummary}.`;

    const actions: ChatAction[] = matchingProjects.slice(0, 3).map((p) => ({
      type: 'project',
      projectId: p.id,
      label: `View ${shortProjectTitle(p.title)}`,
    }));
    actions.push({ type: 'scroll', sectionId: 'experience', label: 'View Tech Stack' });
    const nextContext: ChatConversationContext = { lastTopic: 'stack', lastSkill: primaryNames[0] };

    return finish({
      text: `${introLine}\n\n${projectLines}`,
      actions,
      nextContext,
    });
  }

  for (const gap of EXTERNAL_TECH_GAPS) {
    const mentioned = hasAnyKeyword(q, gap.terms);
    const inPortfolio = catalog.some((entry) =>
      gap.terms.some((term) => entry.terms.some((t) => hasTerm(t, term)))
    );
    if (mentioned && !inPortfolio) {
      const localGap = formatSkillGapReply(gap.label, data);
      return finish(localGap, wantsAi || wordCount >= 5);
    }
  }

  if (
    hasAnyKeyword(q, ['contact', 'email', 'reach']) &&
    hasAnyKeyword(q, ['resume', 'cv'])
  ) {
    return finish(formatContactReply(data), false);
  }

  if (
    hasAnyKeyword(q, ['resume', 'cv']) &&
    !hasAnyKeyword(q, [
      'education', 'degree', 'university', 'college', 'school',
      'work history', 'experience', 'ncst', 'pcu', 'dnnhs', 'coursework', 'seminar',
    ])
  ) {
    return finish(formatResumeReply(data), false);
  }

  if (
    hasAnyKeyword(q, [
      'tech stack', 'stack', 'skills', 'skill', 'toolkit',
      'technologies', 'tools', 'languages', 'frameworks',
    ])
  ) {
    return finish(formatTechStackReply(data));
  }

  if (
    hasAnyKeyword(q, [
      'experience', 'background', 'work history', 'career', 'history',
      'jobs', 'job', 'company', 'companies', 'education', 'degree',
      'university', 'college', 'school', 'graduated', 'ncst', 'pcu',
      'dnnhs', 'bsit', 'student', '4th year', 'capstone', 'coursework', 'seminar', 'seminars', 'webinar',
    ])
  ) {
    const educationOnly = hasAnyKeyword(q, [
      'education', 'degree', 'university', 'college', 'school', 'graduated',
      'ncst', 'pcu', 'dnnhs', 'bsit', 'coursework', 'seminar', 'seminars',
    ]);
    return finish(formatExperienceReply(data, educationOnly));
  }

  if (
    hasAnyKeyword(q, [
      'work authorization', 'authorization', 'authorized', 'visa', 'sponsorship',
      'sponsor', 'eor', 'deel', 'remote.com', 'entity', 'w-8ben', 'w8ben',
      'invoice', 'invoicing', 'english', 'fluent', 'language',
    ])
  ) {
    return finish(formatRemoteReadinessReply(data));
  }

  const asksNotice = hasAnyKeyword(q, [
    'notice', 'start date', 'when can you start', 'immediately',
    'how soon', 'available to start', 'availability to start', 'kailan',
  ]);
  const asksRecruiterScreening =
    asksNotice ||
    hasAnyKeyword(q, [
      'ojt', 'intern', 'internship', 'practicum', '486', 'oras', 'full-time', 'full time',
      'role', 'roles', 'salary', 'compensation', 'allowance', 'stipend',
      'overlap', 'us hours', 'eu hours', 'apac', 'remote',
      'timezone', 'time zone', 'utc', 'availability', 'available', 'open to work',
    ]);

  if (
    !asksRecruiterScreening &&
    hasAnyKeyword(q, [
      'services', 'service', 'freelance', 'consulting', 'audit', 'rescue',
      'pricing', 'price', 'cost', 'rate', 'rates', 'budget', 'magkano',
      'process', 'workflow', 'timeline', 'deliverables', 'inquiry', 'how projects run',
    ])
  ) {
    const asksPricing = hasAnyKeyword(q, ['pricing', 'price', 'cost', 'rate', 'rates', 'budget', 'magkano']);
    const asksProcess = hasAnyKeyword(q, ['process', 'workflow', 'how projects run']);
    return finish(formatServicesReply(data, asksPricing, asksProcess));
  }

  if (
    asksRecruiterScreening ||
    hasAnyKeyword(q, [
      'hire', 'hiring', 'contract', 'location', 'based', 'saan',
      'where are you', 'where is he', 'who is', 'bio', 'profile', 'status',
    ])
  ) {
    const localAvail = formatBioAvailabilityReply(data, {
      asksNotice,
      asksCompensation: hasAnyKeyword(q, ['salary', 'compensation', 'rate', 'rates', 'allowance', 'stipend']),
      asksOverlap: hasAnyKeyword(q, [
        'overlap', 'timezone', 'time zone', 'utc', 'us hours', 'eu hours', 'apac', 'remote',
      ]),
      asksFullTimeOrContract: hasAnyKeyword(q, [
        'full-time', 'full time', 'role', 'roles', 'contract', 'hire', 'hiring',
      ]),
    });
    return finish(localAvail);
  }

  if (
    hasAnyKeyword(q, [
      'featured builds', 'key projects', 'projects', 'project', 'work', 'portfolio',
      'case studies', 'case study', 'built', 'examples', 'demo', 'demos', 'repos', 'repositories', 'builds',
    ])
  ) {
    return finish(formatProjectsOverviewReply(data));
  }

  const matchedExperience = findMatchingExperience(queryTokens, data.experience);
  if (matchedExperience.length > 0) {
    return finish(formatExperienceReply(data, false, matchedExperience));
  }

  if (
    hasAnyKeyword(q, [
      'contact', 'email', 'mail', 'reach', 'message', 'github', 'linkedin', 'social', 'links', 'connect', 'talk',
    ])
  ) {
    return finish(formatContactReply(data), false);
  }

  const corpusReply = searchCorpusFallback(query, queryTokens, data);
  if (corpusReply) {
    return finish(corpusReply, wantsAi || wordCount >= 3);
  }

  const fallbackActions: ChatAction[] = [
    { type: 'scroll', sectionId: 'work', label: 'Browse Work' },
    { type: 'scroll', sectionId: 'contact', label: 'Contact' },
  ];
  if (safeHref(data.profile.resumeUrl, { httpsOrRootOnly: true })) {
    fallbackActions.push({ type: 'resume', label: 'Preview Resume' });
  }
  return finalizeLocalReply(
    {
      text: `I only answer questions based on ${firstName}'s portfolio — projects, architectures, tech stack, experience, and freelance or post-grad availability. Pick a topic below or reach out via Contact.`,
      actions: fallbackActions,
      shouldEscalateToAi: true,
      nextContext: context,
    },
    query,
    data,
    true
  );
}
