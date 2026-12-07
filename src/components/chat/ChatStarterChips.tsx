const STARTER_CHIPS = [
  'Featured builds',
  'Why hire Kurt?',
  'Tech stack',
  'Availability & roles',
  'Resume & contact',
] as const;

export interface ChatStarterChipsProps {
  onSelect: (chip: string) => void;
}

export function ChatStarterChips({ onSelect }: ChatStarterChipsProps) {
  return (
    <div className="pt-1">
      <p className="mb-2 font-mono text-[11px] uppercase tracking-[0.08em] text-zinc-500 dark:text-zinc-400">
        Suggested questions
      </p>
      <div className="flex flex-wrap gap-1.5">
        {STARTER_CHIPS.map((chip) => (
          <button
            key={chip}
            type="button"
            onClick={() => onSelect(chip)}
            className="inline-flex min-h-[44px] items-center rounded-md bg-white px-3 py-1.5 text-xs font-medium text-zinc-700 ring-1 ring-zinc-950/[0.1] transition-[background-color,color,transform] duration-150 hover:bg-zinc-950 hover:text-white active:scale-[0.98] motion-reduce:transition-none motion-reduce:transform-none dark:bg-[#141417] dark:text-zinc-300 dark:ring-white/[0.12] dark:hover:bg-zinc-100 dark:hover:text-zinc-950 sm:min-h-[36px]"
          >
            {chip}
          </button>
        ))}
      </div>
    </div>
  );
}
