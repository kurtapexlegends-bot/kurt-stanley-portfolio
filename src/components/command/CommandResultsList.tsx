import type { PointerEvent as ReactPointerEvent, RefObject } from 'react';
import { ArrowUpRight, Check, Copy } from 'lucide-react';
import type { CommandGroup, CommandItem, CopyState } from './useCommandItems';

export interface GroupedCommands {
  name: CommandGroup;
  entries: Array<{ item: CommandItem; flatIndex: number }>;
}

export interface CommandResultsListProps {
  listRef: RefObject<HTMLDivElement | null>;
  itemRefs: RefObject<Array<HTMLButtonElement | null>>;
  groupedItems: GroupedCommands[];
  safeActiveIndex: number;
  copyState: CopyState;
  query: string;
  onItemPointerMove: (
    e: ReactPointerEvent<HTMLButtonElement>,
    flatIndex: number
  ) => void;
}

export function CommandResultsList({
  listRef,
  itemRefs,
  groupedItems,
  safeActiveIndex,
  copyState,
  query,
  onItemPointerMove,
}: CommandResultsListProps) {
  return (
    <div
      ref={listRef}
      id="command-palette-list"
      role="listbox"
      aria-label="Available commands"
      className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-1.5"
    >
      {groupedItems.length === 0 ? (
        <div className="px-3 py-8 text-center text-sm text-zinc-500">
          No matching commands for &ldquo;{query.trim()}&rdquo;.
        </div>
      ) : (
        <div className="space-y-1.5">
          {groupedItems.map((group) => (
            <div key={group.name} role="group" aria-label={group.name}>
              <p
                aria-hidden="true"
                className="px-2.5 pt-1 pb-1 font-mono text-[11px] uppercase tracking-wider text-zinc-500"
              >
                {group.name}
              </p>
              <div className="space-y-0.5">
                {group.entries.map(({ item, flatIndex }) => {
                  const isActive = flatIndex === safeActiveIndex;
                  const Icon = item.icon;
                  const showCopied = Boolean(
                    item.isCopyEmail && copyState === 'copied'
                  );
                  const showCopyError = Boolean(
                    item.isCopyEmail && copyState === 'error'
                  );
                  const isExternal =
                    item.id === 'action-open-github' ||
                    item.id === 'action-open-linkedin';

                  return (
                    <button
                      key={item.id}
                      ref={(el) => {
                        itemRefs.current[flatIndex] = el;
                      }}
                      id={`cmd-item-${item.id}`}
                      type="button"
                      role="option"
                      tabIndex={-1}
                      aria-selected={isActive}
                      onMouseDown={(e) => e.preventDefault()}
                      onPointerMove={(e) => onItemPointerMove(e, flatIndex)}
                      onClick={item.run}
                      className={`flex min-h-[44px] w-full items-center justify-between gap-3 rounded-md px-2.5 py-2 text-left transition-colors motion-reduce:transition-none sm:min-h-[38px] sm:py-1.5 ${
                        isActive
                          ? 'bg-zinc-100 text-zinc-950'
                          : 'text-zinc-700 hover:bg-zinc-50 hover:text-zinc-950'
                      }`}
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        {item.isCopyEmail ? (
                          <span
                            className={`relative h-4 w-4 shrink-0 ${
                              isActive ? 'text-zinc-950' : 'text-zinc-500'
                            }`}
                            aria-hidden="true"
                          >
                            <Copy
                              className={`absolute inset-0 h-4 w-4 transition-[transform,opacity] duration-150 motion-reduce:transition-none motion-reduce:transform-none ${
                                showCopied
                                  ? 'scale-75 opacity-0'
                                  : 'scale-100 opacity-100'
                              }`}
                            />
                            <Check
                              className={`absolute inset-0 h-4 w-4 transition-[transform,opacity] duration-150 motion-reduce:transition-none motion-reduce:transform-none ${
                                showCopied
                                  ? 'scale-100 opacity-100'
                                  : 'scale-75 opacity-0'
                              }`}
                            />
                          </span>
                        ) : (
                          <Icon
                            className={`h-4 w-4 shrink-0 ${
                              isActive ? 'text-zinc-950' : 'text-zinc-500'
                            }`}
                            aria-hidden="true"
                          />
                        )}
                        <span
                          className={`truncate text-sm font-medium ${
                            showCopyError ? 'text-red-700' : 'text-zinc-950'
                          }`}
                        >
                          {showCopied
                            ? 'Copied'
                            : showCopyError
                              ? 'Copy failed'
                              : item.label}
                        </span>
                      </div>

                      <div className="flex shrink-0 items-center gap-1.5">
                        {item.subtitle && (
                          <span
                            className={`hidden max-w-[14rem] truncate font-mono text-[11px] tabular-nums sm:inline ${
                              showCopyError
                                ? 'text-red-700'
                                : isActive
                                  ? 'text-zinc-600'
                                  : 'text-zinc-500'
                            }`}
                          >
                            {showCopied
                              ? 'Email copied to clipboard'
                              : showCopyError
                                ? 'Clipboard unavailable'
                                : item.subtitle}
                          </span>
                        )}
                        {isExternal && (
                          <ArrowUpRight
                            className="h-3.5 w-3.5 text-zinc-500"
                            aria-hidden="true"
                          />
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
