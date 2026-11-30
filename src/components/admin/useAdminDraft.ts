import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
} from 'react';
import { usePortfolio } from '../../context/PortfolioContext';
import { defaultPortfolio, type PortfolioData } from '../../data/portfolio';
import type { EditorStatus } from './AdminHeader';
import {
  getTabForErrorKey,
  parsePortfolioImportFile,
  validatePortfolioDraft,
  type AdminDialogKind,
  type EditorTab,
} from './adminShared';

interface UseAdminDraftOptions {
  onLock: () => void;
  onViewSite: () => void;
  clearSessionHash: () => void;
}

export function useAdminDraft({
  onLock,
  onViewSite,
  clearSessionHash,
}: UseAdminDraftOptions) {
  const { data, saveChanges, resetToDefault, lastSavedMode, hasLocalOverrides } =
    usePortfolio();
  const [draft, setDraft] = useState<PortfolioData>(() => structuredClone(data));
  const [draftRevision, setDraftRevision] = useState(0);
  const [activeTab, setActiveTab] = useState<EditorTab>('profile');
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [showValidation, setShowValidation] = useState(false);
  const [status, setStatus] = useState<EditorStatus>(null);
  const [dialogKind, setDialogKind] = useState<AdminDialogKind>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const dialogOpenRef = useRef(false);
  const dialogOpenerRef = useRef<HTMLElement | null>(null);
  const statusRef = useRef<HTMLDivElement>(null);
  const draftVersionRef = useRef(0);
  const saveCancelledRef = useRef(false);

  const allErrors = useMemo(() => validatePortfolioDraft(draft), [draft]);
  const visibleErrors = showValidation ? allErrors : {};
  const activeErrorCount = Object.keys(visibleErrors).length;

  const errorCountsByTab = useMemo(() => {
    const counts: Record<EditorTab, number> = {
      profile: 0,
      projects: 0,
      services: 0,
      experience: 0,
      contact: 0,
      inquiries: 0,
    };
    if (!showValidation) return counts;
    for (const key of Object.keys(allErrors)) {
      counts[getTabForErrorKey(key)] += 1;
    }
    return counts;
  }, [allErrors, showValidation]);

  useEffect(() => {
    if (!dirty) {
      setDraft(structuredClone(data));
    }
  }, [data, dirty]);

  useEffect(() => {
    if (!dirty) return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [dirty]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (dialogKind && !dialog.open) dialog.showModal();
    else if (!dialogKind && dialog.open) dialog.close();
  }, [dialogKind]);

  const saveShortcutRef = useRef<() => void>(() => {});

  const closeDialog = (restoreFocus = true, cancelInFlightSave = false) => {
    if (cancelInFlightSave) {
      saveCancelledRef.current = true;
    }
    if (!dialogOpenRef.current && !dialogRef.current?.open) return;
    dialogOpenRef.current = false;
    const opener = dialogOpenerRef.current;
    dialogOpenerRef.current = null;
    setDialogKind(null);
    if (dialogRef.current?.open) {
      dialogRef.current.close();
    }
    if (restoreFocus) requestAnimationFrame(() => opener?.focus());
  };

  const openDialog = (kind: Exclude<AdminDialogKind, null>) => {
    dialogOpenRef.current = true;
    dialogOpenerRef.current = document.activeElement as HTMLElement | null;
    setDialogKind(kind);
  };

  const updateDraft = (updater: (prev: PortfolioData) => PortfolioData) => {
    draftVersionRef.current += 1;
    setDraft((prev) => updater(prev));
    setDirty(true);
    setStatus(null);
  };

  const focusFirstInvalid = (errors: Record<string, string>) => {
    const firstKey = Object.keys(errors)[0];
    if (!firstKey) return;
    const targetTab = getTabForErrorKey(firstKey);
    setActiveTab(targetTab);
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        const panel = document.getElementById(`tabpanel-${targetTab}`);
        panel?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
      });
    });
  };

  const handleSave = async (
    onBeforeFocusInvalid?: () => void
  ): Promise<boolean> => {
    const errors = validatePortfolioDraft(draft);
    const errorCount = Object.keys(errors).length;
    if (errorCount > 0) {
      onBeforeFocusInvalid?.();
      setShowValidation(true);
      focusFirstInvalid(errors);
      setStatus({
        kind: 'error',
        text: `Fix ${errorCount} highlighted field${errorCount === 1 ? '' : 's'} before saving.`,
      });
      return false;
    }

    const saveVersion = draftVersionRef.current;
    const draftToSave = draft;
    setSaving(true);
    try {
      const result = await saveChanges(draftToSave);
      if (!result.saved) {
        setStatus({
          kind: 'error',
          text: result.diskError
            ? `Save rejected (${result.diskStatus ?? 'error'}): ${result.diskError}`
            : 'Save failed. Retry or use Export JSON to back up your edits.',
        });
        return false;
      }

      if (draftVersionRef.current === saveVersion) {
        setDirty(false);
        setShowValidation(false);
        setStatus({
          kind: 'success',
          text:
            result.target === 'disk'
              ? 'Saved to portfolio.json'
              : 'Saved to browser storage (disk unavailable)',
        });
      }
      return true;
    } catch {
      setStatus({
        kind: 'error',
        text: 'Save failed. Retry or use Export JSON to back up your edits.',
      });
      return false;
    } finally {
      setSaving(false);
    }
  };

  const handleExport = () => {
    const blob = new Blob([`${JSON.stringify(draft, null, 2)}\n`], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'portfolio.json';
    a.click();
    URL.revokeObjectURL(url);
    setStatus({ kind: 'success', text: 'Exported portfolio.json' });
  };

  const handleImport = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    const result = await parsePortfolioImportFile(file);
    if (!result.ok) {
      setStatus({ kind: 'error', text: result.error });
      return;
    }

    const errorCount = Object.keys(result.errors).length;
    if (errorCount > 0) {
      draftVersionRef.current += 1;
      setDraft(result.data);
      setDraftRevision((r) => r + 1);
      setDirty(true);
      setShowValidation(true);
      focusFirstInvalid(result.errors);
      setStatus({
        kind: 'error',
        text: `Imported with ${errorCount} validation issue${errorCount === 1 ? '' : 's'} — fix highlighted fields before saving.`,
      });
      return;
    }

    draftVersionRef.current += 1;
    const importVersion = draftVersionRef.current;
    setDraft(result.data);
    setDraftRevision((r) => r + 1);
    try {
      const saveResult = await saveChanges(result.data);
      if (!saveResult.saved) {
        setDirty(true);
        setStatus({
          kind: 'error',
          text: saveResult.diskError
            ? `Imported into editor, but disk save rejected (${saveResult.diskStatus ?? 'error'}): ${saveResult.diskError}`
            : 'Imported into editor, but saving failed. Try Save Changes again.',
        });
        return;
      }

      if (draftVersionRef.current === importVersion) {
        setDirty(false);
        setShowValidation(false);
        setStatus({
          kind: 'success',
          text:
            saveResult.target === 'disk'
              ? 'Imported and saved to portfolio.json'
              : 'Imported and saved to browser storage (disk unavailable)',
        });
      }
    } catch {
      setDirty(true);
      setStatus({
        kind: 'error',
        text: 'Imported into editor, but saving failed. Try Save Changes again.',
      });
    }
  };

  const executeReset = async () => {
    closeDialog(false, true);
    draftVersionRef.current += 1;
    const resetVersion = draftVersionRef.current;
    try {
      const resetResult = await resetToDefault();
      if (!resetResult.saved) {
        setStatus({
          kind: 'error',
          text: resetResult.diskError
            ? `Reset rejected (${resetResult.diskStatus ?? 'error'}): ${resetResult.diskError}`
            : 'Reset failed. Please try again.',
        });
        return;
      }

      if (draftVersionRef.current === resetVersion) {
        setDraft(structuredClone(defaultPortfolio));
        setDraftRevision((r) => r + 1);
        setDirty(false);
        setShowValidation(false);
        setStatus({
          kind: 'success',
          text:
            resetResult.target === 'disk'
              ? 'Reset portfolio.json to defaults'
              : 'Reset browser storage to defaults (disk unavailable)',
        });
      }
    } catch {
      setStatus({ kind: 'error', text: 'Reset failed. Please try again.' });
    } finally {
      requestAnimationFrame(() => statusRef.current?.focus());
    }
  };

  const lockImmediate = () => {
    clearSessionHash();
    onLock();
  };

  useLayoutEffect(() => {
    saveShortcutRef.current = () => {
      if (saving || dialogKind !== null) return;
      void handleSave();
    };
  });

  useEffect(() => {
    const onKeyDown = (e: globalThis.KeyboardEvent) => {
      if (!(e.metaKey || e.ctrlKey) || e.altKey || e.shiftKey) return;
      if (e.key.toLowerCase() !== 's') return;
      e.preventDefault();
      saveShortcutRef.current();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleDiscardLeave = (action: 'leave-view' | 'leave-lock') => {
    setDirty(false);
    closeDialog(false, true);
    if (action === 'leave-view') onViewSite();
    else lockImmediate();
  };

  const handleSaveAndLeave = async (action: 'leave-view' | 'leave-lock') => {
    saveCancelledRef.current = false;
    let validationFailed = false;
    const ok = await handleSave(() => {
      validationFailed = true;
      closeDialog(false);
    });
    if (saveCancelledRef.current) return;
    if (!ok) {
      closeDialog(false);
      if (!validationFailed) {
        requestAnimationFrame(() => statusRef.current?.focus());
      }
      return;
    }
    closeDialog(false);
    if (action === 'leave-view') onViewSite();
    else lockImmediate();
  };

  return {
    draft,
    draftRevision,
    activeTab,
    setActiveTab,
    dirty,
    saving,
    visibleErrors,
    errorCountsByTab,
    activeErrorCount,
    status,
    dialogKind,
    lastSavedMode,
    hasLocalOverrides,
    fileInputRef,
    dialogRef,
    statusRef,
    openDialog,
    closeDialog,
    updateDraft,
    handleSave,
    handleExport,
    handleImport,
    executeReset,
    lockImmediate,
    handleDiscardLeave,
    handleSaveAndLeave,
  };
}
