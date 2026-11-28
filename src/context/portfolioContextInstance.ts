import { createContext, useContext, type Context } from 'react';
import type { PortfolioData } from '../data/portfolio';

export type SaveTarget = 'disk' | 'browser' | 'none';
export type SavedStorageMode = Exclude<SaveTarget, 'none'>;

export interface SaveResult {
  saved: boolean;
  target: SaveTarget;
  diskStatus?: number;
  diskError?: string;
}

export interface PortfolioContextValue {
  data: PortfolioData;
  hasLocalOverrides: boolean;
  lastSavedMode: SavedStorageMode | null;
  saveChanges: (nextData: PortfolioData) => Promise<SaveResult>;
  resetToDefault: () => Promise<SaveResult>;
}

const existingContext = import.meta.hot?.data?.PortfolioContext as
  | Context<PortfolioContextValue | null>
  | undefined;

export const PortfolioContext: Context<PortfolioContextValue | null> =
  existingContext ?? createContext<PortfolioContextValue | null>(null);

if (import.meta.hot) {
  import.meta.hot.dispose((data) => {
    data.PortfolioContext = PortfolioContext;
  });
}

export function usePortfolio(): PortfolioContextValue {
  const ctx = useContext(PortfolioContext);
  if (!ctx) {
    throw new Error('usePortfolio must be used inside PortfolioProvider');
  }
  return ctx;
}
