import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence, useIsPresent } from 'motion/react';
import {
  Search,
  Plus,
  Send,
  FolderKanban,
  Users,
  Receipt,
  Download,
  CornerDownLeft,
} from 'lucide-react';
import { Payment, Project, SavedPerson } from '../types';
import { formatRobux, formatUSD } from '../lib/storage';
import { springs } from '../lib/motion';
import { useSound } from '../lib/sounds';

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  projects: Project[];
  payments: Payment[];
  savedPeople: SavedPerson[];
  onLogPayment: () => void;
  onGoSend: () => void;
  onOpenProject: (projectId: string) => void;
  onEditPayment: (payment: Payment) => void;
  onPayPerson: (person: SavedPerson) => void;
  onExport: () => void;
}

interface CmdItem {
  id: string;
  group: string;
  label: string;
  meta?: string;
  Icon: React.ElementType;
  color?: string;
  run: () => void;
}

function PaletteInner({
  onClose,
  projects,
  payments,
  savedPeople,
  onLogPayment,
  onGoSend,
  onOpenProject,
  onEditPayment,
  onPayPerson,
  onExport,
}: Omit<CommandPaletteProps, 'open'>) {
  const isPresent = useIsPresent();
  const { play } = useSound();
  const [query, setQuery] = useState('');
  const [activeIdx, setActiveIdx] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const items = useMemo<CmdItem[]>(() => {
    const base: CmdItem[] = [
      {
        id: 'act-log',
        group: 'Quick Actions',
        label: 'Log a new payment',
        meta: 'USD or Robux',
        Icon: Plus,
        color: 'var(--accent)',
        run: onLogPayment,
      },
      {
        id: 'act-send',
        group: 'Quick Actions',
        label: 'Send payment (Cash App / Roblox Gamepass)',
        meta: 'Express checkout',
        Icon: Send,
        color: 'var(--cashapp)',
        run: onGoSend,
      },
      {
        id: 'act-export',
        group: 'Quick Actions',
        label: 'Export full JSON backup',
        meta: 'Projects, payments & shares',
        Icon: Download,
        run: onExport,
      },
      ...projects.map((p) => ({
        id: `proj-${p.id}`,
        group: 'Projects',
        label: p.name,
        meta: p.description || 'Open project logs',
        Icon: FolderKanban,
        color: p.color,
        run: () => onOpenProject(p.id),
      })),
      ...savedPeople.map((person) => ({
        id: `ppl-${person.name}`,
        group: 'People',
        label: `Pay ${person.name}`,
        meta: [person.cashtag, person.robloxUser ? `@${person.robloxUser}` : '']
          .filter(Boolean)
          .join(' · '),
        Icon: Users,
        color: person.color,
        run: () => onPayPerson(person),
      })),
      ...payments.slice(0, 8).map((pay) => ({
        id: `pay-${pay.id}`,
        group: 'Recent Payments',
        label: pay.title,
        meta: `${pay.currency === 'robux' ? formatRobux(pay.amount) : formatUSD(pay.amount)} · ${pay.date}`,
        Icon: Receipt,
        color: pay.currency === 'robux' ? 'var(--roblox)' : 'var(--cashapp)',
        run: () => onEditPayment(pay),
      })),
    ];

    const q = query.trim().toLowerCase();
    if (!q) return base.slice(0, 12);
    return base.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        (item.meta || '').toLowerCase().includes(q) ||
        item.group.toLowerCase().includes(q)
    );
  }, [
    query,
    projects,
    payments,
    savedPeople,
    onLogPayment,
    onGoSend,
    onOpenProject,
    onEditPayment,
    onPayPerson,
    onExport,
  ]);

  useEffect(() => {
    setActiveIdx(0);
  }, [query]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        play('close');
        onClose();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        play('tick');
        setActiveIdx((i) => (items.length ? (i + 1) % items.length : 0));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        play('tick');
        setActiveIdx((i) => (items.length ? (i - 1 + items.length) % items.length : 0));
      } else if (e.key === 'Enter' && items[activeIdx]) {
        e.preventDefault();
        play('select');
        onClose();
        items[activeIdx].run();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [items, activeIdx, onClose, play]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-[14vh] px-4"
      style={{ pointerEvents: isPresent ? 'auto' : 'none' }}
    >
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0, transition: { duration: 0.14 } }}
        onClick={() => {
          play('close');
          onClose();
        }}
        className="absolute inset-0 bg-slate-950/35 backdrop-blur-[4px]"
      />

      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: -12, filter: 'blur(6px)' }}
        animate={{ opacity: 1, scale: 1, y: 0, filter: 'blur(0px)' }}
        exit={{ opacity: 0, scale: 0.96, y: -8, filter: 'blur(4px)', transition: { duration: 0.13 } }}
        transition={springs.morph}
        className="glass-panel relative z-10 w-full max-w-[540px] rounded-[22px] overflow-hidden"
        style={{ boxShadow: 'var(--shadow-float)' }}
      >
        <div
          className="px-4 py-3.5 flex items-center gap-3"
          style={{ borderBottom: '1px solid var(--hairline)' }}
        >
          <Search className="w-4 h-4 shrink-0" style={{ color: 'var(--fg-muted)' }} />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Jump to a project, payment, person, or action..."
            className="flex-1 bg-transparent text-[14px] placeholder:opacity-60"
            style={{ color: 'var(--fg)' }}
          />
          <kbd
            className="rounded-[6px] px-1.5 py-0.5 text-[10.5px] font-medium"
            style={{
              background: 'var(--glass-inset)',
              border: '1px solid var(--border)',
              color: 'var(--fg-muted)',
            }}
          >
            ESC
          </kbd>
        </div>

        <div className="max-h-[340px] overflow-y-auto p-2 space-y-1">
          {items.length === 0 ? (
            <div className="py-10 text-center text-[13px]" style={{ color: 'var(--fg-muted)' }}>
              No matching commands or records.
            </div>
          ) : (
            items.map((item, idx) => {
              const active = idx === activeIdx;
              const Icon = item.Icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  onMouseEnter={() => setActiveIdx(idx)}
                  onClick={() => {
                    play('select');
                    onClose();
                    item.run();
                  }}
                  className="w-full rounded-[12px] px-3 py-2.5 flex items-center justify-between gap-3 text-left cursor-pointer transition-colors"
                  style={{
                    background: active ? 'var(--glass-inset)' : 'transparent',
                  }}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className="w-8 h-8 rounded-[9px] flex items-center justify-center shrink-0"
                      style={{
                        background: item.color ? `${item.color}1c` : 'var(--glass-inset)',
                        color: item.color || 'var(--fg-secondary)',
                      }}
                    >
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-[13px] font-medium truncate">{item.label}</div>
                      {item.meta && (
                        <div className="text-[11.5px] truncate" style={{ color: 'var(--fg-muted)' }}>
                          {item.meta}
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-[11px]" style={{ color: 'var(--fg-muted)' }}>
                      {item.group}
                    </span>
                    {active && (
                      <CornerDownLeft className="w-3.5 h-3.5" style={{ color: 'var(--accent)' }} />
                    )}
                  </div>
                </button>
              );
            })
          )}
        </div>
      </motion.div>
    </div>
  );
}

export function CommandPalette(props: CommandPaletteProps) {
  return (
    <AnimatePresence>
      {props.open && <PaletteInner {...props} />}
    </AnimatePresence>
  );
}
