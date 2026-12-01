export interface ChatFollowUpChipsProps {
  prompts: string[];
  onSelect: (prompt: string) => void;
}

export function ChatFollowUpChips({ prompts, onSelect }: ChatFollowUpChipsProps) {
  if (prompts.length === 0) return null;

  return (
    <div className="mt-2 flex flex-wrap items-center gap-1.5">
      {prompts.slice(0, 3).map((prompt) => (
        <button
          key={prompt}
          type="button"
          onClick={() => onSelect(prompt)}
          className="inline-flex min-h-[44px] items-center rounded-md bg-zinc-50 px-2.5 py-1 text-[11px] font-medium text-zinc-600 ring-1 ring-zinc-950/[0.08] transition-[background-color,color,transform] duration-150 hover:bg-zinc-950 hover:text-white active:scale-[0.98] motion-reduce:transition-none motion-reduce:transform-none dark:bg-[#09090B] dark:text-zinc-400 dark:ring-white/[0.1] dark:hover:bg-zinc-100 dark:hover:text-zinc-950 sm:min-h-[30px]"
        >
          {prompt}
        </button>
      ))}
    </div>
  );
}
