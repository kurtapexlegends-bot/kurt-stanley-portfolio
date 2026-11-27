import { useSyncExternalStore } from 'react';

let failedImageMap: Record<string, boolean> = {};
const listeners = new Set<() => void>();

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getSnapshot(): Record<string, boolean> {
  return failedImageMap;
}

export function markProjectImageFailed(projectId: string): void {
  if (!projectId || failedImageMap[projectId]) return;
  failedImageMap = { ...failedImageMap, [projectId]: true };
  for (const listener of listeners) {
    listener();
  }
}

export function useSharedFailedImages(): Record<string, boolean> {
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}
