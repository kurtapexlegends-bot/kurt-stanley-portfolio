import { X } from 'lucide-react';
import type { ArchNode, ArchSpec, ArchTraceStep } from './architectureSpecs';

export interface ArchitectureInspectorProps {
  spec: ArchSpec;
  activeTraceStep: ArchTraceStep | null;
  traceIndex: number | null;
  isTracing: boolean;
  previousTraceNode: ArchNode | null;
  inspectedNode: ArchNode | null;
  selectedNodeId: string | null;
  onJumpTrace: (idx: number) => void;
  onClearNode: () => void;
}

export function ArchitectureInspector({
  spec,
  activeTraceStep,
  traceIndex,
  isTracing,
  previousTraceNode,
  inspectedNode,
  selectedNodeId,
  onJumpTrace,
  onClearNode,
}: ArchitectureInspectorProps) {
  const traceCount = spec.trace.length;

  return (
    <div
      aria-live={isTracing ? 'off' : 'polite'}
      className="relative mt-2.5 border-t border-zinc-950/[0.08] pt-2.5 dark:border-white/[0.08]"
    >
      {activeTraceStep && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-0 right-0 left-0 h-[1.5px] overflow-hidden"
        >
          <div
            key={`bar-${traceIndex}`}
            data-paused={isTracing ? 'false' : 'true'}
            className="arch-step-bar h-full w-full bg-zinc-950 dark:bg-zinc-100"
          />
        </div>
      )}

      {activeTraceStep && inspectedNode ? (
        <div
          key={`trace-${traceIndex}`}
          className="arch-readout-enter flex flex-col gap-1.5"
        >
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex min-w-0 flex-wrap items-center gap-1.5 font-mono text-[11px]">
              <span className="tabular-nums font-medium text-zinc-950 dark:text-zinc-50">
                STEP {String((traceIndex ?? 0) + 1).padStart(2, '0')} /{' '}
                {String(traceCount).padStart(2, '0')}
              </span>
              <span className="rounded bg-zinc-950 px-1.5 py-0.5 text-[10px] font-medium text-white dark:bg-zinc-100 dark:text-zinc-950">
                {activeTraceStep.verb}
              </span>
              <span className="hidden truncate text-zinc-600 dark:text-zinc-300 sm:inline">
                {previousTraceNode
                  ? `${previousTraceNode.title} -> ${inspectedNode.title}`
                  : inspectedNode.title}
              </span>
            </div>
            <div className="grid w-full grid-cols-5 gap-0.5 rounded-md bg-white p-0.5 ring-1 ring-zinc-950/[0.08] dark:bg-[#141417] dark:ring-white/[0.1] sm:inline-flex sm:w-auto sm:items-center sm:bg-transparent sm:p-0 sm:ring-0 dark:sm:bg-transparent dark:sm:ring-0">
              {spec.trace.map((step, idx) => (
                <button
                  key={`${step.nodeId}-${idx}`}
                  type="button"
                  onClick={() => onJumpTrace(idx)}
                  aria-label={`Jump to trace step ${idx + 1}: ${step.verb}`}
                  aria-current={idx === traceIndex ? 'step' : undefined}
                  className={`h-8 touch-manipulation rounded px-1 font-mono text-[10px] tabular-nums transition-colors sm:h-6 sm:min-w-[24px] ${
                    idx === traceIndex
                      ? 'bg-zinc-950 text-white dark:bg-zinc-100 dark:text-zinc-950'
                      : 'text-zinc-500 hover:bg-zinc-950/[0.06] hover:text-zinc-950 dark:text-zinc-400 dark:hover:bg-white/[0.08] dark:hover:text-zinc-50'
                  }`}
                >
                  {String(idx + 1).padStart(2, '0')}
                </button>
              ))}
            </div>
          </div>
          <p className="font-mono text-[11px] text-zinc-500 dark:text-zinc-400 sm:hidden">
            {previousTraceNode
              ? `${previousTraceNode.title} -> ${inspectedNode.title}`
              : inspectedNode.title}
          </p>
          <p className="text-xs leading-relaxed text-zinc-600 dark:text-zinc-300">
            {activeTraceStep.payload}
          </p>
        </div>
      ) : inspectedNode ? (
        <div
          key={`node-${inspectedNode.id}`}
          className="arch-readout-enter flex flex-col gap-1"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex min-w-0 flex-wrap items-center gap-1.5 font-mono text-[11px]">
              <span className="rounded bg-zinc-950/[0.06] px-1.5 py-0.5 text-[10px] font-medium text-zinc-900 ring-1 ring-zinc-950/[0.1] dark:bg-white/[0.08] dark:text-zinc-100 dark:ring-white/[0.12]">
                {inspectedNode.protocol}
              </span>
              <span className="font-medium text-zinc-950 dark:text-zinc-50">
                {inspectedNode.title}
              </span>
              {inspectedNode.metric && (
                <span className="tabular-nums text-zinc-500 dark:text-zinc-400">
                  · {inspectedNode.metric}
                </span>
              )}
            </div>
            {selectedNodeId && (
              <button
                type="button"
                onClick={onClearNode}
                className="inline-flex min-h-[44px] touch-manipulation items-center gap-1 rounded-md bg-white px-2.5 py-1 font-mono text-[11px] text-zinc-500 ring-1 ring-zinc-950/[0.08] transition-colors hover:bg-zinc-950/[0.05] hover:text-zinc-950 dark:bg-[#141417] dark:text-zinc-400 dark:ring-white/[0.1] dark:hover:bg-white/[0.08] dark:hover:text-zinc-50 sm:min-h-[24px] sm:bg-transparent sm:px-1.5 sm:py-0.5 sm:text-[10px] sm:ring-0 dark:sm:bg-transparent"
              >
                <X className="h-3 w-3" aria-hidden="true" />
                Clear
              </button>
            )}
          </div>
          <p className="text-xs leading-relaxed text-zinc-600 dark:text-zinc-300">
            {inspectedNode.detail}
          </p>
        </div>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] text-zinc-500 dark:text-zinc-400">
          <span className="truncate">{spec.caption}</span>
          <span className="shrink-0 text-[10px] text-zinc-400 dark:text-zinc-500">
            Select any node to inspect or press Trace Flow
          </span>
        </div>
      )}
    </div>
  );
}
