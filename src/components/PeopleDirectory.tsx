import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { Plus, Send, DollarSign, UserPlus } from 'lucide-react';
import { RobuxIcon } from './Icons';
import { Payment, SavedPerson } from '../types';
import { formatRobux, formatUSD, getPersonColor, PERSON_PALETTE } from '../lib/storage';
import { springs } from '../lib/motion';
import { useSound } from '../lib/sounds';

interface PeopleDirectoryProps {
  payments: Payment[];
  savedPeople: SavedPerson[];
  onSavePeople: (people: SavedPerson[]) => void;
  onQuickPay: (person: SavedPerson) => void;
}

export function PeopleDirectory({
  payments,
  savedPeople,
  onSavePeople,
  onQuickPay,
}: PeopleDirectoryProps) {
  const { play } = useSound();
  const [name, setName] = useState('');
  const [cashtag, setCashtag] = useState('');
  const [robloxUser, setRobloxUser] = useState('');

  // Merge savedPeople + any person who appears in payment shares
  const directory = useMemo(() => {
    const map = new Map<
      string,
      {
        profile: SavedPerson;
        usdTotal: number;
        robuxTotal: number;
        paymentsCount: number;
        pctSum: number;
      }
    >();

    for (const sp of savedPeople) {
      map.set(sp.name.toLowerCase(), {
        profile: sp,
        usdTotal: 0,
        robuxTotal: 0,
        paymentsCount: 0,
        pctSum: 0,
      });
    }

    for (const p of payments) {
      for (const s of p.shares) {
        const clean = s.name.trim();
        if (!clean) continue;
        const key = clean.toLowerCase();
        if (!map.has(key)) {
          map.set(key, {
            profile: { name: clean, color: getPersonColor(clean, savedPeople) },
            usdTotal: 0,
            robuxTotal: 0,
            paymentsCount: 0,
            pctSum: 0,
          });
        }
        const entry = map.get(key)!;
        const cut = (p.amount * s.percentage) / 100;
        if (p.currency === 'robux') entry.robuxTotal += cut;
        else entry.usdTotal += cut;
        entry.paymentsCount += 1;
        entry.pctSum += s.percentage;
      }
    }

    return Array.from(map.values()).sort(
      (a, b) => b.usdTotal + b.robuxTotal * 0.0035 - (a.usdTotal + a.robuxTotal * 0.0035)
    );
  }, [payments, savedPeople]);

  const handleAddPerson = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim();
    if (!cleanName) return;
    play('success');
    const formattedTag = cashtag.trim()
      ? cashtag.trim().startsWith('$')
        ? cashtag.trim()
        : `$${cashtag.trim()}`
      : undefined;

    const existingIdx = savedPeople.findIndex(
      (p) => p.name.toLowerCase() === cleanName.toLowerCase()
    );
    if (existingIdx >= 0) {
      const updated = [...savedPeople];
      updated[existingIdx] = {
        ...updated[existingIdx],
        cashtag: formattedTag || updated[existingIdx].cashtag,
        robloxUser: robloxUser.trim() || updated[existingIdx].robloxUser,
      };
      onSavePeople(updated);
    } else {
      onSavePeople([
        ...savedPeople,
        {
          name: cleanName,
          cashtag: formattedTag,
          robloxUser: robloxUser.trim() || undefined,
          color: PERSON_PALETTE[savedPeople.length % PERSON_PALETTE.length],
        },
      ]);
    }
    setName('');
    setCashtag('');
    setRobloxUser('');
  };

  return (
    <div className="space-y-5">
      {/* Add Person Bar */}
      <form
        onSubmit={handleAddPerson}
        className="glass-panel rounded-[20px] p-4 flex flex-col md:flex-row md:items-center gap-3"
      >
        <div className="flex items-center gap-2 shrink-0">
          <UserPlus className="w-4 h-4" style={{ color: 'var(--fg-secondary)' }} />
          <span className="text-[13.5px] font-medium">Add Person</span>
        </div>
        <div className="flex-1 grid grid-cols-1 sm:grid-cols-3 gap-2">
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Name (e.g. Jordan)"
            className="rounded-[9px] px-3 py-1.5 text-[13px]"
            style={{
              background: 'var(--surface-subtle)',
              border: '1px solid var(--border)',
              color: 'var(--fg)',
            }}
          />
          <input
            type="text"
            value={cashtag}
            onChange={(e) => setCashtag(e.target.value)}
            placeholder="$cashtag (optional)"
            className="rounded-[9px] px-3 py-1.5 text-[13px]"
            style={{
              background: 'var(--surface-subtle)',
              border: '1px solid var(--border)',
              color: 'var(--fg)',
            }}
          />
          <input
            type="text"
            value={robloxUser}
            onChange={(e) => setRobloxUser(e.target.value)}
            placeholder="Roblox username (optional)"
            className="rounded-[9px] px-3 py-1.5 text-[13px]"
            style={{
              background: 'var(--surface-subtle)',
              border: '1px solid var(--border)',
              color: 'var(--fg)',
            }}
          />
        </div>
        <motion.button
          type="submit"
          whileTap={{ scale: 0.97 }}
          className="inline-flex items-center justify-center gap-1.5 rounded-[9px] px-3.5 py-1.5 text-[12.5px] font-medium cursor-pointer shrink-0"
          style={{ background: 'var(--accent)', color: 'var(--accent-fg)' }}
        >
          <Plus className="w-3.5 h-3.5" />
          Save
        </motion.button>
      </form>

      {/* People Cards Grid */}
      {directory.length === 0 ? (
        <div className="glass-panel rounded-[22px] p-12 text-center space-y-2">
          <p className="text-[14.5px] font-semibold">No people saved yet</p>
          <p className="text-[12.5px]" style={{ color: 'var(--fg-muted)' }}>
            Add someone above with their $cashtag or Roblox username, or assign shares on a payment to see them appear here automatically.
          </p>
        </div>
      ) : (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {directory.map(({ profile, usdTotal, robuxTotal, paymentsCount, pctSum }) => {
          const avgPct = paymentsCount > 0 ? Math.round(pctSum / paymentsCount) : 0;
          return (
            <motion.div
              key={profile.name}
              layout
              whileHover={{ y: -2 }}
              transition={springs.smooth}
              className="glass-panel rounded-[20px] p-5 flex flex-col justify-between gap-4"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div
                    className="w-9 h-9 rounded-[10px] flex items-center justify-center text-white text-[13px] font-semibold shrink-0"
                    style={{ background: profile.color }}
                  >
                    {profile.name.slice(0, 2).toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <div className="text-[14px] font-semibold truncate">{profile.name}</div>
                    <div className="text-[11.5px] truncate" style={{ color: 'var(--fg-muted)' }}>
                      {paymentsCount} shared payment{paymentsCount === 1 ? '' : 's'}
                      {paymentsCount > 0 ? ` · avg ${avgPct}%` : ''}
                    </div>
                  </div>
                </div>

                <motion.button
                  type="button"
                  whileTap={{ scale: 0.95 }}
                  onClick={() => {
                    play('select');
                    onQuickPay(profile);
                  }}
                  className="inline-flex items-center gap-1 rounded-[8px] px-2.5 py-1 text-[11.5px] font-medium cursor-pointer"
                  style={{
                    background: 'var(--surface-subtle)',
                    border: '1px solid var(--border)',
                    color: 'var(--fg)',
                  }}
                >
                  <Send className="w-3 h-3" />
                  Pay
                </motion.button>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div
                  className="rounded-[10px] p-2.5"
                  style={{ background: 'var(--surface-subtle)' }}
                >
                  <div
                    className="flex items-center gap-1 text-[11px]"
                    style={{ color: 'var(--fg-muted)' }}
                  >
                    <DollarSign className="w-3 h-3" style={{ color: 'var(--cashapp)' }} />
                    USD Share
                  </div>
                  <div className="text-[14.5px] font-semibold tabular-nums mt-0.5">
                    {formatUSD(usdTotal)}
                  </div>
                </div>
                <div
                  className="rounded-[10px] p-2.5"
                  style={{ background: 'var(--surface-subtle)' }}
                >
                  <div
                    className="flex items-center gap-1 text-[11px]"
                    style={{ color: 'var(--fg-muted)' }}
                  >
                    <RobuxIcon className="w-3.5 h-3.5" style={{ color: 'var(--roblox)' }} />
                    Robux Share
                  </div>
                  <div
                    className="text-[14.5px] font-semibold tabular-nums mt-0.5"
                    style={{ color: 'var(--roblox)' }}
                  >
                    {formatRobux(robuxTotal)}
                  </div>
                </div>
              </div>

              {(profile.cashtag || profile.robloxUser) && (
                <div
                  className="flex flex-wrap items-center gap-2 text-[11.5px] pt-1"
                  style={{ color: 'var(--fg-secondary)' }}
                >
                  {profile.cashtag && (
                    <span
                      className="rounded-full px-2 py-0.5"
                      style={{ background: 'var(--cashapp-bg)', color: 'var(--cashapp)' }}
                    >
                      {profile.cashtag}
                    </span>
                  )}
                  {profile.robloxUser && (
                    <span
                      className="rounded-full px-2 py-0.5"
                      style={{ background: 'var(--roblox-bg)', color: 'var(--roblox)' }}
                    >
                      @{profile.robloxUser}
                    </span>
                  )}
                </div>
              )}
            </motion.div>
          );
        })}
      </div>
      )}
    </div>
  );
}
