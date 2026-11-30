import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { clearUnlockedHash } from '../../utils/auth';
import { AdminHeader } from './AdminHeader';
import {
  ADMIN_SECONDARY_BTN_CLASS,
  AdminConfirmDialog,
  type EditorTab,
} from './adminShared';
import { ContactEditor } from './ContactEditor';
import { ExperienceEditor } from './ExperienceEditor';
import { InquiriesInbox } from './InquiriesInbox';
import { fetchAdminInquiries } from './inquiriesApi';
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
  { id: 'inquiries', num: '06', label: 'Inquiries' },
];

export function AdminEditor({ onLock, onViewSite }: AdminEditorProps) {
  const tabRefs = useRef<Partial<Record<EditorTab, HTMLButtonElement | null>>>({});
  const [unreadInquiries, setUnreadInquiries] = useState<number | undefined>(undefined);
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

  useEffect(() => {
    let cancelled = false;
    void fetchAdminInquiries().then((res) => {
      if (cancelled || !res.ok) return;
      setUnreadInquiries(res.inquiries.filter((i) => i.status === 'new').length);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const countByTab: Partial<Record<EditorTab, number>> = {
    projects: draft.projects.length,
    services: draft.services.length,
    experience: draft.experience.length,
    inquiries: unreadInquiries,
  };

  const targetLabel =
    lastSavedMode === 'disk' || !hasLocalOverrides
      ? 'src/data/portfolio.json'
      : 'Browser storage override';

  return (
    <div className="min-h-screen bg-[#FCFCFB] text-zinc-950 dark:bg-[#09090B] dark:text-zinc-50">
      <AdminHeader
        initials={draft.profile.initials}
        status={status}
        dirty={dirty}
        saving={saving}
        activeErrorCount={activeErrorCount}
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

      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-6 sm:px-6 lg:flex-row lg:items-start lg:gap-10 lg:py-8">
        <aside className="lg:sticky lg:top-24 lg:w-56 lg:shrink-0">
          <p className="mb-2.5 hidden px-2.5 font-mono text-[10px] uppercase tracking-[0.08em] text-zinc-500 dark:text-zinc-400 lg:block">
            Content Sections
          </p>

          <div className="-mx-4 overflow-x-auto px-4 no-scrollbar sm:-mx-6 sm:px-6 lg:mx-0 lg:overflow-visible lg:px-0">
            <div
              role="tablist"
              aria-label="Editor sections"
              className="flex flex-nowrap gap-1 border-b border-zinc-950/[0.08] pb-2 dark:border-white/[0.09] lg:flex-col lg:gap-0.5 lg:border-b-0 lg:pb-0"
            >
              {TABS.map((tab, idx) => {
                const active = activeTab === tab.id;
                const errCount = errorCountsByTab[tab.id];
                const itemCount = countByTab[tab.id];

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
                    className={`relative flex min-h-[44px] shrink-0 items-center justify-between gap-2.5 rounded-md px-3 py-2 text-left text-xs transition-colors motion-reduce:transition-none sm:min-h-[42px] lg:w-full ${
                      active
                        ? 'bg-zinc-950/[0.06] font-medium text-zinc-950 dark:bg-white/[0.08] dark:text-zinc-50'
                        : 'font-medium text-zinc-600 hover:bg-zinc-950/[0.03] hover:text-zinc-950 dark:text-zinc-400 dark:hover:bg-white/[0.04] dark:hover:text-zinc-100'
                    }`}
                  >
                    {active && (
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-x-2.5 bottom-0 h-[2px] rounded-none bg-zinc-950 dark:bg-zinc-100 lg:inset-x-auto lg:top-2 lg:bottom-2 lg:left-0 lg:h-auto lg:w-[2px]"
                      />
                    )}
                    <span className="inline-flex items-center gap-2 whitespace-nowrap">
                      <span
                        className={`font-mono text-[11px] tabular-nums ${
                          active
                            ? 'text-zinc-950 dark:text-zinc-100'
                            : 'text-zinc-500 dark:text-zinc-400'
                        }`}
                      >
                        {tab.num}
                      </span>
                      <span>{tab.label}</span>
                    </span>

                    {errCount > 0 ? (
                      <span
                        aria-label={`${errCount} error${errCount === 1 ? '' : 's'}`}
                        className="rounded bg-red-50 px-1.5 py-0.5 font-mono text-[10px] font-semibold tabular-nums text-red-700 ring-1 ring-red-700/20 dark:bg-red-950/50 dark:text-red-400 dark:ring-red-500/30"
                      >
                        {errCount}
                      </span>
                    ) : (
                      itemCount !== undefined && (
                        <span className="font-mono text-[11px] tabular-nums text-zinc-500 dark:text-zinc-400">
                          {itemCount}
                        </span>
                      )
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-5 hidden border-t border-zinc-950/[0.08] px-2.5 pt-4 dark:border-white/[0.09] lg:block">
            <p className="font-mono text-[10px] uppercase tracking-[0.08em] text-zinc-500 dark:text-zinc-400">
              Storage Target
            </p>
            <p className="mt-1 font-mono text-[11px] text-zinc-700 dark:text-zinc-300">
              {targetLabel}
            </p>
          </div>
        </aside>

        <main className="min-w-0 flex-1 rounded-lg bg-white p-5 ring-1 ring-zinc-950/[0.08] dark:bg-[#111113] dark:ring-white/[0.1] sm:p-7 lg:p-8">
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
            {activeTab === 'inquiries' && (
              <InquiriesInbox onUnreadCountChange={setUnreadInquiries} />
            )}
          </div>
        </main>
      </div>

      <AdminConfirmDialog
        dialogRef={dialogRef}
        dialogKind={dialogKind}
        saving={saving}
        secondaryBtnClass={ADMIN_SECONDARY_BTN_CLASS}
        onCancel={() => closeDialog(true, true)}
        onConfirmReset={executeReset}
        onDiscardLeave={handleDiscardLeave}
        onSaveAndLeave={handleSaveAndLeave}
      />
    </div>
  );
}
