import {
  Suspense, lazy, memo, useCallback, useEffect,
  useLayoutEffect, useMemo, useRef, useState,
} from 'react';
import { usePortfolio } from './context/PortfolioContext';
import type { ProjectItem } from './data/portfolio';
import { Navbar } from './components/Navbar';
import { Hero } from './components/Hero';
import { ProjectsSection } from './components/ProjectsSection';
import { ServicesSection } from './components/ServicesSection';
import { ExperienceSection } from './components/ExperienceSection';
import { ContactSection, type PrefillInquiry } from './components/ContactSection';
import { Footer } from './components/Footer';
import { ChatLauncherButton } from './components/chat/ChatLauncherButton';
import { ToastViewport } from './components/ToastViewport';
import {
  clearProjectQueryParam, getInitialProjectId, isKurtAccessPath, mapServiceToInquiryType,
} from './utils/appRouting';
import { scrollToContactMessage } from './utils/scrollToSection';
import { useColorScheme } from './utils/theme';
import { toast } from './utils/toast';

const loadProjectDrawer = () =>
  import('./components/ProjectDrawer').then((m) => ({ default: m.ProjectDrawer }));
const loadCommandPalette = () =>
  import('./components/CommandPalette').then((m) => ({ default: m.CommandPalette }));
const loadPortfolioChatbot = () =>
  import('./components/PortfolioChatbot').then((m) => ({ default: m.PortfolioChatbot }));
const loadResumeModal = () =>
  import('./components/ResumeModal').then((m) => ({ default: m.ResumeModal }));

const LazyProjectDrawer = lazy(loadProjectDrawer);
const LazyCommandPalette = lazy(loadCommandPalette);
const LazyPortfolioChatbot = lazy(loadPortfolioChatbot);
const LazyResumeModal = lazy(loadResumeModal);

const MemoNavbar = memo(Navbar);
const MemoHero = memo(Hero);
const MemoProjectsSection = memo(ProjectsSection);
const MemoServicesSection = memo(ServicesSection);
const MemoExperienceSection = memo(ExperienceSection);
const MemoContactSection = memo(ContactSection);
const MemoFooter = memo(Footer);

const AdminGate = import.meta.env.DEV
  ? lazy(() => import('./components/admin/AdminGate').then((m) => ({ default: m.AdminGate })))
  : null;
const AdminEditor = import.meta.env.DEV
  ? lazy(() => import('./components/admin/AdminEditor').then((m) => ({ default: m.AdminEditor })))
  : null;
const DevUnlockBar = import.meta.env.DEV
  ? lazy(() => import('./components/DevUnlockBar').then((m) => ({ default: m.DevUnlockBar })))
  : null;

export default function App() {
  useColorScheme();
  const { data } = usePortfolio();
  const [pathname, setPathname] = useState(() => window.location.pathname);
  const [unlocked, setUnlocked] = useState(false);
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(getInitialProjectId);
  const [selectedProjectTab, setSelectedProjectTab] = useState<'preview' | 'architecture' | 'walkthrough' | undefined>(undefined);
  const [selectedProjectTabNonce, setSelectedProjectTabNonce] = useState(0);
  const [activeProjectList, setActiveProjectList] = useState<ProjectItem[] | null>(null);
  const selectedProjectIdRef = useRef<string | null>(selectedProjectId);
  const pushedDrawerRef = useRef(false);
  const pendingContactScrollRef = useRef(false);
  const skipDrawerFocusRestoreRef = useRef(false);
  const [prefillInquiry, setPrefillInquiry] = useState<PrefillInquiry | null>(null);
  const [commandOpen, setCommandOpen] = useState(false);
  const commandOpenRef = useRef(commandOpen);
  useLayoutEffect(() => {
    commandOpenRef.current = commandOpen;
  }, [commandOpen]);
  const [hasOpenedCommand, setHasOpenedCommand] = useState(false);
  const [hasOpenedDrawer, setHasOpenedDrawer] = useState(() => Boolean(selectedProjectId));
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [resumeOpen, setResumeOpen] = useState(false);
  const [hasOpenedResume, setHasOpenedResume] = useState(false);
  const [chatMounted, setChatMounted] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);
  const chatTriggerRef = useRef<HTMLButtonElement>(null);
  const chatPromptNonceRef = useRef(0);
  const [chatPrompt, setChatPrompt] = useState<{ text: string; nonce: number } | null>(null);

  const firstName = useMemo(
    () => data.profile.name.trim().split(/\s+/)[0] || data.profile.name,
    [data.profile.name]
  );

  const selectedProject = useMemo<ProjectItem | null>(() => {
    if (!selectedProjectId) return null;
    return data.projects.find((p) => p.id === selectedProjectId) ?? null;
  }, [data.projects, selectedProjectId]);

  const activeProjects = useMemo(
    () => activeProjectList ?? data.projects,
    [activeProjectList, data.projects]
  );

  useEffect(() => {
    if (selectedProject) {
      setHasOpenedDrawer(true);
    }
  }, [selectedProject]);

  useEffect(() => {
    if (import.meta.env.DEV && isKurtAccessPath(pathname)) return;
    if (typeof window === 'undefined') return;
    const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    if (connection?.saveData) return;

    const prefetchOverlays = () => {
      void loadProjectDrawer();
      void loadCommandPalette();
      void loadPortfolioChatbot();
      void loadResumeModal();
    };

    let idleId: number | undefined;
    let timer: ReturnType<typeof globalThis.setTimeout> | undefined;

    const schedulePrefetch = () => {
      if (typeof window.requestIdleCallback === 'function') {
        idleId = window.requestIdleCallback(prefetchOverlays, { timeout: 2500 });
        return;
      }
      timer = globalThis.setTimeout(prefetchOverlays, 1500);
    };

    if (document.readyState === 'complete') {
      schedulePrefetch();
    } else {
      window.addEventListener('load', schedulePrefetch, { once: true });
    }

    return () => {
      window.removeEventListener('load', schedulePrefetch);
      if (idleId !== undefined) window.cancelIdleCallback(idleId);
      if (timer !== undefined) globalThis.clearTimeout(timer);
    };
  }, [pathname]);

  const syncUnlockState = useCallback(() => {
    if (!import.meta.env.DEV) return;
    void import('./utils/auth').then(({ isSessionUnlocked }) => setUnlocked(isSessionUnlocked()));
  }, []);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [mobileMenuOpen]);

  useEffect(() => {
    syncUnlockState();
    const onPopState = () => {
      setMobileMenuOpen(false);
      setPathname(window.location.pathname);
      const state = window.history.state as { projectDrawer?: boolean } | null;
      pushedDrawerRef.current = Boolean(state?.projectDrawer);
      const nextProjectId = getInitialProjectId();
      selectedProjectIdRef.current = nextProjectId;
      setSelectedProjectId(nextProjectId);
      if (nextProjectId === null) setActiveProjectList(null);
      if (pendingContactScrollRef.current) {
        pendingContactScrollRef.current = false;
        window.requestAnimationFrame(() => scrollToContactMessage());
      }
      syncUnlockState();
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [syncUnlockState]);

  const navigate = useCallback((to: string) => {
    setMobileMenuOpen(false);
    if (window.location.pathname !== to) {
      window.history.pushState({}, '', to);
      setPathname(to);
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  }, []);

  const handleSelectProject = useCallback(
    (project: ProjectItem, visibleList?: ProjectItem[]) => {
      const wasClosed = !data.projects.some(
        (p) => p.id === selectedProjectIdRef.current
      );
      setSelectedProjectTab(undefined);
      if (visibleList !== undefined) {
        setActiveProjectList(visibleList);
      } else if (wasClosed) {
        setActiveProjectList(null);
      }
      setHasOpenedDrawer(true);
      selectedProjectIdRef.current = project.id;
      setSelectedProjectId(project.id);
      const url = new URL(window.location.href);
      url.searchParams.set('project', project.id);
      const nextUrl = `${url.pathname}${url.search}${url.hash}`;
      if (wasClosed) {
        window.history.pushState({ projectDrawer: true }, '', nextUrl);
        pushedDrawerRef.current = true;
      } else {
        window.history.replaceState(window.history.state, '', nextUrl);
      }
    },
    [data.projects]
  );

  const handleSelectProjectFromChat = useCallback(
    (project: ProjectItem, initialTab?: 'preview' | 'architecture' | 'walkthrough') => {
      handleSelectProject(project);
      setSelectedProjectTab(initialTab ?? 'preview');
      setSelectedProjectTabNonce((n) => n + 1);
    },
    [handleSelectProject]
  );

  const handleCloseProject = useCallback(() => {
    if (selectedProjectIdRef.current === null) return;
    selectedProjectIdRef.current = null;
    setSelectedProjectId(null);
    setActiveProjectList(null);
    if (pushedDrawerRef.current) {
      pushedDrawerRef.current = false;
      window.history.back();
      return;
    }
    clearProjectQueryParam();
  }, []);

  const handleOpenCommandMenu = useCallback(() => {
    setMobileMenuOpen(false);
    setHasOpenedCommand(true);
    commandOpenRef.current = true;
    setCommandOpen(true);
  }, []);

  const handleCloseCommandMenu = useCallback(() => {
    commandOpenRef.current = false;
    setCommandOpen(false);
  }, []);

  const handleSelectProjectFromPalette = useCallback(
    (project: ProjectItem) => {
      commandOpenRef.current = false;
      setCommandOpen(false);
      handleSelectProject(project);
    },
    [handleSelectProject]
  );

  const prefetchChatbot = useCallback(() => {
    void loadPortfolioChatbot();
  }, []);

  const handleToggleChat = useCallback(() => {
    setChatMounted(true);
    setChatOpen((prev) => !prev);
  }, []);

  const handleOpenChat = useCallback(() => {
    setChatMounted(true);
    setChatOpen(true);
  }, []);

  const handleOpenResume = useCallback(() => {
    setMobileMenuOpen(false);
    setHasOpenedResume(true);
    setResumeOpen(true);
  }, []);

  const handleCloseResume = useCallback(() => {
    setResumeOpen(false);
  }, []);

  const handleAskSkill = useCallback(
    (skill: string) => {
      setChatMounted(true);
      setChatOpen(true);
      setChatPrompt({
        text: `Tell me about ${firstName}'s experience with ${skill}`,
        nonce: ++chatPromptNonceRef.current,
      });
    },
    [firstName]
  );

  useEffect(() => {
    if (import.meta.env.DEV && isKurtAccessPath(pathname)) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (!(e.metaKey || e.ctrlKey) || e.altKey || e.shiftKey || e.key.toLowerCase() !== 'k') {
        return;
      }
      if (!commandOpenRef.current) {
        const target = e.target as HTMLElement | null;
        if (
          target &&
          (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' ||
            target.tagName === 'SELECT' || target.isContentEditable)
        ) {
          return;
        }
      }
      e.preventDefault();
      const nextOpen = !commandOpenRef.current;
      if (nextOpen) {
        setMobileMenuOpen(false);
        setHasOpenedCommand(true);
        if (selectedProjectIdRef.current !== null) handleCloseProject();
      }
      commandOpenRef.current = nextOpen;
      setCommandOpen(nextOpen);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [pathname, handleCloseProject]);

  const handleInquireProject = useCallback((project: ProjectItem) => {
    skipDrawerFocusRestoreRef.current = true;
    selectedProjectIdRef.current = null;
    setSelectedProjectId(null);
    setActiveProjectList(null);
    setPrefillInquiry({
      type: 'Role or Project Inquiry',
      serviceTitle: `Project or role similar to ${project.title}`,
      nonce: Date.now(),
    });
    toast.info('Draft prefilled in Contact form', { id: 'inquiry-prefill' });
    if (pushedDrawerRef.current) {
      pushedDrawerRef.current = false;
      pendingContactScrollRef.current = true;
      window.history.back();
      return;
    }
    clearProjectQueryParam();
    scrollToContactMessage();
  }, []);

  const handleInquireService = useCallback((serviceTitle: string, customMessage?: string) => {
    setPrefillInquiry({
      type: mapServiceToInquiryType(serviceTitle),
      serviceTitle,
      customMessage,
      nonce: Date.now(),
    });
    toast.info('Draft prefilled in Contact form', { id: 'inquiry-prefill' });
    scrollToContactMessage();
  }, []);

  const handleLock = useCallback(() => {
    if (!import.meta.env.DEV) return;
    void import('./utils/auth').then(({ clearUnlockedHash }) => {
      clearUnlockedHash();
      setUnlocked(false);
    });
  }, []);

  if (import.meta.env.DEV && isKurtAccessPath(pathname) && AdminGate && AdminEditor) {
    return (
      <Suspense
        fallback={
          <div className="flex min-h-screen items-center justify-center bg-[#FCFCFB] font-mono text-xs text-zinc-600 dark:bg-[#09090B] dark:text-zinc-400">
            Loading editor...
          </div>
        }
      >
        {!unlocked ? (
          <AdminGate
            onUnlock={() => setUnlocked(true)}
            onBackHome={() => navigate('/')}
          />
        ) : (
          <AdminEditor
            onLock={() => setUnlocked(false)}
            onViewSite={() => navigate('/')}
          />
        )}
      </Suspense>
    );
  }

  return (
    <div className="min-h-screen bg-[#FCFCFB] text-zinc-950 antialiased selection:bg-zinc-950 selection:text-white dark:bg-[#09090B] dark:text-zinc-50 dark:selection:bg-zinc-100 dark:selection:text-zinc-950">
      <a
        href="#main-content"
        tabIndex={mobileMenuOpen ? -1 : undefined}
        aria-hidden={mobileMenuOpen || undefined}
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-md focus:border focus:border-zinc-950 focus:bg-white focus:px-4 focus:py-2 focus:text-xs focus:font-medium focus:text-zinc-950 dark:focus:border-zinc-100 dark:focus:bg-[#111113] dark:focus:text-zinc-50"
      >
        Skip to main content
      </a>

      <MemoNavbar
        onOpenCommandMenu={handleOpenCommandMenu}
        mobileOpen={mobileMenuOpen}
        onMobileOpenChange={setMobileMenuOpen}
        onOpenResume={handleOpenResume}
      />

      <main id="main-content" inert={mobileMenuOpen}>
        <MemoHero onSelectProject={handleSelectProject} />
        <MemoProjectsSection onSelectProject={handleSelectProject} />
        <MemoExperienceSection
          onAskSkill={handleAskSkill}
          onOpenResume={handleOpenResume}
        />
        <MemoServicesSection onInquireService={handleInquireService} />
        <MemoContactSection prefillInquiry={prefillInquiry} />
      </main>

      <MemoFooter
        onOpenCommandMenu={handleOpenCommandMenu}
        inert={mobileMenuOpen}
      />

      {(selectedProject !== null || hasOpenedDrawer) && (
        <Suspense fallback={null}>
          <LazyProjectDrawer
            project={selectedProject}
            projects={activeProjects}
            initialTab={selectedProjectTab}
            initialTabNonce={selectedProjectTabNonce}
            onClose={handleCloseProject}
            onSelectProject={handleSelectProject}
            onInquireProject={handleInquireProject}
            skipFocusRestoreRef={skipDrawerFocusRestoreRef}
          />
        </Suspense>
      )}

      {(commandOpen || hasOpenedCommand) && (
        <Suspense fallback={null}>
          <LazyCommandPalette
            open={commandOpen}
            onClose={handleCloseCommandMenu}
            onSelectProject={handleSelectProjectFromPalette}
            onOpenChat={handleOpenChat}
            onOpenResume={handleOpenResume}
          />
        </Suspense>
      )}

      {(resumeOpen || hasOpenedResume) && (
        <Suspense fallback={null}>
          <LazyResumeModal
            open={resumeOpen}
            resumeUrl={data.profile.resumeUrl}
            resumeFileName={data.profile.resumeFileName}
            name={data.profile.name}
            onClose={handleCloseResume}
          />
        </Suspense>
      )}

      <ChatLauncherButton
        open={chatOpen}
        firstName={firstName}
        onToggle={handleToggleChat}
        onPrefetch={prefetchChatbot}
        offsetBottom={Boolean(import.meta.env.DEV && unlocked)}
        buttonRef={chatTriggerRef}
        inert={mobileMenuOpen}
      />

      {chatMounted && (
        <div inert={mobileMenuOpen}>
          <Suspense fallback={null}>
            <LazyPortfolioChatbot
              open={chatOpen}
              onOpenChange={setChatOpen}
              externalPrompt={chatPrompt}
              onSelectProject={handleSelectProjectFromChat}
              onInquireService={handleInquireService}
              onOpenResume={handleOpenResume}
              offsetBottom={Boolean(import.meta.env.DEV && unlocked)}
              triggerRef={chatTriggerRef}
            />
          </Suspense>
        </div>
      )}

      {import.meta.env.DEV && unlocked && DevUnlockBar && (
        <Suspense fallback={null}>
          <DevUnlockBar onEdit={() => navigate('/kurtaccess')} onLock={handleLock} />
        </Suspense>
      )}
      <ToastViewport />
    </div>
  );
}
