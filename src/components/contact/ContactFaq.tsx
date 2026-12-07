import { useState } from 'react';
import { Plus } from 'lucide-react';
import { useReveal } from '../../hooks/useReveal';

export interface ContactFaqProps {
  location: string;
  timezone: string;
  focusSummary: string;
}

interface FaqItem {
  id: string;
  index: string;
  question: string;
  answer: string;
}

/** Monochrome pre-qualification accordion answering common availability and freelance questions. */
export function ContactFaq({
  location,
  timezone,
  focusSummary,
}: ContactFaqProps) {
  const { ref: revealRef, isVisible } = useReveal<HTMLDivElement>({
    rootMargin: '0px 0px -16px 0px',
  });
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  const items: FaqItem[] = [
    {
      id: 'availability',
      index: '01',
      question: 'Are you available for full-time roles or freelance work?',
      answer: `I am currently completing my 486-hour BSIT OJT on-site as an IT Intern at Reliance Producer Cooperative in Carmona, Cavite (${location}, ${timezone}) and am not seeking another internship. I am available for scoped freelance builds on weekday evenings and weekends now, and for full-time Junior / Full-Stack roles starting April 2027.`,
    },
    {
      id: 'stack',
      index: '02',
      question: 'What is your primary engineering stack?',
      answer: `My core focus is ${focusSummary}, alongside TypeScript, Inertia.js, Tailwind CSS, and Supabase—paired with automated tests and live deployments on Vercel.`,
    },
    {
      id: 'handoff',
      index: '03',
      question: 'How do freelance timelines, scope, and handoff work?',
      answer:
        'Projects start with clear milestone scoping, followed by iterative builds verified across desktop and mobile viewports, and conclude with a clean Git repository and production deployment handoff.',
    },
    {
      id: 'response',
      index: '04',
      question: 'How quickly do you respond to inquiries?',
      answer: `Usually the same day — during breaks or weekday evenings and weekends (${timezone}) while I am on-site for OJT. Send an inquiry using the form above or copy my email for a quick reply.`,
    },
  ];

  return (
    <div
      ref={revealRef}
      className="relative mt-12 pt-10 sm:mt-16 sm:pt-12"
    >
      <span
        aria-hidden="true"
        className="scroll-divider-draw pointer-events-none absolute top-0 right-0 left-0 h-px bg-zinc-950/[0.08] dark:bg-white/[0.09]"
      />
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:gap-12">
        <div className={`reveal lg:col-span-4 ${isVisible ? 'reveal-visible' : ''}`}>
          <h3 className="font-mono text-[11px] uppercase tracking-[0.08em] text-zinc-500 dark:text-zinc-400">
            Common Questions
          </h3>
          <p className="mt-2.5 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
            Quick details on availability, stack focus, and how projects are scoped.
          </p>
        </div>

        <div
          className={`reveal-frame reveal-delay-1 reveal-stagger divide-y divide-zinc-950/[0.08] overflow-hidden rounded-lg bg-white ring-1 ring-zinc-950/[0.08] dark:divide-white/[0.09] dark:bg-[#111113] dark:ring-white/[0.1] lg:col-span-8 ${
            isVisible ? 'reveal-visible' : ''
          }`}
        >
          {items.map((item, idx) => {
            const isOpen = openIndex === idx;
            const panelId = `faq-panel-${item.id}`;
            return (
              <div
                key={item.id}
                className={`transition-colors duration-200 motion-reduce:transition-none ${
                  isOpen ? 'bg-white dark:bg-[#111113]' : 'bg-[#FCFCFB] dark:bg-[#0D0D10]'
                }`}
              >
                <button
                  type="button"
                  aria-expanded={isOpen}
                  aria-controls={panelId}
                  onClick={() => setOpenIndex(isOpen ? null : idx)}
                  className="flex min-h-[54px] w-full items-center justify-between gap-4 px-4 py-3.5 text-left transition-colors hover:bg-zinc-950/[0.02] dark:hover:bg-white/[0.03] sm:px-5"
                >
                  <div className="flex min-w-0 items-baseline gap-3">
                    <span className="shrink-0 font-mono text-[11px] tabular-nums text-zinc-500 dark:text-zinc-400">
                      {item.index}
                    </span>
                    <span className="text-sm font-medium tracking-[-0.015em] text-zinc-950 dark:text-zinc-50">
                      {item.question}
                    </span>
                  </div>
                  <Plus
                    aria-hidden="true"
                    className={`h-4 w-4 shrink-0 text-zinc-500 transition-transform duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] motion-reduce:transition-none dark:text-zinc-400 ${
                      isOpen ? 'rotate-45 text-zinc-950 dark:text-zinc-50' : 'rotate-0'
                    }`}
                  />
                </button>

                <div
                  id={panelId}
                  aria-hidden={!isOpen}
                  inert={!isOpen}
                  className={`grid transition-[grid-template-rows] duration-[280ms] ease-[cubic-bezier(0.32,0.72,0,1)] motion-reduce:transition-none ${
                    isOpen ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'
                  }`}
                >
                  <div className="min-h-0 overflow-hidden">
                    <div
                      className={`px-4 pb-4 pl-10 transition-opacity duration-200 motion-reduce:transition-none sm:px-5 sm:pb-5 sm:pl-11 ${
                        isOpen ? 'opacity-100' : 'opacity-0'
                      }`}
                    >
                      <p className="text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
                        {item.answer}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
