import rawDefaultPortfolio from './portfolio.json';
import {
  MAX_PORTFOLIO_BYTES,
  MAX_PROJECT_GALLERY_ITEMS,
  isValidPortfolioData,
  sanitizeAndValidatePortfolio,
  type ExperienceItem,
  type PortfolioData,
  type PreviewType,
  type ProcessStep,
  type ProjectCategory,
  type ProjectItem,
  type ProjectMediaItem,
  type ServiceItem,
  type SkillGroup,
} from './portfolioSchema';

export {
  MAX_PORTFOLIO_BYTES,
  MAX_PROJECT_GALLERY_ITEMS,
  isValidPortfolioData,
  sanitizeAndValidatePortfolio,
  type ExperienceItem,
  type PortfolioData,
  type PreviewType,
  type ProcessStep,
  type ProjectCategory,
  type ProjectItem,
  type ProjectMediaItem,
  type ServiceItem,
  type SkillGroup,
};

export const STORAGE_KEY = 'portfolio_overrides_v2';
const SCHEMA_VERSION = 2;

interface StoredEnvelope {
  version: number;
  data: PortfolioData;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function validateDefaultPortfolio(raw: unknown): PortfolioData {
  const result = sanitizeAndValidatePortfolio(raw);
  if (!result.ok) {
    throw new Error(`Default portfolio.json failed runtime schema validation: ${result.error}`);
  }
  return result.data;
}

export let defaultPortfolio: PortfolioData = import.meta.env.DEV
  ? validateDefaultPortfolio(rawDefaultPortfolio)
  : (rawDefaultPortfolio as PortfolioData);

const defaultPortfolioListeners = new Set<(next: PortfolioData) => void>();

export function subscribeDefaultPortfolio(
  listener: (next: PortfolioData) => void
): () => void {
  if (!import.meta.hot) {
    return () => {};
  }
  defaultPortfolioListeners.add(listener);
  return () => {
    defaultPortfolioListeners.delete(listener);
  };
}

if (import.meta.hot) {
  import.meta.hot.accept('./portfolio.json', (nextModule) => {
    if (!nextModule || typeof nextModule !== 'object' || !('default' in nextModule)) {
      return;
    }
    try {
      const next = validateDefaultPortfolio(nextModule.default);
      defaultPortfolio = next;
      for (const listener of defaultPortfolioListeners) {
        listener(next);
      }
    } catch (err) {
      console.error('Failed to hot-update portfolio.json:', err);
    }
  });
}

export function loadPortfolioData(): PortfolioData {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return structuredClone(defaultPortfolio);
    const parsed: unknown = JSON.parse(raw);

    if (isRecord(parsed) && parsed.version === SCHEMA_VERSION) {
      const result = sanitizeAndValidatePortfolio(parsed.data);
      if (result.ok) {
        return result.data;
      }
    }

    // Remove stale or malformed stored overrides
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Fall back to default data if storage is unavailable or corrupted.
  }
  return structuredClone(defaultPortfolio);
}

export function savePortfolioToLocal(data: PortfolioData): void {
  try {
    const envelope: StoredEnvelope = { version: SCHEMA_VERSION, data };
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(envelope));
  } catch {
    // Ignore quota errors in restricted browsing modes.
  }
}

export function clearLocalPortfolio(): void {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore storage access errors.
  }
}
