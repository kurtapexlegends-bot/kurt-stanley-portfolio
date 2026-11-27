import { useEffect, useState, type RefObject } from 'react';
import { MessageSquare, X } from 'lucide-react';

export interface ChatLauncherButtonProps {
  open: boolean;
  firstName: string;
  onToggle: () => void;
  onPrefetch?: () => void;
  offsetBottom?: boolean;
  buttonRef?: RefObject<HTMLButtonElement | null>;
  inert?: boolean;
}

export function ChatLauncherButton({
  open,
  firstName,
  onToggle,
  onPrefetch,
  offsetBottom = false,
  buttonRef,
  inert = false,
}: ChatLauncherButtonProps) {
  const [mobileScrolled, setMobileScrolled] = useState(() =>
    typeof window !== 'undefined' ? window.scrollY > 80 : false
  );

  useEffect(() => {
    const syncVisibility = () => {
      const next = window.scrollY > 80;
      setMobileScrolled((prev) => (prev === next ? prev : next));
    };

    syncVisibility();
    window.addEventListener('scroll', syncVisibility, { passive: true });
    return () => window.removeEventListener('scroll', syncVisibility);
  }, []);

  const mobileVisibilityClass =
    !open && mobileScrolled ? 'inline-flex' : 'hidden sm:inline-flex';

  return (
    <button
      ref={buttonRef}
      type="button"
      data-chat-trigger="true"
      aria-expanded={open}
      aria-controls="portfolio-chatbot-panel"
      aria-hidden={inert || undefined}
      tabIndex={inert ? -1 : undefined}
      onClick={onToggle}
      onMouseEnter={onPrefetch}
      onFocus={onPrefetch}
      className={`hero-stagger-4 fixed right-4 z-40 min-h-[44px] items-center gap-2 rounded-lg bg-zinc-950 px-4 py-2.5 text-xs font-medium text-white shadow-[0_12px_32px_-8px_rgba(9,9,11,0.28)] ring-1 ring-zinc-950/10 transition-[background-color,transform,box-shadow] duration-150 hover:bg-zinc-800 active:scale-[0.97] motion-reduce:transition-none motion-reduce:transform-none sm:right-6 ${mobileVisibilityClass} ${
        offsetBottom ? 'bottom-16' : 'bottom-4 sm:bottom-6'
      }`}
    >
      <span className="relative h-4 w-4 shrink-0" aria-hidden="true">
        <MessageSquare
          className={`absolute inset-0 h-4 w-4 transition-[transform,opacity] duration-150 ease-out motion-reduce:transition-none motion-reduce:transform-none ${
            open
              ? 'scale-75 rotate-12 opacity-0'
              : 'scale-100 rotate-0 opacity-100'
          }`}
        />
        <X
          className={`absolute inset-0 h-4 w-4 transition-[transform,opacity] duration-150 ease-out motion-reduce:transition-none motion-reduce:transform-none ${
            open
              ? 'scale-100 rotate-0 opacity-100'
              : 'scale-75 -rotate-12 opacity-0'
          }`}
        />
      </span>
      <span>Ask about {firstName}</span>
    </button>
  );
}
