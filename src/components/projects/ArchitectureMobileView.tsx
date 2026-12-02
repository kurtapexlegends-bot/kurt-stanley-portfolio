import type { ArchNode } from './architectureSpecs';

const TIER_LABELS: Array<{ key: ArchNode['tier']; label: string }> = [
  { key: 'client', label: 'Interfaces & Inputs' },
  { key: 'core', label: 'Core Engine & API' },
  { key: 'infra', label: 'Storage & Integrations' },
];

export interface ArchitectureMobileViewProps {
  caption: string;
  nodes: ArchNode[];
  activeNodeId: string | null;
  selectedNodeId: string | null;
  visitedNodeIds: Set<string>;
  connectedNodeIds: Set<string>;
  activeTraceIndex: number | null;
  onToggleNode: (nodeId: string) => void;
}

export function ArchitectureMobileView({
  caption,
  nodes,
  activeNodeId,
  selectedNodeId,
  visitedNodeIds,
  connectedNodeIds,
  activeTraceIndex,
  onToggleNode,
}: ArchitectureMobileViewProps) {
  const tiers = TIER_LABELS.map((tier) => ({
    label: tier.label,
    nodes: nodes.filter((n) => n.tier === tier.key),
  })).filter((tier) => tier.nodes.length > 0);

  return (
    <div
      role="region"
      aria-label={`Interactive system architecture diagram: ${caption}`}
      className="flex flex-col gap-2 sm:hidden"
    >
      {tiers.map((tier, tierIdx) => (
        <div key={tier.label} className="flex flex-col gap-1.5">
          {tierIdx > 0 && (
            <div
              aria-hidden="true"
              className="relative mx-auto my-0.5 flex h-5 w-px justify-center bg-zinc-950/15 dark:bg-white/15"
            >
              {activeTraceIndex !== null && (
                <span className="arch-mobile-bead absolute top-0 h-1.5 w-1.5 rounded-full bg-zinc-950 dark:bg-zinc-100" />
              )}
            </div>
          )}
          <p className="font-mono text-[10px] uppercase tracking-[0.08em] text-zinc-500 dark:text-zinc-400">
            {tier.label}
          </p>
          <div className="grid grid-cols-1 gap-1.5 min-[500px]:grid-cols-2">
            {tier.nodes.map((node) => {
              const isActive = activeNodeId === node.id;
              const isVisited = !isActive && visitedNodeIds.has(node.id);
              const isConnected = connectedNodeIds.has(node.id);
              const isDimmed = Boolean(activeNodeId && !isConnected && !isVisited);
              return (
                <button
                  key={node.id}
                  type="button"
                  aria-pressed={selectedNodeId === node.id}
                  onClick={() => onToggleNode(node.id)}
                  className={`min-h-[44px] touch-manipulation rounded-md px-3 py-2 text-left ring-1 transition-[opacity,background-color,box-shadow] duration-150 ${
                    isActive
                      ? 'bg-zinc-950/[0.06] ring-zinc-950 dark:bg-white/[0.1] dark:ring-white'
                      : isConnected
                        ? 'bg-white ring-zinc-950/40 dark:bg-[#141417] dark:ring-white/40'
                        : node.emphasis
                          ? 'bg-zinc-950/[0.03] ring-zinc-950/30 dark:bg-white/[0.05] dark:ring-white/30'
                          : 'bg-white ring-zinc-950/[0.09] dark:bg-[#141417] dark:ring-white/[0.12]'
                  } ${node.emphasis ? 'min-[500px]:col-span-2' : ''} ${
                    isDimmed ? 'opacity-40' : isVisited ? 'opacity-80' : 'opacity-100'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="truncate font-mono text-xs font-medium text-zinc-950 dark:text-zinc-50">
                      {node.title}
                    </p>
                    {isActive && activeTraceIndex !== null ? (
                      <span className="shrink-0 font-mono text-[9px] font-medium tabular-nums text-zinc-950 dark:text-zinc-100">
                        STEP {String(activeTraceIndex + 1).padStart(2, '0')}
                      </span>
                    ) : (
                      (isActive || isVisited) && (
                        <span
                          aria-hidden="true"
                          className={`h-1.5 w-1.5 shrink-0 rounded-full ${
                            isActive
                              ? 'bg-zinc-950 dark:bg-zinc-100'
                              : 'bg-zinc-400 dark:bg-zinc-500'
                          }`}
                        />
                      )
                    )}
                  </div>
                  <p className="mt-0.5 text-[11px] leading-snug text-zinc-600 dark:text-zinc-400">
                    {node.sub}
                  </p>
                </button>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}
