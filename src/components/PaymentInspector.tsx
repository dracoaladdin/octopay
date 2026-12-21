import React from 'react';
import { motion } from 'motion/react';
import {
  X,
  DollarSign,
  CreditCard,
  ExternalLink,
  Pencil,
  FolderKanban,
  Users,
  PieChart,
  Calendar,
  StickyNote,
} from 'lucide-react';
import { Payment, Project, SavedPerson } from '../types';
import {
  buildCashAppUrl,
  formatRobux,
  formatUSD,
  getPersonColor,
  parseRobloxGamepassId,
} from '../lib/storage';
import { RobuxIcon } from './Icons';
import { OdometerNumber } from './OdometerNumber';
import { CopyButton } from './TransitionsPrimitives';
import { springs } from '../lib/motion';
import { useSound } from '../lib/sounds';

interface PaymentInspectorProps {
  payment: Payment;
  allPayments: Payment[];
  project?: Project;
  savedPeople: SavedPerson[];
  onClose: () => void;
  onEdit: (payment: Payment) => void;
  onOpenProject?: (projectId: string) => void;
}

/**
 * Sticky mini side-panel inspector beside the Payment Log.
 * Shows rich stats, share payout breakdown, % of total spend, Roblox tax math,
 * links, notes, and a quick button to edit the payment.
 */
export function PaymentInspector({
  payment,
  allPayments,
  project,
  savedPeople,
  onClose,
  onEdit,
  onOpenProject,
}: PaymentInspectorProps) {
  const { play } = useSound();

  const isRobux = payment.currency === 'robux';
  const fmt = (n: number) => (isRobux ? formatRobux(n) : formatUSD(n));

  // Stats relative to all payments of the same currency
  const sameCurrencyTotal = allPayments
    .filter((p) => p.currency === payment.currency)
    .reduce((sum, p) => sum + p.amount, 0);
  const pctOfBudget =
    sameCurrencyTotal > 0 ? Math.round((payment.amount / sameCurrencyTotal) * 1000) / 10 : 0;

  const gpId = payment.gamepassUrl ? parseRobloxGamepassId(payment.gamepassUrl) : null;
  const creatorRobux = Math.round(payment.amount * 0.7);
  const robloxTax = payment.amount - creatorRobux;
  const devexUsd = payment.amount * 0.0035;

  const methodStyle =
    payment.method === 'cashapp'
      ? { bg: 'var(--cashapp-bg)', fg: 'var(--cashapp)', label: 'Cash App', Icon: DollarSign }
      : payment.method === 'roblox'
        ? { bg: 'var(--roblox-bg)', fg: 'var(--roblox)', label: 'Roblox Gamepass', Icon: RobuxIcon }
        : { bg: 'var(--other-bg)', fg: 'var(--other)', label: 'Other USD', Icon: CreditCard };

  const MethodIcon = methodStyle.Icon;

  return (
    <motion.aside
      key={payment.id}
      initial={{ opacity: 0, x: 16, scale: 0.98, filter: 'blur(4px)' }}
      animate={{ opacity: 1, x: 0, scale: 1, filter: 'blur(0px)' }}
      exit={{ opacity: 0, x: 12, scale: 0.98, filter: 'blur(3px)', transition: { duration: 0.14 } }}
      transition={springs.smooth}
      className="glass-panel rounded-[24px] p-5 space-y-4 sticky top-20 self-start"
      style={{
        boxShadow: 'var(--shadow-float)',
      }}
    >
      {/* Top Bar */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3 min-w-0">
          <div
            className="w-10 h-10 rounded-[12px] flex items-center justify-center shrink-0"
            style={{ background: methodStyle.bg, color: methodStyle.fg }}
          >
            <MethodIcon className="w-4.5 h-4.5" />
          </div>
          <div className="min-w-0">
            <div className="text-[11px] font-medium" style={{ color: methodStyle.fg }}>
              {methodStyle.label}
            </div>
            <h3 className="text-[15px] font-semibold tracking-tight leading-snug break-words">
              {payment.title}
            </h3>
          </div>
        </div>

        <motion.button
          type="button"
          whileTap={{ scale: 0.92 }}
          onClick={() => {
            play('close');
            onClose();
          }}
          className="p-1.5 rounded-[8px] cursor-pointer shrink-0"
          style={{ background: 'var(--surface-subtle)', color: 'var(--fg-secondary)' }}
          aria-label="Close payment stats"
        >
          <X className="w-3.5 h-3.5" />
        </motion.button>
      </div>

      {/* Big Amount Spotlight + Radial % of Total Budget Ring */}
      <div className="glass-inset rounded-[16px] p-4 space-y-3">
        <div className="flex items-center justify-between gap-3">
          <div>
            <span
              className="font-display text-[30px] font-bold tracking-tight block leading-none"
              style={{ color: isRobux ? 'var(--roblox)' : 'var(--fg)' }}
            >
              <OdometerNumber text={fmt(payment.amount)} />
            </span>
            <span className="text-[11.5px] mt-1.5 inline-block" style={{ color: 'var(--fg-muted)' }}>
              {isRobux ? 'Robux Gamepass Spend' : 'USD Spend'}
            </span>
          </div>

          {/* Crisp SVG Radial Budget Share Gauge (BoardUI / Apple Health style) */}
          <div className="relative w-14 h-14 shrink-0 flex items-center justify-center">
            <svg viewBox="0 0 56 56" className="w-full h-full -rotate-90">
              <circle
                cx="28"
                cy="28"
                r="22"
                fill="none"
                stroke="var(--hairline)"
                strokeWidth="5"
              />
              <motion.circle
                cx="28"
                cy="28"
                r="22"
                fill="none"
                stroke={methodStyle.fg}
                strokeWidth="5"
                strokeLinecap="round"
                initial={{ strokeDashoffset: 2 * Math.PI * 22 }}
                animate={{
                  strokeDashoffset:
                    2 * Math.PI * 22 * (1 - Math.min(100, Math.max(0, pctOfBudget)) / 100),
                }}
                strokeDasharray={2 * Math.PI * 22}
                transition={springs.smooth}
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center leading-none">
              <span className="tabular-nums text-[11px] font-bold">{Math.round(pctOfBudget)}%</span>
              <span className="text-[8.5px]" style={{ color: 'var(--fg-muted)' }}>
                total
              </span>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-[11.5px]" style={{ color: 'var(--fg-muted)' }}>
          <span className="inline-flex items-center gap-1 tabular-nums">
            <Calendar className="w-3 h-3" />
            {payment.date}
          </span>
          {project && (
            <button
              type="button"
              onClick={() => {
                if (onOpenProject) {
                  play('open');
                  onOpenProject(project.id);
                }
              }}
              className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium cursor-pointer hover:opacity-85"
              style={{ background: `${project.color}1c`, color: project.color }}
            >
              <FolderKanban className="w-2.5 h-2.5" />
              {project.name}
            </button>
          )}
        </div>

        {/* Robux Fee & DevEx Mini Breakdown */}
        {isRobux && (
          <div
            className="pt-2.5 mt-1 grid grid-cols-3 gap-2 text-[11px] tabular-nums"
            style={{ borderTop: '1px solid var(--border)' }}
          >
            <div>
              <div style={{ color: 'var(--fg-muted)' }}>Creator (70%)</div>
              <div className="font-semibold mt-0.5">{formatRobux(creatorRobux)}</div>
            </div>
            <div>
              <div style={{ color: 'var(--fg-muted)' }}>Roblox Fee</div>
              <div className="font-semibold mt-0.5">{formatRobux(robloxTax)}</div>
            </div>
            <div>
              <div style={{ color: 'var(--fg-muted)' }}>DevEx Est.</div>
              <div className="font-semibold mt-0.5">{formatUSD(devexUsd)}</div>
            </div>
          </div>
        )}
      </div>

      {/* Mini Stats Pair */}
      <div className="grid grid-cols-2 gap-2.5">
        <div
          className="rounded-[12px] p-3"
          style={{ background: 'var(--surface-subtle)', border: '1px solid var(--border)' }}
        >
          <div className="flex items-center gap-1.5 text-[11px]" style={{ color: 'var(--fg-muted)' }}>
            <Users className="w-3 h-3" />
            People on Shares
          </div>
          <div className="text-[16px] font-semibold tabular-nums mt-0.5">
            {payment.shares.length}
          </div>
        </div>

        <div
          className="rounded-[12px] p-3"
          style={{ background: 'var(--surface-subtle)', border: '1px solid var(--border)' }}
        >
          <div className="flex items-center gap-1.5 text-[11px]" style={{ color: 'var(--fg-muted)' }}>
            <PieChart className="w-3 h-3" />
            Split Assigned
          </div>
          <div className="text-[16px] font-semibold tabular-nums mt-0.5">
            {Math.round(payment.shares.reduce((s, x) => s + x.percentage, 0) * 10) / 10}%
          </div>
        </div>
      </div>

      {/* Detailed Share Payouts */}
      <div className="space-y-2.5">
        <div className="text-[12px] font-semibold" style={{ color: 'var(--fg-secondary)' }}>
          Share Breakdown
        </div>
        {payment.shares.length === 0 ? (
          <div
            className="rounded-[10px] p-3 text-[12px]"
            style={{ background: 'var(--surface-subtle)', color: 'var(--fg-muted)' }}
          >
            No shares assigned yet. Click Edit to add people & %.
          </div>
        ) : (
          <div className="space-y-2">
            {payment.shares.map((s) => {
              const color = getPersonColor(s.name, savedPeople);
              const cut = (payment.amount * s.percentage) / 100;
              return (
                <div
                  key={s.id}
                  className="rounded-[10px] p-2.5 space-y-1.5"
                  style={{ background: 'var(--surface-subtle)' }}
                >
                  <div className="flex items-center justify-between gap-2 text-[12.5px]">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ background: color }}
                      />
                      <span className="font-medium truncate">{s.name || 'Unnamed'}</span>
                    </div>
                    <div className="flex items-center gap-2 tabular-nums shrink-0">
                      <span className="font-semibold" style={{ color }}>
                        {s.percentage}%
                      </span>
                      <span className="font-semibold">{fmt(cut)}</span>
                    </div>
                  </div>
                  <div
                    className="h-1.5 w-full rounded-full overflow-hidden"
                    style={{ background: 'var(--border)' }}
                  >
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${Math.max(0, Math.min(100, s.percentage))}%` }}
                      transition={springs.smooth}
                      className="h-full rounded-full"
                      style={{ background: color }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Recipient / Gamepass Link / Notes */}
      {(payment.recipientHandle || payment.gamepassUrl || payment.notes) && (
        <div className="space-y-2 pt-1" style={{ borderTop: '1px solid var(--border)' }}>
          {payment.recipientHandle && (
            <div className="flex items-center justify-between gap-2 text-[12px]">
              <span style={{ color: 'var(--fg-muted)' }}>Recipient</span>
              <div className="flex items-center gap-1.5">
                <span className="font-medium">{payment.recipientHandle}</span>
                <CopyButton value={payment.recipientHandle!} label="Copy handle" />
                {payment.method === 'cashapp' && (
                  <a
                    href={buildCashAppUrl(payment.recipientHandle, payment.amount)}
                    target="_blank"
                    rel="noreferrer"
                    className="t-press t-press--icon w-8 h-8 rounded-full flex items-center justify-center"
                    style={{ background: 'var(--cashapp-bg)', color: 'var(--cashapp)' }}
                    title="Open Cash App"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}
              </div>
            </div>
          )}

          {payment.gamepassUrl && (
            <div className="flex items-center justify-between gap-2 text-[12px]">
              <span style={{ color: 'var(--fg-muted)' }}>Gamepass</span>
              <a
                href={payment.gamepassUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 font-medium hover:underline truncate max-w-[200px]"
                style={{ color: 'var(--roblox)' }}
              >
                {gpId ? `Pass #${gpId}` : 'Open Link'}
                <ExternalLink className="w-3 h-3 shrink-0" />
              </a>
            </div>
          )}

          {payment.notes && (
            <div
              className="rounded-[10px] p-2.5 text-[12px] flex items-start gap-2"
              style={{ background: 'var(--surface-subtle)', color: 'var(--fg-secondary)' }}
            >
              <StickyNote className="w-3.5 h-3.5 shrink-0 mt-0.5" style={{ color: 'var(--fg-muted)' }} />
              <span>{payment.notes}</span>
            </div>
          )}
        </div>
      )}

      {/* Footer Edit CTA */}
      <motion.button
        type="button"
        whileTap={{ scale: 0.97 }}
        onClick={() => {
          play('open');
          onEdit(payment);
        }}
        className="metal-btn w-full inline-flex items-center justify-center gap-1.5 rounded-full py-2.5 px-4 text-[12.5px] font-semibold cursor-pointer"
        style={{ background: 'var(--accent)', color: 'var(--accent-fg)' }}
      >
        <Pencil className="w-3.5 h-3.5" />
        Edit Payment & Shares
      </motion.button>
    </motion.aside>
  );
}
