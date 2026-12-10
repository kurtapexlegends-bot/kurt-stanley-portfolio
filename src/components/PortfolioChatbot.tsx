import {
  memo, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState,
  type FormEvent, type RefObject,
} from 'react';
import './portfolioChatbot.css';
import { usePortfolio } from '../context/PortfolioContext';
import type { ProjectItem } from '../data/portfolio';
import { fetchAiChatReply, fetchCachedGitHubStats } from '../utils/chat/chatApiClient';
import { buildInquiryDraft, deriveActionsFromReplyText } from '../utils/chat/chatFollowUps';
import type { GitHubStatsSummary } from '../utils/chat/chatResumeFacts';
import {
  generateChatReply,
  type ChatAction,
  type ChatConversationContext,
  type ProjectDrawerTab,
} from '../utils/chatEngine';
import { copyTextToClipboard } from '../utils/clipboard';
import { toast } from '../utils/toast';
import { safeHref } from '../utils/url';
import {
  clearTimer,
  prefersReducedMotion,
  restoreFocusOnClose,
  scrollToSectionById,
  triggerResumeDownload,
  trimChatHistory,
} from './chat/chatDomHelpers';
import { ChatComposer, ChatHeader, ChatThinkingIndicator } from './chat/ChatChrome';
import { ChatMessageList, type ChatMessage } from './chat/ChatMessageList';
import { ChatStarterChips } from './chat/ChatStarterChips';
import { isCoarsePointer, useMobileChatViewport } from './chat/useMobileChatViewport';

export interface PortfolioChatbotProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  externalPrompt?: { text: string; nonce: number } | null;
  onSelectProject: (project: ProjectItem, initialTab?: ProjectDrawerTab) => void;
  onInquireService: (serviceTitle: string, customMessage?: string) => void;
  onOpenResume?: () => void;
  offsetBottom?: boolean;
  triggerRef?: RefObject<HTMLButtonElement | null>;
}

const MAX_INPUT_CHARS = 280;
const STICKY_SCROLL_THRESHOLD_PX = 72;

type ChatStatus = 'idle' | 'thinking' | 'streaming';

function PortfolioChatbotImpl({
  open,
  onOpenChange,
  externalPrompt,
  onSelectProject,
  onInquireService,
  onOpenResume,
  offsetBottom = false,
  triggerRef,
}: PortfolioChatbotProps) {
  const { data } = usePortfolio();
  const firstName = useMemo(
    () => data.profile.name.trim().split(/\s+/)[0] || data.profile.name,
    [data.profile.name]
  );

  const buildGreetingMessage = useCallback(
    (): ChatMessage => ({
      id: 'greeting',
      role: 'assistant',
      text: `Hi — ask me anything about ${firstName}'s projects, architectures, tech stack, or availability for freelance and full-time roles.`,
    }),
    [firstName]
  );

  const [messages, setMessages] = useState<ChatMessage[]>(() => [buildGreetingMessage()]);
  const [input, setInput] = useState('');
  const [chatStatus, setChatStatus] = useState<ChatStatus>('idle');
  const [streamingMessageId, setStreamingMessageId] = useState<string | null>(null);
  const mobilePanelStyle = useMobileChatViewport(open);
  const [copiedActionKey, setCopiedActionKey] = useState<string | null>(null);
  const [liveAnnouncement, setLiveAnnouncement] = useState('');

  const panelRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const lastNonceRef = useRef<number | null>(null);
  const copyTimerRef = useRef<number | undefined>(undefined);
  const announceTimerRef = useRef<number | undefined>(undefined);
  const replyGenRef = useRef(0);
  const contextRef = useRef<ChatConversationContext>({});
  const githubStatsRef = useRef<GitHubStatsSummary | null>(null);
  const aiAbortRef = useRef<AbortController | null>(null);
  const messagesRef = useRef<ChatMessage[]>(messages);
  const wasOpenRef = useRef(false);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const skipFocusRestoreRef = useRef(false);
  const userPinnedToBottomRef = useRef(true);

  const isBusy = chatStatus !== 'idle';

  useLayoutEffect(() => {
    messagesRef.current = messages;
  }, [messages]);

  const announce = useCallback((text: string) => {
    clearTimer(announceTimerRef);
    setLiveAnnouncement('');
    announceTimerRef.current = window.setTimeout(() => setLiveAnnouncement(text), 30);
  }, []);

  useEffect(() => {
    return () => {
      clearTimer(copyTimerRef);
      clearTimer(announceTimerRef);
      aiAbortRef.current?.abort();
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    void fetchCachedGitHubStats().then((stats) => {
      if (stats) githubStatsRef.current = stats;
    });
  }, [open]);

  const handleStopGeneration = useCallback(() => {
    aiAbortRef.current?.abort();
  }, []);

  const submitQuery = useCallback(
    (rawText: string) => {
      const trimmed = rawText.trim().slice(0, MAX_INPUT_CHARS);
      if (!trimmed) return;
      aiAbortRef.current?.abort();
      aiAbortRef.current = null;
      const gen = ++replyGenRef.current;
      const now = Date.now();
      const userMessage: ChatMessage = { id: `user-${now}-${gen}`, role: 'user', text: trimmed };
      const reply = generateChatReply(trimmed, data, contextRef.current, githubStatsRef.current);
      if (reply.nextContext !== undefined) contextRef.current = reply.nextContext;
      userPinnedToBottomRef.current = true;

      if (reply.shouldEscalateToAi) {
        const history = messagesRef.current
          .filter((m) => m.id !== 'greeting')
          .slice(-8)
          .map((m) => ({ role: m.role, text: m.text }));
        const controller = new AbortController();
        const assistantId = `assistant-${now}-${gen}`;
        let hasReceivedDelta = false;

        aiAbortRef.current = controller;
        setChatStatus('thinking');
        setStreamingMessageId(null);
        setMessages((prev) => trimChatHistory([...prev, userMessage]));

        const upsertAssistant = (nextMsg: ChatMessage) => {
          if (hasReceivedDelta) {
            setMessages((prev) => prev.map((m) => (m.id === assistantId ? nextMsg : m)));
          } else {
            setMessages((prev) => trimChatHistory([...prev, nextMsg]));
          }
        };

        void fetchAiChatReply({
          message: trimmed,
          history,
          githubStats: githubStatsRef.current,
          signal: controller.signal,
          onDelta: (accumulatedText) => {
            if (gen !== replyGenRef.current) return;
            if (!hasReceivedDelta) {
              hasReceivedDelta = true;
              setChatStatus('streaming');
              setStreamingMessageId(assistantId);
              setMessages((prev) =>
                trimChatHistory([
                  ...prev,
                  { id: assistantId, role: 'assistant', text: accumulatedText },
                ])
              );
              return;
            }
            setMessages((prev) =>
              prev.map((m) => (m.id === assistantId ? { ...m, text: accumulatedText } : m))
            );
          },
        }).then((aiResult) => {
          if (gen !== replyGenRef.current) return;
          aiAbortRef.current = null;
          setChatStatus('idle');
          setStreamingMessageId(null);

          if (aiResult.status === 'ok') {
            const derived = deriveActionsFromReplyText(aiResult.text, trimmed, data, contextRef.current);
            contextRef.current = derived.nextContext;
            announce(aiResult.text);
            upsertAssistant({
              id: assistantId,
              role: 'assistant',
              text: aiResult.text,
              actions: derived.actions,
              followUps: derived.followUps,
            });
            return;
          }

          if (aiResult.status === 'aborted') {
            if (aiResult.partialText) {
              const derived = deriveActionsFromReplyText(
                aiResult.partialText,
                trimmed,
                data,
                contextRef.current
              );
              contextRef.current = derived.nextContext;
              upsertAssistant({
                id: assistantId,
                role: 'assistant',
                text: aiResult.partialText,
                actions: derived.actions,
                followUps: derived.followUps,
              });
            }
            return;
          }

          announce(reply.text);
          upsertAssistant({
            id: assistantId,
            role: 'assistant',
            text: reply.text,
            actions: reply.actions,
            followUps: reply.followUps,
          });
        });
        return;
      }

      setChatStatus('idle');
      setStreamingMessageId(null);
      announce(reply.text);
      setMessages((prev) =>
        trimChatHistory([
          ...prev,
          userMessage,
          {
            id: `assistant-${now}-${gen}`,
            role: 'assistant',
            text: reply.text,
            actions: reply.actions,
            followUps: reply.followUps,
          },
        ])
      );
    },
    [data, announce]
  );

  useEffect(() => {
    if (!externalPrompt || externalPrompt.nonce === lastNonceRef.current) return;
    lastNonceRef.current = externalPrompt.nonce;
    if (!open) onOpenChange(true);
    submitQuery(externalPrompt.text);
  }, [externalPrompt, open, onOpenChange, submitQuery]);

  useEffect(() => {
    const justOpened = open && !wasOpenRef.current;
    const justClosed = !open && wasOpenRef.current;
    wasOpenRef.current = open;

    if (justOpened) {
      skipFocusRestoreRef.current = false;
      userPinnedToBottomRef.current = true;
      const active = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      previousFocusRef.current =
        active && active !== document.body && !panelRef.current?.contains(active) && !active.closest('dialog') ? active : null;
      window.requestAnimationFrame(() => {
        if (isCoarsePointer()) panelRef.current?.focus({ preventScroll: true });
        else inputRef.current?.focus();
      });
    } else if (justClosed) {
      const shouldSkip = skipFocusRestoreRef.current || Boolean(document.querySelector('dialog[open]'));
      skipFocusRestoreRef.current = false;
      if (!shouldSkip) window.requestAnimationFrame(() => restoreFocusOnClose(triggerRef, previousFocusRef));
    }
  }, [open, triggerRef]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || document.querySelector('dialog[open]')) return;
      e.preventDefault();
      onOpenChange(false);
    };
    const onDocumentClick = (e: MouseEvent) => {
      if (document.querySelector('dialog[open]')) return;
      const target = e.target;
      if (!(target instanceof Node) || !target.isConnected) return;
      const element = target instanceof Element ? target : target.parentElement;
      if (
        panelRef.current?.contains(target) ||
        triggerRef?.current?.contains(target) ||
        element?.closest('[data-chat-trigger]') ||
        element?.closest('dialog')
      ) {
        return;
      }
      skipFocusRestoreRef.current = true;
      onOpenChange(false);
    };

    window.addEventListener('keydown', onKeyDown);
    document.addEventListener('click', onDocumentClick);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('click', onDocumentClick);
    };
  }, [open, onOpenChange, triggerRef]);

  const handleListScroll = useCallback(() => {
    const el = listRef.current;
    if (!el) return;
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    userPinnedToBottomRef.current = distanceFromBottom <= STICKY_SCROLL_THRESHOLD_PX;
  }, []);

  const wasScrolledOpenRef = useRef(false);
  const prevMessageCountRef = useRef(messages.length);
  useEffect(() => {
    const justOpened = open && !wasScrolledOpenRef.current;
    wasScrolledOpenRef.current = open;
    const isInPlaceUpdate = prevMessageCountRef.current === messages.length;
    prevMessageCountRef.current = messages.length;
    if (!open || !listRef.current) return;
    if (justOpened) {
      listRef.current.scrollTop = listRef.current.scrollHeight;
      return;
    }
    if (isInPlaceUpdate) {
      if (userPinnedToBottomRef.current) {
        listRef.current.scrollTop = listRef.current.scrollHeight;
      }
      return;
    }
    if (userPinnedToBottomRef.current) {
      listRef.current.scrollTo({
        top: listRef.current.scrollHeight,
        behavior: prefersReducedMotion() ? 'auto' : 'smooth',
      });
    }
  }, [open, messages, chatStatus]);

  const handleReset = useCallback(() => {
    replyGenRef.current += 1;
    aiAbortRef.current?.abort();
    aiAbortRef.current = null;
    clearTimer(announceTimerRef);
    contextRef.current = {};
    userPinnedToBottomRef.current = true;
    setChatStatus('idle');
    setStreamingMessageId(null);
    setLiveAnnouncement('');
    setInput('');
    setMessages([buildGreetingMessage()]);
    window.requestAnimationFrame(() => { if (!isCoarsePointer()) inputRef.current?.focus(); });
  }, [buildGreetingMessage]);

  const handleFormSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!input.trim()) return;
    const text = input;
    setInput('');
    submitQuery(text);
  };

  const handleActionClick = useCallback(
    (action: ChatAction, actionKey: string) => {
      switch (action.type) {
        case 'project': {
          const project = data.projects.find((p) => p.id === action.projectId);
          if (project) {
            if (window.innerWidth < 640) { skipFocusRestoreRef.current = true; onOpenChange(false); }
            onSelectProject(project, action.initialTab);
          }
          break;
        }
        case 'inquire': {
          skipFocusRestoreRef.current = true;
          onOpenChange(false);
          const lastUserMsg = [...messagesRef.current].reverse().find((m) => m.role === 'user')?.text ?? '';
          onInquireService(action.serviceTitle, action.customMessage ?? buildInquiryDraft(lastUserMsg || action.serviceTitle));
          break;
        }
        case 'scroll': {
          scrollToSectionById(action.sectionId);
          if (window.innerWidth < 640) { skipFocusRestoreRef.current = true; onOpenChange(false); }
          break;
        }
        case 'copy-email': {
          void (async () => {
            const ok = await copyTextToClipboard(data.contact.email);
            clearTimer(copyTimerRef);
            setCopiedActionKey(ok ? actionKey : `${actionKey}:error`);
            announce(ok ? `Copied ${data.contact.email} to clipboard.` : 'Copy failed. Please copy the email address manually.');
            if (ok) toast.success('Email copied to clipboard', { id: 'copy-email', description: data.contact.email });
            else toast.error('Unable to copy email', { id: 'copy-email' });
            copyTimerRef.current = window.setTimeout(() => setCopiedActionKey(null), 2000);
          })();
          break;
        }
        case 'resume': {
          const resumeHref = safeHref(data.profile.resumeUrl, { httpsOrRootOnly: true });
          if (resumeHref && !resumeHref.startsWith('http') && onOpenResume) {
            if (window.innerWidth < 640) { skipFocusRestoreRef.current = true; onOpenChange(false); }
            onOpenResume();
            break;
          }
          triggerResumeDownload(data.profile.resumeUrl, data.profile.resumeFileName);
          break;
        }
      }
    },
    [data.projects, data.contact.email, data.profile.resumeUrl, data.profile.resumeFileName, onSelectProject, onOpenChange, onInquireService, onOpenResume, announce]
  );

  const showStarterChips = messages.length <= 1;

  return (
    <>
      <div
        aria-hidden="true"
        onClick={() => onOpenChange(false)}
        className={`fixed inset-0 z-30 bg-zinc-950/30 transition-opacity duration-200 motion-reduce:transition-none dark:bg-black/55 sm:hidden ${
          open ? 'opacity-100' : 'pointer-events-none opacity-0'
        }`}
      />
      <div
        ref={panelRef}
        id="portfolio-chatbot-panel"
        role="dialog"
        tabIndex={-1}
        aria-label="Portfolio assistant"
        aria-hidden={!open}
        inert={!open}
        data-open={open ? 'true' : 'false'}
        style={mobilePanelStyle}
        className={`chatbot-panel fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-40 flex max-h-[min(82dvh,calc(100dvh-1.5rem-env(safe-area-inset-bottom)))] origin-bottom-right flex-col overflow-hidden rounded-lg bg-white text-zinc-950 shadow-[0_24px_64px_-12px_rgba(9,9,11,0.16)] ring-1 ring-zinc-950/[0.1] focus:outline-none dark:bg-[#111113] dark:text-zinc-50 dark:shadow-[0_24px_64px_-12px_rgba(0,0,0,0.72)] dark:ring-white/[0.12] sm:inset-x-auto sm:right-6 sm:w-[380px] sm:max-h-[min(75dvh,540px)] ${
          offsetBottom ? 'sm:bottom-[7.5rem]' : 'sm:bottom-20'
        }`}
      >
        <div role="status" aria-live="polite" aria-atomic="true" className="sr-only">
          {liveAnnouncement}
        </div>

        <ChatHeader
          firstName={firstName}
          onReset={handleReset}
          onClose={() => onOpenChange(false)}
        />

        <div
          ref={listRef}
          onScroll={handleListScroll}
          aria-busy={isBusy}
          className="min-h-0 flex-1 space-y-3.5 overflow-y-auto overscroll-contain bg-[#FCFCFB] px-4 py-4 dark:bg-[#09090B]"
        >
          <ChatMessageList
            messages={messages}
            copiedActionKey={copiedActionKey}
            isBusy={isBusy}
            streamingMessageId={streamingMessageId}
            onActionClick={handleActionClick}
            onFollowUpSelect={submitQuery}
          />
          {showStarterChips && !isBusy && <ChatStarterChips onSelect={submitQuery} />}
          {chatStatus === 'thinking' && <ChatThinkingIndicator />}
        </div>

        <ChatComposer
          firstName={firstName}
          input={input}
          maxChars={MAX_INPUT_CHARS}
          isBusy={isBusy}
          inputRef={inputRef}
          onInputChange={setInput}
          onSubmit={handleFormSubmit}
          onStop={handleStopGeneration}
        />
      </div>
    </>
  );
}

export const PortfolioChatbot = memo(PortfolioChatbotImpl);
export default PortfolioChatbot;
