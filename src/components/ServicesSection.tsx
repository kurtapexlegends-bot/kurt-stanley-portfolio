import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
} from 'react';
import { ArrowRight, Check, Plus } from 'lucide-react';
import { usePortfolio } from '../context/PortfolioContext';
import { useReveal } from '../hooks/useReveal';

interface ServicesSectionProps {
  onInquireService: (serviceTitle: string) => void;
}

export function ServicesSection({ onInquireService }: ServicesSectionProps) {
  const { data: portfolio } = usePortfolio();
  const { ref: revealRef, isVisible } = useReveal<HTMLDivElement>();

  const [activeServiceIndex, setActiveServiceIndex] = useState(0);
  const [mobileOpenIndex, setMobileOpenIndex] = useState<number | null>(0);
  const [indicator, setIndicator] = useState<{
    top: number;
    bottom: number;
    ready: boolean;
    animateMove: boolean;
  }>({ top: 0, bottom: 0, ready: false, animateMove: false });

  const tabContainerRef = useRef<HTMLDivElement>(null);
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const wasReadyRef = useRef(false);
  const updateIndicatorRef = useRef<() => void>(() => {});

  const serviceCount = portfolio.services.length;
  const safeServiceIndex =
    serviceCount > 0 ? Math.min(activeServiceIndex, serviceCount - 1) : 0;
  const safeMobileOpenIndex =
    mobileOpenIndex !== null && mobileOpenIndex < serviceCount
      ? mobileOpenIndex
      : null;
  const activeService = portfolio.services[safeServiceIndex];

  const updateIndicator = useCallback(() => {
    const containerEl = tabContainerRef.current;
    const activeTab = tabRefs.current[safeServiceIndex];
    if (!containerEl || !activeTab || activeTab.offsetHeight === 0) {
      wasReadyRef.current = false;
      setIndicator((prev) =>
        prev.ready ? { ...prev, ready: false, animateMove: false } : prev
      );
      return;
    }
    const top = activeTab.offsetTop;
    const bottom = Math.max(
      0,
      containerEl.clientHeight - activeTab.offsetTop - activeTab.offsetHeight
    );
    const animateMove = wasReadyRef.current;
    wasReadyRef.current = true;
    setIndicator({
      top,
      bottom,
      ready: true,
      animateMove,
    });
  }, [safeServiceIndex]);

  useLayoutEffect(() => {
    updateIndicatorRef.current = updateIndicator;
    updateIndicator();
  }, [updateIndicator, serviceCount]);

  useEffect(() => {
    const handleIndicatorSync = () => updateIndicatorRef.current();
    window.addEventListener('resize', handleIndicatorSync);

    let observer: ResizeObserver | undefined;
    if (typeof ResizeObserver !== 'undefined' && tabContainerRef.current) {
      observer = new ResizeObserver(handleIndicatorSync);
      observer.observe(tabContainerRef.current);
    }

    let cancelled = false;
    if (document.fonts?.ready) {
      document.fonts.ready.then(() => {
        if (!cancelled) updateIndicatorRef.current();
      });
    }

    return () => {
      cancelled = true;
      window.removeEventListener('resize', handleIndicatorSync);
      observer?.disconnect();
    };
  }, []);

  const handleTabKeyDown = (
    e: ReactKeyboardEvent<HTMLButtonElement>,
    idx: number
  ) => {
    if (serviceCount <= 1) return;

    let nextIdx: number | null = null;
    if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
      nextIdx = (idx + 1) % serviceCount;
    } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
      nextIdx = (idx - 1 + serviceCount) % serviceCount;
    } else if (e.key === 'Home') {
      nextIdx = 0;
    } else if (e.key === 'End') {
      nextIdx = serviceCount - 1;
    }

    if (nextIdx !== null) {
      e.preventDefault();
      setActiveServiceIndex(nextIdx);
      tabRefs.current[nextIdx]?.focus();
    }
  };

  return (
    <section
      id="services"
      className="border-b border-zinc-950/[0.08] bg-[#FCFCFB] py-12 sm:py-20"
    >
      <div
        ref={revealRef}
        className={`reveal mx-auto max-w-5xl px-5 sm:px-6 ${isVisible ? 'reveal-visible' : ''}`}
      >
        <div className="border-b border-zinc-950/[0.08] pb-6 sm:pb-8">
          <h2 className="text-2xl font-medium tracking-[-0.025em] text-zinc-950 sm:text-3xl">
            Services
          </h2>
        </div>

        {portfolio.services.length > 0 && (
          <div className="divide-y divide-zinc-950/[0.08] border-b border-zinc-950/[0.08] lg:hidden">
            {portfolio.services.map((service, idx) => {
              const isOpen = idx === safeMobileOpenIndex;
              const mobilePanelId = `mobile-service-panel-${idx}`;
              return (
                <div key={`mob-${service.index}-${service.title}-${idx}`}>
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
                    className="flex min-h-[56px] w-full items-center justify-between gap-4 py-4 text-left"
                  >
                    <div className="min-w-0">
                      <span className="block font-mono text-[11px] tabular-nums text-zinc-500">
                        {service.timeline}
                      </span>
                      <span
                        className={`mt-0.5 block text-base font-medium tracking-[-0.015em] ${
                          isOpen ? 'text-zinc-950' : 'text-zinc-700'
                        }`}
                      >
                        {service.title}
                      </span>
                    </div>
                    <Plus
                      aria-hidden="true"
                      className={`h-4 w-4 shrink-0 text-zinc-500 transition-transform duration-200 motion-reduce:transition-none ${
                        isOpen ? 'rotate-45 text-zinc-950' : 'rotate-0'
                      }`}
                    />
                  </button>

                  <div
                    id={mobilePanelId}
                    aria-hidden={!isOpen}
                    inert={!isOpen}
                    className={`grid transition-[grid-template-rows] duration-[220ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
                      isOpen ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'
                    }`}
                  >
                    <div className="min-h-0 overflow-hidden">
                      <div
                        className={`pb-5 transition-opacity duration-[220ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
                          isOpen ? 'opacity-100' : 'opacity-0'
                        }`}
                      >
                        <p className="text-sm leading-relaxed text-zinc-600">
                          {service.description}
                        </p>

                        <ul className="mt-4 space-y-2">
                          {service.deliverables.map((item, dIdx) => (
                            <li
                              key={`mob-del-${dIdx}`}
                              className="flex items-start gap-2.5 text-sm leading-relaxed text-zinc-800"
                            >
                              <Check
                                className="mt-1 h-3.5 w-3.5 shrink-0 text-zinc-950"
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
                          className="mt-5 inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-md bg-zinc-950 px-4 py-2.5 text-xs font-medium text-white transition-colors hover:bg-zinc-800 active:scale-[0.98]"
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

        {activeService && (
          <div className="hidden lg:mt-8 lg:grid lg:grid-cols-12 lg:items-start lg:gap-10">
            <div className="lg:col-span-5">
              <div
                ref={tabContainerRef}
                className="relative border-y border-zinc-950/[0.08]"
              >
                <div
                  aria-hidden="true"
                  className={`pointer-events-none absolute inset-0 bg-zinc-950/[0.03] motion-reduce:transition-none ${
                    indicator.animateMove
                      ? 'transition-[clip-path,opacity] duration-[220ms] ease-[cubic-bezier(0.22,1,0.36,1)]'
                      : 'transition-opacity duration-150 ease-out'
                  }`}
                  style={{
                    clipPath: `inset(${indicator.top}px 0px ${indicator.bottom}px 0px)`,
                    opacity: indicator.ready ? 1 : 0,
                  }}
                />
                <span
                  aria-hidden="true"
                  className={`pointer-events-none absolute top-0 bottom-0 left-0 w-[2px] bg-zinc-950 motion-reduce:transition-none ${
                    indicator.animateMove
                      ? 'transition-[clip-path,opacity] duration-[220ms] ease-[cubic-bezier(0.22,1,0.36,1)]'
                      : 'transition-opacity duration-150 ease-out'
                  }`}
                  style={{
                    clipPath: `inset(${indicator.top + 12}px 0px ${indicator.bottom + 12}px 0px)`,
                    opacity: indicator.ready ? 1 : 0,
                  }}
                />

                <div
                  role="tablist"
                  aria-orientation="vertical"
                  aria-label="Service engagements"
                  className="relative divide-y divide-zinc-950/[0.08]"
                >
                  {portfolio.services.map((service, idx) => {
                    const isSelected = idx === safeServiceIndex;
                    return (
                      <button
                        key={`${service.index}-${service.title}-${idx}`}
                        ref={(el) => {
                          tabRefs.current[idx] = el;
                        }}
                        id={`service-tab-${idx}`}
                        type="button"
                        role="tab"
                        aria-selected={isSelected}
                        aria-controls="service-panel"
                        tabIndex={isSelected ? 0 : -1}
                        onClick={() => setActiveServiceIndex(idx)}
                        onKeyDown={(e) => handleTabKeyDown(e, idx)}
                        className="group relative z-10 flex min-h-[56px] w-full items-start justify-between gap-4 py-4 pr-3 pl-4 text-left transition-colors motion-reduce:transition-none hover:bg-zinc-950/[0.015] sm:py-5"
                      >
                        <span
                          className={`text-sm font-medium tracking-[-0.015em] transition-colors motion-reduce:transition-none sm:text-[15px] ${
                            isSelected
                              ? 'text-zinc-950'
                              : 'text-zinc-600 group-hover:text-zinc-950'
                          }`}
                        >
                          {service.title}
                        </span>

                        <span
                          className={`mt-0.5 shrink-0 font-mono text-[11px] tabular-nums transition-colors motion-reduce:transition-none ${
                            isSelected ? 'text-zinc-700' : 'text-zinc-600'
                          }`}
                        >
                          {service.timeline}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div
              id="service-panel"
              role="tabpanel"
              aria-labelledby={`service-tab-${safeServiceIndex}`}
              className="rounded-lg bg-white p-5 ring-1 ring-zinc-950/[0.07] sm:p-7 lg:col-span-7"
            >
              <div
                key={`${activeService.index}-${activeService.title}-${safeServiceIndex}`}
                className="drawer-content-fade motion-reduce:animate-none"
              >
                <p className="font-mono text-xs tabular-nums text-zinc-500">
                  {activeService.timeline}
                </p>

                <h3 className="mt-2.5 text-xl font-medium tracking-[-0.02em] text-zinc-950 sm:text-2xl">
                  {activeService.title}
                </h3>

                <p className="mt-2.5 text-sm leading-relaxed text-zinc-600 sm:text-[15px]">
                  {activeService.description}
                </p>

                <div className="mt-5 border-t border-zinc-950/[0.08] pt-5">
                  <ul className="space-y-2.5">
                    {activeService.deliverables.map((item, idx) => (
                      <li
                        key={`${item}-${idx}`}
                        className="flex items-start gap-2.5 text-sm leading-relaxed text-zinc-800"
                      >
                        <Check
                          className="mt-1 h-3.5 w-3.5 shrink-0 text-zinc-950"
                          aria-hidden="true"
                        />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-6 border-t border-zinc-950/[0.08] pt-5">
                  <button
                    type="button"
                    onClick={() => onInquireService(activeService.title)}
                    aria-label={`Inquire about ${activeService.title}`}
                    className="group inline-flex min-h-[44px] items-center gap-2 rounded-md bg-zinc-950 px-4 py-2.5 text-xs font-medium text-white transition-[color,background-color,box-shadow,transform] duration-150 ease-out hover:bg-zinc-800 active:scale-[0.98] motion-reduce:transition-none motion-reduce:transform-none"
                  >
                    <span>Inquire about this</span>
                    <ArrowRight
                      className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5 motion-reduce:transition-none motion-reduce:group-hover:translate-x-0"
                      aria-hidden="true"
                    />
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
