import React, { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Search,
  ExternalLink,
  DollarSign,
  CreditCard,
  ArrowUpDown,
  SlidersHorizontal,
  Plus,
  FolderKanban,
} from 'lucide-react';
import { RobuxIcon } from './Icons';
import { Payment, PaymentMethod, Project, SavedPerson } from '../types';
import { formatRobux, formatUSD, getPersonColor, parseRobloxGamepassId } from '../lib/storage';
import { springs } from '../lib/motion';
import { useSound } from '../lib/sounds';
import { PaymentInspector } from './PaymentInspector';

interface PaymentListProps {
  payments: Payment[];
  projects?: Project[];
  savedPeople: SavedPerson[];
  selectedPerson: string | null;
  onSelectPayment: (payment: Payment) => void;
  onOpenProject?: (projectId: string) => void;
  onAddNew: () => void;
}

type SortKey = 'date' | 'amount';

export function PaymentList({
  payments,
  projects = [],
  savedPeople,
  selectedPerson,
  onSelectPayment,
  onOpenProject,
  onAddNew,
}: PaymentListProps) {
  const { play } = useSound();
  const [query, setQuery] = useState('');
  const [methodFilter, setMethodFilter] = useState<'all' | PaymentMethod>('all');
  const [sortBy, setSortBy] = useState<SortKey>('date');
  const [inspectedId, setInspectedId] = useState<string | null>(null);

  const inspectedPayment = useMemo(
    () => payments.find((p) => p.id === inspectedId) || null,
    [payments, inspectedId]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return payments
      .filter((p) => {
        if (methodFilter !== 'all' && p.method !== methodFilter) return false;
        if (
          selectedPerson &&
          !p.shares.some((s) => s.name.trim().toLowerCase() === selectedPerson.toLowerCase())
        ) {
          return false;
        }
        if (!q) return true;
        return (
          p.title.toLowerCase().includes(q) ||
          (p.recipientHandle || '').toLowerCase().includes(q) ||
          (p.notes || '').toLowerCase().includes(q) ||
          p.shares.some((s) => s.name.toLowerCase().includes(q))
        );
      })
      .sort((a, b) => {
        if (sortBy === 'amount') return b.amount - a.amount;
        return b.date.localeCompare(a.date) || b.createdAt - a.createdAt;
      });
  }, [payments, query, methodFilter, selectedPerson, sortBy]);

  const filterOptions: { id: 'all' | PaymentMethod; label: string }[] = [
    { id: 'all', label: 'All' },
    { id: 'cashapp', label: 'Cash App' },
    { id: 'roblox', label: 'Roblox' },
    { id: 'other', label: 'Other' },
  ];

  return (
    <section className="space-y-4">
      {/* Spacious Section Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 flex-wrap">
          <h2 className="font-display text-[18px] font-semibold tracking-tight text-white sky-text">
            Payment Ledger
          </h2>
          <span className="glass-rail tabular-nums rounded-full px-2.5 py-0.5 text-[12px] font-semibold">
            {filtered.length}
          </span>
          {selectedPerson && (
            <span className="glass-rail inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[12px] font-medium">
              <span
                className="w-2 h-2 rounded-full"
                style={{ background: getPersonColor(selectedPerson, savedPeople) }}
              />
              {selectedPerson}
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 sm:flex-initial">
            <Search
              className="w-3.5 h-3.5 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              style={{ color: 'var(--fg-muted)' }}
            />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search payment or person..."
              className="glass-rail w-full sm:w-52 rounded-full pl-9 pr-3.5 py-1.5 text-[12.5px]"
              style={{ color: 'var(--fg)' }}
            />
          </div>

          <div className="glass-rail inline-flex rounded-full p-1">
            {filterOptions.map((opt) => {
              const active = methodFilter === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    play('select');
                    setMethodFilter(opt.id);
                  }}
                  className="relative px-3 py-1 text-[12px] font-medium rounded-full cursor-pointer"
                  style={{ color: active ? 'var(--fg)' : 'var(--fg-muted)' }}
                >
                  {active && (
                    <motion.span
                      layoutId="method-filter-pill"
                      transition={springs.morph}
                      className="liquid-pill absolute inset-0 rounded-full"
                    />
                  )}
                  <span className="relative z-10">{opt.label}</span>
                </button>
              );
            })}
          </div>

          <motion.button
            type="button"
            whileTap={{ scale: 0.96 }}
            onClick={() => {
              play('tap');
              setSortBy((s) => (s === 'date' ? 'amount' : 'date'));
            }}
            className="glass-rail inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[12px] font-medium cursor-pointer"
            style={{ color: 'var(--fg-secondary)' }}
          >
            <ArrowUpDown className="w-3.5 h-3.5" />
            {sortBy === 'date' ? 'Newest' : 'Highest'}
          </motion.button>
        </div>
      </div>

      {/* Quick Project Switcher Strip (if projects exist & handler provided) */}
      {projects.length > 0 && onOpenProject && (
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          <span className="text-[11.5px] font-medium text-white/85 sky-text shrink-0 mr-1">
            Projects:
          </span>
          {projects.map((pr) => (
            <motion.button
              key={pr.id}
              type="button"
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.96 }}
              onClick={() => {
                play('open');
                onOpenProject(pr.id);
              }}
              className="glass-rail inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[12px] font-medium cursor-pointer shrink-0"
              style={{ color: 'var(--fg)' }}
            >
              <span className="w-2 h-2 rounded-full" style={{ background: pr.color }} />
              {pr.name}
            </motion.button>
          ))}
        </div>
      )}

      {/* Breathing Payment Cards (Zero visual crowding!) */}
      {filtered.length === 0 ? (
        <div
          className="rounded-[20px] p-12 text-center space-y-2.5"
          style={{
            background: 'var(--surface)',
            border: '1px solid var(--border)',
          }}
        >
          <p className="text-[14px] font-medium">No payments match your filter</p>
          <p className="text-[12.5px]" style={{ color: 'var(--fg-muted)' }}>
            Log a Cash App or Roblox Gamepass payment to track totals and share splits.
          </p>
          <motion.button
            type="button"
            whileTap={{ scale: 0.97 }}
            onClick={onAddNew}
            className="mt-2 inline-flex items-center gap-1.5 rounded-[10px] px-4 py-2 text-[12.5px] font-medium cursor-pointer"
            style={{ background: 'var(--accent)', color: 'var(--accent-fg)' }}
          >
            <Plus className="w-3.5 h-3.5" />
            Log Payment
          </motion.button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className={`space-y-3 ${inspectedPayment ? 'lg:col-span-7' : 'lg:col-span-12'}`}>
            <AnimatePresence initial={false}>
              {filtered.map((payment) => {
                const isRobux = payment.currency === 'robux';
                const formattedTotal = isRobux
                  ? formatRobux(payment.amount)
                  : formatUSD(payment.amount);
                const gpId = payment.gamepassUrl ? parseRobloxGamepassId(payment.gamepassUrl) : null;
                const proj = payment.projectId
                  ? projects.find((pr) => pr.id === payment.projectId)
                  : undefined;
                const isInspected = inspectedId === payment.id;
                const isFresh = Date.now() - payment.createdAt < 4000;

                const methodStyle =
                  payment.method === 'cashapp'
                    ? { bg: 'var(--cashapp-bg)', fg: 'var(--cashapp)', label: 'Cash App', Icon: DollarSign }
                    : payment.method === 'roblox'
                      ? { bg: 'var(--roblox-bg)', fg: 'var(--roblox)', label: 'Roblox Gamepass', Icon: RobuxIcon }
                      : { bg: 'var(--other-bg)', fg: 'var(--other)', label: 'Other USD', Icon: CreditCard };

                const MethodIcon = methodStyle.Icon;

                return (
                  <motion.div
                    key={payment.id}
                    layout="position"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6, transition: { duration: 0.14 } }}
                    whileHover={{ y: -2 }}
                    transition={springs.smooth}
                    onClick={() => {
                      play(isInspected ? 'close' : 'select');
                      setInspectedId(isInspected ? null : payment.id);
                    }}
                    className={`glass-panel group rounded-[20px] p-5 cursor-pointer space-y-4 transition-all ${isFresh ? 't-row-new' : ''}`}
                    style={{
                      borderColor: isInspected ? methodStyle.fg : undefined,
                      boxShadow: isInspected ? 'var(--shadow-float)' : undefined,
                    }}
                  >
                    {/* Top Row: Icon + Title + Meta on left, Big Amount on right */}
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex items-start gap-3.5 min-w-0">
                        <div
                          className="w-10 h-10 rounded-[12px] flex items-center justify-center shrink-0"
                          style={{ background: methodStyle.bg, color: methodStyle.fg }}
                        >
                          <MethodIcon className="w-4.5 h-4.5" />
                        </div>
                        <div className="min-w-0">
                          <div className="text-[14.5px] font-semibold tracking-tight truncate">
                            {payment.title}
                          </div>
                          <div
                            className="flex flex-wrap items-center gap-x-2 gap-y-1 mt-1 text-[12px]"
                            style={{ color: 'var(--fg-muted)' }}
                          >
                            <span className="tabular-nums">{payment.date}</span>
                            <span>·</span>
                            <span className="font-medium" style={{ color: methodStyle.fg }}>
                              {methodStyle.label}
                            </span>
                            {payment.recipientHandle && (
                              <>
                                <span>·</span>
                                <span>{payment.recipientHandle}</span>
                              </>
                            )}
                            {proj && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  if (onOpenProject) {
                                    play('open');
                                    onOpenProject(proj.id);
                                  }
                                }}
                                className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium cursor-pointer hover:opacity-85"
                                style={{
                                  background: `${proj.color}1c`,
                                  color: proj.color,
                                }}
                              >
                                <FolderKanban className="w-2.5 h-2.5" />
                                {proj.name}
                              </button>
                            )}
                            {payment.gamepassUrl && (
                              <a
                                href={payment.gamepassUrl}
                                target="_blank"
                                rel="noreferrer"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  play('open');
                                }}
                                className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium hover:underline"
                                style={{
                                  background: 'var(--roblox-bg)',
                                  color: 'var(--roblox)',
                                }}
                              >
                                Gamepass{gpId ? ` #${gpId.slice(-4)}` : ''}
                                <ExternalLink className="w-2.5 h-2.5" />
                              </a>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-3 shrink-0">
                        <div className="text-right">
                          <div
                            className="text-[18px] font-semibold tabular-nums leading-tight"
                            style={{ color: isRobux ? 'var(--roblox)' : 'var(--fg)' }}
                          >
                            {formattedTotal}
                          </div>
                          <div className="text-[11px] mt-0.5" style={{ color: 'var(--fg-muted)' }}>
                            {isRobux ? 'Robux spent' : 'USD spent'}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            play('open');
                            onSelectPayment(payment);
                          }}
                          className="hidden sm:flex items-center justify-center w-8 h-8 rounded-[9px] opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                          style={{
                            background: 'var(--surface-subtle)',
                            color: 'var(--fg-secondary)',
                          }}
                          title="Edit payment & shares"
                        >
                          <SlidersHorizontal className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {/* Bottom Strip: Shares % bar + People chips (never crowded!) */}
                    <div
                      className="rounded-[12px] px-3.5 py-3 space-y-2.5"
                      style={{ background: 'var(--surface-subtle)' }}
                    >
                      {payment.shares.length === 0 ? (
                        <div className="text-[12px]" style={{ color: 'var(--fg-muted)' }}>
                          No people on shares yet — click to inspect or assign % splits
                        </div>
                      ) : (
                        <>
                          <div
                            className="h-2 w-full rounded-full overflow-hidden flex gap-[3px]"
                            style={{ background: 'var(--border)' }}
                          >
                            {payment.shares.map((s) => (
                              <motion.div
                                key={s.id}
                                layout
                                transition={springs.smooth}
                                style={{
                                  width: `${Math.max(0, Math.min(100, s.percentage))}%`,
                                  background: getPersonColor(s.name, savedPeople),
                                }}
                                className="h-full rounded-full"
                              />
                            ))}
                          </div>

                          <div className="flex flex-wrap items-center gap-2">
                            {payment.shares.map((s) => {
                              const cut = (payment.amount * s.percentage) / 100;
                              const cutStr = isRobux ? formatRobux(cut) : formatUSD(cut);
                              const color = getPersonColor(s.name, savedPeople);
                              return (
                                <span
                                  key={s.id}
                                  className="inline-flex items-center gap-2 rounded-[9px] px-2.5 py-1 text-[12px]"
                                  style={{
                                    background: 'var(--surface)',
                                    border: '1px solid var(--border)',
                                  }}
                                >
                                  <span
                                    className="w-2 h-2 rounded-full shrink-0"
                                    style={{ background: color }}
                                  />
                                  <span className="font-medium">{s.name || 'Unnamed'}</span>
                                  <span
                                    className="tabular-nums font-semibold"
                                    style={{ color }}
                                  >
                                    {s.percentage}%
                                  </span>
                                  <span className="tabular-nums" style={{ color: 'var(--fg-muted)' }}>
                                    {cutStr}
                                  </span>
                                </span>
                              );
                            })}
                          </div>
                        </>
                      )}
                    </div>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>

          {/* Mini Side Detailed Stats Inspector */}
          <AnimatePresence mode="wait">
            {inspectedPayment && (
              <div className="lg:col-span-5">
                <PaymentInspector
                  payment={inspectedPayment}
                  allPayments={payments}
                  project={
                    inspectedPayment.projectId
                      ? projects.find((pr) => pr.id === inspectedPayment.projectId)
                      : undefined
                  }
                  savedPeople={savedPeople}
                  onClose={() => setInspectedId(null)}
                  onEdit={(p) => onSelectPayment(p)}
                  onOpenProject={onOpenProject}
                />
              </div>
            )}
          </AnimatePresence>
        </div>
      )}
    </section>
  );
}
