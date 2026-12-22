import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence, MotionConfig } from 'motion/react';
import {
  ConnectedAccounts,
  MascotMood,
  Payment,
  Project,
  SavedPerson,
  WorkspaceMode,
} from './types';
import {
  formatRobux,
  formatUSD,
  loadAccounts,
  loadPayments,
  loadPeople,
  loadProjects,
  saveAccounts,
  savePayments,
  savePeople,
  saveProjects,
} from './lib/storage';
import {
  UserAccount,
  getCurrentUser,
  getSessionMode,
  logoutAccount,
  setSessionMode,
} from './lib/auth';
import { SoundProvider, useSound } from './lib/sounds';
import { SpatialRail, WorkspaceTab } from './components/SpatialRail';
import { HeroStage } from './components/HeroStage';
import { AnalyticsSection } from './components/AnalyticsSection';
import { PaymentList } from './components/PaymentList';
import { PaymentDrawer } from './components/PaymentDrawer';
import { SendPaymentSection } from './components/SendPaymentSection';
import { ReceiveIncomeSection } from './components/ReceiveIncomeSection';
import { PeopleDirectory } from './components/PeopleDirectory';
import { ProjectsSection } from './components/ProjectsSection';
import { OwnerAdminSection } from './components/OwnerAdminSection';
import { AuthGate } from './components/AuthGate';
import { DynamicIsland, IslandEvent } from './components/DynamicIsland';
import { CommandPalette } from './components/CommandPalette';
import { SkyBackdrop } from './components/SkyBackdrop';

function OctoPayWorkspace({
  currentUser,
  initialMode,
  isDark,
  onToggleTheme,
  onLogout,
}: {
  currentUser: UserAccount;
  initialMode: WorkspaceMode;
  isDark: boolean;
  onToggleTheme: (e: React.MouseEvent<HTMLButtonElement>) => void;
  onLogout: () => void;
}) {
  const { muted, toggleMute, play } = useSound();
  const uid = currentUser.id;
  const isOwner = currentUser.role === 'owner';

  const [workspaceMode, setWorkspaceMode] = useState<WorkspaceMode>(initialMode);
  const [tab, setTab] = useState<WorkspaceTab>('overview');
  const [sendRail, setSendRail] = useState<'cashapp' | 'roblox'>('cashapp');
  const [payments, setPayments] = useState<Payment[]>(() => loadPayments(uid));
  const [projects, setProjects] = useState<Project[]>(() => loadProjects(uid));
  const [activeProjectId, setActiveProjectId] = useState<string | null>(null);
  const [drawerProjectId, setDrawerProjectId] = useState<string | undefined>(undefined);
  const [accounts, setAccounts] = useState<ConnectedAccounts>(() => loadAccounts(uid));
  const [savedPeople, setSavedPeople] = useState<SavedPerson[]>(() => loadPeople(uid));
  const [selectedPerson, setSelectedPerson] = useState<string | null>(null);

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [cmdOpen, setCmdOpen] = useState(false);
  const [editingPayment, setEditingPayment] = useState<Payment | null>(null);
  const [prefillRecipient, setPrefillRecipient] = useState<SavedPerson | null>(null);

  const [mascotMood, setMascotMood] = useState<MascotMood>('idle');
  const [mascotMsg, setMascotMsg] = useState<string>(
    `Welcome, ${currentUser.displayName}${isOwner ? ' (Owner)' : ''} · Press ⌘K to jump`
  );
  const [burstKey, setBurstKey] = useState(0);
  const [islandEvent, setIslandEvent] = useState<IslandEvent | null>(null);

  const moodTimerRef = useRef<number | null>(null);
  const islandTimerRef = useRef<number | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => savePayments(payments, uid), [payments, uid]);
  useEffect(() => saveProjects(projects, uid), [projects, uid]);
  useEffect(() => saveAccounts(accounts, uid), [accounts, uid]);
  useEffect(() => savePeople(savedPeople, uid), [savedPeople, uid]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        play('open');
        setCmdOpen((v) => !v);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [play]);

  const pushIsland = (title: string, subtitle?: string, tone: IslandEvent['tone'] = 'success') => {
    const id = `isl-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`;
    setIslandEvent({ id, title, subtitle, tone });
    if (islandTimerRef.current) window.clearTimeout(islandTimerRef.current);
    islandTimerRef.current = window.setTimeout(() => setIslandEvent(null), 3200);
  };

  const triggerMascot = (mood: MascotMood, msg: string, celebrate = false) => {
    setMascotMood(mood);
    setMascotMsg(msg);
    if (celebrate) setBurstKey((k) => k + 1);
    if (moodTimerRef.current) window.clearTimeout(moodTimerRef.current);
    moodTimerRef.current = window.setTimeout(() => setMascotMood('idle'), 3200);
  };

  const modePayments = useMemo(
    () => payments.filter((p) => (p.direction || 'outgoing') === workspaceMode),
    [payments, workspaceMode]
  );

  const handleChangeMode = (next: WorkspaceMode) => {
    setWorkspaceMode(next);
    setSessionMode(next, true);
    setSelectedPerson(null);
    triggerMascot(
      'happy',
      next === 'incoming'
        ? 'Switched to Getting Paid · Earnings Mode!'
        : 'Switched to Sending Out · Commissions Mode!'
    );
    pushIsland(
      next === 'incoming' ? 'Getting Paid Mode' : 'Sending Out Mode',
      next === 'incoming' ? 'Tracking income & monthly earnings' : 'Tracking payouts & share splits',
      'info'
    );
  };

  const totals = useMemo(() => {
    let usd = 0;
    let usdCount = 0;
    let monthUsd = 0;
    let robux = 0;
    let robuxCount = 0;
    let monthRobux = 0;
    const peopleSet = new Set<string>();
    const currentMonth = new Date().toISOString().slice(0, 7);

    for (const p of modePayments) {
      const isThisMonth = p.date.slice(0, 7) === currentMonth;
      if (p.currency === 'robux') {
        robux += p.amount;
        robuxCount += 1;
        if (isThisMonth) monthRobux += p.amount;
      } else {
        usd += p.amount;
        usdCount += 1;
        if (isThisMonth) monthUsd += p.amount;
      }
      for (const s of p.shares) {
        if (s.name.trim()) peopleSet.add(s.name.trim().toLowerCase());
      }
    }

    return {
      usd,
      usdCount,
      monthUsd,
      robux,
      robuxCount,
      monthRobux,
      peopleCount: peopleSet.size,
      totalCount: modePayments.length,
    };
  }, [modePayments]);

  const handleSavePayment = (payment: Payment) => {
    const isEdit = payments.some((p) => p.id === payment.id);
    setPayments((prev) =>
      isEdit ? prev.map((p) => (p.id === payment.id ? payment : p)) : [payment, ...prev]
    );
    const amtLabel =
      payment.currency === 'robux' ? formatRobux(payment.amount) : formatUSD(payment.amount);
    triggerMascot('excited', `${isEdit ? 'Updated' : 'Logged'} ${amtLabel}!`, !isEdit);
    pushIsland(
      isEdit ? 'Payment updated' : `Logged ${amtLabel}`,
      payment.title,
      payment.currency === 'robux' ? 'robux' : 'success'
    );
  };

  const handleDeletePayment = (id: string) => {
    setPayments((prev) => prev.filter((p) => p.id !== id));
    triggerMascot('sad', 'Payment removed from ledger.');
    pushIsland('Payment deleted', 'Totals updated automatically.', 'info');
  };

  const handleAddProject = (project: Project) => {
    setProjects((prev) => [project, ...prev]);
    triggerMascot('happy', `Created project "${project.name}"!`);
    pushIsland('Project created', project.name, 'success');
  };

  const handleDeleteProject = (projectId: string) => {
    setProjects((prev) => prev.filter((p) => p.id !== projectId));
    setPayments((prev) =>
      prev.map((pay) => (pay.projectId === projectId ? { ...pay, projectId: undefined } : pay))
    );
    triggerMascot('sad', 'Project removed (logs kept in Ledger).');
    pushIsland('Project deleted', 'Payments remain in your main ledger.', 'info');
  };

  const handleOpenProject = (projectId: string) => {
    setActiveProjectId(projectId);
    setTab('projects');
    const proj = projects.find((p) => p.id === projectId);
    if (proj) {
      triggerMascot('happy', `Opened ${proj.name} workspace!`);
      pushIsland(proj.name, 'Opened project logs', 'info');
    }
  };

  const handleExportJson = () => {
    play('pop');
    const blob = new Blob(
      [
        JSON.stringify(
          { projects, payments, accounts, savedPeople, exportedAt: new Date().toISOString() },
          null,
          2
        ),
      ],
      { type: 'application/json' }
    );
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `inkful-${currentUser.username}-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    triggerMascot('happy', 'Backup JSON downloaded!');
    pushIsland('Backup exported', 'Saved to your Downloads folder.', 'info');
  };

  const handleImportJson = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || '{}'));
        if (Array.isArray(parsed.payments)) setPayments(parsed.payments);
        if (Array.isArray(parsed.projects)) setProjects(parsed.projects);
        if (Array.isArray(parsed.savedPeople)) setSavedPeople(parsed.savedPeople);
        if (parsed.accounts) setAccounts((prev) => ({ ...prev, ...parsed.accounts }));
        play('success');
        triggerMascot('excited', 'Backup restored cleanly!', true);
        pushIsland('Backup restored', `${parsed.payments?.length ?? 0} payments imported`, 'success');
      } catch {
        pushIsland('Import failed', 'Please pick a valid Inkful JSON file.', 'info');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const openLogDrawer = (projId?: string) => {
    setEditingPayment(null);
    setDrawerProjectId(projId);
    setDrawerOpen(true);
  };

  return (
    <>
      <input
        ref={fileInputRef}
        type="file"
        accept="application/json"
        className="hidden"
        onChange={handleImportJson}
      />

      <SpatialRail
        tab={tab}
        workspaceMode={workspaceMode}
        onSelectTab={(next) => {
          setTab(next);
          if (next === 'send') {
            triggerMascot(
              'thinking',
              workspaceMode === 'incoming'
                ? 'Log a payout you received & track your month!'
                : 'Pick Cash App or Roblox Gamepass to send.'
            );
          }
        }}
        isDark={isDark}
        isOwner={isOwner}
        username={currentUser.username}
        onToggleTheme={onToggleTheme}
        muted={muted}
        onToggleMute={toggleMute}
        onLogPayment={() =>
          openLogDrawer(tab === 'projects' && activeProjectId ? activeProjectId : undefined)
        }
        onOpenCommand={() => setCmdOpen(true)}
        onExport={handleExportJson}
        onImport={() => fileInputRef.current?.click()}
        onLogout={() => {
          play('close');
          onLogout();
        }}
      />

      <DynamicIsland
        totalUsd={totals.usd}
        totalRobux={totals.robux}
        activeEvent={islandEvent}
        onQuickLog={() =>
          openLogDrawer(tab === 'projects' && activeProjectId ? activeProjectId : undefined)
        }
        onQuickSend={() => setTab('send')}
        onQuickProjects={() => setTab('projects')}
      />

      <main className="relative z-10 max-w-[1160px] mx-auto px-5 sm:px-8 lg:pl-28 lg:pr-10 pt-6 pb-28 lg:pb-14">
        <AnimatePresence mode="wait">
          {tab === 'overview' && (
            <motion.div
              key="space-overview"
              initial={{ opacity: 0, y: 12, filter: 'blur(6px)' }}
              animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
              exit={{ opacity: 0, y: -8, filter: 'blur(4px)', transition: { duration: 0.14 } }}
              transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
              className="space-y-9"
            >
              <HeroStage
                workspaceMode={workspaceMode}
                onChangeMode={handleChangeMode}
                totalUsd={totals.usd}
                usdCount={totals.usdCount}
                monthUsd={totals.monthUsd}
                totalRobux={totals.robux}
                robuxCount={totals.robuxCount}
                monthRobux={totals.monthRobux}
                totalLogs={totals.totalCount}
                projectCount={projects.length}
                peopleCount={totals.peopleCount}
                accounts={accounts}
                mascotMood={mascotMood}
                mascotMsg={mascotMsg}
                burstKey={burstKey}
                onMascotPoke={(_label, line) => setMascotMsg(line)}
                onMascotCelebrate={(line) => {
                  setBurstKey((k) => k + 1);
                  setMascotMsg(line);
                  pushIsland('Inkful Supercharged!', 'Hold & release energy unlocked', 'info');
                }}
                onLogPayment={() => openLogDrawer(undefined)}
                onQuickSendCashApp={() => {
                  setSendRail('cashapp');
                  setTab('send');
                }}
                onQuickSendRoblox={() => {
                  setSendRail('roblox');
                  setTab('send');
                }}
              />

              <AnalyticsSection
                payments={modePayments}
                savedPeople={savedPeople}
                selectedPerson={selectedPerson}
                onSelectPerson={setSelectedPerson}
              />

              <PaymentList
                payments={modePayments}
                projects={projects}
                savedPeople={savedPeople}
                selectedPerson={selectedPerson}
                onSelectPayment={(p) => {
                  setEditingPayment(p);
                  setDrawerProjectId(undefined);
                  setDrawerOpen(true);
                }}
                onOpenProject={handleOpenProject}
                onAddNew={() => openLogDrawer(undefined)}
              />
            </motion.div>
          )}

          {tab === 'projects' && (
            <motion.div
              key="space-projects"
              initial={{ opacity: 0, y: 12, filter: 'blur(6px)' }}
              animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
              exit={{ opacity: 0, y: -8, filter: 'blur(4px)', transition: { duration: 0.14 } }}
              transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
              className="pt-14"
            >
              <ProjectsSection
                projects={projects}
                payments={modePayments}
                savedPeople={savedPeople}
                activeProjectId={activeProjectId}
                onSelectProject={setActiveProjectId}
                onAddProject={handleAddProject}
                onDeleteProject={handleDeleteProject}
                onSelectPayment={(p) => {
                  setEditingPayment(p);
                  setDrawerProjectId(undefined);
                  setDrawerOpen(true);
                }}
                onLogPaymentForProject={(projId) => openLogDrawer(projId)}
              />
            </motion.div>
          )}

          {tab === 'send' && (
            <motion.div
              key="space-send"
              initial={{ opacity: 0, y: 12, filter: 'blur(6px)' }}
              animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
              exit={{ opacity: 0, y: -8, filter: 'blur(4px)', transition: { duration: 0.14 } }}
              transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
              className="pt-14"
            >
              {workspaceMode === 'incoming' ? (
                <ReceiveIncomeSection
                  payments={modePayments}
                  accounts={accounts}
                  projects={projects}
                  savedPeople={savedPeople}
                  currentUserName={currentUser.displayName}
                  initialRail={sendRail}
                  onLogIncome={handleSavePayment}
                  onMascotReact={(mood, msg) => triggerMascot(mood, msg, mood === 'excited')}
                />
              ) : (
                <SendPaymentSection
                  accounts={accounts}
                  onUpdateAccounts={(next) => {
                    setAccounts(next);
                    pushIsland(
                      'Account linked',
                      next.cashappTag || `@${next.robloxUsername}`,
                      'success'
                    );
                  }}
                  projects={projects}
                  savedPeople={savedPeople}
                  initialRail={sendRail}
                  prefillRecipient={prefillRecipient}
                  onLogPayment={handleSavePayment}
                  onMascotReact={(mood, msg) => triggerMascot(mood, msg, mood === 'excited')}
                />
              )}
            </motion.div>
          )}

          {tab === 'people' && (
            <motion.div
              key="space-people"
              initial={{ opacity: 0, y: 12, filter: 'blur(6px)' }}
              animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
              exit={{ opacity: 0, y: -8, filter: 'blur(4px)', transition: { duration: 0.14 } }}
              transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
              className="pt-14 space-y-5"
            >
              <div>
                <h2 className="font-display text-[22px] font-semibold tracking-tight text-white sky-text">
                  People & Share Directory
                </h2>
                <p className="text-[13px] text-white/85 sky-text">
                  Everyone on your commission splits — saved $cashtags, Roblox usernames, and total share earnings.
                </p>
              </div>

              <PeopleDirectory
                payments={modePayments}
                savedPeople={savedPeople}
                onSavePeople={(next) => {
                  setSavedPeople(next);
                  pushIsland('Directory updated', 'Saved collaborator handles', 'success');
                }}
                onQuickPay={(person) => {
                  setPrefillRecipient(person);
                  setSendRail(person.cashtag ? 'cashapp' : 'roblox');
                  setTab('send');
                  triggerMascot('thinking', `Pre-filled payment for ${person.name}!`);
                }}
              />
            </motion.div>
          )}

          {tab === 'admin' && isOwner && (
            <motion.div
              key="space-admin"
              initial={{ opacity: 0, y: 12, filter: 'blur(6px)' }}
              animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
              exit={{ opacity: 0, y: -8, filter: 'blur(4px)', transition: { duration: 0.14 } }}
              transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
              className="pt-14"
            >
              <OwnerAdminSection currentUser={currentUser} onNotify={pushIsland} />
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      <PaymentDrawer
        open={drawerOpen}
        workspaceMode={workspaceMode}
        editingPayment={editingPayment}
        defaultProjectId={drawerProjectId}
        projects={projects}
        savedPeople={savedPeople}
        onClose={() => setDrawerOpen(false)}
        onSave={handleSavePayment}
        onDelete={handleDeletePayment}
      />

      <CommandPalette
        open={cmdOpen}
        onClose={() => setCmdOpen(false)}
        projects={projects}
        payments={modePayments}
        savedPeople={savedPeople}
        onLogPayment={() => openLogDrawer(undefined)}
        onGoSend={() => setTab('send')}
        onOpenProject={handleOpenProject}
        onEditPayment={(pay) => {
          setEditingPayment(pay);
          setDrawerProjectId(undefined);
          setDrawerOpen(true);
        }}
        onPayPerson={(person) => {
          setPrefillRecipient(person);
          setSendRail(person.cashtag ? 'cashapp' : 'roblox');
          setTab('send');
        }}
        onExport={handleExportJson}
      />
    </>
  );
}

function OctoPayRoot() {
  const { play } = useSound();
  const [currentUser, setCurrentUser] = useState<UserAccount | null>(() => getCurrentUser());
  const [activeMode, setActiveMode] = useState<WorkspaceMode>(() =>
    getSessionMode(getCurrentUser()?.defaultMode || 'outgoing')
  );
  const [isDark, setIsDark] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('octopay_theme');
      if (saved) return saved === 'dark';
      return false;
    } catch {
      return false;
    }
  });

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
    try {
      localStorage.setItem('octopay_theme', isDark ? 'dark' : 'light');
    } catch {}
  }, [isDark]);

  const handleToggleTheme = (e: React.MouseEvent<HTMLButtonElement>) => {
    play('toggle');
    const next = !isDark;
    const doc = document as Document & {
      startViewTransition?: (cb: () => void) => { ready: Promise<void> };
    };
    if (!doc.startViewTransition || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setIsDark(next);
      return;
    }

    const x = e.clientX;
    const y = e.clientY;
    const endRadius = Math.hypot(
      Math.max(x, window.innerWidth - x),
      Math.max(y, window.innerHeight - y)
    );

    const transition = doc.startViewTransition(() => setIsDark(next));
    transition.ready
      .then(() => {
        document.documentElement.animate(
          {
            clipPath: [
              `circle(0px at ${x}px ${y}px)`,
              `circle(${endRadius}px at ${x}px ${y}px)`,
            ],
          },
          {
            duration: 440,
            easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
            pseudoElement: '::view-transition-new(root)',
          }
        );
      })
      .catch(() => {});
  };

  return (
    <div className="relative min-h-screen">
      <SkyBackdrop isDark={isDark} />

      {currentUser ? (
        <OctoPayWorkspace
          key={`${currentUser.id}-${activeMode}`}
          currentUser={currentUser}
          initialMode={activeMode}
          isDark={isDark}
          onToggleTheme={handleToggleTheme}
          onLogout={() => {
            logoutAccount();
            setCurrentUser(null);
          }}
        />
      ) : (
        <AuthGate
          isDark={isDark}
          onToggleTheme={handleToggleTheme}
          onAuthenticated={(user, _isNewOwner, mode) => {
            setActiveMode(mode);
            setCurrentUser(user);
          }}
        />
      )}
    </div>
  );
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <SoundProvider>
        <OctoPayRoot />
      </SoundProvider>
    </MotionConfig>
  );
}
