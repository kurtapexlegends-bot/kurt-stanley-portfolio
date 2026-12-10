import type { PortfolioData, ProjectItem } from '../../data/portfolio';
import { safeHref } from '../url';
import { buildInquiryDraft, getFollowUpsForContext } from './chatFollowUps';
import { summarizeArchitectureForProject } from './chatResumeFacts';
import {
  getFirstName,
  shortProjectTitle,
  stripTrailingPeriod,
  type ChatAction,
  type ChatConversationContext,
  type ChatResponse,
} from './chatTypes';

export type ProjectReplyAspect =
  | 'overview'
  | 'stack'
  | 'details'
  | 'architecture'
  | 'links';

function describeProjectMedia(project: ProjectItem): string | null {
  const galleryCount = project.gallery?.length ?? 0;
  const hasWalkthrough = Boolean(
    safeHref(project.walkthroughUrl, { httpsOrRootOnly: true })
  );
  if (galleryCount > 1 && hasWalkthrough) {
    return `${galleryCount} interactive screens & a walkthrough video`;
  }
  if (galleryCount > 1) return `${galleryCount} interactive screens`;
  if (hasWalkthrough) return 'interactive walkthrough video';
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
  const hasWalkthrough = Boolean(
    safeHref(project.walkthroughUrl, { httpsOrRootOnly: true })
  );
  const arch = summarizeArchitectureForProject(project.id);

  const actions: ChatAction[] = [
    {
      type: 'project',
      projectId: project.id,
      initialTab: aspect === 'architecture' ? 'architecture' : 'preview',
      label: aspect === 'architecture' ? 'View Architecture' : `Open ${shortTitle}`,
    },
  ];
  if (aspect !== 'architecture' && arch) {
    actions.push({
      type: 'project',
      projectId: project.id,
      initialTab: 'architecture',
      label: 'Architecture',
    });
  }
  if (hasWalkthrough) {
    actions.push({
      type: 'project',
      projectId: project.id,
      initialTab: 'walkthrough',
      label: 'Walkthrough',
    });
  }
  if (liveHref) {
    actions.push({ type: 'external', url: liveHref, label: 'Live Demo' });
  }
  if (repoHref && actions.length < 4) {
    actions.push({ type: 'external', url: repoHref, label: 'GitHub' });
  }

  const nextContext: ChatConversationContext = {
    lastProjectId: project.id,
    lastAspect: aspect,
    lastTopic: 'project',
  };
  const withFollowUps = (resp: Omit<ChatResponse, 'followUps'>): ChatResponse => ({
    ...resp,
    followUps: getFollowUpsForContext(nextContext, data),
  });

  if (aspect === 'architecture' && arch) {
    const lines = [
      `${shortTitle} Architecture: ${arch.caption}`,
      arch.nodeSummaries.slice(0, 4).join('\n'),
    ];
    if (arch.traceSteps.length > 0) {
      lines.push(`${arch.traceLabel}:\n${arch.traceSteps.slice(0, 3).join('\n')}`);
    }
    return withFollowUps({
      text: lines.join('\n\n'),
      actions: actions.slice(0, 4),
      nextContext,
    });
  }

  if (aspect === 'stack') {
    return withFollowUps({
      text: `${shortTitle} (${project.category} · ${project.year}) uses ${project.stack.length} technologies:\n${project.stack.join(', ')}.`,
      actions: actions.slice(0, 4),
      nextContext,
    });
  }

  if (aspect === 'details') {
    const lines: string[] = [`${shortTitle} build notes:`];
    if (project.problem.trim()) lines.push(`Problem: ${project.problem.trim()}`);
    if (project.approach.trim()) lines.push(`Approach: ${project.approach.trim()}`);
    const highlights = project.highlights.slice(0, 3).filter(Boolean);
    if (highlights.length > 0) {
      lines.push(`Highlights:\n${highlights.map((item) => `• ${item}`).join('\n')}`);
    }
    if (arch) lines.push(`Architecture (${arch.traceLabel}): ${arch.caption}`);
    return withFollowUps({
      text: lines.join('\n\n'),
      actions: [
        ...actions.slice(0, 3),
        {
          type: 'inquire',
          serviceTitle: `Role or project similar to ${shortTitle}`,
          customMessage: buildInquiryDraft(`${shortTitle} architecture & similar build`),
          label: 'Inquire Similar Work',
        },
      ],
      nextContext,
    });
  }

  if (aspect === 'links') {
    const lines = [
      liveHref ? `${shortTitle} is deployed live.` : `Links & source details for ${shortTitle}:`,
      `Live Site: ${liveHref || 'Private / local showcase'}`,
      `Repository: ${repoHref || 'Available on request'}`,
    ];
    if (mediaSummary) lines.push(`Drawer Preview: ${mediaSummary}`);
    return withFollowUps({
      text: lines.join('\n'),
      actions: actions.slice(0, 4),
      nextContext,
    });
  }

  const metaLines = [
    `Role: ${project.role} (${project.timeline})`,
    `Key Challenge: ${project.outcome}`,
    `Stack: ${project.stack.join(', ')}`,
  ];
  if (mediaSummary) {
    metaLines.push(`Preview: ${mediaSummary}${arch ? ' + interactive system diagram' : ''}.`);
  }
  return withFollowUps({
    text: [`${project.title} (${project.category} · ${project.year})`, project.summary, metaLines.join('\n')].join('\n\n'),
    actions: actions.slice(0, 4),
    nextContext,
  });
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
    .map((p) => `• ${p.title} (${p.category}, ${p.year}) — ${stripTrailingPeriod(p.outcome)}.`)
    .join('\n');

  const actions: ChatAction[] = featured.slice(0, 3).map((p) => ({
    type: 'project',
    projectId: p.id,
    label: shortProjectTitle(p.title),
  }));
  actions.push({ type: 'scroll', sectionId: 'work', label: 'Browse All Work' });
  const nextContext: ChatConversationContext = { lastTopic: 'project' };

  return {
    text: excludeProjectId
      ? `Here are ${firstName}'s other featured builds:\n\n${listText}`
      : `Here are ${firstName}'s featured builds:\n\n${listText}`,
    actions,
    followUps: getFollowUpsForContext(nextContext, data),
    nextContext,
  };
}

export function formatProjectComparisonReply(
  projectA: ProjectItem,
  projectB: ProjectItem,
  data: PortfolioData
): ChatResponse {
  const nameA = shortProjectTitle(projectA.title);
  const nameB = shortProjectTitle(projectB.title);
  const nextContext: ChatConversationContext = { lastTopic: 'comparison' };
  return {
    text: [
      `Side-by-side comparison: ${nameA} vs. ${nameB}`,
      `• ${nameA} (${projectA.category}, ${projectA.year}): ${stripTrailingPeriod(projectA.outcome)}. Stack: ${projectA.stack.slice(0, 5).join(', ')}.`,
      `• ${nameB} (${projectB.category}, ${projectB.year}): ${stripTrailingPeriod(projectB.outcome)}. Stack: ${projectB.stack.slice(0, 5).join(', ')}.`,
    ].join('\n\n'),
    actions: [
      { type: 'project', projectId: projectA.id, label: `Open ${nameA}` },
      { type: 'project', projectId: projectB.id, label: `Open ${nameB}` },
    ],
    followUps: getFollowUpsForContext(nextContext, data),
    nextContext,
  };
}
