import React, { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ShieldCheck,
  Crown,
  Users,
  DollarSign,
  FolderKanban,
  Receipt,
  Eye,
  Ban,
  CheckCircle2,
  KeyRound,
  X,
  ExternalLink,
} from 'lucide-react';
import {
  UserAccount,
  loadUsers,
  ownerDeleteUser,
  ownerResetPassword,
  ownerUpdateUser,
} from '../lib/auth';
import {
  formatRobux,
  formatUSD,
  loadAccounts,
  loadPayments,
  loadProjects,
} from '../lib/storage';
import { RobuxIcon } from './Icons';
import { OdometerNumber } from './OdometerNumber';
import { HoldBilliardsButton } from './TransitionsPrimitives';
import { springs } from '../lib/motion';
import { useSound } from '../lib/sounds';

interface OwnerAdminSectionProps {
  currentUser: UserAccount;
  onNotify: (title: string, subtitle?: string, tone?: 'success' | 'robux' | 'info') => void;
}

/**
 * Owner-only Admin Console:
 * - Global totals across all registered accounts
 * - View every account's profile, email, username, role, join/last-login dates,
 *   connected Cash App / Roblox handles, projects, and full payment logs
 * - Promote/demote roles, suspend/unsuspend, reset forgotten passwords (hashed),
 *   or remove accounts with HoldBilliardsButton
 */
export function OwnerAdminSection({ currentUser, onNotify }: OwnerAdminSectionProps) {
  const { play } = useSound();
  const [users, setUsers] = useState<UserAccount[]>(() => loadUsers());
  const [inspectedUserId, setInspectedUserId] = useState<string | null>(null);
  const [resetTargetId, setResetTargetId] = useState<string | null>(null);
  const [newPassword, setNewPassword] = useState('');

  const enrichedUsers = useMemo(() => {
    return users.map((u) => {
      const payments = loadPayments(u.id);
      const projects = loadProjects(u.id);
      const connected = loadAccounts(u.id);
      const usd = payments
        .filter((p) => p.currency === 'usd')
        .reduce((s, p) => s + p.amount, 0);
      const robux = payments
        .filter((p) => p.currency === 'robux')
        .reduce((s, p) => s + p.amount, 0);
      return { user: u, payments, projects, connected, usd, robux };
    });
  }, [users]);

  const globalTotals = useMemo(() => {
    return enrichedUsers.reduce(
      (acc, item) => ({
        users: acc.users + 1,
        usd: acc.usd + item.usd,
        robux: acc.robux + item.robux,
        logs: acc.logs + item.payments.length,
        projects: acc.projects + item.projects.length,
      }),
      { users: 0, usd: 0, robux: 0, logs: 0, projects: 0 }
    );
  }, [enrichedUsers]);

  const inspected = enrichedUsers.find((e) => e.user.id === inspectedUserId) || null;

  const handleToggleRole = (u: UserAccount) => {
    if (u.id === currentUser.id) return;
    play('select');
    const nextRole = u.role === 'owner' ? 'member' : 'owner';
    setUsers(ownerUpdateUser(u.id, { role: nextRole }));
    onNotify('Role updated', `@${u.username} is now ${nextRole}`, 'info');
  };

  const handleToggleSuspend = (u: UserAccount) => {
    if (u.id === currentUser.id) return;
    play('toggle');
    const nextStatus = u.status === 'active' ? 'suspended' : 'active';
    setUsers(ownerUpdateUser(u.id, { status: nextStatus }));
    onNotify(
      nextStatus === 'suspended' ? 'Account suspended' : 'Account reactivated',
      `@${u.username}`,
      'info'
    );
  };

  const handleResetPassword = async (e: React.FormEvent, u: UserAccount) => {
    e.preventDefault();
    if (newPassword.length < 6) return;
    const ok = await ownerResetPassword(u.id, newPassword);
    if (ok) {
      play('success');
      setUsers(loadUsers());
      setResetTargetId(null);
      setNewPassword('');
      onNotify('Password reset', `Updated salted hash for @${u.username}`, 'success');
    }
  };

  const handleDeleteAccount = (u: UserAccount) => {
    if (u.id === currentUser.id) return;
    setUsers(ownerDeleteUser(u.id));
    if (inspectedUserId === u.id) setInspectedUserId(null);
    onNotify('Account removed', `@${u.username} deleted`, 'info');
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="inline-flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-sky-300" />
            <h2 className="font-display text-[22px] font-semibold tracking-tight text-white sky-text">
              Owner Admin Console
            </h2>
          </div>
          <p className="text-[13px] text-white/85 sky-text mt-0.5">
            Signed in as Owner (@{currentUser.username}) — audit all registered accounts, roles, connected handles, and payment ledgers.
          </p>
        </div>
      </div>

      {/* Global Platform KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="glass-panel rounded-[20px] p-4">
          <div className="flex items-center justify-between text-[11.5px]" style={{ color: 'var(--fg-muted)' }}>
            <span>Registered Accounts</span>
            <Users className="w-3.5 h-3.5" />
          </div>
          <div className="font-display text-[24px] font-semibold mt-1">
            <OdometerNumber text={String(globalTotals.users)} />
          </div>
        </div>

        <div className="glass-panel rounded-[20px] p-4">
          <div className="flex items-center justify-between text-[11.5px]" style={{ color: 'var(--fg-muted)' }}>
            <span>All-Account USD</span>
            <DollarSign className="w-3.5 h-3.5" style={{ color: 'var(--cashapp)' }} />
          </div>
          <div className="font-display text-[24px] font-semibold mt-1">
            <OdometerNumber text={formatUSD(globalTotals.usd)} />
          </div>
        </div>

        <div className="glass-panel rounded-[20px] p-4">
          <div className="flex items-center justify-between text-[11.5px]" style={{ color: 'var(--fg-muted)' }}>
            <span>All-Account Robux</span>
            <RobuxIcon className="w-4 h-4" style={{ color: 'var(--roblox)' }} />
          </div>
          <div className="font-display text-[24px] font-semibold mt-1" style={{ color: 'var(--roblox)' }}>
            <OdometerNumber text={formatRobux(globalTotals.robux)} />
          </div>
        </div>

        <div className="glass-panel rounded-[20px] p-4">
          <div className="flex items-center justify-between text-[11.5px]" style={{ color: 'var(--fg-muted)' }}>
            <span>Total Logs & Projects</span>
            <Receipt className="w-3.5 h-3.5" />
          </div>
          <div className="font-display text-[24px] font-semibold tabular-nums mt-1">
            {globalTotals.logs}{' '}
            <span className="text-[13px] font-normal" style={{ color: 'var(--fg-muted)' }}>
              / {globalTotals.projects} proj
            </span>
          </div>
        </div>
      </div>

      {/* Master-Detail Accounts + User Audit Inspector */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className={`space-y-3 ${inspected ? 'lg:col-span-7' : 'lg:col-span-12'}`}>
          {enrichedUsers.map(({ user, payments, projects, connected, usd, robux }) => {
            const isSelf = user.id === currentUser.id;
            const isSelected = inspectedUserId === user.id;

            return (
              <motion.div
                key={user.id}
                layout="position"
                className="glass-panel rounded-[20px] p-5 space-y-4"
                style={{
                  borderColor: isSelected ? 'var(--accent)' : undefined,
                  boxShadow: isSelected ? 'var(--shadow-float)' : undefined,
                }}
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className="w-11 h-11 rounded-[14px] flex items-center justify-center text-white font-semibold text-[14px] shrink-0"
                      style={{
                        background: user.role === 'owner' ? 'var(--roblox)' : 'var(--accent)',
                      }}
                    >
                      {user.displayName.slice(0, 2).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-[15px] font-semibold truncate">{user.displayName}</span>
                        <span
                          className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold"
                          style={{
                            background:
                              user.role === 'owner' ? 'var(--roblox-bg)' : 'var(--glass-inset)',
                            color: user.role === 'owner' ? 'var(--roblox)' : 'var(--fg-secondary)',
                          }}
                        >
                          {user.role === 'owner' && <Crown className="w-3 h-3" />}
                          {user.role === 'owner' ? 'Owner' : 'Member'}
                        </span>
                        {user.status === 'suspended' && (
                          <span
                            className="rounded-full px-2 py-0.5 text-[11px] font-semibold"
                            style={{ background: 'var(--danger-bg)', color: 'var(--danger)' }}
                          >
                            Suspended
                          </span>
                        )}
                        {isSelf && (
                          <span className="text-[11px]" style={{ color: 'var(--fg-muted)' }}>
                            (You)
                          </span>
                        )}
                      </div>
                      <div className="text-[12px] mt-0.5 flex flex-wrap items-center gap-x-2" style={{ color: 'var(--fg-muted)' }}>
                        <span>@{user.username}</span>
                        <span>·</span>
                        <span>{user.email}</span>
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      play(isSelected ? 'close' : 'open');
                      setInspectedUserId(isSelected ? null : user.id);
                    }}
                    className="glass-inset t-press inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[12px] font-semibold cursor-pointer"
                    style={{ color: 'var(--fg)' }}
                  >
                    <Eye className="w-3.5 h-3.5" />
                    {isSelected ? 'Hide Logs' : 'Inspect Data'}
                  </button>
                </div>

                {/* Account Stats Row */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-[12px]">
                  <div className="glass-inset rounded-[12px] px-3 py-2">
                    <div className="text-[10.5px]" style={{ color: 'var(--fg-muted)' }}>USD Logged</div>
                    <div className="font-semibold tabular-nums mt-0.5">{formatUSD(usd)}</div>
                  </div>
                  <div className="glass-inset rounded-[12px] px-3 py-2">
                    <div className="text-[10.5px]" style={{ color: 'var(--fg-muted)' }}>Robux Logged</div>
                    <div className="font-semibold tabular-nums mt-0.5" style={{ color: 'var(--roblox)' }}>
                      {formatRobux(robux)}
                    </div>
                  </div>
                  <div className="glass-inset rounded-[12px] px-3 py-2">
                    <div className="text-[10.5px]" style={{ color: 'var(--fg-muted)' }}>Logs / Projects</div>
                    <div className="font-semibold tabular-nums mt-0.5">
                      {payments.length} / {projects.length}
                    </div>
                  </div>
                  <div className="glass-inset rounded-[12px] px-3 py-2">
                    <div className="text-[10.5px]" style={{ color: 'var(--fg-muted)' }}>Last Login</div>
                    <div className="font-medium tabular-nums mt-0.5 truncate">
                      {new Date(user.lastLoginAt).toLocaleDateString()}
                    </div>
                  </div>
                </div>

                {/* Connected Handles + Owner Actions */}
                <div
                  className="pt-3 flex flex-wrap items-center justify-between gap-2.5"
                  style={{ borderTop: '1px solid var(--hairline)' }}
                >
                  <div className="flex flex-wrap items-center gap-1.5 text-[11.5px]">
                    {connected.cashappConnected && (
                      <span
                        className="rounded-full px-2.5 py-0.5 font-medium"
                        style={{ background: 'var(--cashapp-bg)', color: 'var(--cashapp)' }}
                      >
                        Cash App {connected.cashappTag}
                      </span>
                    )}
                    {connected.robloxConnected && (
                      <span
                        className="rounded-full px-2.5 py-0.5 font-medium"
                        style={{ background: 'var(--roblox-bg)', color: 'var(--roblox)' }}
                      >
                        Roblox @{connected.robloxUsername}
                      </span>
                    )}
                    {!connected.cashappConnected && !connected.robloxConnected && (
                      <span style={{ color: 'var(--fg-muted)' }}>No linked payment handles yet</span>
                    )}
                  </div>

                  {!isSelf && (
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleToggleRole(user)}
                        className="glass-inset t-press rounded-full px-2.5 py-1 text-[11.5px] font-medium cursor-pointer"
                      >
                        {user.role === 'owner' ? 'Demote' : 'Make Owner'}
                      </button>

                      <button
                        type="button"
                        onClick={() => handleToggleSuspend(user)}
                        className="glass-inset t-press inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11.5px] font-medium cursor-pointer"
                        style={{
                          color: user.status === 'active' ? 'var(--danger)' : 'var(--cashapp)',
                        }}
                      >
                        {user.status === 'active' ? (
                          <>
                            <Ban className="w-3 h-3" /> Suspend
                          </>
                        ) : (
                          <>
                            <CheckCircle2 className="w-3 h-3" /> Unsuspend
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          play('tap');
                          setResetTargetId(resetTargetId === user.id ? null : user.id);
                          setNewPassword('');
                        }}
                        className="glass-inset t-press inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11.5px] font-medium cursor-pointer"
                      >
                        <KeyRound className="w-3 h-3" /> Reset PW
                      </button>

                      <HoldBilliardsButton
                        label="Hold delete"
                        doneLabel="Removed"
                        tone="danger"
                        onConfirm={() => handleDeleteAccount(user)}
                      />
                    </div>
                  )}
                </div>

                {/* Inline Password Reset Form */}
                <AnimatePresence>
                  {resetTargetId === user.id && (
                    <motion.form
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      onSubmit={(e) => handleResetPassword(e, user)}
                      className="overflow-hidden pt-2 flex items-center gap-2"
                    >
                      <input
                        type="password"
                        minLength={6}
                        required
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        placeholder="New temporary password (min 6 chars)"
                        className="glass-inset flex-1 rounded-[10px] px-3 py-1.5 text-[12.5px]"
                        style={{ color: 'var(--fg)' }}
                      />
                      <button
                        type="submit"
                        className="metal-btn t-press rounded-full px-3.5 py-1.5 text-[12px] font-semibold cursor-pointer"
                        style={{ background: 'var(--accent)', color: 'var(--accent-fg)' }}
                      >
                        Set Password
                      </button>
                    </motion.form>
                  )}
                </AnimatePresence>
              </motion.div>
            );
          })}
        </div>

        {/* Side Audit Inspector for Selected Account */}
        <AnimatePresence mode="wait">
          {inspected && (
            <motion.aside
              key={inspected.user.id}
              initial={{ opacity: 0, x: 16, filter: 'blur(4px)' }}
              animate={{ opacity: 1, x: 0, filter: 'blur(0px)' }}
              exit={{ opacity: 0, x: 12, filter: 'blur(3px)', transition: { duration: 0.14 } }}
              transition={springs.smooth}
              className="lg:col-span-5 glass-panel rounded-[24px] p-5 space-y-4 sticky top-20"
              style={{ boxShadow: 'var(--shadow-float)' }}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="text-[11px] font-semibold" style={{ color: 'var(--accent)' }}>
                    Owner Audit View
                  </div>
                  <h3 className="font-display text-[16px] font-semibold">
                    {inspected.user.displayName} (@{inspected.user.username})
                  </h3>
                  <div className="text-[11.5px]" style={{ color: 'var(--fg-muted)' }}>
                    Joined {new Date(inspected.user.createdAt).toLocaleDateString()} · {inspected.user.email}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    play('close');
                    setInspectedUserId(null);
                  }}
                  className="glass-inset t-press t-press--icon p-1.5 rounded-full cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Member Projects */}
              <div className="space-y-1.5">
                <div className="text-[12px] font-semibold flex items-center gap-1.5" style={{ color: 'var(--fg-secondary)' }}>
                  <FolderKanban className="w-3.5 h-3.5" />
                  Projects ({inspected.projects.length})
                </div>
                {inspected.projects.length === 0 ? (
                  <div className="text-[12px]" style={{ color: 'var(--fg-muted)' }}>No projects created.</div>
                ) : (
                  <div className="flex flex-wrap gap-1.5">
                    {inspected.projects.map((pr) => (
                      <span
                        key={pr.id}
                        className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11.5px] font-medium"
                        style={{ background: `${pr.color}1e`, color: pr.color }}
                      >
                        <span className="w-2 h-2 rounded-full" style={{ background: pr.color }} />
                        {pr.name}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* Member Payment Logs */}
              <div className="space-y-2">
                <div className="text-[12px] font-semibold flex items-center gap-1.5" style={{ color: 'var(--fg-secondary)' }}>
                  <Receipt className="w-3.5 h-3.5" />
                  Payment Logs ({inspected.payments.length})
                </div>
                {inspected.payments.length === 0 ? (
                  <div className="glass-inset rounded-[12px] p-4 text-[12px] text-center" style={{ color: 'var(--fg-muted)' }}>
                    This account has no logged payments yet.
                  </div>
                ) : (
                  <div className="space-y-2 max-h-[360px] overflow-y-auto pr-1">
                    {inspected.payments.map((pay) => (
                      <div key={pay.id} className="glass-inset rounded-[12px] p-3 space-y-1.5 text-[12px]">
                        <div className="flex items-start justify-between gap-2">
                          <div className="font-semibold truncate">{pay.title}</div>
                          <span
                            className="tabular-nums font-semibold shrink-0"
                            style={{ color: pay.currency === 'robux' ? 'var(--roblox)' : 'var(--fg)' }}
                          >
                            {pay.currency === 'robux' ? formatRobux(pay.amount) : formatUSD(pay.amount)}
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-2 text-[11px]" style={{ color: 'var(--fg-muted)' }}>
                          <span>{pay.date}</span>
                          <span>·</span>
                          <span>{pay.method}</span>
                          {pay.recipientHandle && (
                            <>
                              <span>·</span>
                              <span>{pay.recipientHandle}</span>
                            </>
                          )}
                          {pay.gamepassUrl && (
                            <a
                              href={pay.gamepassUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-0.5 hover:underline"
                              style={{ color: 'var(--roblox)' }}
                            >
                              Gamepass <ExternalLink className="w-2.5 h-2.5" />
                            </a>
                          )}
                        </div>
                        {pay.shares.length > 0 && (
                          <div className="flex flex-wrap gap-1 pt-0.5">
                            {pay.shares.map((s) => (
                              <span
                                key={s.id}
                                className="rounded-full px-2 py-0.5 text-[10.5px]"
                                style={{ background: 'var(--surface)', border: '1px solid var(--border)' }}
                              >
                                {s.name} {s.percentage}%
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </motion.aside>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
