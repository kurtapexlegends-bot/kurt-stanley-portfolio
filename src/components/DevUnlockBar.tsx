import { Lock, Pencil } from 'lucide-react';

export interface DevUnlockBarProps {
  onEdit: () => void;
  onLock: () => void;
}

export function DevUnlockBar({ onEdit, onLock }: DevUnlockBarProps) {
  return (
    <div className="fixed right-3 bottom-3 z-40 flex items-center gap-2 rounded-md border border-zinc-950 bg-[#09090B] px-3 py-2 text-xs text-white dark:border-white/15 sm:right-4 sm:bottom-4">
      <span className="hidden font-mono text-[11px] text-zinc-300 sm:inline">
        Editor unlocked
      </span>
      <button
        type="button"
        onClick={onEdit}
        className="inline-flex min-h-[44px] items-center gap-1 rounded-md bg-white px-2.5 py-1 font-medium text-[#09090B] transition-colors hover:bg-zinc-200 sm:min-h-[36px]"
      >
        <Pencil className="h-3 w-3" aria-hidden="true" />
        <span>Edit Page</span>
      </button>
      <button
        type="button"
        onClick={onLock}
        aria-label="Lock editor"
        className="inline-flex min-h-[44px] items-center gap-1 rounded-md border border-zinc-700 px-2.5 py-1 text-zinc-300 transition-colors hover:border-white hover:text-white sm:min-h-[36px]"
      >
        <Lock className="h-3 w-3" aria-hidden="true" />
        <span>Lock</span>
      </button>
    </div>
  );
}
