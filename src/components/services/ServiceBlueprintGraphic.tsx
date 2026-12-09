interface ServiceBlueprintGraphicProps {
  index: number;
  timeline: string;
  isRevealed: boolean;
  activeDeliverables: boolean[];
  hoveredDeliverable: number | null;
  onToggleDeliverable?: (dIdx: number) => void;
  onHoverDeliverable?: (dIdx: number | null) => void;
}

function getLayerTone(
  layerIdx: number,
  activeDeliverables: boolean[],
  hoveredDeliverable: number | null
) {
  const isEnabled = activeDeliverables[layerIdx] ?? true;
  const isHovered = hoveredDeliverable === layerIdx;
  const isDimmedByHover = hoveredDeliverable !== null && !isHovered;

  if (!isEnabled) {
    return { opacity: 0.28, active: false, highlighted: false };
  }
  if (isHovered) {
    return { opacity: 1, active: true, highlighted: true };
  }
  if (isDimmedByHover) {
    return { opacity: 0.5, active: true, highlighted: false };
  }
  return { opacity: 1, active: true, highlighted: false };
}

/** Three visually distinct, user-friendly monochrome blueprints synced 1:1 with steps 01 -> 02 -> 03. */
export function ServiceBlueprintGraphic({
  index,
  timeline,
  isRevealed,
  activeDeliverables,
  hoveredDeliverable,
  onToggleDeliverable,
  onHoverDeliverable,
}: ServiceBlueprintGraphicProps) {
  const mode = index % 3;

  const step0 = getLayerTone(0, activeDeliverables, hoveredDeliverable);
  const step1 = getLayerTone(1, activeDeliverables, hoveredDeliverable);
  const step2 = getLayerTone(2, activeDeliverables, hoveredDeliverable);

  const layerProps = (dIdx: number) => ({
    onClick: () => onToggleDeliverable?.(dIdx),
    onMouseEnter: () => onHoverDeliverable?.(dIdx),
    onMouseLeave: () => onHoverDeliverable?.(null),
  });

  const svgClass =
    'h-auto w-full max-w-[320px] overflow-visible sm:max-w-[360px] lg:max-w-[380px] xl:max-w-[420px] 2xl:max-w-[460px]';

  return (
    <div
      data-revealed={isRevealed ? 'true' : 'false'}
      className="bp-stage service-blueprint-stage flex h-full min-h-[220px] flex-col justify-between bg-[#FCFCFB] p-5 dark:bg-[#0B0B0E] sm:min-h-[268px] sm:p-6 xl:p-8 2xl:p-10"
    >
      <div
        key={mode}
        className="service-blueprint-enter flex flex-1 items-center justify-center py-1"
      >
        {/* BLUEPRINT 1: Full-Stack — Vertical 3-Tier System Pipeline */}
        {mode === 0 && (
          <svg
            viewBox="0 0 296 180"
            className={svgClass}
            role="img"
            aria-label="Full-stack vertical architecture pipeline: Schema & APIs, Web Interface, Tests & Live Deploy"
          >
            {/* 01 Database & API */}
            <g className="bp-construct-1">
              <g className="bp-node cursor-pointer" opacity={step0.opacity} {...layerProps(0)}>
                <rect
                  x="16"
                  y="10"
                  width="264"
                  height="40"
                  rx="6"
                  fill="var(--schematic-surface)"
                  stroke={step0.highlighted ? 'var(--schematic-ink)' : 'var(--schematic-hairline)'}
                  strokeWidth={step0.highlighted ? '1.5' : '1'}
                  strokeDasharray={step0.active ? undefined : '4 3'}
                />
                {/* Crisp database cylinder icon */}
                <ellipse cx="34" cy="24" rx="6.5" ry="2.6" fill="none" stroke="var(--schematic-ink)" strokeWidth="1.2" />
                <path d="M27.5 24v10c0 1.4 2.9 2.6 6.5 2.6s6.5-1.2 6.5-2.6V24" fill="none" stroke="var(--schematic-ink)" strokeWidth="1.2" />
                <path d="M27.5 29c0 1.4 2.9 2.6 6.5 2.6s6.5-1.2 6.5-2.6" fill="none" stroke="var(--schematic-hairline)" strokeWidth="1.1" />
                <text x="50" y="28" fill="var(--schematic-subtle)" fontSize="8.5" fontFamily="var(--font-mono)">
                  01 · BACKEND
                </text>
                <text x="50" y="40" fill="var(--schematic-ink)" fontSize="10.5" fontFamily="var(--font-sans)" fontWeight="500">
                  Schema &amp; APIs
                </text>
                <text x="268" y="34" textAnchor="end" fill="var(--schematic-subtle)" fontSize="8.5" fontFamily="var(--font-mono)">
                  Laravel · SQL
                </text>
              </g>
            </g>

            <line x1="148" y1="50" x2="148" y2="70" stroke="var(--schematic-hairline)" strokeWidth="1.2" />
            {step0.active && step1.active && (
              <circle cx="148" cy="51" r="2.2" fill="var(--schematic-ink)" className="bp-packet" />
            )}

            {/* 02 Web Interface */}
            <g className="bp-construct-2">
              <g className="bp-node cursor-pointer" opacity={step1.opacity} {...layerProps(1)}>
                <rect
                  x="16"
                  y="70"
                  width="264"
                  height="40"
                  rx="6"
                  fill="var(--schematic-surface)"
                  stroke={step1.highlighted ? 'var(--schematic-ink)' : 'var(--schematic-hairline)'}
                  strokeWidth={step1.highlighted ? '1.5' : '1'}
                  strokeDasharray={step1.active ? undefined : '4 3'}
                />
                {/* Crisp browser window icon */}
                <rect x="27" y="83" width="14" height="12" rx="2" fill="none" stroke="var(--schematic-ink)" strokeWidth="1.2" />
                <line x1="27" y1="87" x2="41" y2="87" stroke="var(--schematic-ink)" strokeWidth="1.1" />
                <text x="50" y="88" fill="var(--schematic-subtle)" fontSize="8.5" fontFamily="var(--font-mono)">
                  02 · FRONTEND
                </text>
                <text x="50" y="100" fill="var(--schematic-ink)" fontSize="10.5" fontFamily="var(--font-sans)" fontWeight="500">
                  Web Interface
                </text>
                <text x="268" y="94" textAnchor="end" fill="var(--schematic-subtle)" fontSize="8.5" fontFamily="var(--font-mono)">
                  React · Next.js
                </text>
              </g>
            </g>

            <line x1="148" y1="110" x2="148" y2="130" stroke="var(--schematic-hairline)" strokeWidth="1.2" />
            {step1.active && step2.active && (
              <circle cx="148" cy="111" r="2.2" fill="var(--schematic-ink)" className="bp-packet-delayed" />
            )}

            {/* 03 Tests & Cloud Deploy */}
            <g className="bp-construct-3">
              <g className="bp-node cursor-pointer" opacity={step2.opacity} {...layerProps(2)}>
                <rect
                  x="16"
                  y="130"
                  width="264"
                  height="40"
                  rx="6"
                  fill="var(--schematic-panel)"
                  stroke={step2.highlighted ? 'var(--schematic-ink)' : 'var(--schematic-hairline)'}
                  strokeWidth={step2.highlighted ? '1.5' : '1'}
                  strokeDasharray={step2.active ? undefined : '4 3'}
                />
                <circle cx="34" cy="150" r="3.4" fill="#10b981" className={step2.active ? 'bp-emerald-halo' : undefined} />
                <circle cx="34" cy="150" r="3" fill="#10b981" />
                <text x="50" y="148" fill="var(--schematic-subtle)" fontSize="8.5" fontFamily="var(--font-mono)">
                  03 · RELEASE
                </text>
                <text x="50" y="160" fill="var(--schematic-ink)" fontSize="10.5" fontFamily="var(--font-sans)" fontWeight="500">
                  Tests &amp; Deploy
                </text>
                <text x="268" y="154" textAnchor="end" fill="var(--schematic-ink)" fontSize="8.5" fontFamily="var(--font-mono)" fontWeight="500">
                  Verified Live
                </text>
              </g>
            </g>
          </svg>
        )}

        {/* BLUEPRINT 2: Frontend — Spatial Responsive Device & Speed Studio */}
        {mode === 1 && (
          <svg
            viewBox="0 0 296 180"
            className={svgClass}
            role="img"
            aria-label="Frontend responsive studio: Mobile-first phone, 99+ Speed gauge, and interactive desktop UI drawer"
          >
            {/* 01 Mobile-first smartphone wireframe (left column) */}
            <g className="bp-construct-1">
              <g className="bp-node cursor-pointer" opacity={step0.opacity} {...layerProps(0)}>
                <rect
                  x="14"
                  y="12"
                  width="88"
                  height="156"
                  rx="10"
                  fill="var(--schematic-surface)"
                  stroke={step0.highlighted ? 'var(--schematic-ink)' : 'var(--schematic-hairline)'}
                  strokeWidth={step0.highlighted ? '1.5' : '1.1'}
                  strokeDasharray={step0.active ? undefined : '4 3'}
                />
                <rect x="46" y="19" width="24" height="3" rx="1.5" fill="var(--schematic-faint)" />
                <text x="24" y="37" fill="var(--schematic-subtle)" fontSize="8" fontFamily="var(--font-mono)">
                  01 · MOBILE
                </text>
                <rect x="24" y="45" width="54" height="8" rx="2" fill="var(--schematic-ink)" />
                <rect x="24" y="58" width="68" height="5" rx="1.5" fill="var(--schematic-faint)" />
                <rect x="24" y="70" width="68" height="44" rx="4" fill="var(--schematic-panel)" stroke="var(--schematic-hairline)" />
                <rect x="31" y="78" width="26" height="4" rx="1" fill="var(--schematic-ink)" />
                <rect x="31" y="86" width="52" height="3.5" rx="1" fill="var(--schematic-faint)" />
                <rect x="31" y="94" width="42" height="3.5" rx="1" fill="var(--schematic-faint)" />
                {/* 44px touch target button */}
                <rect x="24" y="124" width="68" height="20" rx="4" fill="var(--schematic-ink)" />
                <text x="58" y="137" textAnchor="middle" fill="var(--schematic-surface)" fontSize="8" fontFamily="var(--font-mono)">
                  Tap-ready
                </text>
                <rect x="44" y="156" width="28" height="3" rx="1.5" fill="var(--schematic-faint)" />
              </g>
            </g>

            {/* 02 SEO & Core Web Vitals Speed Gauge (top-right) */}
            <g className="bp-construct-2">
              <g className="bp-node cursor-pointer" opacity={step1.opacity} {...layerProps(1)}>
                <rect
                  x="114"
                  y="12"
                  width="168"
                  height="66"
                  rx="7"
                  fill="var(--schematic-surface)"
                  stroke={step1.highlighted ? 'var(--schematic-ink)' : 'var(--schematic-hairline)'}
                  strokeWidth={step1.highlighted ? '1.5' : '1'}
                  strokeDasharray={step1.active ? undefined : '4 3'}
                />
                <circle cx="144" cy="45" r="16" fill="none" stroke="var(--schematic-hairline)" strokeWidth="2.8" />
                <circle
                  cx="144"
                  cy="45"
                  r="16"
                  fill="none"
                  stroke="#10b981"
                  strokeWidth="2.8"
                  strokeLinecap="round"
                  transform="rotate(-90 144 45)"
                  className={step1.active ? 'bp-gauge-arc-lg' : undefined}
                />
                <text x="144" y="48.5" textAnchor="middle" fill="var(--schematic-ink)" fontSize="10" fontFamily="var(--font-mono)" fontWeight="600">
                  99+
                </text>
                <text x="172" y="34" fill="var(--schematic-subtle)" fontSize="8" fontFamily="var(--font-mono)">
                  02 · SEO &amp; VITALS
                </text>
                <text x="172" y="48" fill="var(--schematic-ink)" fontSize="10.5" fontFamily="var(--font-sans)" fontWeight="500">
                  Fast &amp; Indexed
                </text>
                <rect x="172" y="56" width="32" height="10" rx="2.5" fill="var(--schematic-panel)" />
                <text x="188" y="63.5" textAnchor="middle" fill="var(--schematic-subtle)" fontSize="7" fontFamily="var(--font-mono)">
                  LCP
                </text>
                <rect x="208" y="56" width="32" height="10" rx="2.5" fill="var(--schematic-panel)" />
                <text x="224" y="63.5" textAnchor="middle" fill="var(--schematic-subtle)" fontSize="7" fontFamily="var(--font-mono)">
                  OG
                </text>
                <rect x="244" y="56" width="28" height="10" rx="2.5" fill="var(--schematic-panel)" />
                <text x="258" y="63.5" textAnchor="middle" fill="var(--schematic-subtle)" fontSize="7" fontFamily="var(--font-mono)">
                  A11Y
                </text>
              </g>
            </g>

            {/* 03 Interactive Desktop UI & Sliding Drawer (bottom-right) */}
            <g className="bp-construct-3">
              <g className="bp-node cursor-pointer" opacity={step2.opacity} {...layerProps(2)}>
                <rect
                  x="114"
                  y="90"
                  width="168"
                  height="78"
                  rx="7"
                  fill="var(--schematic-surface)"
                  stroke={step2.highlighted ? 'var(--schematic-ink)' : 'var(--schematic-hairline)'}
                  strokeWidth={step2.highlighted ? '1.5' : '1'}
                  strokeDasharray={step2.active ? undefined : '4 3'}
                />
                <line x1="114" y1="108" x2="282" y2="108" stroke="var(--schematic-hairline)" />
                <circle cx="124" cy="99" r="2" fill="var(--schematic-faint)" />
                <circle cx="131" cy="99" r="2" fill="var(--schematic-faint)" />
                <text x="272" y="102" textAnchor="end" fill="var(--schematic-subtle)" fontSize="8" fontFamily="var(--font-mono)">
                  03 · UI &amp; STATE
                </text>
                {/* Left form / content lines */}
                <rect x="124" y="118" width="52" height="7" rx="1.5" fill="var(--schematic-ink)" />
                <rect x="124" y="130" width="66" height="12" rx="2.5" fill="var(--schematic-panel)" stroke="var(--schematic-hairline)" />
                <rect x="124" y="147" width="38" height="11" rx="2.5" fill="var(--schematic-ink)" />
                {/* Living sliding drawer panel */}
                <g className={step2.active ? 'bp-drawer-breathe' : undefined}>
                  <rect x="218" y="114" width="56" height="48" rx="4" fill="var(--schematic-panel)" stroke="var(--schematic-ink)" strokeWidth="0.9" />
                  <rect x="225" y="122" width="28" height="4.5" rx="1" fill="var(--schematic-ink)" />
                  <rect x="225" y="131" width="40" height="3.5" rx="1" fill="var(--schematic-faint)" />
                  <rect x="225" y="138" width="34" height="3.5" rx="1" fill="var(--schematic-faint)" />
                  <rect x="225" y="147" width="24" height="8" rx="2" fill="var(--schematic-ink)" />
                </g>
              </g>
            </g>
          </svg>
        )}

        {/* BLUEPRINT 3: Debugging — DevTools Waterfall Trace & Telemetry Console */}
        {mode === 2 && (
          <svg
            viewBox="0 0 296 180"
            className={svgClass}
            role="img"
            aria-label="Debugging diagnostic console: Waterfall trace, Before/After latency drop, and Verified test rail"
          >
            {/* 01 Waterfall Trace with live scanhead */}
            <g className="bp-construct-1">
              <g className="bp-node cursor-pointer" opacity={step0.opacity} {...layerProps(0)}>
                <rect
                  x="14"
                  y="10"
                  width="268"
                  height="56"
                  rx="7"
                  fill="var(--schematic-surface)"
                  stroke={step0.highlighted ? 'var(--schematic-ink)' : 'var(--schematic-hairline)'}
                  strokeWidth={step0.highlighted ? '1.5' : '1'}
                  strokeDasharray={step0.active ? undefined : '4 3'}
                />
                <text x="26" y="25" fill="var(--schematic-subtle)" fontSize="8" fontFamily="var(--font-mono)">
                  01 · ROOT-CAUSE TRACE
                </text>
                <text x="270" y="25" textAnchor="end" fill="var(--schematic-subtle)" fontSize="8" fontFamily="var(--font-mono)">
                  WATERFALL
                </text>
                {/* Waterfall span tracks */}
                <rect x="26" y="32" width="76" height="6" rx="2" fill="var(--schematic-faint)" />
                <rect x="86" y="42" width="142" height="6" rx="2" fill="var(--schematic-ink)" />
                <rect x="192" y="52" width="66" height="6" rx="2" fill="var(--schematic-faint)" />
                {/* Sweeping scan playhead */}
                {step0.active && (
                  <g className="bp-scan-sweep">
                    <line x1="34" y1="30" x2="34" y2="61" stroke="var(--schematic-ink)" strokeWidth="1.4" />
                    <circle cx="34" cy="30" r="2.2" fill="var(--schematic-ink)" />
                  </g>
                )}
              </g>
            </g>

            {/* 02 Before vs After Performance Patch */}
            <g className="bp-construct-2">
              <g className="bp-node cursor-pointer" opacity={step1.opacity} {...layerProps(1)}>
                <rect
                  x="14"
                  y="76"
                  width="268"
                  height="48"
                  rx="7"
                  fill="var(--schematic-surface)"
                  stroke={step1.highlighted ? 'var(--schematic-ink)' : 'var(--schematic-hairline)'}
                  strokeWidth={step1.highlighted ? '1.5' : '1'}
                  strokeDasharray={step1.active ? undefined : '4 3'}
                />
                <text x="26" y="92" fill="var(--schematic-subtle)" fontSize="8" fontFamily="var(--font-mono)">
                  02 · QUERY &amp; BUNDLE PATCH
                </text>
                <text x="270" y="92" textAnchor="end" fill="var(--schematic-ink)" fontSize="8.5" fontFamily="var(--font-mono)" fontWeight="600">
                  420ms → 38ms
                </text>
                {/* Before ghost bar + After crisp bar */}
                <rect x="26" y="100" width="244" height="6" rx="2" fill="var(--schematic-panel)" />
                <rect x="26" y="100" width="194" height="6" rx="2" fill="var(--schematic-faint)" opacity="0.55" />
                <rect x="26" y="110" width="244" height="6" rx="2" fill="var(--schematic-panel)" />
                <rect x="26" y="110" width="42" height="6" rx="2" fill="var(--schematic-ink)" className={step1.active ? 'bp-bar-resolve' : undefined} />
              </g>
            </g>

            {/* 03 Regression Checks & Clean Handoff Rail */}
            <g className="bp-construct-3">
              <g className="bp-node cursor-pointer" opacity={step2.opacity} {...layerProps(2)}>
                <rect
                  x="14"
                  y="134"
                  width="268"
                  height="36"
                  rx="7"
                  fill="var(--schematic-panel)"
                  stroke={step2.highlighted ? 'var(--schematic-ink)' : 'var(--schematic-hairline)'}
                  strokeWidth={step2.highlighted ? '1.5' : '1'}
                  strokeDasharray={step2.active ? undefined : '4 3'}
                />
                <circle cx="28" cy="152" r="3.2" fill="#10b981" className={step2.active ? 'bp-emerald-halo' : undefined} />
                <circle cx="28" cy="152" r="2.8" fill="#10b981" />
                <text x="39" y="155" fill="var(--schematic-ink)" fontSize="9.5" fontFamily="var(--font-sans)" fontWeight="500">
                  03 · Handoff
                </text>
                <rect x="118" y="143" width="46" height="18" rx="3.5" fill="var(--schematic-surface)" stroke="var(--schematic-hairline)" />
                <text x="141" y="154.5" textAnchor="middle" fill="var(--schematic-ink)" fontSize="8" fontFamily="var(--font-mono)">
                  Tests ✓
                </text>
                <rect x="170" y="143" width="48" height="18" rx="3.5" fill="var(--schematic-surface)" stroke="var(--schematic-hairline)" />
                <text x="194" y="154.5" textAnchor="middle" fill="var(--schematic-ink)" fontSize="8" fontFamily="var(--font-mono)">
                  Types ✓
                </text>
                <rect x="224" y="143" width="48" height="18" rx="3.5" fill="var(--schematic-surface)" stroke="var(--schematic-hairline)" />
                <text x="248" y="154.5" textAnchor="middle" fill="var(--schematic-ink)" fontSize="8" fontFamily="var(--font-mono)">
                  Build ✓
                </text>
              </g>
            </g>
          </svg>
        )}
      </div>

      <div className="flex items-center justify-between gap-3 border-t border-zinc-950/[0.07] pt-3 text-xs dark:border-white/[0.08]">
        <span className="text-zinc-500 dark:text-zinc-400">Typical timeline</span>
        <span className="font-mono text-[11px] tabular-nums text-zinc-900 dark:text-zinc-200">
          {timeline}
        </span>
      </div>
    </div>
  );
}
