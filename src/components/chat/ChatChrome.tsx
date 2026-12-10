import { memo, type FormEvent, type RefObject } from 'react';
import { ArrowUp, RotateCcw, Square, X } from 'lucide-react';

interface ChatHeaderProps {
  firstName: string;
  onReset: () => void;
  onClose: () => void;
}

export const ChatHeader = memo(function ChatHeader({
  firstName,
  onReset,
  onClose,
}: ChatHeaderProps) {
  return (
    <div className="flex shrink-0 items-center justify-between gap-3 border-b border-zinc-950/[0.08] bg-white px-4 py-3 dark:border-white/[0.09] dark:bg-[#111113]">
      <div className="min-w-0">
        <p className="truncate text-sm font-medium tracking-[-0.01em] text-zinc-950 dark:text-zinc-50">
          {firstName} Assistant
        </p>
        <p className="truncate font-mono text-[11px] text-zinc-500 dark:text-zinc-400">
          Builds, architecture &amp; availability
        </p>
      </div>
      <div className="flex shrink-0 items-center gap-1">
        <button
          type="button"
          onClick={onReset}
          aria-label="Reset conversation"
          title="Reset conversation"
          className="inline-flex h-11 w-11 items-center justify-center rounded-md text-zinc-500 transition-colors hover:bg-zinc-100 hover:text-zinc-950 motion-reduce:transition-none dark:text-zinc-400 dark:hover:bg-white/[0.08] dark:hover:text-zinc-50"
        >
          <RotateCcw className="h-4 w-4" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close assistant"
          title="Close assistant"
          className="inline-flex h-11 w-11 items-center justify-center rounded-md text-zinc-500 transition-colors hover:bg-zinc-100 hover:text-zinc-950 motion-reduce:transition-none dark:text-zinc-400 dark:hover:bg-white/[0.08] dark:hover:text-zinc-50"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
});

interface ChatComposerProps {
  firstName: string;
  input: string;
  maxChars: number;
  isBusy: boolean;
  inputRef: RefObject<HTMLInputElement | null>;
  onInputChange: (value: string) => void;
  onSubmit: (e: FormEvent<HTMLFormElement>) => void;
  onStop: () => void;
}

export const ChatComposer = memo(function ChatComposer({
  firstName,
  input,
  maxChars,
  isBusy,
  inputRef,
  onInputChange,
  onSubmit,
  onStop,
}: ChatComposerProps) {
  return (
    <form
      onSubmit={onSubmit}
      className="flex shrink-0 items-center gap-2 border-t border-zinc-950/[0.08] bg-white px-3 py-2.5 dark:border-white/[0.09] dark:bg-[#111113]"
    >
      <input
        ref={inputRef}
        type="text"
        value={input}
        maxLength={maxChars}
        onChange={(e) => onInputChange(e.target.value)}
        placeholder={`Ask about ${firstName}...`}
        aria-label={`Ask a question about ${firstName}`}
        autoComplete="off"
        className="min-w-0 flex-1 rounded-md bg-zinc-50 px-3 py-2 text-base text-zinc-950 ring-1 ring-zinc-950/[0.08] placeholder:text-zinc-500 focus:bg-white focus:outline-none focus-visible:ring-zinc-950 dark:bg-[#09090B] dark:text-zinc-100 dark:ring-white/[0.12] dark:placeholder:text-zinc-400 dark:focus:bg-[#141417] dark:focus-visible:ring-zinc-100 sm:text-sm"
      />
      {isBusy && !input.trim() ? (
        <button
          type="button"
          onClick={onStop}
          aria-label="Stop generating"
          title="Stop generating"
          className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-md bg-zinc-950 text-white transition-[background-color,transform] duration-150 hover:bg-zinc-800 active:scale-[0.97] motion-reduce:transition-none motion-reduce:transform-none dark:bg-zinc-100 dark:text-zinc-950 dark:hover:bg-white sm:h-10 sm:w-10"
        >
          <Square className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
        </button>
      ) : (
        <button
          type="submit"
          disabled={!input.trim()}
          aria-label="Send message"
          className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-md bg-zinc-950 px-3 text-white transition-[background-color,opacity,transform] duration-150 hover:bg-zinc-800 active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-40 motion-reduce:transition-none motion-reduce:transform-none dark:bg-zinc-100 dark:text-zinc-950 dark:hover:bg-white sm:h-10 sm:w-10"
        >
          <ArrowUp className="h-4 w-4" aria-hidden="true" />
        </button>
      )}
    </form>
  );
});

export const ChatThinkingIndicator = memo(function ChatThinkingIndicator() {
  return (
    <div className="flex items-start" aria-hidden="true">
      <div className="inline-flex items-center gap-1 rounded-lg bg-white px-3.5 py-3 ring-1 ring-zinc-950/[0.08] dark:bg-[#141417] dark:ring-white/[0.1]">
        <span className="chat-dot h-1.5 w-1.5 rounded-full bg-zinc-500 dark:bg-zinc-400" />
        <span className="chat-dot h-1.5 w-1.5 rounded-full bg-zinc-500 dark:bg-zinc-400" />
        <span className="chat-dot h-1.5 w-1.5 rounded-full bg-zinc-500 dark:bg-zinc-400" />
      </div>
    </div>
  );
});
