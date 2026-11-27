import { useRef, type KeyboardEvent } from 'react';
import { clearUnlockedHash } from '../../utils/auth';
import { AdminHeader } from './AdminHeader';
import { AdminConfirmDialog, type EditorTab } from './adminShared';
import { ContactEditor } from './ContactEditor';
import { ExperienceEditor } from './ExperienceEditor';
import { ProfileEditor } from './ProfileEditor';
import { ProjectsEditor } from './ProjectsEditor';
import { ServicesEditor } from './ServicesEditor';
import { useAdminDraft } from './useAdminDraft';

interface AdminEditorProps {
  onLock: () => void;
  onViewSite: () => void;
}

const TABS: Array<{ id: EditorTab; num: string; label: string }> = [
  { id: 'profile', num: '01', label: 'Profile & Hero' },
  { id: 'projects', num: '02', label: 'Projects' },
  { id: 'services', num: '03', label: 'Services & Process' },
  { id: 'experience', num: '04', label: 'Experience & Skills' },
  { id: 'contact', num: '05', label: 'Contact & Links' },
];

const SECONDARY_BTN_CLASS =
  'inline-flex min-h-[44px] items-center gap-1.5 rounded-md bg-white px-3 py-1.5 text-xs font-medium text-[#09090B] ring-1 ring-zinc-950/[0.14] transition-colors hover:ring-[#09090B] sm:min-h-[36px]';

export function AdminEditor({ onLock, onViewSite }: AdminEditorProps) {
  const tabRefs = useRef<Partial<Record<EditorTab, HTMLButtonElement | null>>>({});
  const {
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
  } = useAdminDraft({
    onLock,
    onViewSite,
    clearSessionHash: clearUnlockedHash,
  });

  const handleTabKeyDown = (e: KeyboardEvent<HTMLButtonElement>, idx: number) => {
    const keyMap: Record<string, number> = {
      ArrowRight: (idx + 1) % TABS.length,
      ArrowDown: (idx + 1) % TABS.length,
      ArrowLeft: (idx - 1 + TABS.length) % TABS.length,
      ArrowUp: (idx - 1 + TABS.length) % TABS.length,
      Home: 0,
      End: TABS.length - 1,
    };
    const nextIdx = keyMap[e.key];
    if (nextIdx === undefined) return;
    e.preventDefault();
    const nextTab = TABS[nextIdx];
    setActiveTab(nextTab.id);
    tabRefs.current[nextTab.id]?.focus();
  };

  return (
    <div className="min-h-screen bg-[#FCFCFB] text-[#09090B]">
      <AdminHeader
        status={status}
        dirty={dirty}
        saving={saving}
        activeErrorCount={activeErrorCount}
        secondaryBtnClass={SECONDARY_BTN_CLASS}
        statusRef={statusRef}
        fileInputRef={fileInputRef}
        onSave={() => {
          void handleSave();
        }}
        onViewSite={() => (dirty ? openDialog('leave-view') : onViewSite())}
        onExport={handleExport}
        onImport={handleImport}
        onReset={() => openDialog('reset')}
        onLock={() => (dirty ? openDialog('leave-lock') : lockImmediate())}
      />

      <div className="mx-auto grid max-w-6xl grid-cols-1 gap-6 px-4 py-6 sm:px-6 lg:grid-cols-12 lg:gap-8 lg:py-8">
        <aside className="lg:col-span-3">
          <div
            role="tablist"
            aria-label="Editor sections"
            className="flex flex-wrap gap-1.5 p-0.5 lg:flex-col lg:gap-1.5 lg:p-0"
          >
            {TABS.map((tab, idx) => {
              const active = activeTab === tab.id;
              const errCount = errorCountsByTab[tab.id];
              return (
                <button
                  key={tab.id}
                  ref={(el) => {
                    tabRefs.current[tab.id] = el;
                  }}
                  id={`tab-${tab.id}`}
                  role="tab"
                  type="button"
                  aria-selected={active}
                  aria-controls={`tabpanel-${tab.id}`}
                  tabIndex={active ? 0 : -1}
                  onClick={() => setActiveTab(tab.id)}
                  onKeyDown={(e) => handleTabKeyDown(e, idx)}
                  className={`flex min-h-[44px] shrink-0 items-center justify-between gap-2 rounded-md bg-white px-3.5 py-2 text-left text-xs transition-colors lg:w-full ${
                    active
                      ? 'font-semibold text-[#09090B] ring-1 ring-[#09090B]'
                      : 'font-medium text-zinc-700 ring-1 ring-zinc-950/[0.08] hover:text-[#09090B] hover:ring-zinc-950/25'
                  }`}
                >
                  <span className="inline-flex items-center gap-2 whitespace-nowrap">
                    <span className="font-mono text-[11px] tabular-nums text-zinc-600">
                      {tab.num}.
                    </span>
                    <span>{tab.label}</span>
                  </span>
                  {errCount > 0 && (
                    <span
                      aria-label={`${errCount} error${errCount === 1 ? '' : 's'}`}
                      className="rounded bg-red-50 px-1.5 py-0.5 font-mono text-[11px] font-semibold tabular-nums text-red-700 ring-1 ring-red-700/20"
                    >
                      {errCount}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <div className="mt-4 hidden rounded-lg bg-white p-4 text-xs leading-relaxed text-zinc-600 ring-1 ring-zinc-950/[0.08] lg:block">
            <p className="font-semibold text-[#09090B]">How saving works</p>
            <p className="mt-1.5">
              Locally under <code className="font-mono text-[11px]">npm run dev</code>,{' '}
              <strong className="font-semibold text-[#09090B]">Save Changes</strong>{' '}
              writes directly to{' '}
              <code className="font-mono text-[11px]">src/data/portfolio.json</code>.
              If disk write is unavailable, edits save to browser storage instead.
            </p>
            {(lastSavedMode || hasLocalOverrides) && (
              <p className="mt-2 font-mono text-[11px] text-zinc-700">
                Target:{' '}
                {lastSavedMode === 'disk'
                  ? 'portfolio.json (disk)'
                  : 'browser storage (local override)'}
              </p>
            )}
          </div>
        </aside>

        <main className="rounded-lg bg-white p-4 ring-1 ring-zinc-950/[0.08] sm:p-6 lg:col-span-9 lg:p-8">
          <div
            role="tabpanel"
            id={`tabpanel-${activeTab}`}
            aria-labelledby={`tab-${activeTab}`}
          >
            {activeTab === 'profile' && (
              <ProfileEditor
                key={`profile-${draftRevision}`}
                profile={draft.profile}
                errors={visibleErrors}
                onChange={(profile) => updateDraft((prev) => ({ ...prev, profile }))}
              />
            )}
            {activeTab === 'projects' && (
              <ProjectsEditor
                key={`projects-${draftRevision}`}
                projects={draft.projects}
                errors={visibleErrors}
                onChange={(projects) => updateDraft((prev) => ({ ...prev, projects }))}
              />
            )}
            {activeTab === 'services' && (
              <ServicesEditor
                key={`services-${draftRevision}`}
                services={draft.services}
                process={draft.process}
                errors={visibleErrors}
                onChangeServices={(services) =>
                  updateDraft((prev) => ({ ...prev, services }))
                }
                onChangeProcess={(process) =>
                  updateDraft((prev) => ({ ...prev, process }))
                }
              />
            )}
            {activeTab === 'experience' && (
              <ExperienceEditor
                key={`experience-${draftRevision}`}
                experience={draft.experience}
                skills={draft.skills}
                errors={visibleErrors}
                onChangeExperience={(experience) =>
                  updateDraft((prev) => ({ ...prev, experience }))
                }
                onChangeSkills={(skills) => updateDraft((prev) => ({ ...prev, skills }))}
              />
            )}
            {activeTab === 'contact' && (
              <ContactEditor
                key={`contact-${draftRevision}`}
                contact={draft.contact}
                errors={visibleErrors}
                onChange={(contact) => updateDraft((prev) => ({ ...prev, contact }))}
              />
            )}
          </div>
        </main>
      </div>

      <AdminConfirmDialog
        dialogRef={dialogRef}
        dialogKind={dialogKind}
        saving={saving}
        secondaryBtnClass={SECONDARY_BTN_CLASS}
        onCancel={() => closeDialog(true, true)}
        onConfirmReset={executeReset}
        onDiscardLeave={handleDiscardLeave}
        onSaveAndLeave={handleSaveAndLeave}
      />
    </div>
  );
}
