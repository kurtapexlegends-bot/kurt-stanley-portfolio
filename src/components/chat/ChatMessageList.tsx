import { Fragment, memo } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  Copy,
  FileText,
  Film,
  FolderKanban,
  GitBranch,
} from 'lucide-react';
import type { ChatAction } from '../../utils/chatEngine';
import { safeHref } from '../../utils/url';
import { ChatFollowUpChips } from './ChatFollowUpChips';

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  actions?: ChatAction[];
  followUps?: string[];
}

interface ChatMessageListProps {
  messages: ChatMessage[];
  copiedActionKey: string | null;
  isBusy?: boolean;
  streamingMessageId?: string | null;
  onActionClick: (action: ChatAction, actionKey: string) => void;
  onFollowUpSelect?: (prompt: string) => void;
}

const URL_TOKEN_REGEX = /(https?:\/\/[^\s<>()]+[^\s<>().,;:!?'"\]])/g;

function renderInlineText(text: string) {
  const parts = text.split(URL_TOKEN_REGEX);
  if (parts.length === 1) return text;
  return parts.map((part, idx) => {
    if (idx % 2 === 1) {
      const href = safeHref(part);
      if (href) {
        const display = part.replace(/^https?:\/\/(?:www\.)?/i, '').replace(/\/$/, '');
        return (
          <a
            key={`${href}-${idx}`}
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            className="underline decoration-zinc-400/70 underline-offset-2 transition-colors hover:text-zinc-950 hover:decoration-zinc-950 dark:decoration-zinc-500/70 dark:hover:text-white dark:hover:decoration-zinc-100"
          >
            {display}
          </a>
        );
      }
    }
    return <Fragment key={idx}>{part}</Fragment>;
  });
}

function FormattedMessageBody({
  text,
  isUser,
  isStreaming,
}: {
  text: string;
  isUser: boolean;
  isStreaming: boolean;
}) {
  if (isUser) {
    return <span className="whitespace-pre-line">{text}</span>;
  }

  const blocks = text.split(/\n{2,}/);
  return (
    <div className="space-y-2">
      {blocks.map((block, blockIdx) => {
        const isLastBlock = blockIdx === blocks.length - 1;
        const lines = block.split('\n');
        return (
          <div key={blockIdx} className="space-y-1">
            {lines.map((line, lineIdx) => {
              const isLastLine = isLastBlock && lineIdx === lines.length - 1;
              const bulletMatch = line.match(/^•\s+(.*)$/);
              if (bulletMatch) {
                return (
                  <div key={lineIdx} className="flex items-start gap-2">
                    <span
                      aria-hidden="true"
                      className="mt-[0.55em] h-1 w-1 shrink-0 rounded-full bg-zinc-400 dark:bg-zinc-500"
                    />
                    <span className="min-w-0 flex-1">
                      {renderInlineText(bulletMatch[1])}
                      {isStreaming && isLastLine && (
                        <span className="chat-caret" aria-hidden="true" />
                      )}
                    </span>
                  </div>
                );
              }
              return (
                <p key={lineIdx}>
                  {renderInlineText(line)}
                  {isStreaming && isLastLine && (
                    <span className="chat-caret" aria-hidden="true" />
                  )}
                </p>
              );
            })}
          </div>
        );
      })}
    </div>
  );
}

export const ChatMessageList = memo(function ChatMessageList({
  messages,
  copiedActionKey,
  isBusy = false,
  streamingMessageId = null,
  onActionClick,
  onFollowUpSelect,
}: ChatMessageListProps) {
  const lastIndex = messages.length - 1;

  return (
    <>
      {messages.map((message, messageIdx) => {
        const isUser = message.role === 'user';
        const isStreaming = !isUser && message.id === streamingMessageId;
        const isLastAssistant = !isUser && messageIdx === lastIndex && messageIdx > 0;
        return (
          <div
            key={message.id}
            className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
          >
            <div
              className={`max-w-[88%] break-words [overflow-wrap:anywhere] rounded-lg px-3.5 py-2.5 text-sm leading-relaxed ${
                isUser
                  ? 'bg-zinc-950 text-white dark:bg-zinc-100 dark:text-zinc-950'
                  : 'bg-white text-zinc-800 ring-1 ring-zinc-950/[0.08] dark:bg-[#141417] dark:text-zinc-200 dark:ring-white/[0.1]'
              }`}
            >
              <FormattedMessageBody
                text={message.text}
                isUser={isUser}
                isStreaming={isStreaming}
              />
            </div>

            {!isUser && !isStreaming && message.actions && message.actions.length > 0 && (
              <div className="mt-2 flex max-w-[92%] flex-wrap gap-1.5">
                {message.actions.map((action, idx) => {
                  const actionKey = `${message.id}-${action.type}-${idx}`;
                  if (action.type === 'external') {
                    return (
                      <a
                        key={actionKey}
                        href={action.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-[44px] items-center gap-1.5 rounded-md bg-white px-2.5 py-1.5 text-xs font-medium text-zinc-900 ring-1 ring-zinc-950/[0.1] transition-[background-color,color,transform] duration-150 hover:bg-zinc-100 active:scale-[0.98] dark:bg-[#141417] dark:text-zinc-200 dark:ring-white/[0.12] dark:hover:bg-zinc-800 sm:min-h-[36px]"
                      >
                        <span>{action.label}</span>
                        <ArrowUpRight
                          className="h-3.5 w-3.5 text-zinc-500 dark:text-zinc-400"
                          aria-hidden="true"
                        />
                      </a>
                    );
                  }

                  const isCopied = copiedActionKey === actionKey;
                  const isCopyError = copiedActionKey === `${actionKey}:error`;

                  return (
                    <button
                      key={actionKey}
                      type="button"
                      onClick={() => onActionClick(action, actionKey)}
                      className="inline-flex min-h-[44px] items-center gap-1.5 rounded-md bg-white px-2.5 py-1.5 text-xs font-medium text-zinc-900 ring-1 ring-zinc-950/[0.1] transition-[background-color,color,transform] duration-150 hover:bg-zinc-100 active:scale-[0.98] dark:bg-[#141417] dark:text-zinc-200 dark:ring-white/[0.12] dark:hover:bg-zinc-800 sm:min-h-[36px]"
                    >
                      {action.type === 'project' &&
                        (action.initialTab === 'architecture' ? (
                          <GitBranch
                            className="h-3.5 w-3.5 text-zinc-500 dark:text-zinc-400"
                            aria-hidden="true"
                          />
                        ) : action.initialTab === 'walkthrough' ? (
                          <Film
                            className="h-3.5 w-3.5 text-zinc-500 dark:text-zinc-400"
                            aria-hidden="true"
                          />
                        ) : (
                          <FolderKanban
                            className="h-3.5 w-3.5 text-zinc-500 dark:text-zinc-400"
                            aria-hidden="true"
                          />
                        ))}
                      {action.type === 'resume' && (
                        <FileText
                          className="h-3.5 w-3.5 text-zinc-500 dark:text-zinc-400"
                          aria-hidden="true"
                        />
                      )}
                      {action.type === 'copy-email' &&
                        (isCopied ? (
                          <Check
                            className="h-3.5 w-3.5 text-zinc-950 dark:text-zinc-50"
                            aria-hidden="true"
                          />
                        ) : (
                          <Copy
                            className="h-3.5 w-3.5 text-zinc-500 dark:text-zinc-400"
                            aria-hidden="true"
                          />
                        ))}
                      {(action.type === 'inquire' || action.type === 'scroll') && (
                        <ArrowRight
                          className="h-3.5 w-3.5 text-zinc-500 dark:text-zinc-400"
                          aria-hidden="true"
                        />
                      )}
                      <span>
                        {action.type === 'copy-email'
                          ? isCopied
                            ? 'Copied'
                            : isCopyError
                              ? 'Copy failed'
                              : action.label
                          : action.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}

            {isLastAssistant &&
              !isBusy &&
              onFollowUpSelect &&
              message.followUps &&
              message.followUps.length > 0 && (
                <ChatFollowUpChips
                  prompts={message.followUps}
                  onSelect={onFollowUpSelect}
                />
              )}
          </div>
        );
      })}
    </>
  );
});
