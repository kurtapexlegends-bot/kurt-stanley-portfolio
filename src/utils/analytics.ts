import { track } from '@vercel/analytics';

export type AnalyticsEventProps = Record<string, string | number | boolean>;

export function trackEvent(name: string, props?: AnalyticsEventProps): void {
  if (!import.meta.env.PROD) return;
  try {
    track(name, props);
  } catch {
    // Ignore errors when analytics is blocked by ad-blockers or privacy extensions.
  }
}
