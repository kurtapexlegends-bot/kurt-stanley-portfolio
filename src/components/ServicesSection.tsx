import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import { ArrowRight, Plus } from 'lucide-react';
import { usePortfolio } from '../context/PortfolioContext';
import { useReveal } from '../hooks/useReveal';

interface ServicesSectionProps {
  onInquireService: (serviceTitle: string) => void;
}

const HOVER_INTENT_MS = 110;
const DESKTOP_GRID_INNER_PX = 976; // max-w-5xl (1024px) - px-6 (48px)

export function ServicesSection({ onInquireService }: ServicesSectionProps) {
  const { data: portfolio } = usePortfolio();
  const { ref: revealRef, isVisible } = useReveal<HTMLDivElement>();

  const [activeServiceIndex, setActiveServiceIndex] = useState(0);
  const [mobileOpenIndex, setMobileOpenIndex] = useState<number | null>(null);
  const hoverTimerRef = useRef<number | undefined>(undefined);
  const panelHeadingRefs = useRef<Array<HTMLHeadingElement | null>>([]);
  const pendingFocusIndexRef = useRef<number | null>(null);

  const serviceCount = portfolio.services.length;
  const hasExtraServices = serviceCount > 3;
  const totalFr = 4.2 + Math.max(0, serviceCount - 1);
  const availablePx = DESKTOP_GRID_INNER_PX - Math.max(0, serviceCount - 1);
  const collapsedWidthPx = hasExtraServices
    ? Math.floor(availablePx / totalFr)
    : undefined;
  const expandedWidthPx = hasExtraServices
    ? Math.floor((availablePx * 4.2) / totalFr)
    : undefined;
  const safeServiceIndex =
    serviceCount > 0 ? Math.min(activeServiceIndex, serviceCount - 1) : 0;
  const safeMobileOpenIndex =
    mobileOpenIndex !== null && mobileOpenIndex < serviceCount
      ? mobileOpenIndex
      : null;

  useLayoutEffect(() => {
    panelHeadingRefs.current.length = serviceCount;
  }, [serviceCount]);

  useEffect(() => {
    const targetIdx = pendingFocusIndexRef.current;
    if (targetIdx === null || targetIdx !== safeServiceIndex) return;
    pendingFocusIndexRef.current = null;
    const frame = window.requestAnimationFrame(() => {
      panelHeadingRefs.current[targetIdx]?.focus({ preventScroll: true });
    });
    return () => window.cancelAnimationFrame(frame);
  }, [safeServiceIndex]);

  const cancelHoverIntent = useCallback(() => {
    if (hoverTimerRef.current !== undefined) {
      window.clearTimeout(hoverTimerRef.current);
      hoverTimerRef.current = undefined;
    }
  }, []);

  const scheduleHoverIntent = useCallback(
    (idx: number) => {
      cancelHoverIntent();
      hoverTimerRef.current = window.setTimeout(() => {
        hoverTimerRef.current = undefined;
        setActiveServiceIndex(idx);
      }, HOVER_INTENT_MS);
    },
    [cancelHoverIntent]
  );

  useEffect(() => {
    return () => cancelHoverIntent();
  }, [cancelHoverIntent]);

  const handleSelectPillar = (idx: number) => {
    cancelHoverIntent();
    pendingFocusIndexRef.current = idx;
    setActiveServiceIndex(idx);
  };

  return (
    <section
      id="services"
      className="section-deferred [--section-intrinsic-h:620px] border-b border-zinc-950/[0.08] bg-[#FCFCFB] py-12 dark:border-white/[0.09] dark:bg-[#09090B] sm:py-20"
    >
      <div
        ref={revealRef}
        className="mx-auto max-w-5xl px-5 sm:px-6"
      >
        <div
          className={`reveal flex flex-col gap-1.5 sm:flex-row sm:items-end sm:justify-between ${
            isVisible ? 'reveal-visible' : ''
          }`}
        >
          <h2 className="text-2xl font-medium tracking-[-0.025em] text-zinc-950 dark:text-zinc-50 sm:text-3xl">
            Services
          </h2>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            Select freelance engagements &amp; full-stack capabilities.
          </p>
        </div>

        {/* Mobile & Tablet: framed vertical expanding pillar stack */}
        {serviceCount > 0 && (
          <div
            className={`reveal-frame reveal-delay-1 reveal-stagger mt-6 divide-y divide-zinc-950/[0.08] overflow-hidden rounded-lg bg-white ring-1 ring-zinc-950/[0.08] dark:divide-white/[0.09] dark:bg-[#111113] dark:ring-white/[0.1] sm:mt-8 lg:hidden ${
              isVisible ? 'reveal-visible' : ''
            }`}
          >
            {portfolio.services.map((service, idx) => {
              const isOpen = idx === safeMobileOpenIndex;
              const mobilePanelId = `mobile-service-panel-${idx}`;
              return (
                <div
                  key={`mob-${service.index}-${service.title}-${idx}`}
                  className={`relative transition-colors duration-300 motion-reduce:transition-none ${
                    isOpen ? 'bg-white dark:bg-[#111113]' : 'bg-[#FCFCFB] dark:bg-[#0B0B0E]'
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className={`pointer-events-none absolute top-3.5 bottom-3.5 left-0 w-[2px] origin-top bg-zinc-950 transition-[transform,opacity] duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] motion-reduce:transition-none dark:bg-zinc-100 ${
                      isOpen ? 'scale-y-100 opacity-100' : 'scale-y-0 opacity-0'
                    }`}
                  />
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    aria-controls={mobilePanelId}
                    onClick={() => {
                      if (isOpen) {
                        setMobileOpenIndex(null);
                      } else {
                        setMobileOpenIndex(idx);
                        setActiveServiceIndex(idx);
                      }
                    }}
                    className="flex min-h-[60px] w-full items-center justify-between gap-3 px-4 py-3.5 text-left"
                  >
                    <div className="flex min-w-0 items-baseline gap-3">
                      <span
                        className={`shrink-0 font-mono text-xs tabular-nums transition-colors duration-200 motion-reduce:transition-none ${
                          isOpen ? 'text-zinc-950 dark:text-zinc-50' : 'text-zinc-500 dark:text-zinc-400'
                        }`}
                      >
                        {service.index}
                      </span>
                      <span
                        className={`text-[15px] font-medium leading-snug tracking-[-0.015em] transition-colors duration-200 motion-reduce:transition-none ${
                          isOpen ? 'text-zinc-950 dark:text-zinc-50' : 'text-zinc-700 dark:text-zinc-300'
                        }`}
                      >
                        {service.title}
                      </span>
                    </div>
                    <Plus
                      aria-hidden="true"
                      className={`h-4 w-4 shrink-0 transition-transform duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] motion-reduce:transition-none ${
                        isOpen
                          ? 'rotate-45 text-zinc-950 dark:text-zinc-50'
                          : 'rotate-0 text-zinc-500 dark:text-zinc-400'
                      }`}
                    />
                  </button>

                  <div
                    id={mobilePanelId}
                    aria-hidden={!isOpen}
                    inert={!isOpen}
                    className={`grid transition-[grid-template-rows] duration-[340ms] ease-[cubic-bezier(0.32,0.72,0,1)] motion-reduce:transition-none ${
                      isOpen ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'
                    }`}
                  >
                    <div className="min-h-0 overflow-hidden">
                      <div
                        className={`px-4 pb-5 pl-10 transition-opacity duration-[280ms] ease-[cubic-bezier(0.32,0.72,0,1)] motion-reduce:transition-none ${
                          isOpen ? 'opacity-100' : 'opacity-0'
                        }`}
                      >
                        <p className="font-mono text-[11px] tabular-nums text-zinc-500 dark:text-zinc-400">
                          {service.timeline}
                        </p>

                        <p className="mt-2 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
                          {service.description}
                        </p>

                        <ul className="mt-3.5 space-y-2">
                          {service.deliverables.map((item, dIdx) => (
                            <li
                              key={`mob-del-${dIdx}`}
                              className="flex items-start gap-2.5 text-sm leading-relaxed text-zinc-800 dark:text-zinc-300"
                            >
                              <span
                                className="mt-2 h-1 w-1 shrink-0 rounded-[1px] bg-zinc-950 dark:bg-zinc-100"
                                aria-hidden="true"
                              />
                              <span>{item}</span>
                            </li>
                          ))}
                        </ul>

                        <button
                          type="button"
                          onClick={() => onInquireService(service.title)}
                          aria-label={`Inquire about ${service.title}`}
                          className="mt-4 inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-md bg-zinc-950 px-4 py-2.5 text-xs font-medium text-white transition-[color,background-color,transform] duration-150 hover:bg-zinc-800 active:scale-[0.98] motion-reduce:transition-none motion-reduce:transform-none dark:bg-zinc-100 dark:text-zinc-950 dark:hover:bg-white"
                        >
                          <span>Inquire about this</span>
                          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Desktop: atomic grid-template-columns pillars with hover-intent & fixed inner width */}
        {serviceCount > 0 && (
          <div
            className={`reveal-frame reveal-delay-1 relative mt-8 hidden lg:block ${
              isVisible ? 'reveal-visible' : ''
            }`}
          >
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -top-2 -left-1.5 select-none font-mono text-[11px] leading-none text-zinc-950/25 dark:text-white/20"
            >
              +
            </span>
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -top-2 -right-1.5 select-none font-mono text-[11px] leading-none text-zinc-950/25 dark:text-white/20"
            >
              +
            </span>
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-2 -left-1.5 select-none font-mono text-[11px] leading-none text-zinc-950/25 dark:text-white/20"
            >
              +
            </span>
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -right-1.5 -bottom-2 select-none font-mono text-[11px] leading-none text-zinc-950/25 dark:text-white/20"
            >
              +
            </span>
            <div
              onPointerLeave={cancelHoverIntent}
              style={{
                gridTemplateColumns: portfolio.services
                  .map((_, i) => (i === safeServiceIndex ? '4.2fr' : '1fr'))
                  .join(' '),
              }}
              className="grid h-[368px] divide-x divide-zinc-950/[0.08] overflow-hidden rounded-lg bg-white ring-1 ring-zinc-950/[0.08] transition-[grid-template-columns] duration-[420ms] ease-[cubic-bezier(0.32,0.72,0,1)] [contain:layout_style_paint] motion-reduce:transition-none dark:divide-white/[0.09] dark:bg-[#111113] dark:ring-white/[0.1]"
            >
            {portfolio.services.map((service, idx) => {
              const isActive = idx === safeServiceIndex;
              return (
                <article
                  key={`${service.index}-${service.title}-${idx}`}
                  data-active={isActive ? 'true' : 'false'}
                  onPointerEnter={(e) => {
                    if (e.pointerType === 'mouse' && !isActive) {
                      scheduleHoverIntent(idx);
                    }
                  }}
                  className={`relative h-full min-w-0 overflow-hidden transition-colors duration-[400ms] ease-out motion-reduce:transition-none ${
                    isActive
                      ? 'bg-white dark:bg-[#111113]'
                      : 'bg-[#FCFCFB] hover:bg-zinc-950/[0.025] dark:bg-[#0B0B0E] dark:hover:bg-white/[0.03]'
                  }`}
                >
                  <button
                    type="button"
                    aria-expanded={false}
                    aria-label={`Expand ${service.title}`}
                    tabIndex={isActive ? -1 : 0}
                    aria-hidden={isActive || undefined}
                    onClick={() => handleSelectPillar(idx)}
                    className={`group absolute inset-0 overflow-hidden text-left transition-opacity motion-reduce:transition-none ${
                      isActive
                        ? 'pointer-events-none opacity-0 duration-[200ms] delay-0 ease-in'
                        : 'opacity-100 duration-[320ms] delay-0 ease-out'
                    }`}
                  >
                    <div
                      style={collapsedWidthPx ? { width: `${collapsedWidthPx}px` } : undefined}
                      className={
                        hasExtraServices
                          ? 'flex h-full flex-col justify-between p-4 xl:p-5'
                          : 'flex h-full w-[152px] flex-col justify-between p-6 xl:p-7'
                      }
                    >
                      <div className="flex w-full items-center justify-between gap-2">
                        <span className="font-mono text-xs tabular-nums text-zinc-500 transition-colors group-hover:text-zinc-950 dark:text-zinc-400 dark:group-hover:text-zinc-50">
                          {service.index}
                        </span>
                        <Plus
                          className="h-3.5 w-3.5 shrink-0 text-zinc-500 transition-colors group-hover:text-zinc-950 dark:text-zinc-400 dark:group-hover:text-zinc-50"
                          aria-hidden="true"
                        />
                      </div>

                      <div>
                        <h3 className="text-[15px] font-medium leading-snug tracking-[-0.02em] text-zinc-700 transition-colors group-hover:text-zinc-950 dark:text-zinc-300 dark:group-hover:text-zinc-50">
                          {service.title}
                        </h3>
                        <p className="mt-2 font-mono text-[11px] tabular-nums text-zinc-500 dark:text-zinc-400">
                          {service.timeline}
                        </p>
                      </div>
                    </div>
                  </button>

                  <div
                    aria-hidden={!isActive}
                    inert={!isActive}
                    className={`absolute inset-0 overflow-hidden transition-opacity motion-reduce:transition-none ${
                      isActive
                        ? 'pointer-events-auto opacity-100 duration-[340ms] delay-0 ease-out'
                        : 'pointer-events-none opacity-0 duration-[220ms] delay-0 ease-in'
                    }`}
                  >
                    <div
                      style={expandedWidthPx ? { width: `${expandedWidthPx}px` } : undefined}
                      className={
                        hasExtraServices
                          ? 'flex h-full flex-col justify-between p-5 xl:p-6'
                          : 'flex h-full w-[600px] flex-col justify-between p-6 xl:w-[640px] xl:p-7'
                      }
                    >
                      <div className="flex items-center justify-between gap-4 border-b border-zinc-950/[0.08] pb-4 dark:border-white/[0.09]">
                        <div className="flex items-center gap-2 font-mono text-xs tabular-nums">
                          <span className="font-medium text-zinc-950 dark:text-zinc-50">
                            {service.index}
                          </span>
                          <span aria-hidden="true" className="text-zinc-300 dark:text-zinc-600">
                            /
                          </span>
                          <span className="text-zinc-500 dark:text-zinc-400">{service.timeline}</span>
                        </div>
                        <span
                          aria-hidden="true"
                          className="h-1.5 w-1.5 rounded-[1px] bg-zinc-950 dark:bg-zinc-100"
                        />
                      </div>

                      <div className="pt-5">
                        <h3
                          ref={(el) => {
                            panelHeadingRefs.current[idx] = el;
                          }}
                          tabIndex={-1}
                          className="text-2xl font-medium tracking-[-0.025em] text-zinc-950 focus:outline-none dark:text-zinc-50"
                        >
                          {service.title}
                        </h3>
                        <p className="mt-2.5 max-w-xl text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
                          {service.description}
                        </p>

                        <ul className="mt-5 space-y-2">
                          {service.deliverables.map((item, dIdx) => (
                            <li
                              key={`${item}-${dIdx}`}
                              className="flex items-start gap-2.5 text-sm leading-relaxed text-zinc-800 dark:text-zinc-300"
                            >
                              <span
                                className="mt-2 h-1 w-1 shrink-0 rounded-[1px] bg-zinc-950 dark:bg-zinc-100"
                                aria-hidden="true"
                              />
                              <span>{item}</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      <div className="mt-auto flex items-center justify-between border-t border-zinc-950/[0.08] pt-4 dark:border-white/[0.09]">
                        <button
                          type="button"
                          onClick={() => onInquireService(service.title)}
                          aria-label={`Inquire about ${service.title}`}
                          className="group inline-flex min-h-[40px] items-center gap-2 rounded-md bg-zinc-950 px-4 py-2 text-xs font-medium text-white transition-[color,background-color,transform] duration-150 hover:bg-zinc-800 active:scale-[0.98] motion-reduce:transition-none motion-reduce:transform-none dark:bg-zinc-100 dark:text-zinc-950 dark:hover:bg-white"
                        >
                          <span>Inquire about this</span>
                          <ArrowRight
                            className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5 motion-reduce:transition-none motion-reduce:group-hover:translate-x-0"
                            aria-hidden="true"
                          />
                        </button>

                        <span className="font-mono text-[11px] tabular-nums text-zinc-500 dark:text-zinc-400">
                          {String(idx + 1).padStart(2, '0')} /{' '}
                          {String(serviceCount).padStart(2, '0')}
                        </span>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
