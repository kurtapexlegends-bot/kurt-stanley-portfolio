import { useState } from 'react';
import { CheckCircle2, Columns2, Gauge, LayoutGrid, Monitor, PanelsTopLeft, RotateCcw, Send, Sparkles, Terminal } from 'lucide-react';
import { toast } from '../../utils/toast';

export type DevToolProjectId = 'antigravity-context-tracker' | 'matter';
export interface DevToolInteractivePreviewProps {
  projectId: DevToolProjectId;
}

type TrackerView = 'risk' | 'compacted' | 'cli';
type MatterMode = 'app' | 'replay';
type MatterLayout = 'grid' | 'split' | 'tabs';
type AgentId = 'orchestrator' | 'backend' | 'frontend';

const TRACKER_VIEWS: Record<TrackerView, { src: string; alt: string; caption: string }> = {
  risk: {
    src: '/projects/antigravity-context-tracker-dashboard.webp',
    alt: 'Antigravity Context Tracker risk gauge dashboard at 75.8% capacity',
    caption: 'Live transcript monitor · 758,203 tokens indexed before compaction',
  },
  compacted: {
    src: '/projects/antigravity-context-tracker-compacted.webp',
    alt: 'Antigravity Context Tracker dashboard after compaction at 0.8% capacity',
    caption: 'Atomic compaction complete · .bak checkpoint preserved for rollback',
  },
  cli: {
    src: '/projects/antigravity-context-tracker-cli.webp',
    alt: 'ag-context CLI terminal session output',
    caption: 'ag-context CLI · inspect, compact, and restore transcripts from terminal',
  },
};

const INITIAL_AGENTS: Record<
  AgentId,
  { id: AgentId; name: string; shell: string; status: string; lines: string[] }
> = {
  orchestrator: {
    id: 'orchestrator',
    name: 'Orchestrator',
    shell: 'pty-01 · claude-code',
    status: 'COORDINATING',
    lines: [
      '09:41:02 [board] worktree locks acquired: api/, ui/',
      '09:41:05 [ansi-scrub] stripped 14 control sequences',
      '09:41:08 [dispatch] assigned auth schema -> @Backend',
    ],
  },
  backend: {
    id: 'backend',
    name: 'Backend',
    shell: 'pty-02 · codex-cli',
    status: 'READY',
    lines: [
      '09:41:09 [pty] listening on ws://127.0.0.1:4310/pty-02',
      '09:41:11 [test] migration 004_tokens.sql verified (0ms drift)',
      '09:41:14 [lock] waiting for relay payload from @Orchestrator',
    ],
  },
  frontend: {
    id: 'frontend',
    name: 'Frontend',
    shell: 'pty-03 · gemini-cli',
    status: 'SYNCED',
    lines: [
      '09:41:10 [pty] xterm.js v5.5 viewport mounted (120x36)',
      '09:41:13 [vite] typecheck clean · 0 warnings',
      '09:41:15 [watch] subscribed to blackboard task #12',
    ],
  },
};

const RELAY_PAYLOADS = [
  'handoff: expose GET /api/sessions with ETag lock',
  'handoff: stream scrubbed stdout diff to blackboard',
  'handoff: verify pty auto-approval latency < 150ms',
];

const LAYOUT_OPTIONS = [
  { id: 'grid', label: 'Grid', Icon: LayoutGrid },
  { id: 'split', label: 'Split', Icon: Columns2 },
  { id: 'tabs', label: 'Tabs', Icon: PanelsTopLeft },
] as const;

const AGENT_ORDER: AgentId[] = ['orchestrator', 'backend', 'frontend'];

const CONTROL_BTN_BASE =
  'inline-flex min-h-[28px] touch-manipulation items-center gap-1 rounded-md px-2 text-[11px] font-medium transition-colors duration-150 motion-reduce:transition-none';
const CONTROL_BTN_ACTIVE = 'bg-zinc-950 text-white dark:bg-zinc-100 dark:text-zinc-950';
const CONTROL_BTN_IDLE =
  'bg-white text-zinc-600 ring-1 ring-zinc-950/[0.08] hover:text-zinc-950 dark:bg-[#141417] dark:text-zinc-400 dark:ring-white/[0.1] dark:hover:text-zinc-100';

function controlBtnClass(active: boolean) {
  return `${CONTROL_BTN_BASE} ${active ? CONTROL_BTN_ACTIVE : CONTROL_BTN_IDLE}`;
}

function AntigravityContextPreview() {
  const [view, setView] = useState<TrackerView>('risk');
  const [isCompacted, setIsCompacted] = useState(false);

  const tokenText = isCompacted
    ? '8,894 / 1.0M · 0.8% Compacted'
    : '758,203 / 1.0M · 75.8% Risk';
  const fillWidth = isCompacted ? '2%' : '75.8%';
  const activeMeta = TRACKER_VIEWS[view];

  const handleRiskGauge = () => { setIsCompacted(false); setView('risk'); };

  const handleCompact = () => {
    setIsCompacted(true);
    setView('compacted');
    toast.success('Compacted to 0.8%', { id: 'act-demo', description: 'Reclaimed 749,309 tokens with .bak backup saved.' });
  };

  const handleUndo = () => {
    setIsCompacted(false);
    setView('risk');
    toast.info('Restored from .bak', { id: 'act-demo', description: 'Transcript reverted to 758,203 tokens (75.8% Risk).' });
  };

  return (
    <div className="flex flex-col bg-[#FCFCFB] dark:bg-[#0D0D10]">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-950/[0.08] bg-[#FCFCFB] px-3 py-2 dark:border-white/[0.09] dark:bg-[#0D0D10]">
        <div className="flex min-w-0 items-center gap-2.5">
          {isCompacted ? (
            <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-zinc-950 dark:text-zinc-100" aria-hidden="true" />
          ) : (
            <Gauge className="h-3.5 w-3.5 shrink-0 text-zinc-950 dark:text-zinc-100" aria-hidden="true" />
          )}
          <div className="flex min-w-0 flex-col gap-1">
            <span className="truncate font-mono text-[11px] font-medium tabular-nums text-zinc-950 dark:text-zinc-100">
              {tokenText}
            </span>
            <div
              className="h-1 w-36 overflow-hidden rounded-sm bg-zinc-950/[0.08] dark:bg-white/[0.1]"
              aria-hidden="true"
            >
              <div
                style={{ width: fillWidth }}
                className="h-full bg-zinc-950 transition-all duration-300 motion-reduce:transition-none dark:bg-zinc-100"
              />
            </div>
          </div>
        </div>

        <div role="group" aria-label="Context tracker interactive controls" className="flex flex-wrap items-center gap-1">
          <button type="button" aria-pressed={view === 'risk'} onClick={handleRiskGauge} className={controlBtnClass(view === 'risk')}>
            <Gauge className="h-3 w-3" aria-hidden="true" />
            <span>Risk Gauge</span>
          </button>
          <button type="button" aria-pressed={view === 'compacted'} onClick={handleCompact} className={controlBtnClass(view === 'compacted')}>
            <Sparkles className="h-3 w-3" aria-hidden="true" />
            <span>Run Compact</span>
          </button>
          <button type="button" aria-pressed={view === 'cli'} onClick={() => setView('cli')} className={controlBtnClass(view === 'cli')}>
            <Terminal className="h-3 w-3" aria-hidden="true" />
            <span>ag-context CLI</span>
          </button>
          <button type="button" onClick={handleUndo} className={controlBtnClass(false)}>
            <RotateCcw className="h-3 w-3" aria-hidden="true" />
            <span>Undo (.bak)</span>
          </button>
        </div>
      </div>

      <div className="relative aspect-[16/10] w-full overflow-hidden bg-white dark:bg-[#111113]">
        <img
          key={activeMeta.src}
          src={activeMeta.src}
          alt={activeMeta.alt}
          width={1280}
          height={800}
          decoding="async"
          fetchPriority="high"
          className="h-full w-full object-cover object-top"
        />
      </div>

      <div className="flex items-center justify-between gap-2 border-t border-zinc-950/[0.08] bg-[#FCFCFB] px-3 py-1.5 font-mono text-[11px] text-zinc-500 dark:border-white/[0.09] dark:bg-[#0D0D10] dark:text-zinc-400">
        <span className="truncate">{activeMeta.caption}</span>
        <span className="shrink-0 tabular-nums text-zinc-400 dark:text-zinc-500">
          {isCompacted ? 'checkpoint.bak ready' : '1.0M window'}
        </span>
      </div>
    </div>
  );
}

function MatterInteractivePreview() {
  const [mode, setMode] = useState<MatterMode>('app');
  const [layout, setLayout] = useState<MatterLayout>('grid');
  const [activeAgent, setActiveAgent] = useState<AgentId>('orchestrator');
  const [relayCount, setRelayCount] = useState(0);
  const [agentLogs, setAgentLogs] = useState<Record<AgentId, string[]>>({
    orchestrator: INITIAL_AGENTS.orchestrator.lines,
    backend: INITIAL_AGENTS.backend.lines,
    frontend: INITIAL_AGENTS.frontend.lines,
  });

  const handleRelayBackend = () => {
    const nextCount = relayCount + 1;
    const payload = RELAY_PAYLOADS[(nextCount - 1) % RELAY_PAYLOADS.length];
    const stamp = `09:41:${String(16 + nextCount).padStart(2, '0')}`;

    setRelayCount(nextCount);
    setActiveAgent('backend');
    setAgentLogs((prev) => ({
      ...prev,
      orchestrator: [...prev.orchestrator.slice(-3), `${stamp} [relay->@Backend] #${nextCount} ${payload}`],
      backend: [...prev.backend.slice(-3), `${stamp} [rx<-@Orchestrator] #${nextCount} ${payload}`],
    }));

    toast.info('Relayed to @Backend', {
      id: 'matter-relay',
      description: `ANSI-scrubbed handoff #${nextCount}: ${payload}`,
    });
  };

  const visibleAgents: AgentId[] =
    layout === 'tabs'
      ? [activeAgent]
      : layout === 'split'
        ? activeAgent === 'backend'
          ? ['orchestrator', 'backend']
          : [activeAgent, 'backend']
        : AGENT_ORDER;

  return (
    <div className="flex flex-col bg-[#FCFCFB] dark:bg-[#0D0D10]">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-950/[0.08] bg-[#FCFCFB] px-3 py-2 dark:border-white/[0.09] dark:bg-[#0D0D10]">
        <div role="group" aria-label="Matter preview mode" className="inline-flex items-center gap-1">
          <button type="button" aria-pressed={mode === 'app'} onClick={() => setMode('app')} className={controlBtnClass(mode === 'app')}>
            <Monitor className="h-3 w-3" aria-hidden="true" />
            <span>Real App View</span>
          </button>
          <button type="button" aria-pressed={mode === 'replay'} onClick={() => setMode('replay')} className={controlBtnClass(mode === 'replay')}>
            <Terminal className="h-3 w-3" aria-hidden="true" />
            <span>Interactive Swarm Replay</span>
          </button>
        </div>

        {mode === 'replay' && (
          <div className="flex flex-wrap items-center gap-1.5">
            <div
              role="group"
              aria-label="Terminal layout"
              className="inline-flex items-center rounded-md bg-white p-0.5 ring-1 ring-zinc-950/[0.08] dark:bg-[#141417] dark:ring-white/[0.1]"
            >
              {LAYOUT_OPTIONS.map(({ id, label, Icon }) => (
                <button
                  key={id}
                  type="button"
                  aria-pressed={layout === id}
                  onClick={() => setLayout(id)}
                  className={`inline-flex min-h-[24px] touch-manipulation items-center gap-1 rounded px-2 text-[11px] font-medium transition-colors duration-150 motion-reduce:transition-none ${
                    layout === id
                      ? 'bg-zinc-950 text-white dark:bg-zinc-100 dark:text-zinc-950'
                      : 'text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-zinc-100'
                  }`}
                >
                  <Icon className="h-3 w-3" aria-hidden="true" />
                  <span>{label}</span>
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={handleRelayBackend}
              className="inline-flex min-h-[28px] touch-manipulation items-center gap-1 rounded-md bg-zinc-950 px-2.5 font-mono text-[11px] font-medium text-white transition-colors duration-150 hover:bg-zinc-800 motion-reduce:transition-none dark:bg-zinc-100 dark:text-zinc-950 dark:hover:bg-zinc-200"
            >
              <Send className="h-3 w-3" aria-hidden="true" />
              <span>Relay @Backend</span>
            </button>
          </div>
        )}
      </div>

      {mode === 'app' ? (
        <>
          <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#111113]">
            <img
              src="/projects/matter.webp"
              alt="Matter multi-terminal AI agent desktop workspace"
              width={1280}
              height={800}
              decoding="async"
              fetchPriority="high"
              className="h-full w-full object-cover object-top"
            />
          </div>
          <div className="flex items-center justify-between gap-2 border-t border-zinc-950/[0.08] bg-[#FCFCFB] px-3 py-1.5 font-mono text-[11px] text-zinc-500 dark:border-white/[0.09] dark:bg-[#0D0D10] dark:text-zinc-400">
            <span className="truncate">Electron v34 · node-pty + xterm.js v5.5 multi-agent desktop canvas</span>
            <span className="shrink-0 tabular-nums text-zinc-400 dark:text-zinc-500">3 PTYs</span>
          </div>
        </>
      ) : (
        <div className="flex min-h-[360px] flex-col bg-[#09090B] text-zinc-100">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.08] bg-[#111113] px-3 py-1.5">
            <div role="tablist" aria-label="Agent panes" className="flex flex-wrap items-center gap-1">
              {AGENT_ORDER.map((id) => {
                const pane = INITIAL_AGENTS[id];
                const isSelected = activeAgent === id;
                return (
                  <button
                    key={id}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    onClick={() => setActiveAgent(id)}
                    className={`inline-flex min-h-[26px] touch-manipulation items-center rounded-md px-2 font-mono text-[11px] transition-colors duration-150 motion-reduce:transition-none ${
                      isSelected
                        ? 'bg-zinc-100 font-medium text-zinc-950'
                        : 'bg-white/[0.04] text-zinc-400 ring-1 ring-white/[0.08] hover:text-zinc-100'
                    }`}
                  >
                    {pane.name}
                  </button>
                );
              })}
            </div>
            <span className="font-mono text-[10px] tabular-nums text-zinc-400">
              relays: {relayCount} · ansi-scrubbed
            </span>
          </div>

          <div
            className={`grid flex-1 gap-2 p-2.5 ${
              layout === 'grid'
                ? 'grid-cols-1 sm:grid-cols-3'
                : layout === 'split'
                  ? 'grid-cols-1 sm:grid-cols-2'
                  : 'grid-cols-1'
            }`}
          >
            {visibleAgents.map((id) => {
              const pane = INITIAL_AGENTS[id];
              const isFocused = activeAgent === id;
              const lines = agentLogs[id];
              return (
                <div
                  key={id}
                  role="button"
                  tabIndex={0}
                  onClick={() => setActiveAgent(id)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setActiveAgent(id);
                    }
                  }}
                  aria-label={`Focus ${pane.name} terminal pane`}
                  className={`flex flex-col overflow-hidden rounded-md bg-[#111113] text-left transition-colors duration-150 motion-reduce:transition-none ${
                    isFocused ? 'ring-1 ring-zinc-100/45' : 'ring-1 ring-white/[0.08] hover:ring-white/[0.18]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 border-b border-white/[0.08] bg-[#0D0D10] px-2.5 py-1.5 font-mono text-[10px]">
                    <span className="truncate font-medium text-zinc-100">{pane.name}</span>
                    <span className="shrink-0 text-zinc-400">{pane.status}</span>
                  </div>
                  <div className="border-b border-white/[0.05] px-2.5 py-1 font-mono text-[10px] text-zinc-500">
                    {pane.shell}
                  </div>
                  <div className="flex flex-1 flex-col gap-1.5 p-2.5 font-mono text-[11px] leading-relaxed tabular-nums text-zinc-300">
                    {lines.map((line, index) => (
                      <p
                        key={`${id}-${index}-${line}`}
                        className={
                          index === lines.length - 1 && (line.includes('[relay->') || line.includes('[rx<-'))
                            ? 'rounded bg-white/[0.06] px-1.5 py-0.5 text-zinc-100'
                            : 'break-words'
                        }
                      >
                        {line}
                      </p>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

/** Interactive preview module for developer-tool projects (Antigravity Context Tracker & Matter). */
export function DevToolInteractivePreview({ projectId }: DevToolInteractivePreviewProps) {
  if (projectId === 'antigravity-context-tracker') {
    return <AntigravityContextPreview />;
  }
  return <MatterInteractivePreview />;
}
