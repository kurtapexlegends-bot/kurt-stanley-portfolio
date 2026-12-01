import { ArrowUpRight } from 'lucide-react';
import type { ProjectItem } from '../../data/portfolio';
import { safeHref } from '../../utils/url';
import { ProjectSchematicPreview } from '../projects/ProjectSchematicPreview';
import {
  markProjectImageFailed,
  useSharedFailedImages,
} from '../projects/sharedFailedImages';

export interface HeroMobileFeaturedRowProps {
  project: ProjectItem;
  onSelectProject?: (project: ProjectItem) => void;
}

function splitProjectTitle(title: string): {
  shortTitle: string;
  subtitle: string;
} {
  const parts = title.split(/\s+[—–]\s+/);
  return {
    shortTitle: parts[0] || title,
    subtitle: parts.slice(1).join(' — '),
  };
}

/** Compact mobile/tablet hero strip for the latest featured build. */
export function HeroMobileFeaturedRow({
  project,
  onSelectProject,
}: HeroMobileFeaturedRowProps) {
  const failedImages = useSharedFailedImages();
  const { shortTitle, subtitle } = splitProjectTitle(project.title);
  const imageSrc = safeHref(project.imageUrl, { httpsOrRootOnly: true });
  const showThumb = Boolean(imageSrc && !failedImages[project.id]);

  const handleOpen = () => {
    if (onSelectProject) {
      onSelectProject(project);
      return;
    }
    const reducedMotion =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    document.getElementById('work')?.scrollIntoView({
      behavior: reducedMotion ? 'auto' : 'smooth',
    });
  };

  return (
    <button
      type="button"
      onClick={handleOpen}
      aria-label={`Open latest build: ${shortTitle}`}
      className="group flex min-h-[68px] w-full items-center gap-3 rounded-lg bg-white p-2.5 text-left ring-1 ring-zinc-950/[0.08] transition-[background-color,box-shadow,transform] duration-150 ease-out hover:bg-zinc-50 hover:ring-zinc-950/20 active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-950 motion-reduce:transition-none motion-reduce:transform-none dark:bg-[#111113] dark:ring-white/[0.1] dark:hover:bg-zinc-900/70 dark:hover:ring-white/20 dark:focus-visible:outline-zinc-100"
    >
      <div className="h-12 w-[76px] shrink-0 overflow-hidden rounded-md bg-zinc-50 ring-1 ring-zinc-950/[0.08] dark:bg-zinc-900 dark:ring-white/[0.1] sm:h-14 sm:w-[96px]">
        {showThumb ? (
          <img
            src={imageSrc}
            alt=""
            width={1280}
            height={800}
            loading="eager"
            decoding="async"
            fetchPriority="high"
            onError={() => markProjectImageFailed(project.id)}
            className="h-full w-full object-cover object-top"
          />
        ) : (
          <ProjectSchematicPreview previewType={project.previewType} />
        )}
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.08em] tabular-nums text-zinc-500 dark:text-zinc-400">
          <span className="shrink-0 whitespace-nowrap">Latest</span>
          <span aria-hidden="true" className="shrink-0 text-zinc-300 dark:text-zinc-600">
            ·
          </span>
          <span className="truncate">{project.category}</span>
          <span aria-hidden="true" className="shrink-0 text-zinc-300 dark:text-zinc-600">
            ·
          </span>
          <span className="shrink-0 whitespace-nowrap">{project.year}</span>
        </div>
        <div className="mt-0.5 truncate text-sm font-medium tracking-[-0.015em] text-zinc-950 dark:text-zinc-50">
          {shortTitle}
        </div>
        <p className="truncate text-xs leading-snug text-zinc-600 dark:text-zinc-400">
          {subtitle || project.summary}
        </p>
      </div>

      <span
        aria-hidden="true"
        className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-zinc-500 transition-[color,transform] duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-zinc-950 motion-reduce:transition-none motion-reduce:transform-none dark:text-zinc-400 dark:group-hover:text-zinc-50"
      >
        <ArrowUpRight className="h-4 w-4" />
      </span>
    </button>
  );
}
