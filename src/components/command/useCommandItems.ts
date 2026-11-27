import { useMemo, type ComponentType } from 'react';
import {
  ArrowDownToLine,
  Copy,
  FolderKanban,
  Github,
  Hash,
  Linkedin,
  MessageSquare,
} from 'lucide-react';
import type { PortfolioData, ProjectItem } from '../../data/portfolio';
import { copyTextToClipboard } from '../../utils/clipboard';
import { isExternalHttpUrl, safeHref } from '../../utils/url';

export type CommandGroup = 'Sections' | 'Case Studies' | 'Quick Actions';
export type CopyState = 'idle' | 'copied' | 'error';

export interface CommandItem {
  id: string;
  group: CommandGroup;
  label: string;
  subtitle?: string;
  keywords: string;
  icon: ComponentType<{ className?: string }>;
  isCopyEmail?: boolean;
  run: () => void;
}

export const GROUP_ORDER: CommandGroup[] = [
  'Sections',
  'Case Studies',
  'Quick Actions',
];

const SECTION_COMMANDS: Array<{
  id: string;
  label: string;
  subtitle: string;
  keywords: string;
}> = [
  {
    id: 'work',
    label: 'Work',
    subtitle: 'Selected case studies',
    keywords: 'work projects portfolio case studies',
  },
  {
    id: 'services',
    label: 'Services',
    subtitle: 'Capabilities & process',
    keywords: 'services capabilities process freelance',
  },
  {
    id: 'experience',
    label: 'Experience',
    subtitle: 'Career & technical stack',
    keywords: 'experience resume career skills stack',
  },
  {
    id: 'contact',
    label: 'Contact',
    subtitle: 'Start a conversation',
    keywords: 'contact email hire message inquiry',
  },
];

interface UseCommandItemsOptions {
  portfolio: PortfolioData;
  closeDialog: (skipFocusRestore?: boolean) => void;
  restoreTriggerFocus: () => void;
  onSelectProject: (project: ProjectItem) => void;
  onOpenChat?: () => void;
  openGenRef: { current: number };
  copyTimerRef: { current: number | undefined };
  clearCopyTimer: () => void;
  setCopyState: (state: CopyState) => void;
}

export function useCommandItems({
  portfolio,
  closeDialog,
  restoreTriggerFocus,
  onSelectProject,
  onOpenChat,
  openGenRef,
  copyTimerRef,
  clearCopyTimer,
  setCopyState,
}: UseCommandItemsOptions): CommandItem[] {
  return useMemo<CommandItem[]>(() => {
    const items: CommandItem[] = [];

    for (const section of SECTION_COMMANDS) {
      items.push({
        id: `section-${section.id}`,
        group: 'Sections',
        label: section.label,
        subtitle: section.subtitle,
        keywords: section.keywords,
        icon: Hash,
        run: () => {
          closeDialog(true);
          const reducedMotion = window.matchMedia(
            '(prefers-reduced-motion: reduce)'
          ).matches;
          const target = document.getElementById(section.id);
          if (target) {
            target.scrollIntoView({
              behavior: reducedMotion ? 'auto' : 'smooth',
            });
            window.requestAnimationFrame(() => {
              if (!target.hasAttribute('tabindex')) {
                target.setAttribute('tabindex', '-1');
              }
              target.focus({ preventScroll: true });
            });
          }
        },
      });
    }

    for (const project of portfolio.projects) {
      items.push({
        id: `project-${project.id}`,
        group: 'Case Studies',
        label: project.title,
        subtitle: `${project.category} · ${project.year}`,
        keywords: `${project.title} ${project.category} ${project.year} ${project.summary} ${project.stack.join(' ')}`,
        icon: FolderKanban,
        run: () => {
          closeDialog(true);
          restoreTriggerFocus();
          onSelectProject(project);
        },
      });
    }

    if (onOpenChat) {
      items.push({
        id: 'action-open-chat',
        group: 'Quick Actions',
        label: 'Ask Portfolio Assistant',
        subtitle: 'Projects, stack & availability',
        keywords: 'chat assistant ask bot question help',
        icon: MessageSquare,
        run: () => {
          closeDialog(true);
          onOpenChat();
        },
      });
    }

    items.push({
      id: 'action-copy-email',
      group: 'Quick Actions',
      label: 'Copy Email',
      subtitle: portfolio.contact.email,
      keywords: `copy email address mail ${portfolio.contact.email}`,
      icon: Copy,
      isCopyEmail: true,
      run: () => {
        const gen = openGenRef.current;
        void (async () => {
          const ok = await copyTextToClipboard(portfolio.contact.email);
          if (gen !== openGenRef.current) return;
          clearCopyTimer();
          if (ok) {
            setCopyState('copied');
            copyTimerRef.current = window.setTimeout(() => {
              if (gen === openGenRef.current) {
                closeDialog(false);
              }
            }, 650);
          } else {
            setCopyState('error');
            copyTimerRef.current = window.setTimeout(() => {
              if (gen === openGenRef.current) {
                setCopyState('idle');
              }
            }, 2200);
          }
        })();
      },
    });

    const resumeHref = safeHref(portfolio.profile.resumeUrl, {
      httpsOrRootOnly: true,
    });
    if (resumeHref) {
      const isExternalResume = isExternalHttpUrl(resumeHref);
      items.push({
        id: 'action-download-resume',
        group: 'Quick Actions',
        label: 'Download Resume PDF',
        subtitle: portfolio.profile.resumeFileName || 'resume.pdf',
        keywords: 'download resume cv pdf profile',
        icon: ArrowDownToLine,
        run: () => {
          const anchor = document.createElement('a');
          anchor.href = resumeHref;
          if (isExternalResume) {
            anchor.target = '_blank';
          } else {
            anchor.download = portfolio.profile.resumeFileName || 'resume.pdf';
          }
          anchor.rel = 'noopener noreferrer';
          anchor.style.display = 'none';
          document.body.appendChild(anchor);
          anchor.click();
          window.setTimeout(() => anchor.remove(), 150);
          closeDialog(false);
        },
      });
    }

    const githubHref = safeHref(portfolio.contact.githubUrl);
    if (githubHref) {
      items.push({
        id: 'action-open-github',
        group: 'Quick Actions',
        label: 'Open GitHub',
        subtitle: githubHref.replace(/^https?:\/\//, ''),
        keywords: 'github code repository open source profile',
        icon: Github,
        run: () => {
          window.open(githubHref, '_blank', 'noopener,noreferrer');
          closeDialog(false);
        },
      });
    }

    const linkedinHref = safeHref(portfolio.contact.linkedinUrl);
    if (linkedinHref) {
      items.push({
        id: 'action-open-linkedin',
        group: 'Quick Actions',
        label: 'Open LinkedIn',
        subtitle: linkedinHref.replace(/^https?:\/\//, ''),
        keywords: 'linkedin social profile network',
        icon: Linkedin,
        run: () => {
          window.open(linkedinHref, '_blank', 'noopener,noreferrer');
          closeDialog(false);
        },
      });
    }

    return items;
  }, [
    portfolio,
    closeDialog,
    restoreTriggerFocus,
    onSelectProject,
    onOpenChat,
    openGenRef,
    copyTimerRef,
    clearCopyTimer,
    setCopyState,
  ]);
}
