import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  clearLocalPortfolio,
  defaultPortfolio,
  loadPortfolioData,
  sanitizeAndValidatePortfolio,
  savePortfolioToLocal,
  STORAGE_KEY,
  subscribeDefaultPortfolio,
  type PortfolioData,
} from '../data/portfolio';
import {
  PortfolioContext,
  usePortfolio,
  type PortfolioContextValue,
  type SavedStorageMode,
  type SaveResult,
  type SaveTarget,
} from './portfolioContextInstance';

export {
  usePortfolio,
  type PortfolioContextValue,
  type SavedStorageMode,
  type SaveResult,
  type SaveTarget,
};

interface DiskSaveResponse {
  ok: boolean;
  unreachable?: boolean;
  status?: number;
  error?: string;
}

async function trySaveToDevDisk(nextData: PortfolioData): Promise<DiskSaveResponse> {
  if (!import.meta.env.DEV) return { ok: false, unreachable: true, status: 0 };

  try {
    const { getUnlockedHash } = await import('../utils/auth');
    const keyHash = getUnlockedHash();
    if (!keyHash) {
      return {
        ok: false,
        status: 401,
        error: 'Editor session is locked. Unlock again to save to disk.',
      };
    }

    const res = await fetch('/__kurtaccess/save', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ keyHash, data: nextData }),
    });

    if (res.status === 404) {
      return { ok: false, unreachable: true, status: 404 };
    }

    let json: { ok?: boolean; savedToDisk?: boolean; error?: string } | null = null;
    try {
      json = (await res.json()) as {
        ok?: boolean;
        savedToDisk?: boolean;
        error?: string;
      };
    } catch {
      json = null;
    }

    if (res.ok && json?.ok && json?.savedToDisk) {
      return { ok: true, status: res.status };
    }

    return {
      ok: false,
      status: res.status,
      error:
        typeof json?.error === 'string' && json.error.trim()
          ? json.error
          : `Disk save failed (HTTP ${res.status})`,
    };
  } catch {
    return { ok: false, unreachable: true, status: 0 };
  }
}

export function PortfolioProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<PortfolioData>(() =>
    import.meta.env.DEV ? loadPortfolioData() : structuredClone(defaultPortfolio)
  );
  const [lastSavedMode, setLastSavedMode] = useState<SavedStorageMode | null>(null);
  const [hasLocalOverrides, setHasLocalOverrides] = useState<boolean>(() => {
    if (!import.meta.env.DEV) return false;
    try {
      return Boolean(window.localStorage.getItem(STORAGE_KEY));
    } catch {
      return false;
    }
  });

  useEffect(() => {
    document.title = `${data.profile.name} — ${data.profile.role}`;
  }, [data.profile.name, data.profile.role]);

  useEffect(() => {
    if (!import.meta.env.DEV) return;
    return subscribeDefaultPortfolio((next) => {
      try {
        if (window.localStorage.getItem(STORAGE_KEY)) return;
      } catch {
        // Ignore storage read errors and apply updated default data.
      }
      setData(structuredClone(next));
    });
  }, []);

  const saveChanges = useCallback(async (nextData: PortfolioData): Promise<SaveResult> => {
    if (!import.meta.env.DEV) {
      return { saved: false, target: 'none' };
    }

    const validation = sanitizeAndValidatePortfolio(nextData);
    if (!validation.ok) {
      return {
        saved: false,
        target: 'none',
        diskStatus: 400,
        diskError: validation.error,
      };
    }

    const cleanData = validation.data;
    const disk = await trySaveToDevDisk(cleanData);
    if (disk.ok) {
      clearLocalPortfolio();
      setData(cleanData);
      setHasLocalOverrides(false);
      setLastSavedMode('disk');
      return { saved: true, target: 'disk' };
    }

    if (!disk.unreachable) {
      return {
        saved: false,
        target: 'none',
        diskStatus: disk.status,
        diskError: disk.error,
      };
    }

    setData(cleanData);
    savePortfolioToLocal(cleanData);
    setHasLocalOverrides(true);
    setLastSavedMode('browser');
    return { saved: true, target: 'browser' };
  }, []);

  const resetToDefault = useCallback(async (): Promise<SaveResult> => {
    if (!import.meta.env.DEV) {
      return { saved: false, target: 'none' };
    }

    const clean = structuredClone(defaultPortfolio);
    const disk = await trySaveToDevDisk(clean);
    if (disk.ok) {
      clearLocalPortfolio();
      setData(clean);
      setHasLocalOverrides(false);
      setLastSavedMode('disk');
      return { saved: true, target: 'disk' };
    }

    if (!disk.unreachable) {
      return {
        saved: false,
        target: 'none',
        diskStatus: disk.status,
        diskError: disk.error,
      };
    }

    clearLocalPortfolio();
    setData(clean);
    setHasLocalOverrides(false);
    setLastSavedMode('browser');
    return { saved: true, target: 'browser' };
  }, []);

  const value = useMemo<PortfolioContextValue>(
    () => ({
      data,
      hasLocalOverrides,
      lastSavedMode,
      saveChanges,
      resetToDefault,
    }),
    [data, hasLocalOverrides, lastSavedMode, saveChanges, resetToDefault]
  );

  return (
    <PortfolioContext.Provider value={value}>
      {children}
    </PortfolioContext.Provider>
  );
}
