import type { PreviewType } from '../../data/portfolio';

interface ProjectSchematicPreviewProps {
  previewType?: PreviewType;
  className?: string;
}

const BG = 'var(--schematic-bg)';
const SURFACE = 'var(--schematic-surface)';
const PANEL = 'var(--schematic-panel)';
const HAIRLINE = 'var(--schematic-hairline)';
const INK = 'var(--schematic-ink)';
const MUTED_BAR = 'var(--schematic-muted)';
const SECONDARY_STROKE = 'var(--schematic-subtle)';
const FAINT = 'var(--schematic-faint)';

function DashboardSchematic() {
  return (
    <g>
      {/* Left navigation rail */}
      <rect x="20" y="20" width="88" height="260" rx="4" fill={SURFACE} stroke={HAIRLINE} />
      <rect x="32" y="34" width="38" height="5" rx="2" fill={MUTED_BAR} />
      <rect x="32" y="54" width="64" height="16" rx="3" fill={PANEL} stroke={HAIRLINE} />
      <rect x="32" y="56" width="2" height="12" rx="1" fill={INK} />
      <rect x="40" y="60" width="40" height="4" rx="1.5" fill={INK} />
      <rect x="32" y="82" width="54" height="4" rx="1.5" fill={FAINT} />
      <rect x="32" y="98" width="46" height="4" rx="1.5" fill={FAINT} />
      <rect x="32" y="114" width="58" height="4" rx="1.5" fill={FAINT} />
      <rect x="32" y="246" width="52" height="16" rx="3" fill={BG} stroke={HAIRLINE} />
      <rect x="40" y="252" width="36" height="4" rx="1.5" fill={SECONDARY_STROKE} />

      {/* Top KPI row */}
      <rect x="122" y="20" width="106" height="62" rx="4" fill={SURFACE} stroke={HAIRLINE} />
      <rect x="134" y="33" width="36" height="4" rx="1.5" fill={SECONDARY_STROKE} />
      <rect x="134" y="47" width="58" height="7" rx="2" fill={MUTED_BAR} />
      <rect x="134" y="63" width="40" height="4" rx="1.5" fill={FAINT} />

      <rect x="238" y="20" width="106" height="62" rx="4" fill={SURFACE} stroke={HAIRLINE} />
      <rect x="250" y="33" width="42" height="4" rx="1.5" fill={SECONDARY_STROKE} />
      <rect x="250" y="47" width="50" height="7" rx="2" fill={MUTED_BAR} />
      <rect x="250" y="63" width="46" height="4" rx="1.5" fill={FAINT} />

      <rect x="354" y="20" width="106" height="62" rx="4" fill={SURFACE} stroke={HAIRLINE} />
      <rect x="366" y="33" width="34" height="4" rx="1.5" fill={SECONDARY_STROKE} />
      <rect x="366" y="47" width="54" height="7" rx="2" fill={MUTED_BAR} />
      <rect x="366" y="63" width="38" height="4" rx="1.5" fill={FAINT} />

      {/* Ledger table card */}
      <rect x="122" y="96" width="338" height="184" rx="4" fill={SURFACE} stroke={HAIRLINE} />
      <rect x="136" y="110" width="84" height="5" rx="2" fill={MUTED_BAR} />
      <rect x="382" y="106" width="64" height="14" rx="3" fill={BG} stroke={SECONDARY_STROKE} strokeOpacity="0.45" />
      <rect x="394" y="111" width="40" height="4" rx="1.5" fill={SECONDARY_STROKE} />
      <line x1="122" y1="132" x2="460" y2="132" stroke={HAIRLINE} />

      {[148, 180, 212, 244].map((y, idx) => (
        <g key={y}>
          <rect x="136" y={y} width={idx === 1 ? 106 : 82} height="5" rx="1.5" fill={MUTED_BAR} />
          <rect x="268" y={y} width="52" height="4" rx="1.5" fill={FAINT} />
          <rect
            x="348"
            y={y - 3}
            width="42"
            height="12"
            rx="2.5"
            fill={BG}
            stroke={idx === 0 ? INK : SECONDARY_STROKE}
            strokeOpacity={idx === 0 ? 0.75 : 0.35}
          />
          <rect
            x="356"
            y={y + 1}
            width="26"
            height="4"
            rx="1.5"
            fill={idx === 0 ? INK : SECONDARY_STROKE}
          />
          <rect x="410" y={y} width="34" height="5" rx="1.5" fill={MUTED_BAR} />
          {idx < 3 && (
            <line x1="136" y1={y + 20} x2="446" y2={y + 20} stroke={HAIRLINE} />
          )}
        </g>
      ))}
    </g>
  );
}

function CommerceSchematic() {
  return (
    <g>
      {/* Top catalog filter bar */}
      <rect x="20" y="20" width="440" height="34" rx="4" fill={SURFACE} stroke={HAIRLINE} />
      <rect x="34" y="34" width="52" height="5" rx="2" fill={MUTED_BAR} />
      <rect x="116" y="30" width="44" height="14" rx="3" fill={PANEL} stroke={INK} strokeOpacity="0.65" />
      <rect x="125" y="35" width="26" height="4" rx="1.5" fill={INK} />
      <rect x="168" y="30" width="48" height="14" rx="3" fill={BG} stroke={HAIRLINE} />
      <rect x="224" y="30" width="44" height="14" rx="3" fill={BG} stroke={HAIRLINE} />
      <rect x="394" y="30" width="52" height="14" rx="3" fill={BG} stroke={SECONDARY_STROKE} strokeOpacity="0.45" />

      {/* 2x2 product grid */}
      {[
        { x: 20, y: 68 },
        { x: 168, y: 68 },
        { x: 20, y: 178 },
        { x: 168, y: 178 },
      ].map(({ x, y }, idx) => (
        <g key={`${x}-${y}`}>
          <rect x={x} y={y} width="136" height="100" rx="4" fill={SURFACE} stroke={HAIRLINE} />
          <rect x={x + 10} y={y + 10} width="116" height="52" rx="3" fill={PANEL} stroke={HAIRLINE} />
          <line x1={x + 10} y1={y + 62} x2={x + 126} y2={y + 10} stroke={HAIRLINE} />
          <rect x={x + 10} y={y + 72} width={idx % 2 === 0 ? 72 : 60} height="5" rx="1.5" fill={MUTED_BAR} />
          <rect x={x + 10} y={y + 83} width="38" height="4" rx="1.5" fill={SECONDARY_STROKE} />
          <rect x={x + 98} y={y + 75} width="28" height="12" rx="2.5" fill={BG} stroke={SECONDARY_STROKE} strokeOpacity="0.4" />
        </g>
      ))}

      {/* Checkout drawer column */}
      <rect x="318" y="68" width="142" height="210" rx="4" fill={SURFACE} stroke={SECONDARY_STROKE} strokeOpacity="0.45" />
      <rect x="332" y="84" width="60" height="5" rx="2" fill={MUTED_BAR} />
      <rect x="434" y="81" width="14" height="12" rx="2" fill={BG} stroke={HAIRLINE} />
      <line x1="318" y1="104" x2="460" y2="104" stroke={HAIRLINE} />

      <rect x="332" y="118" width="28" height="28" rx="3" fill={PANEL} stroke={HAIRLINE} />
      <rect x="368" y="123" width="58" height="5" rx="1.5" fill={MUTED_BAR} />
      <rect x="368" y="134" width="36" height="4" rx="1.5" fill={SECONDARY_STROKE} />

      <rect x="332" y="158" width="28" height="28" rx="3" fill={PANEL} stroke={HAIRLINE} />
      <rect x="368" y="163" width="50" height="5" rx="1.5" fill={MUTED_BAR} />
      <rect x="368" y="174" width="42" height="4" rx="1.5" fill={SECONDARY_STROKE} />

      <line x1="332" y1="206" x2="446" y2="206" stroke={HAIRLINE} />
      <rect x="332" y="218" width="44" height="4" rx="1.5" fill={SECONDARY_STROKE} />
      <rect x="406" y="218" width="40" height="5" rx="1.5" fill={MUTED_BAR} />
      <rect x="332" y="242" width="114" height="18" rx="3" fill={INK} />
      <rect x="364" y="249" width="50" height="4" rx="1.5" fill={BG} />
    </g>
  );
}

function CliSchematic() {
  return (
    <g>
      {/* Schema file block */}
      <rect x="20" y="20" width="156" height="260" rx="4" fill={SURFACE} stroke={HAIRLINE} />
      <rect x="34" y="34" width="74" height="5" rx="2" fill={MUTED_BAR} />
      <line x1="20" y1="52" x2="176" y2="52" stroke={HAIRLINE} />
      {[70, 92, 114, 136, 158, 180, 202, 224].map((y, idx) => (
        <g key={y}>
          <rect x="34" y={y} width="14" height="4" rx="1.5" fill={FAINT} />
          <rect
            x="56"
            y={y}
            width={idx % 3 === 0 ? 84 : idx % 2 === 0 ? 64 : 96}
            height="4.5"
            rx="1.5"
            fill={idx === 2 || idx === 5 ? MUTED_BAR : SECONDARY_STROKE}
          />
        </g>
      ))}
      <rect x="34" y="246" width="128" height="18" rx="3" fill={BG} stroke={HAIRLINE} />
      <rect x="44" y="253" width="66" height="4" rx="1.5" fill={SECONDARY_STROKE} />

      {/* Terminal validation frame */}
      <rect x="190" y="20" width="270" height="260" rx="4" fill={SURFACE} stroke={SECONDARY_STROKE} strokeOpacity="0.45" />
      <rect x="190" y="20" width="270" height="28" rx="4" fill={PANEL} />
      <line x1="190" y1="48" x2="460" y2="48" stroke={HAIRLINE} />
      <circle cx="208" cy="34" r="2.5" fill={SECONDARY_STROKE} />
      <circle cx="220" cy="34" r="2.5" fill={SECONDARY_STROKE} />
      <circle cx="232" cy="34" r="2.5" fill={SECONDARY_STROKE} />
      <rect x="296" y="32" width="64" height="4" rx="1.5" fill={SECONDARY_STROKE} />

      <rect x="210" y="68" width="10" height="5" rx="1.5" fill={SECONDARY_STROKE} />
      <rect x="226" y="68" width="124" height="5" rx="1.5" fill={INK} />

      {[98, 126, 154, 182, 210].map((y, idx) => (
        <g key={y}>
          <rect
            x="210"
            y={y - 2}
            width="34"
            height="10"
            rx="2"
            fill={idx === 3 ? BG : INK}
            stroke={idx === 3 ? SECONDARY_STROKE : 'none'}
            strokeOpacity={idx === 3 ? 0.5 : undefined}
          />
          <rect
            x="254"
            y={y + 1}
            width={idx === 1 ? 136 : idx === 3 ? 108 : 122}
            height="4.5"
            rx="1.5"
            fill={idx === 3 ? SECONDARY_STROKE : MUTED_BAR}
          />
        </g>
      ))}

      <line x1="210" y1="238" x2="440" y2="238" stroke={HAIRLINE} />
      <rect x="210" y="251" width="154" height="5" rx="1.5" fill={MUTED_BAR} />
      <rect x="404" y="248" width="36" height="10" rx="2" fill={INK} />
    </g>
  );
}

function WorkflowSchematic() {
  return (
    <g>
      {/* Dispatch time axis */}
      <rect x="20" y="20" width="440" height="32" rx="4" fill={SURFACE} stroke={HAIRLINE} />
      <rect x="34" y="33" width="64" height="5" rx="1.5" fill={MUTED_BAR} />
      {[150, 224, 298, 372].map((x) => (
        <g key={x}>
          <line x1={x} y1="20" x2={x} y2="280" stroke={HAIRLINE} strokeDasharray="3 3" />
          <rect x={x + 8} y="33" width="32" height="4" rx="1.5" fill={SECONDARY_STROKE} />
        </g>
      ))}

      {/* Technician lanes */}
      {[
        { y: 66, blocks: [{ x: 156, w: 96, active: true }, { x: 274, w: 120, active: false }] },
        { y: 138, blocks: [{ x: 184, w: 112, active: false }, { x: 320, w: 108, active: true }] },
        { y: 210, blocks: [{ x: 150, w: 138, active: true }, { x: 312, w: 86, active: false }] },
      ].map((lane, idx) => (
        <g key={lane.y}>
          <rect x="20" y={lane.y} width="440" height="58" rx="4" fill={SURFACE} stroke={HAIRLINE} />
          <circle cx="40" cy={lane.y + 22} r="7.5" fill={PANEL} stroke={SECONDARY_STROKE} strokeOpacity="0.45" />
          <rect x="56" y={lane.y + 17} width="54" height="5" rx="1.5" fill={MUTED_BAR} />
          <rect x="56" y={lane.y + 28} width="38" height="4" rx="1.5" fill={SECONDARY_STROKE} />
          <line x1="136" y1={lane.y} x2="136" y2={lane.y + 58} stroke={HAIRLINE} />

          {lane.blocks.map((block, bIdx) => (
            <g key={`${idx}-${bIdx}`}>
              <rect
                x={block.x}
                y={lane.y + 13}
                width={block.w}
                height="32"
                rx="3"
                fill={block.active ? PANEL : BG}
                stroke={block.active ? INK : SECONDARY_STROKE}
                strokeOpacity={block.active ? 0.6 : 0.35}
              />
              {block.active && (
                <rect
                  x={block.x}
                  y={lane.y + 13}
                  width="2.5"
                  height="32"
                  rx="1"
                  fill={INK}
                />
              )}
              <rect
                x={block.x + 10}
                y={lane.y + 22}
                width={Math.max(28, block.w - 38)}
                height="4.5"
                rx="1.5"
                fill={block.active ? INK : SECONDARY_STROKE}
              />
              <rect
                x={block.x + 10}
                y={lane.y + 32}
                width={Math.max(18, block.w - 58)}
                height="3.5"
                rx="1.5"
                fill={SECONDARY_STROKE}
              />
            </g>
          ))}
        </g>
      ))}
    </g>
  );
}

export function ProjectSchematicPreview({
  previewType = 'dashboard',
  className = '',
}: ProjectSchematicPreviewProps) {
  return (
    <div
      aria-hidden="true"
      className={`aspect-[16/10] w-full overflow-hidden rounded-md bg-[#FCFCFB] ring-1 ring-zinc-950/[0.08] dark:bg-[#0B0B0E] dark:ring-white/[0.1] ${className}`.trim()}
    >
      <svg
        viewBox="0 0 480 300"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="h-full w-full"
      >
        <rect width="480" height="300" fill={BG} />
        {previewType === 'commerce' && <CommerceSchematic />}
        {previewType === 'cli' && <CliSchematic />}
        {previewType === 'workflow' && <WorkflowSchematic />}
        {(previewType === 'dashboard' || !previewType) && <DashboardSchematic />}
      </svg>
    </div>
  );
}
