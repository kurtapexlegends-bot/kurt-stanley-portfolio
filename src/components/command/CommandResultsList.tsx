import type { PointerEvent as ReactPointerEvent, RefObject } from 'react';
import { ArrowUpRight, Check, Copy, CornerDownLeft } from 'lucide-react';
import { safeHref } from '../../utils/url';
import {
  markProjectImageFailed,
  useSharedFailedImages,
} from '../projects/sharedFailedImages';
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
  const failedImages = useSharedFailedImages();

  return (
    <div
      ref={listRef}
      id="command-palette-list"
      role="listbox"
      aria-label="Available commands"
      className="command-palette-scroll min-h-0 flex-1 overflow-y-auto overscroll-contain p-1.5"
    >
      {groupedItems.length === 0 ? (
        <div className="px-3 py-10 text-center text-sm text-zinc-500 dark:text-zinc-400">
          No matching commands for &ldquo;{query.trim()}&rdquo;.
        </div>
      ) : (
        <div>
          {groupedItems.map((group, groupIdx) => (
            <div
              key={group.name}
              role="group"
              aria-label={group.name}
              className={
                groupIdx > 0
                  ? 'mt-1.5 border-t border-zinc-950/[0.06] pt-1.5 dark:border-white/[0.08]'
                  : ''
              }
            >
              <p
                aria-hidden="true"
                className="px-2.5 pt-0.5 pb-1 font-mono text-[10px] uppercase tracking-[0.08em] text-zinc-500 dark:text-zinc-400"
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
                  const thumbSrc = item.projectIndex
                    ? safeHref(item.imageUrl, { httpsOrRootOnly: true })
                    : '';
                  const projectId = item.id.replace(/^project-/, '');
                  const showThumb = Boolean(thumbSrc && !failedImages[projectId]);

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
                      className={`flex min-h-[44px] w-full items-center justify-between gap-3 rounded-md px-2.5 py-1.5 text-left transition-colors duration-100 motion-reduce:transition-none sm:min-h-[34px] sm:py-1 ${
                        isActive
                          ? 'bg-zinc-950 text-white dark:bg-zinc-100 dark:text-zinc-950'
                          : 'text-zinc-700 hover:bg-zinc-950/[0.03] hover:text-zinc-950 dark:text-zinc-300 dark:hover:bg-white/[0.06] dark:hover:text-zinc-50'
                      }`}
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        {item.projectIndex ? (
                          <span
                            className={`flex h-5 w-8 shrink-0 items-center justify-center overflow-hidden rounded-[3px] ring-1 ${
                              isActive
                                ? 'bg-zinc-800 ring-white/20 dark:bg-zinc-200 dark:ring-zinc-950/20'
                                : 'bg-zinc-100 ring-zinc-950/[0.08] dark:bg-zinc-900 dark:ring-white/[0.1]'
                            }`}
                            aria-hidden="true"
                          >
                            {showThumb ? (
                              <img
                                src={thumbSrc}
                                alt=""
                                loading="lazy"
                                decoding="async"
                                onError={() => markProjectImageFailed(projectId)}
                                className="h-full w-full object-cover object-top"
                              />
                            ) : (
                              <span
                                className={`font-mono text-[10px] tabular-nums ${
                                  isActive
                                    ? 'text-zinc-300 dark:text-zinc-700'
                                    : 'text-zinc-500 dark:text-zinc-400'
                                }`}
                              >
                                {item.projectIndex}
                              </span>
                            )}
                          </span>
                        ) : item.isCopyEmail ? (
                          <span
                            className={`relative h-4 w-4 shrink-0 ${
                              isActive
                                ? 'text-zinc-200 dark:text-zinc-700'
                                : 'text-zinc-500 dark:text-zinc-400'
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
                              isActive
                                ? 'text-zinc-200 dark:text-zinc-700'
                                : 'text-zinc-500 dark:text-zinc-400'
                            }`}
                            aria-hidden="true"
                          />
                        )}
                        <span
                          className={`truncate text-sm font-medium ${
                            showCopyError
                              ? isActive
                                ? 'text-red-400 dark:text-red-700'
                                : 'text-red-700 dark:text-red-400'
                              : isActive
                                ? 'text-white dark:text-zinc-950'
                                : 'text-zinc-950 dark:text-zinc-100'
                          }`}
                        >
                          {showCopied
                            ? 'Copied'
                            : showCopyError
                              ? 'Copy failed'
                              : item.label}
                        </span>
                      </div>

                      <div className="flex shrink-0 items-center gap-2">
                        {item.subtitle && (
                          <span
                            className={`hidden max-w-[14rem] truncate font-mono text-[11px] tabular-nums sm:inline ${
                              showCopyError
                                ? isActive
                                  ? 'text-red-400 dark:text-red-700'
                                  : 'text-red-700 dark:text-red-400'
                                : isActive
                                  ? 'text-zinc-300 dark:text-zinc-700'
                                  : 'text-zinc-500 dark:text-zinc-400'
                            }`}
                          >
                            {showCopied
                              ? 'Email copied to clipboard'
                              : showCopyError
                                ? 'Clipboard unavailable'
                                : item.subtitle}
                          </span>
                        )}
                        {item.isExternal ? (
                          <ArrowUpRight
                            className={`h-3.5 w-3.5 ${
                              isActive
                                ? 'text-zinc-300 dark:text-zinc-700'
                                : 'text-zinc-500 dark:text-zinc-400'
                            }`}
                            aria-hidden="true"
                          />
                        ) : (
                          isActive &&
                          !showCopied &&
                          !showCopyError && (
                            <CornerDownLeft
                              className="h-3.5 w-3.5 text-zinc-300 dark:text-zinc-700"
                              aria-hidden="true"
                            />
                          )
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
