import { useEffect, useRef, useState } from 'react';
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
  'h-auto w-full max-w-[330px] overflow-visible sm:max-w-[376px] lg:max-w-[392px] xl:max-w-[440px] 2xl:max-w-[480px]';

/**
 * Living monochrome blueprint stage synced 1:1 with steps 01 -> 02 -> 03.
 * Pauses infinite animations automatically when scrolled out of view.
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
    return () => observer.disconnect();
  }, []);

  const mode = index % 3;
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
      className="bp-stage service-blueprint-stage flex h-full min-h-[235px] flex-col justify-between bg-[#FCFCFB] p-5 dark:bg-[#0B0B0E] sm:min-h-[280px] sm:p-6 xl:p-8 2xl:p-10"
    >
      <div
        key={mode}
        className="service-blueprint-enter flex flex-1 items-center justify-center py-1"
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

      <div className="flex items-center justify-between gap-3 border-t border-zinc-950/[0.07] pt-3 text-xs dark:border-white/[0.08]">
        <span className="text-zinc-500 dark:text-zinc-400">Typical timeline</span>
        <span className="font-mono text-[11px] tabular-nums text-zinc-900 dark:text-zinc-200">
          {timeline}
        </span>
      </div>
    </div>
  );
}
