interface ArchNode {
  x: number;
  y: number;
  w: number;
  h: number;
  title: string;
  sub: string;
  emphasis?: boolean;
}

interface ArchEdge {
  d: string;
  dashed?: boolean;
}

interface ArchSpec {
  caption: string;
  nodes: ArchNode[];
  edges: ArchEdge[];
}

const ARCH_SPECS: Record<string, ArchSpec> = {
  'likhang-kamay': {
    caption: 'Client + Three.js 3D -> Laravel 12 RBAC -> PostgreSQL & Webhooks',
    nodes: [
      { x: 24, y: 42, w: 164, h: 72, title: 'React + Inertia UI', sub: 'Buyer · Artisan · Admin' },
      { x: 24, y: 146, w: 164, h: 72, title: 'Three.js / R3F 3D', sub: '.glb / .gltf Glaze Viewer' },
      { x: 238, y: 88, w: 170, h: 88, title: 'Laravel 12 Core', sub: '4-Role RBAC · ERP · Guards', emphasis: true },
      { x: 454, y: 24, w: 162, h: 58, title: 'Neon PostgreSQL', sub: 'Ledger & ACID Inventory' },
      { x: 454, y: 102, w: 162, h: 58, title: 'Supabase Realtime', sub: 'Buyer-Artisan Chat' },
      { x: 454, y: 180, w: 162, h: 58, title: 'PayMongo HMAC', sub: 'Verified Webhooks' },
      { x: 454, y: 258, w: 162, h: 58, title: 'Lalamove API', sub: 'Courier Booking & Tracking' },
    ],
    edges: [
      { d: 'M188 78 L214 78 L214 120 L238 120' },
      { d: 'M188 182 L214 182 L214 148 L238 148' },
      { d: 'M408 110 L432 110 L432 53 L454 53' },
      { d: 'M408 126 L454 126', dashed: true },
      { d: 'M408 142 L432 142 L432 209 L454 209' },
      { d: 'M408 158 L424 158 L424 287 L454 287', dashed: true },
    ],
  },
  'pastil-ni-liling': {
    caption: 'Next.js 15 Portals -> Laravel Sanctum API -> hub_id Tenant Store',
    nodes: [
      { x: 24, y: 36, w: 164, h: 66, title: 'Cashier POS UI', sub: '44px Touch Ergonomics' },
      { x: 24, y: 128, w: 164, h: 66, title: 'Franchise Portal', sub: 'Branch Orders & Stock' },
      { x: 24, y: 220, w: 164, h: 66, title: 'Central Admin', sub: 'Payroll & Margins' },
      { x: 238, y: 108, w: 170, h: 96, title: 'Laravel REST API', sub: 'Sanctum + Spatie RBAC', emphasis: true },
      { x: 454, y: 66, w: 162, h: 74, title: 'PostgreSQL Tenant', sub: 'Strict hub_id Isolation' },
      { x: 454, y: 172, w: 162, h: 74, title: 'Analytics Cache', sub: 'InvalidatesCache Trait' },
    ],
    edges: [
      { d: 'M188 69 L214 69 L214 134 L238 134' },
      { d: 'M188 161 L238 161' },
      { d: 'M188 253 L214 253 L214 184 L238 184' },
      { d: 'M408 138 L432 138 L432 103 L454 103' },
      { d: 'M408 174 L432 174 L432 209 L454 209', dashed: true },
    ],
  },
  'linggit-event-suite': {
    caption: 'Mobile Invite + /kingkong Admin -> Zod Validation -> Vercel Blob',
    nodes: [
      { x: 24, y: 64, w: 164, h: 74, title: 'Digital Invitation', sub: 'Framer Motion + Maps + ICS' },
      { x: 24, y: 176, w: 164, h: 74, title: '/kingkong Admin', sub: 'Live Search & Count' },
      { x: 238, y: 112, w: 170, h: 86, title: 'Next.js 15 Actions', sub: 'Strict Zod Schemas', emphasis: true },
      { x: 454, y: 64, w: 162, h: 74, title: 'Vercel Blob Store', sub: 'Persistent RSVPs & Media' },
      { x: 454, y: 176, w: 162, h: 74, title: 'CSV Guest Export', sub: '1-Click Filtered Export' },
    ],
    edges: [
      { d: 'M188 101 L214 101 L214 140 L238 140' },
      { d: 'M188 213 L214 213 L214 170 L238 170' },
      { d: 'M408 138 L432 138 L432 101 L454 101' },
      { d: 'M408 172 L432 172 L432 213 L454 213', dashed: true },
    ],
  },
  matter: {
    caption: 'Electron Split Canvas <-> Local WS/Express Bus <-> Multi-PTY CLIs',
    nodes: [
      { x: 24, y: 64, w: 164, h: 74, title: 'xterm.js Split Grid', sub: '1x / 2x / Multi-Tab Panes' },
      { x: 24, y: 176, w: 164, h: 74, title: 'Swarm Chat Canvas', sub: 'ANSI-Scrubbed Markdown' },
      { x: 238, y: 108, w: 170, h: 94, title: 'Express + WS Bus', sub: 'node-pty Multiplexer', emphasis: true },
      { x: 454, y: 42, w: 162, h: 66, title: 'CLI Agent A (PTY)', sub: 'Bidirectional stdin/out' },
      { x: 454, y: 132, w: 162, h: 66, title: 'CLI Agent B (PTY)', sub: '@AgentName Relay' },
      { x: 454, y: 222, w: 162, h: 66, title: 'Workspace Files', sub: 'Shared Repo Context' },
    ],
    edges: [
      { d: 'M188 101 L214 101 L214 138 L238 138' },
      { d: 'M188 213 L214 213 L214 172 L238 172' },
      { d: 'M408 132 L432 132 L432 75 L454 75' },
      { d: 'M408 156 L454 156', dashed: true },
      { d: 'M408 182 L432 182 L432 255 L454 255', dashed: true },
    ],
  },
  'antigravity-context-tracker': {
    caption: 'Session JSONL Stream -> Risk & .bak Compactor -> VSIX + Node CLI',
    nodes: [
      { x: 24, y: 68, w: 164, h: 72, title: 'Transcript Watcher', sub: 'Live JSONL Tailer' },
      { x: 24, y: 176, w: 164, h: 72, title: 'Capacity Risk Engine', sub: 'Token & Tool Metrics' },
      { x: 238, y: 108, w: 170, h: 92, title: 'Atomic Compactor', sub: '80-95% Reclaim + .bak', emphasis: true },
      { x: 454, y: 68, w: 162, h: 72, title: 'VS Code Webview', sub: 'Gauge & 1-Click Restore' },
      { x: 454, y: 176, w: 162, h: 72, title: 'ag-context CLI', sub: 'Standalone Node Package' },
    ],
    edges: [
      { d: 'M188 104 L214 104 L214 138 L238 138' },
      { d: 'M188 212 L214 212 L214 172 L238 172' },
      { d: 'M408 138 L432 138 L432 104 L454 104' },
      { d: 'M408 172 L432 172 L432 212 L454 212', dashed: true },
    ],
  },
};

const FALLBACK_SPEC: ArchSpec = {
  caption: 'Client Interface -> Typed API & Auth Layer -> Relational Database',
  nodes: [
    { x: 28, y: 118, w: 164, h: 84, title: 'Web Client', sub: 'TypeScript + React' },
    { x: 238, y: 118, w: 164, h: 84, title: 'API & Auth', sub: 'Validation & RBAC', emphasis: true },
    { x: 448, y: 118, w: 164, h: 84, title: 'Database', sub: 'ACID Relational Store' },
  ],
  edges: [
    { d: 'M192 160 L238 160' },
    { d: 'M402 160 L448 160' },
  ],
};

export function ProjectArchitectureDiagram({ projectId }: { projectId: string }) {
  const spec = ARCH_SPECS[projectId] ?? FALLBACK_SPEC;

  const tiers = [
    {
      label: 'Interfaces & Inputs',
      nodes: spec.nodes.filter((n) => n.x < 180),
    },
    {
      label: 'Core Engine & API',
      nodes: spec.nodes.filter((n) => n.x >= 180 && n.x < 400),
    },
    {
      label: 'Storage & Integrations',
      nodes: spec.nodes.filter((n) => n.x >= 400),
    },
  ].filter((tier) => tier.nodes.length > 0);

  return (
    <div className="relative h-full w-full bg-[#FCFCFB] p-3 text-zinc-950 dark:bg-[#0D0D10] dark:text-zinc-100 sm:p-4">
      {/* Mobile stacked vertical architecture flow (legible >= 11px text on phones) */}
      <div
        role="region"
        aria-label={`System architecture diagram: ${spec.caption}`}
        className="flex flex-col gap-2.5 sm:hidden"
      >
        {tiers.map((tier, tierIdx) => (
          <div key={tier.label} className="flex flex-col gap-1.5">
            {tierIdx > 0 && (
              <div
                aria-hidden="true"
                className="flex items-center justify-center py-0.5 font-mono text-[11px] leading-none text-zinc-400 dark:text-zinc-500"
              >
                ↓
              </div>
            )}
            <p className="font-mono text-[10px] uppercase tracking-[0.08em] text-zinc-500 dark:text-zinc-400">
              {tier.label}
            </p>
            <div className="grid grid-cols-1 gap-1.5 min-[420px]:grid-cols-2">
              {tier.nodes.map((node) => (
                <div
                  key={node.title}
                  className={`rounded-md px-3 py-2 ring-1 ${
                    node.emphasis
                      ? 'bg-zinc-950/[0.04] ring-zinc-950/30 dark:bg-white/[0.06] dark:ring-white/35 min-[420px]:col-span-2'
                      : 'bg-white ring-zinc-950/[0.09] dark:bg-[#141417] dark:ring-white/[0.12]'
                  }`}
                >
                  <p className="font-mono text-xs font-medium text-zinc-950 dark:text-zinc-50">
                    {node.title}
                  </p>
                  <p className="mt-0.5 text-[11px] leading-snug text-zinc-600 dark:text-zinc-400">
                    {node.sub}
                  </p>
                </div>
              ))}
            </div>
          </div>
        ))}

        <div className="mt-1 border-t border-zinc-950/[0.08] pt-2 font-mono text-[11px] leading-snug text-zinc-500 dark:border-white/[0.08] dark:text-zinc-400">
          {spec.caption}
        </div>
      </div>

      {/* Tablet & desktop horizontal SVG architecture diagram */}
      <div className="hidden h-full w-full flex-col justify-between sm:flex">
        <svg
          viewBox="0 0 640 330"
          role="img"
          aria-label={`System architecture diagram: ${spec.caption}`}
          className="h-full w-full overflow-visible"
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

          {spec.edges.map((edge, idx) => (
            <path
              key={idx}
              d={edge.d}
              fill="none"
              stroke="currentColor"
              strokeOpacity={edge.dashed ? 0.35 : 0.42}
              strokeWidth="1.25"
              strokeDasharray={edge.dashed ? '4 4' : undefined}
            />
          ))}

          {spec.nodes.map((node) => (
            <g key={node.title} transform={`translate(${node.x}, ${node.y})`}>
              <rect
                width={node.w}
                height={node.h}
                rx="6"
                fill={node.emphasis ? 'currentColor' : '#FFFFFF'}
                fillOpacity={node.emphasis ? 0.06 : 0.92}
                stroke="currentColor"
                strokeOpacity={node.emphasis ? 0.45 : 0.18}
                strokeWidth={node.emphasis ? '1.35' : '1'}
                className="dark:[&:not([data-emphasis='true'])]:fill-[#141417]"
                data-emphasis={node.emphasis ? 'true' : 'false'}
              />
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
                fillOpacity="0.62"
                fontSize="10.5"
                fontFamily="Inter, system-ui, sans-serif"
              >
                {node.sub}
              </text>
            </g>
          ))}
        </svg>

        <div className="flex items-center justify-between border-t border-zinc-950/[0.08] pt-2 font-mono text-[10px] text-zinc-500 dark:border-white/[0.08] dark:text-zinc-400">
          <span className="truncate">{spec.caption}</span>
          <span className="hidden shrink-0 sm:inline">System Flow</span>
        </div>
      </div>
    </div>
  );
}
