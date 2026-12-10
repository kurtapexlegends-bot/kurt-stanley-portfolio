import type { PortfolioData } from '../../data/portfolio';
import { safeHref } from '../url';
import {
  findMatchingProjectsByName,
  hasAnyKeyword,
  shortProjectTitle,
  type ChatAction,
  type ChatConversationContext,
} from './chatTypes';

export function buildInquiryDraft(topicSummary: string): string {
  const clean = topicSummary.trim().replace(/\s+/g, ' ').slice(0, 160);
  if (!clean) {
    return 'Hi Kurt,\n\nReaching out from your portfolio assistant regarding a full-stack role or project.\n\n';
  }
  return `Hi Kurt,\n\nI was exploring "${clean}" in your portfolio assistant and would like to discuss opportunities or working together.\n\n`;
}

export function getFollowUpsForContext(
  context: ChatConversationContext | undefined,
  data: PortfolioData
): string[] {
  const topic = context?.lastTopic;
  const lastQueryLower = context?.lastQuery?.trim().toLowerCase();

  let candidates: string[];
  if (topic === 'project' && context?.lastProjectId) {
    const active = data.projects.find((p) => p.id === context.lastProjectId);
    const shortName = active ? shortProjectTitle(active.title) : 'Project';
    switch (context.lastAspect) {
      case 'architecture':
        candidates = [`${shortName} stack`, `${shortName} details`, 'Compare builds'];
        break;
      case 'stack':
        candidates = [`${shortName} architecture`, `${shortName} details`, 'Other projects'];
        break;
      case 'details':
        candidates = [`${shortName} architecture`, `${shortName} links`, 'Other projects'];
        break;
      case 'links':
        candidates = [`${shortName} architecture`, `${shortName} stack`, 'Other projects'];
        break;
      default:
        candidates = [`${shortName} architecture`, `${shortName} stack`, 'Compare builds'];
        break;
    }
  } else {
    switch (topic) {
      case 'stack':
        candidates = ['Featured builds', 'GitHub activity', 'Why hire Kurt?'];
        break;
      case 'availability':
        candidates = ['Why hire Kurt?', 'Preview resume', 'Featured builds'];
        break;
      case 'why-hire':
        candidates = ['Availability & roles', 'Compare builds', 'Resume & contact'];
        break;
      case 'comparison':
        candidates = ['LikhangKamay architecture', 'Pastil ni Liling architecture', 'Why hire Kurt?'];
        break;
      case 'github':
        candidates = ['Featured builds', 'Tech stack', 'Why hire Kurt?'];
        break;
      case 'services':
        candidates = ['Availability & roles', 'Featured builds', 'Resume & contact'];
        break;
      case 'experience':
        candidates = ['Why hire Kurt?', 'Availability & roles', 'GitHub activity'];
        break;
      case 'contact':
        candidates = ['Preview resume', 'Featured builds', 'Availability & roles'];
        break;
      default:
        candidates = ['Why hire Kurt?', 'Featured builds', 'Availability & roles'];
        break;
    }
  }

  if (!lastQueryLower) return candidates.slice(0, 3);
  const filtered = candidates.filter((c) => c.toLowerCase() !== lastQueryLower);
  if (filtered.length < 3) {
    const spares = ['Featured builds', 'Tech stack', 'Availability & roles', 'Why hire Kurt?'];
    for (const spare of spares) {
      if (
        filtered.length < 3 &&
        spare.toLowerCase() !== lastQueryLower &&
        !filtered.some((f) => f.toLowerCase() === spare.toLowerCase())
      ) {
        filtered.push(spare);
      }
    }
  }
  return filtered.slice(0, 3);
}

export function deriveActionsFromReplyText(
  replyText: string,
  userQuery: string,
  data: PortfolioData,
  context?: ChatConversationContext
): {
  actions: ChatAction[];
  followUps: string[];
  nextContext: ChatConversationContext;
} {
  const combinedLower = `${userQuery} ${replyText}`.toLowerCase();
  const matchedProjects = findMatchingProjectsByName(combinedLower, data.projects);
  const actions: ChatAction[] = [];

  for (const project of matchedProjects.slice(0, 2)) {
    const shortTitle = shortProjectTitle(project.title);
    const wantsArch = hasAnyKeyword(combinedLower, [
      'architecture', 'diagram', 'flow', 'isolation', 'isolated', 'hub_id', 'schema', 'multi-tenant',
    ]);
    const wantsVideo =
      Boolean(safeHref(project.walkthroughUrl, { httpsOrRootOnly: true })) &&
      hasAnyKeyword(combinedLower, ['walkthrough', 'video', 'demo']);

    if (wantsArch) {
      actions.push({
        type: 'project',
        projectId: project.id,
        initialTab: 'architecture',
        label: `${shortTitle} Architecture`,
      });
    } else if (wantsVideo) {
      actions.push({
        type: 'project',
        projectId: project.id,
        initialTab: 'walkthrough',
        label: `Watch ${shortTitle}`,
      });
    } else {
      actions.push({
        type: 'project',
        projectId: project.id,
        label: `Open ${shortTitle}`,
      });
    }
  }

  if (
    hasAnyKeyword(combinedLower, ['resume', 'cv', 'ojt', 'intern', 'coursework', 'seminar', 'ncst', '486']) &&
    safeHref(data.profile.resumeUrl, { httpsOrRootOnly: true })
  ) {
    actions.push({ type: 'resume', label: 'Preview Resume' });
  }

  if (
    hasAnyKeyword(combinedLower, ['hire', 'hiring', 'contact', 'email', 'reach', 'freelance', 'availability', 'available', 'full-time', 'junior role'])
  ) {
    actions.push({
      type: 'inquire',
      serviceTitle: 'Full-Time / Junior Role',
      customMessage: buildInquiryDraft(userQuery),
      label: 'Send Inquiry',
    });
  }

  if (hasAnyKeyword(combinedLower, ['email', 'contact', 'reach']) && actions.length < 4) {
    actions.push({ type: 'copy-email', label: 'Copy Email' });
  }

  if (actions.length === 0) {
    actions.push({ type: 'scroll', sectionId: 'work', label: 'Browse Work' });
    actions.push({ type: 'scroll', sectionId: 'contact', label: 'Go to Contact' });
  }

  const nextContext: ChatConversationContext =
    matchedProjects.length === 1
      ? {
          lastProjectId: matchedProjects[0].id,
          lastTopic: 'project',
          lastAspect: hasAnyKeyword(combinedLower, ['architecture', 'diagram', 'schema'])
            ? 'architecture'
            : undefined,
          lastQuery: userQuery.trim(),
        }
      : { ...(context ?? {}), lastQuery: userQuery.trim() };

  return {
    actions: actions.slice(0, 4),
    followUps: getFollowUpsForContext(nextContext, data),
    nextContext,
  };
}
