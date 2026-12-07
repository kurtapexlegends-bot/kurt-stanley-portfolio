import { lazy, Suspense } from 'react';
import type { ProjectItem } from '../../data/portfolio';

const ProjectSchematicPreview = lazy(() =>
  import('./ProjectSchematicPreview').then((m) => ({
    default: m.ProjectSchematicPreview,
  }))
);

export function LazyProjectSchematic({
  previewType,
}: {
  previewType: ProjectItem['previewType'];
}) {
  return (
    <Suspense
      fallback={
        <div
          aria-hidden="true"
          className="h-full w-full bg-zinc-50 dark:bg-zinc-900"
        />
      }
    >
      <ProjectSchematicPreview previewType={previewType} />
    </Suspense>
  );
}
