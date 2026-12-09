import type { SVGProps } from 'react';

export interface LayerTone {
  opacity: number;
  active: boolean;
  highlighted: boolean;
}

export interface BlueprintSceneProps {
  svgClass: string;
  steps: [LayerTone, LayerTone, LayerTone];
  layerProps: (dIdx: number, highlighted: boolean) => SVGProps<SVGGElement> & {
    'data-highlighted'?: string;
  };
}

/** 01 Full-Stack: Live Database & API <-> Interactive App Dashboard <-> CI Ship Pipeline */
export function FullStackScene({ svgClass, steps, layerProps }: BlueprintSceneProps) {
  const [step0, step1, step2] = steps;
  return (
    <svg
      viewBox="0 0 320 206"
      className={svgClass}
      role="img"
      aria-label="Full-stack blueprint: live database and API sending data to web app UI and deploying live"
    >
      <g className="bp-construct-1">
        <g className="bp-node cursor-pointer" opacity={step0.opacity} {...layerProps(0, step0.highlighted)}>
          <rect
            x="14"
            y="8"
            width="292"
            height="52"
            rx="7"
            fill="var(--schematic-surface)"
            stroke={step0.highlighted ? 'var(--schematic-ink)' : 'var(--schematic-hairline)'}
            strokeWidth={step0.highlighted ? '1.6' : '1'}
            strokeDasharray={step0.active ? undefined : '4 3'}
          />
          <ellipse cx="34" cy="26" rx="7" ry="2.8" fill="none" stroke="var(--schematic-ink)" strokeWidth="1.2" />
          <path d="M27 26v13c0 1.6 3.1 2.8 7 2.8s7-1.2 7-2.8V26" fill="none" stroke="var(--schematic-ink)" strokeWidth="1.2" />
          <path d="M27 32.5c0 1.6 3.1 2.8 7 2.8s7-1.2 7-2.8" fill="none" stroke="var(--schematic-hairline)" strokeWidth="1.1" />
          <text x="52" y="25" fill="var(--schematic-subtle)" fontSize="8" fontFamily="var(--font-mono)">01 · DATABASE &amp; API</text>
          <text x="52" y="39" fill="var(--schematic-ink)" fontSize="10.5" fontFamily="var(--font-sans)" fontWeight="500">Tables, Auth &amp; Endpoints</text>
          <text x="52" y="51" fill="var(--schematic-subtle)" fontSize="8" fontFamily="var(--font-mono)">users · orders · roles</text>
          <rect x="218" y="22" width="76" height="22" rx="4" fill="var(--schematic-panel)" stroke="var(--schematic-hairline)" />
          <circle cx="229" cy="33" r="2.5" fill="#10b981" className={step0.active ? 'bp-loop bp-emerald-halo' : undefined} />
          <circle cx="229" cy="33" r="2.2" fill="#10b981" />
          <text x="237" y="36" fill="var(--schematic-ink)" fontSize="8" fontFamily="var(--font-mono)">API 200</text>
        </g>
      </g>

      <line x1="146" y1="60" x2="146" y2="82" stroke="var(--schematic-hairline)" strokeWidth="1.2" />
      <line x1="174" y1="60" x2="174" y2="82" stroke="var(--schematic-hairline)" strokeWidth="1.2" />
      {step0.active && step1.active && (
        <>
          <circle cx="146" cy="62" r="2.4" fill="var(--schematic-ink)" className="bp-loop bp-packet-down" />
          <circle cx="174" cy="62" r="2.4" fill="#10b981" className="bp-loop bp-packet-up" />
        </>
      )}

      <g className="bp-construct-2">
        <g className="bp-node cursor-pointer" opacity={step1.opacity} {...layerProps(1, step1.highlighted)}>
          <rect
            x="14"
            y="82"
            width="292"
            height="56"
            rx="7"
            fill="var(--schematic-surface)"
            stroke={step1.highlighted ? 'var(--schematic-ink)' : 'var(--schematic-hairline)'}
            strokeWidth={step1.highlighted ? '1.6' : '1'}
            strokeDasharray={step1.active ? undefined : '4 3'}
          />
          <rect x="196" y="90" width="98" height="40" rx="4" fill="var(--schematic-panel)" stroke="var(--schematic-hairline)" />
          <line x1="196" y1="100" x2="294" y2="100" stroke="var(--schematic-hairline)" />
          <circle cx="203" cy="95" r="1.5" fill="var(--schematic-faint)" />
          <circle cx="209" cy="95" r="1.5" fill="var(--schematic-faint)" />
          <line x1="216" y1="100" x2="216" y2="130" stroke="var(--schematic-hairline)" />
          <rect x="201" y="105" width="10" height="3" rx="1" fill="var(--schematic-faint)" />
          <rect x="201" y="111" width="10" height="3" rx="1" fill="var(--schematic-ink)" />
          <rect x="201" y="117" width="10" height="3" rx="1" fill="var(--schematic-faint)" />
          <rect x="223" y="106" width="58" height="5" rx="1.5" fill="var(--schematic-ink)" className={step1.active ? 'bp-loop bp-ui-bar-1' : undefined} />
          <rect x="223" y="115" width="44" height="5" rx="1.5" fill="var(--schematic-subtle)" className={step1.active ? 'bp-loop bp-ui-bar-2' : undefined} />
          <rect x="223" y="123" width="32" height="3.5" rx="1" fill="var(--schematic-faint)" />
          <text x="28" y="101" fill="var(--schematic-subtle)" fontSize="8" fontFamily="var(--font-mono)">02 · WEB APP UI</text>
          <text x="28" y="116" fill="var(--schematic-ink)" fontSize="10.5" fontFamily="var(--font-sans)" fontWeight="500">Interactive Dashboard</text>
          <text x="28" y="129" fill="var(--schematic-subtle)" fontSize="8" fontFamily="var(--font-mono)">React · TypeScript</text>
        </g>
      </g>

      <line x1="160" y1="138" x2="160" y2="158" stroke="var(--schematic-hairline)" strokeWidth="1.2" />
      {step1.active && step2.active && (
        <circle cx="160" cy="140" r="2.4" fill="var(--schematic-ink)" className="bp-loop bp-packet-deploy" />
      )}

      <g className="bp-construct-3">
        <g className="bp-node cursor-pointer" opacity={step2.opacity} {...layerProps(2, step2.highlighted)}>
          <rect
            x="14"
            y="158"
            width="292"
            height="40"
            rx="7"
            fill="var(--schematic-panel)"
            stroke={step2.highlighted ? 'var(--schematic-ink)' : 'var(--schematic-hairline)'}
            strokeWidth={step2.highlighted ? '1.6' : '1'}
            strokeDasharray={step2.active ? undefined : '4 3'}
          />
          <text x="28" y="175" fill="var(--schematic-subtle)" fontSize="8" fontFamily="var(--font-mono)">03 · SHIP</text>
          <text x="28" y="188" fill="var(--schematic-ink)" fontSize="10" fontFamily="var(--font-sans)" fontWeight="500">Tests &amp; Deploy</text>
          <rect x="128" y="168" width="46" height="20" rx="4" fill="var(--schematic-surface)" stroke="var(--schematic-hairline)" className={step2.active ? 'bp-loop bp-check-1' : undefined} />
          <text x="151" y="181" textAnchor="middle" fill="var(--schematic-ink)" fontSize="8" fontFamily="var(--font-mono)">Test ✓</text>
          <rect x="180" y="168" width="48" height="20" rx="4" fill="var(--schematic-surface)" stroke="var(--schematic-hairline)" className={step2.active ? 'bp-loop bp-check-2' : undefined} />
          <text x="204" y="181" textAnchor="middle" fill="var(--schematic-ink)" fontSize="8" fontFamily="var(--font-mono)">Build ✓</text>
          <rect x="234" y="168" width="60" height="20" rx="4" fill="var(--schematic-surface)" stroke="var(--schematic-ink)" strokeWidth="1" />
          <circle cx="246" cy="178" r="2.8" fill="#10b981" className={step2.active ? 'bp-loop bp-emerald-halo' : undefined} />
          <circle cx="246" cy="178" r="2.5" fill="#10b981" />
          <text x="255" y="181" fill="var(--schematic-ink)" fontSize="8" fontFamily="var(--font-mono)" fontWeight="600">Live</text>
        </g>
      </g>
    </svg>
  );
}

/** 02 Frontend: Tap-ready Mobile Phone + 99+ Speed Score + Live Toggle & Sliding Drawer */
export function FrontendScene({ svgClass, steps, layerProps }: BlueprintSceneProps) {
  const [step0, step1, step2] = steps;
  return (
    <svg
      viewBox="0 0 320 206"
      className={svgClass}
      role="img"
      aria-label="Frontend studio blueprint: tap-ready mobile phone, 99+ Core Web Vitals speed score, and interactive toggle and drawer UI"
    >
      <g className="bp-construct-1">
        <g className="bp-node cursor-pointer" opacity={step0.opacity} {...layerProps(0, step0.highlighted)}>
          <rect
            x="12"
            y="10"
            width="96"
            height="186"
            rx="12"
            fill="var(--schematic-surface)"
            stroke={step0.highlighted ? 'var(--schematic-ink)' : 'var(--schematic-hairline)'}
            strokeWidth={step0.highlighted ? '1.6' : '1.1'}
            strokeDasharray={step0.active ? undefined : '4 3'}
          />
          <rect x="46" y="18" width="28" height="3.5" rx="1.75" fill="var(--schematic-faint)" />
          <text x="22" y="38" fill="var(--schematic-subtle)" fontSize="8" fontFamily="var(--font-mono)">01 · MOBILE</text>
          <rect x="22" y="46" width="58" height="9" rx="2" fill="var(--schematic-ink)" />
          <rect x="22" y="60" width="76" height="5" rx="1.5" fill="var(--schematic-faint)" />
          <rect x="22" y="72" width="76" height="58" rx="5" fill="var(--schematic-panel)" stroke="var(--schematic-hairline)" />
          <rect x="30" y="82" width="34" height="5" rx="1.5" fill="var(--schematic-ink)" />
          <rect x="30" y="92" width="60" height="4" rx="1" fill="var(--schematic-faint)" />
          <rect x="30" y="100" width="48" height="4" rx="1" fill="var(--schematic-faint)" />
          <rect x="30" y="110" width="28" height="10" rx="2.5" fill="var(--schematic-surface)" stroke="var(--schematic-hairline)" />
          <rect x="22" y="142" width="76" height="24" rx="5" fill="var(--schematic-ink)" />
          <text x="60" y="157" textAnchor="middle" fill="var(--schematic-surface)" fontSize="8.5" fontFamily="var(--font-mono)">44px Tap</text>
          {step0.active && (
            <circle cx="60" cy="154" r="6" fill="none" stroke="var(--schematic-surface)" strokeWidth="1.4" className="bp-loop bp-tap-ripple" />
          )}
          <rect x="44" y="180" width="32" height="3" rx="1.5" fill="var(--schematic-faint)" />
        </g>
      </g>

      <g className="bp-construct-2">
        <g className="bp-node cursor-pointer" opacity={step1.opacity} {...layerProps(1, step1.highlighted)}>
          <rect
            x="122"
            y="10"
            width="186"
            height="78"
            rx="8"
            fill="var(--schematic-surface)"
            stroke={step1.highlighted ? 'var(--schematic-ink)' : 'var(--schematic-hairline)'}
            strokeWidth={step1.highlighted ? '1.6' : '1'}
            strokeDasharray={step1.active ? undefined : '4 3'}
          />
          <circle cx="156" cy="49" r="18" fill="none" stroke="var(--schematic-hairline)" strokeWidth="3" />
          <circle
            cx="156"
            cy="49"
            r="18"
            fill="none"
            stroke="#10b981"
            strokeWidth="3"
            strokeLinecap="round"
            transform="rotate(-90 156 49)"
            className={step1.active ? 'bp-gauge-arc-lg' : undefined}
          />
          <text x="156" y="53" textAnchor="middle" fill="var(--schematic-ink)" fontSize="11" fontFamily="var(--font-mono)" fontWeight="600">99+</text>
          <text x="186" y="32" fill="var(--schematic-subtle)" fontSize="8" fontFamily="var(--font-mono)">02 · SEO &amp; SPEED</text>
          <text x="186" y="47" fill="var(--schematic-ink)" fontSize="11" fontFamily="var(--font-sans)" fontWeight="500">Fast &amp; Search-Ready</text>
          <g className={step1.active ? 'bp-loop bp-check-1' : undefined}>
            <circle cx="190" cy="64" r="2.5" fill="#10b981" />
            <text x="197" y="67" fill="var(--schematic-subtle)" fontSize="8" fontFamily="var(--font-mono)">LCP</text>
          </g>
          <g className={step1.active ? 'bp-loop bp-check-2' : undefined}>
            <circle cx="228" cy="64" r="2.5" fill="#10b981" />
            <text x="235" y="67" fill="var(--schematic-subtle)" fontSize="8" fontFamily="var(--font-mono)">SEO</text>
          </g>
          <g className={step1.active ? 'bp-loop bp-check-3' : undefined}>
            <circle cx="266" cy="64" r="2.5" fill="#10b981" />
            <text x="273" y="67" fill="var(--schematic-subtle)" fontSize="8" fontFamily="var(--font-mono)">A11y</text>
          </g>
        </g>
      </g>

      <g className="bp-construct-3">
        <g className="bp-node cursor-pointer" opacity={step2.opacity} {...layerProps(2, step2.highlighted)}>
          <rect
            x="122"
            y="100"
            width="186"
            height="96"
            rx="8"
            fill="var(--schematic-surface)"
            stroke={step2.highlighted ? 'var(--schematic-ink)' : 'var(--schematic-hairline)'}
            strokeWidth={step2.highlighted ? '1.6' : '1'}
            strokeDasharray={step2.active ? undefined : '4 3'}
          />
          <line x1="122" y1="120" x2="308" y2="120" stroke="var(--schematic-hairline)" />
          <circle cx="133" cy="110" r="2" fill="var(--schematic-faint)" />
          <circle cx="141" cy="110" r="2" fill="var(--schematic-faint)" />
          <text x="298" y="113" textAnchor="end" fill="var(--schematic-subtle)" fontSize="8" fontFamily="var(--font-mono)">03 · INTERACTIVE UI</text>
          <rect x="134" y="131" width="60" height="7" rx="1.5" fill="var(--schematic-ink)" />
          <rect x="134" y="144" width="76" height="14" rx="3" fill="var(--schematic-panel)" stroke="var(--schematic-hairline)" />
          <text x="140" y="153.5" fill="var(--schematic-subtle)" fontSize="7.5" fontFamily="var(--font-mono)">State synced</text>
          <rect x="134" y="167" width="24" height="13" rx="6.5" fill="var(--schematic-ink)" />
          <circle cx="141" cy="173.5" r="4.5" fill="var(--schematic-surface)" className={step2.active ? 'bp-loop bp-toggle-thumb' : undefined} />
          <text x="165" y="176.5" fill="var(--schematic-subtle)" fontSize="8" fontFamily="var(--font-mono)">Drawer</text>
          <clipPath id="bp-browser-clip">
            <rect x="218" y="124" width="84" height="66" rx="4" />
          </clipPath>
          <g clipPath="url(#bp-browser-clip)">
            <g className={step2.active ? 'bp-loop bp-drawer-slide' : undefined}>
              <rect x="228" y="127" width="70" height="60" rx="5" fill="var(--schematic-panel)" stroke="var(--schematic-ink)" strokeWidth="1" />
              <rect x="236" y="136" width="36" height="5" rx="1.5" fill="var(--schematic-ink)" />
              <rect x="236" y="146" width="52" height="4" rx="1" fill="var(--schematic-faint)" />
              <rect x="236" y="154" width="44" height="4" rx="1" fill="var(--schematic-faint)" />
              <rect x="236" y="166" width="34" height="12" rx="3" fill="var(--schematic-ink)" />
            </g>
          </g>
        </g>
      </g>
    </svg>
  );
}

/** 03 Debugging: Fault-Pinpointing Trace + Live Slow->Fast Latency Bar + Verified Test Rail */
export function DebuggingScene({ svgClass, steps, layerProps }: BlueprintSceneProps) {
  const [step0, step1, step2] = steps;
  return (
    <svg
      viewBox="0 0 320 206"
      className={svgClass}
      role="img"
      aria-label="Debugging blueprint: scanning slow query trace, compressing latency from 420ms to 38ms, and verifying passing tests"
    >
      <g className="bp-construct-1">
        <g className="bp-node cursor-pointer" opacity={step0.opacity} {...layerProps(0, step0.highlighted)}>
          <rect
            x="14"
            y="8"
            width="292"
            height="64"
            rx="7"
            fill="var(--schematic-surface)"
            stroke={step0.highlighted ? 'var(--schematic-ink)' : 'var(--schematic-hairline)'}
            strokeWidth={step0.highlighted ? '1.6' : '1'}
            strokeDasharray={step0.active ? undefined : '4 3'}
          />
          <text x="26" y="24" fill="var(--schematic-subtle)" fontSize="8" fontFamily="var(--font-mono)">01 · FIND ROOT CAUSE</text>
          <text x="294" y="24" textAnchor="end" fill="#ef4444" fontSize="8" fontFamily="var(--font-mono)" fontWeight="500">! Slow query</text>
          <rect x="26" y="33" width="68" height="7" rx="2" fill="var(--schematic-faint)" />
          <rect x="78" y="45" width="168" height="7" rx="2" fill="var(--schematic-ink)" />
          <circle cx="256" cy="48.5" r="3.2" fill="#ef4444" className={step0.active ? 'bp-loop bp-fault-ping' : undefined} />
          <rect x="196" y="57" width="84" height="6" rx="2" fill="var(--schematic-faint)" />
          {step0.active && (
            <g className="bp-loop bp-scan-sweep">
              <line x1="34" y1="30" x2="34" y2="66" stroke="var(--schematic-ink)" strokeWidth="1.4" />
              <circle cx="34" cy="30" r="2.4" fill="var(--schematic-ink)" />
            </g>
          )}
        </g>
      </g>

      <g className="bp-construct-2">
        <g className="bp-node cursor-pointer" opacity={step1.opacity} {...layerProps(1, step1.highlighted)}>
          <rect
            x="14"
            y="82"
            width="292"
            height="60"
            rx="7"
            fill="var(--schematic-surface)"
            stroke={step1.highlighted ? 'var(--schematic-ink)' : 'var(--schematic-hairline)'}
            strokeWidth={step1.highlighted ? '1.6' : '1'}
            strokeDasharray={step1.active ? undefined : '4 3'}
          />
          <text x="26" y="99" fill="var(--schematic-subtle)" fontSize="8" fontFamily="var(--font-mono)">02 · PATCH &amp; OPTIMIZE</text>
          <text x="294" y="99" textAnchor="end" fill="var(--schematic-ink)" fontSize="8.5" fontFamily="var(--font-mono)" fontWeight="600">420ms → 38ms</text>
          <text x="26" y="114" fill="var(--schematic-subtle)" fontSize="7.5" fontFamily="var(--font-mono)">Before</text>
          <rect x="68" y="107" width="226" height="7" rx="2.5" fill="var(--schematic-panel)" />
          <rect x="68" y="107" width="204" height="7" rx="2.5" fill="var(--schematic-faint)" opacity="0.6" />
          <text x="26" y="130" fill="var(--schematic-ink)" fontSize="7.5" fontFamily="var(--font-mono)" fontWeight="500">After</text>
          <rect x="68" y="123" width="226" height="8" rx="2.5" fill="var(--schematic-panel)" />
          <rect x="68" y="123" width="204" height="8" rx="2.5" fill="#10b981" className={step1.active ? 'bp-loop bp-latency-live' : undefined} />
        </g>
      </g>

      <g className="bp-construct-3">
        <g className="bp-node cursor-pointer" opacity={step2.opacity} {...layerProps(2, step2.highlighted)}>
          <rect
            x="14"
            y="152"
            width="292"
            height="44"
            rx="7"
            fill="var(--schematic-panel)"
            stroke={step2.highlighted ? 'var(--schematic-ink)' : 'var(--schematic-hairline)'}
            strokeWidth={step2.highlighted ? '1.6' : '1'}
            strokeDasharray={step2.active ? undefined : '4 3'}
          />
          <circle cx="29" cy="174" r="3.4" fill="#10b981" className={step2.active ? 'bp-loop bp-emerald-halo' : undefined} />
          <circle cx="29" cy="174" r="3" fill="#10b981" />
          <text x="41" y="177.5" fill="var(--schematic-ink)" fontSize="10" fontFamily="var(--font-sans)" fontWeight="500">03 · Verified</text>
          <rect x="122" y="164" width="52" height="20" rx="4" fill="var(--schematic-surface)" stroke="var(--schematic-hairline)" className={step2.active ? 'bp-loop bp-check-1' : undefined} />
          <text x="148" y="177" textAnchor="middle" fill="var(--schematic-ink)" fontSize="8" fontFamily="var(--font-mono)">Tests ✓</text>
          <rect x="180" y="164" width="54" height="20" rx="4" fill="var(--schematic-surface)" stroke="var(--schematic-hairline)" className={step2.active ? 'bp-loop bp-check-2' : undefined} />
          <text x="207" y="177" textAnchor="middle" fill="var(--schematic-ink)" fontSize="8" fontFamily="var(--font-mono)">Types ✓</text>
          <rect x="240" y="164" width="54" height="20" rx="4" fill="var(--schematic-surface)" stroke="var(--schematic-hairline)" className={step2.active ? 'bp-loop bp-check-3' : undefined} />
          <text x="267" y="177" textAnchor="middle" fill="var(--schematic-ink)" fontSize="8" fontFamily="var(--font-mono)">Build ✓</text>
        </g>
      </g>
    </svg>
  );
}
