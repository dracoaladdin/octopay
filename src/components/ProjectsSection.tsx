import React, { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  FolderKanban,
  Plus,
  ArrowLeft,
  DollarSign,
  Receipt,
  ChevronRight,
} from 'lucide-react';
import { Payment, Project, SavedPerson } from '../types';
import { formatRobux, formatUSD, getPersonColor, PERSON_PALETTE } from '../lib/storage';
import { springs } from '../lib/motion';
import { useSound } from '../lib/sounds';
import { RobuxIcon } from './Icons';
import { OdometerNumber } from './OdometerNumber';
import { HoldBilliardsButton } from './TransitionsPrimitives';
import { PaymentList } from './PaymentList';
import { AnalyticsSection } from './AnalyticsSection';

interface ProjectsSectionProps {
  projects: Project[];
  payments: Payment[];
  savedPeople: SavedPerson[];
  activeProjectId: string | null;
  onSelectProject: (projectId: string | null) => void;
  onAddProject: (project: Project) => void;
  onDeleteProject: (projectId: string) => void;
  onSelectPayment: (payment: Payment) => void;
  onLogPaymentForProject: (projectId: string) => void;
}

export function ProjectsSection({
  projects,
  payments,
  savedPeople,
  activeProjectId,
  onSelectProject,
  onAddProject,
  onDeleteProject,
  onSelectPayment,
  onLogPaymentForProject,
}: ProjectsSectionProps) {
  const { play } = useSound();
  const [showCreate, setShowCreate] = useState(false);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [color, setColor] = useState(PERSON_PALETTE[0]);
  const [selectedPerson, setSelectedPerson] = useState<string | null>(null);

  const activeProject = useMemo(
    () => projects.find((p) => p.id === activeProjectId) || null,
    [projects, activeProjectId]
  );

  const activeProjectPayments = useMemo(
    () => (activeProject ? payments.filter((p) => p.projectId === activeProject.id) : []),
    [payments, activeProject]
  );

  const projectStats = useMemo(() => {
    const map = new Map<
      string,
      { usd: number; robux: number; count: number; people: string[] }
    >();

    for (const proj of projects) {
      map.set(proj.id, { usd: 0, robux: 0, count: 0, people: [] });
    }

    for (const pay of payments) {
      if (!pay.projectId) continue;
      const st = map.get(pay.projectId);
      if (!st) continue;
      st.count += 1;
      if (pay.currency === 'robux') st.robux += pay.amount;
      else st.usd += pay.amount;
      for (const s of pay.shares) {
        const clean = s.name.trim();
        if (clean && !st.people.includes(clean)) st.people.push(clean);
      }
    }

    return map;
  }, [projects, payments]);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    play('success');
    onAddProject({
      id: `proj-${Date.now()}`,
      name: name.trim(),
      description: description.trim() || undefined,
      color,
      createdAt: Date.now(),
    });
    setName('');
    setDescription('');
    setColor(PERSON_PALETTE[(projects.length + 1) % PERSON_PALETTE.length]);
    setShowCreate(false);
  };

  // Dedicated Project Logs View when a project is opened
  if (activeProject) {
    const stats = projectStats.get(activeProject.id) || {
      usd: 0,
      robux: 0,
      count: 0,
      people: [],
    };

    return (
      <motion.div
        key={`project-detail-${activeProject.id}`}
        initial={{ opacity: 0, y: 8, filter: 'blur(4px)' }}
        animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
        transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
        className="space-y-6"
      >
        {/* Top Back Bar + Project Header Card */}
        <div className="glass-panel rounded-[24px] p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <motion.button
              type="button"
              whileTap={{ scale: 0.96 }}
              onClick={() => {
                play('close');
                setSelectedPerson(null);
                onSelectProject(null);
              }}
              className="inline-flex items-center gap-1.5 rounded-[9px] px-3 py-1.5 text-[12.5px] font-medium cursor-pointer"
              style={{
                background: 'var(--surface-subtle)',
                border: '1px solid var(--border)',
                color: 'var(--fg-secondary)',
              }}
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              All Projects
            </motion.button>

            <div className="flex items-center gap-2.5 flex-wrap">
              <HoldBilliardsButton
                label="Hold to delete"
                doneLabel="Deleted"
                tone="danger"
                onConfirm={() => {
                  onDeleteProject(activeProject.id);
                  onSelectProject(null);
                }}
              />

              <motion.button
                type="button"
                whileTap={{ scale: 0.96 }}
                onClick={() => {
                  play('open');
                  onLogPaymentForProject(activeProject.id);
                }}
                className="metal-btn t-press inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-[12.5px] font-semibold cursor-pointer"
                style={{ background: 'var(--accent)', color: 'var(--accent-fg)' }}
              >
                <Plus className="w-3.5 h-3.5" />
                Log to {activeProject.name}
              </motion.button>
            </div>
          </div>

          <div className="flex flex-col md:flex-row md:items-center justify-between gap-5">
            <div className="flex items-start gap-3.5">
              <div
                className="w-11 h-11 rounded-[13px] flex items-center justify-center text-white shrink-0"
                style={{ background: activeProject.color }}
              >
                <FolderKanban className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-[19px] font-semibold tracking-tight">{activeProject.name}</h2>
                {activeProject.description && (
                  <p className="text-[13px] mt-0.5" style={{ color: 'var(--fg-muted)' }}>
                    {activeProject.description}
                  </p>
                )}
              </div>
            </div>

            {/* Project Totals */}
            <div className="flex flex-wrap sm:flex-nowrap items-stretch gap-3">
              <div
                className="rounded-[12px] px-4 py-2.5 min-w-[135px]"
                style={{ background: 'var(--surface-subtle)', border: '1px solid var(--border)' }}
              >
                <div className="flex items-center justify-between gap-2 text-[11px]" style={{ color: 'var(--fg-muted)' }}>
                  <span>USD Spent</span>
                  <DollarSign className="w-3 h-3" style={{ color: 'var(--cashapp)' }} />
                </div>
                <div className="font-display text-[19px] font-semibold mt-0.5">
                  <OdometerNumber text={formatUSD(stats.usd)} />
                </div>
              </div>

              <div
                className="rounded-[12px] px-4 py-2.5 min-w-[135px]"
                style={{ background: 'var(--surface-subtle)', border: '1px solid var(--border)' }}
              >
                <div className="flex items-center justify-between gap-2 text-[11px]" style={{ color: 'var(--fg-muted)' }}>
                  <span>Robux Spent</span>
                  <RobuxIcon className="w-3.5 h-3.5" style={{ color: 'var(--roblox)' }} />
                </div>
                <div className="font-display text-[19px] font-semibold mt-0.5" style={{ color: 'var(--roblox)' }}>
                  <OdometerNumber text={formatRobux(stats.robux)} />
                </div>
              </div>

              <div
                className="rounded-[12px] px-4 py-2.5 min-w-[95px]"
                style={{ background: 'var(--surface-subtle)', border: '1px solid var(--border)' }}
              >
                <div className="flex items-center justify-between gap-2 text-[11px]" style={{ color: 'var(--fg-muted)' }}>
                  <span>Logs</span>
                  <Receipt className="w-3 h-3" />
                </div>
                <div className="text-[18px] font-semibold tabular-nums mt-0.5">{stats.count}</div>
              </div>
            </div>
          </div>
        </div>

        {/* Scoped Analytics + Payment Log for this Project */}
        {activeProjectPayments.length > 0 && (
          <AnalyticsSection
            payments={activeProjectPayments}
            savedPeople={savedPeople}
            selectedPerson={selectedPerson}
            onSelectPerson={setSelectedPerson}
          />
        )}

        <PaymentList
          payments={activeProjectPayments}
          projects={projects}
          savedPeople={savedPeople}
          selectedPerson={selectedPerson}
          onSelectPayment={onSelectPayment}
          onAddNew={() => onLogPaymentForProject(activeProject.id)}
        />
      </motion.div>
    );
  }

  // Projects Grid View
  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-[22px] font-semibold tracking-tight text-white sky-text">
            Projects
          </h2>
          <p className="text-[13px] text-white/85 sky-text">
            Press any project to open its dedicated payment logs, Robux totals, and share splits.
          </p>
        </div>

        <motion.button
          type="button"
          whileTap={{ scale: 0.96 }}
          onClick={() => {
            play('pop');
            setShowCreate((v) => !v);
          }}
          className="metal-btn inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-[12.5px] font-semibold cursor-pointer self-start"
          style={{ background: 'var(--accent)', color: 'var(--accent-fg)' }}
        >
          <Plus className="w-3.5 h-3.5" />
          New Project
        </motion.button>
      </div>

      {/* Collapsible Create Project Card */}
      <AnimatePresence>
        {showCreate && (
          <motion.form
            initial={{ opacity: 0, y: -8, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.98, transition: { duration: 0.14 } }}
            transition={springs.smooth}
            onSubmit={handleCreate}
            className="rounded-[18px] p-5 space-y-4"
            style={{
              background: 'var(--surface)',
              border: '1px solid var(--border-strong)',
              boxShadow: 'var(--shadow-card)',
            }}
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="text-[12px] font-medium" style={{ color: 'var(--fg-secondary)' }}>
                  Project Name
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Anime Arena, Obby Tycoon..."
                  className="w-full rounded-[10px] px-3 py-2 text-[13.5px]"
                  style={{
                    background: 'var(--surface-subtle)',
                    border: '1px solid var(--border)',
                    color: 'var(--fg)',
                  }}
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-[12px] font-medium" style={{ color: 'var(--fg-secondary)' }}>
                  Description (optional)
                </label>
                <input
                  type="text"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="What commissions go into this project?"
                  className="w-full rounded-[10px] px-3 py-2 text-[13.5px]"
                  style={{
                    background: 'var(--surface-subtle)',
                    border: '1px solid var(--border)',
                    color: 'var(--fg)',
                  }}
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <span className="text-[12px]" style={{ color: 'var(--fg-muted)' }}>
                  Accent color:
                </span>
                {PERSON_PALETTE.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => {
                      play('tick');
                      setColor(c);
                    }}
                    className="w-5 h-5 rounded-full cursor-pointer transition-transform"
                    style={{
                      background: c,
                      transform: color === c ? 'scale(1.22)' : 'scale(1)',
                      boxShadow: color === c ? `0 0 0 2px var(--surface), 0 0 0 4px ${c}` : 'none',
                    }}
                    aria-label={`Select color ${c}`}
                  />
                ))}
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowCreate(false)}
                  className="rounded-[9px] px-3 py-1.5 text-[12.5px] font-medium cursor-pointer"
                  style={{ background: 'var(--surface-subtle)', color: 'var(--fg-secondary)' }}
                >
                  Cancel
                </button>
                <motion.button
                  type="submit"
                  whileTap={{ scale: 0.96 }}
                  className="rounded-[9px] px-4 py-1.5 text-[12.5px] font-medium cursor-pointer"
                  style={{ background: 'var(--accent)', color: 'var(--accent-fg)' }}
                >
                  Create Project
                </motion.button>
              </div>
            </div>
          </motion.form>
        )}
      </AnimatePresence>

      {/* Spacious Project Cards Grid */}
      {projects.length === 0 ? (
        <div
          className="rounded-[20px] p-12 text-center space-y-2"
          style={{ background: 'var(--surface)', border: '1px solid var(--border)' }}
        >
          <p className="text-[14px] font-medium">No projects yet</p>
          <p className="text-[12.5px]" style={{ color: 'var(--fg-muted)' }}>
            Create a project to group your commissions, Cash App transfers, and Roblox Gamepasses.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {projects.map((proj) => {
            const st = projectStats.get(proj.id) || { usd: 0, robux: 0, count: 0, people: [] };
            return (
              <motion.button
                key={proj.id}
                type="button"
                layout
                whileHover={{ y: -3 }}
                whileTap={{ scale: 0.985 }}
                transition={springs.smooth}
                onClick={() => {
                  play('open');
                  onSelectProject(proj.id);
                }}
                className="glass-panel group text-left rounded-[22px] p-6 flex flex-col justify-between gap-5 cursor-pointer"
              >
                {/* Card Header */}
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3.5 min-w-0">
                    <div
                      className="w-11 h-11 rounded-[13px] flex items-center justify-center text-white shrink-0"
                      style={{ background: proj.color }}
                    >
                      <FolderKanban className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-[15.5px] font-semibold tracking-tight truncate">
                        {proj.name}
                      </div>
                      <p
                        className="text-[12.5px] mt-0.5 line-clamp-1"
                        style={{ color: 'var(--fg-muted)' }}
                      >
                        {proj.description || 'Click to view project logs & shares'}
                      </p>
                    </div>
                  </div>
                  <div
                    className="w-8 h-8 rounded-[9px] flex items-center justify-center shrink-0 transition-transform group-hover:translate-x-0.5"
                    style={{ background: 'var(--surface-subtle)', color: 'var(--fg-secondary)' }}
                  >
                    <ChevronRight className="w-4 h-4" />
                  </div>
                </div>

                {/* Totals Row */}
                <div className="grid grid-cols-2 gap-3">
                  <div
                    className="rounded-[12px] p-3"
                    style={{ background: 'var(--surface-subtle)' }}
                  >
                    <div
                      className="flex items-center gap-1.5 text-[11.5px]"
                      style={{ color: 'var(--fg-muted)' }}
                    >
                      <DollarSign className="w-3 h-3" style={{ color: 'var(--cashapp)' }} />
                      USD Spent
                    </div>
                    <div className="text-[17px] font-semibold tabular-nums mt-0.5">
                      {formatUSD(st.usd)}
                    </div>
                  </div>
                  <div
                    className="rounded-[12px] p-3"
                    style={{ background: 'var(--surface-subtle)' }}
                  >
                    <div
                      className="flex items-center gap-1.5 text-[11.5px]"
                      style={{ color: 'var(--fg-muted)' }}
                    >
                      <RobuxIcon className="w-3.5 h-3.5" style={{ color: 'var(--roblox)' }} />
                      Robux Spent
                    </div>
                    <div
                      className="text-[17px] font-semibold tabular-nums mt-0.5"
                      style={{ color: 'var(--roblox)' }}
                    >
                      {formatRobux(st.robux)}
                    </div>
                  </div>
                </div>

                {/* Footer: Log count + People dots */}
                <div className="flex items-center justify-between gap-2 text-[12px]">
                  <span style={{ color: 'var(--fg-secondary)' }}>
                    {st.count} logged payment{st.count === 1 ? '' : 's'}
                  </span>
                  {st.people.length > 0 && (
                    <div className="flex items-center gap-1.5">
                      <div className="t-avatar-stack flex -space-x-1.5">
                        {st.people.slice(0, 4).map((person) => (
                          <span
                            key={person}
                            className="t-avatar-item w-5.5 h-5.5 rounded-full flex items-center justify-center text-[9.5px] font-semibold text-white ring-2"
                            style={{
                              background: getPersonColor(person, savedPeople),
                              ['--tw-ring-color' as string]: 'var(--surface)',
                            }}
                            title={person}
                          >
                            {person.slice(0, 1).toUpperCase()}
                          </span>
                        ))}
                      </div>
                      <span style={{ color: 'var(--fg-muted)' }}>
                        {st.people.length} on shares
                      </span>
                    </div>
                  )}
                </div>
              </motion.button>
            );
          })}
        </div>
      )}
    </div>
  );
}
