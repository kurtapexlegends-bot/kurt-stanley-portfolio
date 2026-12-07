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

  if (topic === 'project' && context?.lastProjectId) {
    const active = data.projects.find((p) => p.id === context.lastProjectId);
    const shortName = active ? shortProjectTitle(active.title) : 'Project';
    return [
      `${shortName} architecture`,
      `${shortName} stack`,
      'Compare builds',
    ];
  }

  switch (topic) {
    case 'stack':
      return ['Featured builds', 'GitHub activity', 'Why hire Kurt?'];
    case 'availability':
      return ['Why hire Kurt?', 'Preview resume', 'Featured builds'];
    case 'why-hire':
      return ['Availability & roles', 'Compare builds', 'Resume & contact'];
    case 'comparison':
      return ['LikhangKamay architecture', 'Pastil ni Liling architecture', 'Why hire Kurt?'];
    case 'github':
      return ['Featured builds', 'Tech stack', 'Why hire Kurt?'];
    case 'services':
      return ['Availability & roles', 'Featured builds', 'Resume & contact'];
    case 'experience':
      return ['Why hire Kurt?', 'Availability & roles', 'GitHub activity'];
    case 'contact':
      return ['Preview resume', 'Featured builds', 'Availability & roles'];
    default:
      return ['Why hire Kurt?', 'Featured builds', 'Availability & roles'];
  }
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
    const wantsArch = hasAnyKeyword(combinedLower, ['architecture', 'diagram', 'flow', 'isolat', 'hub_id', 'schema']);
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
    hasAnyKeyword(combinedLower, ['ojt', 'intern', 'hire', 'contact', 'email', 'reach', 'freelance', 'project', 'role', 'full-time'])
  ) {
    actions.push({
      type: 'inquire',
      serviceTitle: 'Full-Time / Junior Role',
      customMessage: buildInquiryDraft(userQuery),
      label: 'Send Inquiry',
    });
  }

  if (actions.length === 0) {
    actions.push({ type: 'scroll', sectionId: 'work', label: 'Browse Work' });
    actions.push({ type: 'scroll', sectionId: 'contact', label: 'Go to Contact' });
  }

  const nextContext: ChatConversationContext =
    matchedProjects.length === 1
      ? { lastProjectId: matchedProjects[0].id, lastTopic: 'project' }
      : context ?? {};

  return {
    actions: actions.slice(0, 4),
    followUps: getFollowUpsForContext(nextContext, data),
    nextContext,
  };
}
