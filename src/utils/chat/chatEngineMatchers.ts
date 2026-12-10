import type { ExperienceItem, PortfolioData } from '../../data/portfolio';
import { getFollowUpsForContext } from './chatFollowUps';
import {
  formatExperienceReply,
  formatServicesReply,
} from './chatFormatters';
import {
  formatSingleProjectReply,
  type ProjectReplyAspect,
} from './chatProjectFormatters';
import {
  EXTRA_SHORT_STOP_WORDS,
  hasAnyKeyword,
  hasTerm,
  shortProjectTitle,
  STOP_WORDS,
  stripTrailingPeriod,
  type ChatConversationContext,
  type ChatResponse,
} from './chatTypes';

export function extractQueryTokens(queryLower: string): string[] {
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

export function detectProjectAspect(queryLower: string): ProjectReplyAspect {
  if (
    hasAnyKeyword(queryLower, [
      'architecture', 'diagram', 'flow', 'trace', 'nodes', 'schema', 'isolation', 'multi-tenant',
    ])
  ) {
    return 'architecture';
  }
  if (
    hasAnyKeyword(queryLower, [
      'stack', 'tech', 'built with', 'used', 'tools', 'technologies',
      'framework', 'frameworks', 'language', 'languages', 'database', 'backend', 'frontend',
    ])
  ) {
    return 'stack';
  }
  if (
    hasAnyKeyword(queryLower, [
      'live', 'demo', 'url', 'link', 'links', 'github', 'repo', 'source', 'deployed', 'website', 'visit',
    ])
  ) {
    return 'links';
  }
  if (
    hasAnyKeyword(queryLower, [
      'problem', 'approach', 'details', 'highlight', 'highlights', 'challenge',
      'features', 'outcome', 'screens', 'screenshots', 'gallery', 'preview', 'walkthrough', 'video',
    ])
  ) {
    return 'details';
  }
  return 'overview';
}

export function findMatchingExperience(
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

export function searchCorpusFallback(
  query: string,
  tokens: string[],
  data: PortfolioData
): ChatResponse | null {
  if (tokens.length === 0) return null;

  const matchedProjects = data.projects.filter((project) => {
    const coreCorpus = [
      project.title,
      project.category,
      project.summary,
      project.problem,
      project.approach,
      project.outcome,
      ...project.stack,
      ...project.highlights,
      project.walkthroughUrl ? 'walkthrough video demo' : '',
    ]
      .join(' ')
      .toLowerCase();
    const coreHits = tokens.filter((token) => hasTerm(coreCorpus, token)).length;
    const minRequired = tokens.length >= 3 ? 2 : 1;
    return coreHits >= minRequired;
  });

  if (matchedProjects.length > 0) {
    if (matchedProjects.length === 1) {
      return formatSingleProjectReply(
        matchedProjects[0],
        data,
        detectProjectAspect(query.toLowerCase())
      );
    }
    const nextContext: ChatConversationContext = { lastTopic: 'project' };
    return {
      text: `Related case studies for "${query.trim()}":\n\n${matchedProjects
        .slice(0, 3)
        .map((p) => `• ${p.title} (${p.category}) — ${stripTrailingPeriod(p.outcome)}.`)
        .join('\n')}`,
      actions: matchedProjects.slice(0, 3).map((p) => ({
        type: 'project',
        projectId: p.id,
        label: `View ${shortProjectTitle(p.title)}`,
      })),
      followUps: getFollowUpsForContext(nextContext, data),
      nextContext,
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
