import { useCallback, useEffect, useRef, useState, type PointerEvent } from 'react';
import {
  DebuggingScene,
  FrontendScene,
  FullStackScene,
  type LayerTone,
} from './blueprintScenes';

interface ServiceBlueprintGraphicProps {
  index: number;
  timeline: string;
  isRevealed: boolean;
  activeDeliverables: boolean[];
  hoveredDeliverable: number | null;
  onToggleDeliverable?: (dIdx: number) => void;
  onHoverDeliverable?: (dIdx: number | null) => void;
}

const SERVICE_STUDIO_RENDERS = [
  { src: '/textures/service-fullstack.webp', alt: '' },
  { src: '/textures/service-frontend.webp', alt: '' },
  { src: '/textures/service-debugging.webp', alt: '' },
] as const;

function getLayerTone(
  layerIdx: number,
  activeDeliverables: boolean[],
  hoveredDeliverable: number | null
): LayerTone {
  const isEnabled = activeDeliverables[layerIdx] ?? true;
  const isHovered = hoveredDeliverable === layerIdx;
  const isDimmedByHover = hoveredDeliverable !== null && !isHovered;

  if (!isEnabled) {
    return { opacity: 0.26, active: false, highlighted: false };
  }
  if (isHovered) {
    return { opacity: 1, active: true, highlighted: true };
  }
  if (isDimmedByHover) {
    return { opacity: 0.48, active: true, highlighted: false };
  }
  return { opacity: 1, active: true, highlighted: false };
}

const SVG_CLASS =
  'relative z-10 h-auto w-full max-w-[330px] overflow-visible sm:max-w-[376px] lg:max-w-[392px] xl:max-w-[440px] 2xl:max-w-[480px]';

/**
 * Living monochrome blueprint stage synced 1:1 with steps 01 -> 02 -> 03,
 * layered over art-directed monochrome hardware renders with scroll parallax & pointer tilt.
 */
export function ServiceBlueprintGraphic({
  index,
  timeline,
  isRevealed,
  activeDeliverables,
  hoveredDeliverable,
  onToggleDeliverable,
  onHoverDeliverable,
}: ServiceBlueprintGraphicProps) {
  const stageRef = useRef<HTMLDivElement>(null);
  const tiltRafRef = useRef(0);
  const [isInView, setIsInView] = useState(
    () => typeof IntersectionObserver === 'undefined'
  );

  useEffect(() => {
    const node = stageRef.current;
    if (!node || typeof IntersectionObserver === 'undefined') return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.some((entry) => entry.isIntersecting);
        setIsInView((prev) => (prev === visible ? prev : visible));
      },
      { rootMargin: '100px 0px' }
    );

    observer.observe(node);
    return () => {
      observer.disconnect();
      if (tiltRafRef.current !== 0) window.cancelAnimationFrame(tiltRafRef.current);
    };
  }, []);

  const handleStagePointerMove = useCallback((e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== 'mouse') return;
    const node = stageRef.current;
    if (!node) return;
    const rect = node.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / Math.max(1, rect.width) - 0.5) * 2;
    const ny = ((e.clientY - rect.top) / Math.max(1, rect.height) - 0.5) * 2;

    if (tiltRafRef.current !== 0) window.cancelAnimationFrame(tiltRafRef.current);
    tiltRafRef.current = window.requestAnimationFrame(() => {
      tiltRafRef.current = 0;
      node.style.setProperty('--bp-tilt-x', `${(-ny * 3.6).toFixed(2)}deg`);
      node.style.setProperty('--bp-tilt-y', `${(nx * 4.2).toFixed(2)}deg`);
      node.style.setProperty('--bp-shift-x', `${(nx * -7).toFixed(1)}px`);
      node.style.setProperty('--bp-shift-y', `${(ny * -5).toFixed(1)}px`);
    });
  }, []);

  const handleStagePointerLeave = useCallback(() => {
    const node = stageRef.current;
    if (!node) return;
    if (tiltRafRef.current !== 0) {
      window.cancelAnimationFrame(tiltRafRef.current);
      tiltRafRef.current = 0;
    }
    node.style.setProperty('--bp-tilt-x', '0deg');
    node.style.setProperty('--bp-tilt-y', '0deg');
    node.style.setProperty('--bp-shift-x', '0px');
    node.style.setProperty('--bp-shift-y', '0px');
  }, []);

  const mode = index % 3;
  const renderAsset = SERVICE_STUDIO_RENDERS[mode];
  const steps: [LayerTone, LayerTone, LayerTone] = [
    getLayerTone(0, activeDeliverables, hoveredDeliverable),
    getLayerTone(1, activeDeliverables, hoveredDeliverable),
    getLayerTone(2, activeDeliverables, hoveredDeliverable),
  ];

  const layerProps = (dIdx: number, highlighted: boolean) => ({
    'data-highlighted': highlighted ? 'true' : undefined,
    onClick: () => onToggleDeliverable?.(dIdx),
    onMouseEnter: () => onHoverDeliverable?.(dIdx),
    onMouseLeave: () => onHoverDeliverable?.(null),
  });

  return (
    <div
      ref={stageRef}
      data-revealed={isRevealed ? 'true' : 'false'}
      data-in-view={isInView ? 'true' : 'false'}
      data-focused-step={hoveredDeliverable !== null ? String(hoveredDeliverable) : undefined}
      onPointerMove={handleStagePointerMove}
      onPointerLeave={handleStagePointerLeave}
      className="bp-stage service-blueprint-stage relative flex h-full min-h-[240px] flex-col justify-between overflow-clip bg-[#FCFCFB] p-5 dark:bg-[#0B0B0E] sm:min-h-[288px] sm:p-6 xl:p-8 2xl:p-10"
    >
      {/* Full-bleed Nano Banana monochrome hardware render behind the interactive blueprint */}
      <div
        aria-hidden="true"
        className="service-studio-backdrop pointer-events-none absolute inset-0 overflow-clip"
      >
        <img
          key={renderAsset.src}
          src={renderAsset.src}
          alt={renderAsset.alt}
          loading="lazy"
          decoding="async"
          className="service-studio-render h-full w-full object-cover object-center"
        />
      </div>

      <div
        key={mode}
        className="service-blueprint-enter relative z-10 flex flex-1 items-center justify-center py-1"
      >
        {mode === 0 && (
          <FullStackScene svgClass={SVG_CLASS} steps={steps} layerProps={layerProps} />
        )}
        {mode === 1 && (
          <FrontendScene svgClass={SVG_CLASS} steps={steps} layerProps={layerProps} />
        )}
        {mode === 2 && (
          <DebuggingScene svgClass={SVG_CLASS} steps={steps} layerProps={layerProps} />
        )}
      </div>

      <div className="relative z-10 flex items-center justify-between gap-3 border-t border-zinc-950/[0.07] pt-3 text-xs dark:border-white/[0.08]">
        <span className="text-zinc-500 dark:text-zinc-400">Typical timeline</span>
        <span className="font-mono text-[11px] tabular-nums text-zinc-900 dark:text-zinc-200">
          {timeline}
        </span>
      </div>
    </div>
  );
}
