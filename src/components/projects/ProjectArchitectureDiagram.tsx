import { useEffect, useState, type KeyboardEvent } from 'react';
import './architectureDiagram.css';
import { ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react';
import { ArchitectureInspector } from './ArchitectureInspector';
import { ArchitectureMobileView } from './ArchitectureMobileView';
import {
  getConnectedState,
  getEdgeDirection,
  getEdgeEndpoints,
} from './archGeometry';
import { getArchitectureSpec } from './architectureSpecs';

const TRACE_INTERVAL_MS = 2200;

export function ProjectArchitectureDiagram({ projectId }: { projectId: string }) {
  const spec = getArchitectureSpec(projectId);
  const traceCount = spec.trace.length;

  const [prefersReducedMotion, setPrefersReducedMotion] = useState(() =>
    typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false
  );
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [hoveredNodeId, setHoveredNodeId] = useState<string | null>(null);
  const [traceIndex, setTraceIndex] = useState<number | null>(() =>
    !prefersReducedMotion && traceCount > 0 ? 0 : null
  );
  const [isTracing, setIsTracing] = useState(
    () => !prefersReducedMotion && traceCount > 0
  );

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return;
    }
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = () => setPrefersReducedMotion(mq.matches);
    onChange();
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    setSelectedNodeId(null);
    setHoveredNodeId(null);
    if (prefersReducedMotion || traceCount === 0) {
      setTraceIndex(null);
      setIsTracing(false);
      return;
    }
    setTraceIndex(0);
    setIsTracing(true);
  }, [projectId, prefersReducedMotion, traceCount]);

  useEffect(() => {
    if (!isTracing || traceCount === 0) return;
    const timer = window.setInterval(() => {
      setTraceIndex((prev) => (prev === null ? 0 : (prev + 1) % traceCount));
    }, TRACE_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [isTracing, traceCount]);

  const activeTraceStep =
    traceIndex !== null && traceIndex < traceCount ? spec.trace[traceIndex] : null;
  const previousTraceNode =
    traceIndex !== null && traceIndex > 0 && traceIndex < traceCount
      ? spec.nodes.find((n) => n.id === spec.trace[traceIndex - 1]?.nodeId) ?? null
      : null;

  const activeNodeId =
    activeTraceStep?.nodeId ?? selectedNodeId ?? hoveredNodeId;
  const inspectedNode = activeNodeId
    ? spec.nodes.find((node) => node.id === activeNodeId) ?? null
    : null;

  const visitedNodeIds =
    traceIndex !== null
      ? new Set(spec.trace.slice(0, traceIndex).map((step) => step.nodeId))
      : new Set<string>();

  const { activeEdgeIds, connectedNodeIds } = getConnectedState(
    spec.edges,
    activeNodeId,
    activeTraceStep?.edgeId
  );

  const handleToggleTrace = () => {
    if (isTracing) {
      setIsTracing(false);
      return;
    }
    setSelectedNodeId(null);
    setHoveredNodeId(null);
    setTraceIndex((prev) => (prev === null ? 0 : prev));
    setIsTracing(true);
  };

  const handleStepTrace = (delta: number) => {
    if (traceCount === 0) return;
    setSelectedNodeId(null);
    setHoveredNodeId(null);
    setIsTracing(false);
    setTraceIndex((prev) => {
      if (prev === null) return delta >= 0 ? 0 : traceCount - 1;
      return (prev + delta + traceCount) % traceCount;
    });
  };

  const handleJumpTrace = (idx: number) => {
    setSelectedNodeId(null);
    setHoveredNodeId(null);
    setIsTracing(false);
    setTraceIndex(idx);
  };

  const handleToggleNode = (nodeId: string) => {
    setIsTracing(false);
    setTraceIndex(null);
    setSelectedNodeId((prev) => (prev === nodeId ? null : nodeId));
  };

  const handleNodeKeyDown = (e: KeyboardEvent<SVGGElement>, nodeId: string) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      handleToggleNode(nodeId);
    }
  };

  return (
    <div className="relative flex h-full w-full flex-col justify-between bg-[#FCFCFB] p-3 text-zinc-950 dark:bg-[#0D0D10] dark:text-zinc-100 sm:p-4">
      <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2 border-b border-zinc-950/[0.08] pb-2 dark:border-white/[0.08]">
        <div className="flex min-w-0 items-center gap-2 font-mono text-[11px]">
          <span className="uppercase tracking-[0.08em] text-zinc-500 dark:text-zinc-400">
            Flow
          </span>
          <span className="truncate font-medium text-zinc-950 dark:text-zinc-100">
            {spec.traceLabel}
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <div className="inline-flex items-center rounded-md bg-white p-0.5 ring-1 ring-zinc-950/[0.08] dark:bg-[#141417] dark:ring-white/[0.1]">
            <button
              type="button"
              onClick={() => handleStepTrace(-1)}
              aria-label="Previous trace step"
              className="inline-flex min-h-[36px] min-w-[36px] touch-manipulation items-center justify-center rounded text-zinc-600 transition-colors hover:bg-zinc-950/[0.05] hover:text-zinc-950 dark:text-zinc-400 dark:hover:bg-white/[0.08] dark:hover:text-zinc-50 sm:min-h-[26px] sm:min-w-[26px]"
            >
              <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => handleStepTrace(1)}
              aria-label="Next trace step"
              className="inline-flex min-h-[36px] min-w-[36px] touch-manipulation items-center justify-center rounded text-zinc-600 transition-colors hover:bg-zinc-950/[0.05] hover:text-zinc-950 dark:text-zinc-400 dark:hover:bg-white/[0.08] dark:hover:text-zinc-50 sm:min-h-[26px] sm:min-w-[26px]"
            >
              <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>

          <button
            type="button"
            onClick={handleToggleTrace}
            className="inline-flex min-h-[36px] touch-manipulation items-center gap-1.5 rounded-md bg-zinc-950 px-2.5 py-1 font-mono text-[11px] font-medium text-white transition-colors hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-950 dark:hover:bg-white sm:min-h-[28px]"
          >
            {isTracing ? (
              <>
                <Pause className="h-3 w-3" aria-hidden="true" />
                <span>Pause</span>
              </>
            ) : (
              <>
                <Play className="h-3 w-3" aria-hidden="true" />
                <span>Trace Flow</span>
              </>
            )}
          </button>
        </div>
      </div>

      <ArchitectureMobileView
        caption={spec.caption}
        nodes={spec.nodes}
        activeNodeId={activeNodeId}
        selectedNodeId={selectedNodeId}
        visitedNodeIds={visitedNodeIds}
        connectedNodeIds={connectedNodeIds}
        activeTraceIndex={traceIndex}
        onToggleNode={handleToggleNode}
      />

      {/* Tablet & desktop interactive SVG blueprint */}
      <div className="hidden min-h-0 flex-1 items-center sm:flex">
        <svg
          viewBox="0 0 640 330"
          role="region"
          aria-label={`Interactive system architecture diagram: ${spec.caption}`}
          className="h-full max-h-[300px] w-full overflow-visible"
        >
          <defs>
            <pattern
              id={`arch-grid-${projectId}`}
              width="24"
              height="24"
              patternUnits="userSpaceOnUse"
            >
              <circle cx="1" cy="1" r="0.8" fill="currentColor" fillOpacity="0.14" />
            </pattern>
          </defs>

          <rect
            x="0"
            y="0"
            width="640"
            height="330"
            rx="6"
            fill={`url(#arch-grid-${projectId})`}
          />

          <path
            d="M10 18 L10 10 L18 10 M622 10 L630 10 L630 18 M10 312 L10 320 L18 320 M622 320 L630 320 L630 312"
            fill="none"
            stroke="currentColor"
            strokeOpacity="0.22"
            strokeWidth="1"
          />

          {spec.edges.map((edge) => {
            const isEdgeActive = activeEdgeIds.has(edge.id);
            const hasFocus = Boolean(activeNodeId);
            const endpoints = getEdgeEndpoints(edge.d);
            const { reverse, targetPoint } = getEdgeDirection(
              edge,
              activeTraceStep?.reverse
            );
            const animKey = `${edge.id}-${traceIndex ?? activeNodeId ?? 'idle'}`;

            return (
              <g key={edge.id}>
                <path
                  d={edge.d}
                  fill="none"
                  stroke="currentColor"
                  strokeOpacity={
                    isEdgeActive ? 0.35 : hasFocus ? 0.14 : edge.dashed ? 0.3 : 0.38
                  }
                  strokeWidth="1.25"
                  strokeDasharray={edge.dashed ? '4 4' : undefined}
                />
                {endpoints && (
                  <>
                    <circle
                      cx={endpoints.start[0]}
                      cy={endpoints.start[1]}
                      r="2.2"
                      fill={isEdgeActive ? 'currentColor' : 'var(--schematic-bg)'}
                      stroke="currentColor"
                      strokeOpacity={isEdgeActive ? 0.95 : hasFocus ? 0.2 : 0.42}
                      strokeWidth="1"
                    />
                    <circle
                      cx={endpoints.end[0]}
                      cy={endpoints.end[1]}
                      r="2.2"
                      fill={isEdgeActive ? 'currentColor' : 'var(--schematic-bg)'}
                      stroke="currentColor"
                      strokeOpacity={isEdgeActive ? 0.95 : hasFocus ? 0.2 : 0.42}
                      strokeWidth="1"
                    />
                  </>
                )}
                {isEdgeActive && (
                  <>
                    <path
                      key={`draw-${animKey}`}
                      d={edge.d}
                      pathLength={100}
                      fill="none"
                      stroke="currentColor"
                      strokeOpacity="0.9"
                      strokeWidth="1.75"
                      className="arch-edge-draw"
                    />
                    <path
                      d={edge.d}
                      fill="none"
                      stroke="currentColor"
                      strokeOpacity="0.55"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                      className="arch-edge-flow"
                    />
                    {targetPoint && !prefersReducedMotion && (
                      <circle
                        cx={targetPoint[0]}
                        cy={targetPoint[1]}
                        r="2.6"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.2"
                        className="arch-port-ripple"
                      />
                    )}
                    {!prefersReducedMotion && (
                      <>
                        <g>
                          <circle r="4.8" fill="currentColor" fillOpacity="0.18" />
                          <rect
                            x="-4.5"
                            y="-1.75"
                            width="9"
                            height="3.5"
                            rx="1.75"
                            fill="currentColor"
                          />
                          <animateMotion
                            key={`p1-${edge.id}-${reverse ? 'r' : 'f'}`}
                            dur="1.15s"
                            repeatCount="indefinite"
                            path={edge.d}
                            rotate="auto"
                            keyPoints={reverse ? '1;0' : '0;1'}
                            keyTimes="0;1"
                            calcMode="spline"
                            keySplines="0.4 0 0.2 1"
                          />
                        </g>
                        <circle r="2.1" fill="currentColor" fillOpacity="0.72">
                          <animateMotion
                            key={`p2-${edge.id}-${reverse ? 'r' : 'f'}`}
                            dur="1.15s"
                            begin="0.42s"
                            repeatCount="indefinite"
                            path={edge.d}
                            keyPoints={reverse ? '1;0' : '0;1'}
                            keyTimes="0;1"
                            calcMode="spline"
                            keySplines="0.4 0 0.2 1"
                          />
                        </circle>
                      </>
                    )}
                  </>
                )}
              </g>
            );
          })}

          {spec.nodes.map((node) => {
            const isActive = activeNodeId === node.id;
            const isVisited = !isActive && visitedNodeIds.has(node.id);
            const isConnected = connectedNodeIds.has(node.id);
            const isDimmed = Boolean(activeNodeId && !isConnected && !isVisited);
            const liftY = isActive && !prefersReducedMotion ? -1.5 : 0;

            return (
              <g
                key={node.id}
                transform={`translate(${node.x}, ${node.y + liftY})`}
                role="button"
                tabIndex={0}
                aria-pressed={selectedNodeId === node.id}
                aria-label={`${node.title} (${node.protocol}): ${node.detail}`}
                onClick={() => handleToggleNode(node.id)}
                onKeyDown={(e) => handleNodeKeyDown(e, node.id)}
                onMouseEnter={() => {
                  if (!isTracing && !selectedNodeId) setHoveredNodeId(node.id);
                }}
                onMouseLeave={() => {
                  setHoveredNodeId((prev) => (prev === node.id ? null : prev));
                }}
                className="arch-node arch-node-lift cursor-pointer"
                style={{ opacity: isDimmed ? 0.38 : isVisited ? 0.8 : 1 }}
              >
                <rect
                  x="-3"
                  y="-3"
                  width={node.w + 6}
                  height={node.h + 6}
                  rx="8"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  className="arch-node-focus"
                />
                <rect
                  width={node.w}
                  height={node.h}
                  rx="6"
                  fill={isActive || node.emphasis ? 'currentColor' : 'var(--schematic-surface)'}
                  fillOpacity={isActive ? 0.08 : node.emphasis ? 0.05 : 0.96}
                  stroke="currentColor"
                  strokeOpacity={isActive ? 0.95 : node.emphasis ? 0.42 : 0.2}
                  strokeWidth={isActive ? '1.75' : node.emphasis ? '1.3' : '1'}
                />
                {isActive && (
                  <>
                    <circle cx={node.w - 11} cy="11" r="2.2" fill="currentColor" />
                    {isTracing && !prefersReducedMotion && (
                      <circle
                        cx={node.w - 11}
                        cy="11"
                        r="2.2"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1"
                        className="arch-port-ripple"
                      />
                    )}
                    {activeTraceStep && (
                      <text
                        x={node.w - 18}
                        y="13.5"
                        textAnchor="end"
                        fill="currentColor"
                        fillOpacity="0.65"
                        fontSize="8.5"
                        fontWeight="600"
                        fontFamily="JetBrains Mono, ui-monospace, monospace"
                      >
                        {String((traceIndex ?? 0) + 1).padStart(2, '0')}
                      </text>
                    )}
                  </>
                )}
                {isVisited && !isActive && (
                  <circle
                    cx={node.w - 11}
                    cy="11"
                    r="1.8"
                    fill="currentColor"
                    fillOpacity="0.45"
                  />
                )}
                <text
                  x="12"
                  y={node.h / 2 - 5}
                  fill="currentColor"
                  fontSize="12.5"
                  fontWeight="600"
                  fontFamily="JetBrains Mono, ui-monospace, monospace"
                >
                  {node.title}
                </text>
                <text
                  x="12"
                  y={node.h / 2 + 14}
                  fill="currentColor"
                  fillOpacity="0.65"
                  fontSize="10.5"
                  fontFamily="Inter, system-ui, sans-serif"
                >
                  {node.sub}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      <ArchitectureInspector
        spec={spec}
        activeTraceStep={activeTraceStep}
        traceIndex={traceIndex}
        isTracing={isTracing}
        previousTraceNode={previousTraceNode}
        inspectedNode={inspectedNode}
        selectedNodeId={selectedNodeId}
        onJumpTrace={handleJumpTrace}
        onClearNode={() => setSelectedNodeId(null)}
      />
    </div>
  );
}
