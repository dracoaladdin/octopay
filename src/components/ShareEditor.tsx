import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Plus, Trash2, Sparkles, Users } from 'lucide-react';
import { CurrencyType, SavedPerson, ShareEntry } from '../types';
import { formatRobux, formatUSD, getPersonColor } from '../lib/storage';
import { springs } from '../lib/motion';
import { useSound } from '../lib/sounds';

interface ShareEditorProps {
  shares: ShareEntry[];
  onChange: (shares: ShareEntry[]) => void;
  totalAmount: number;
  currency: CurrencyType;
  savedPeople: SavedPerson[];
}

export function ShareEditor({
  shares,
  onChange,
  totalAmount,
  currency,
  savedPeople,
}: ShareEditorProps) {
  const { play } = useSound();

  const totalPct = shares.reduce((sum, s) => sum + (Number(s.percentage) || 0), 0);
  const isComplete = Math.abs(totalPct - 100) < 0.01;
  const remaining = Math.round((100 - totalPct) * 10) / 10;

  const addRow = (prefillName = '') => {
    play('pop');
    const nextPct = remaining > 0 ? remaining : 0;
    onChange([
      ...shares,
      {
        id: `sh-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name: prefillName,
        percentage: nextPct,
      },
    ]);
  };

  const updateRow = (id: string, patch: Partial<ShareEntry>) => {
    onChange(shares.map((s) => (s.id === id ? { ...s, ...patch } : s)));
  };

  const removeRow = (id: string) => {
    play('delete');
    onChange(shares.filter((s) => s.id !== id));
  };

  const applyPreset = (splits: number[]) => {
    if (shares.length === 0) return;
    play('strum');
    const updated = shares.map((s, idx) => ({
      ...s,
      percentage: splits[idx] ?? 0,
    }));
    onChange(updated);
  };

  const splitEvenly = () => {
    if (shares.length === 0) return;
    play('strum');
    const base = Math.floor((100 / shares.length) * 10) / 10;
    const updated = shares.map((s, idx) => ({
      ...s,
      percentage:
        idx === shares.length - 1
          ? Math.round((100 - base * (shares.length - 1)) * 10) / 10
          : base,
    }));
    onChange(updated);
  };

  const formatAmt = (n: number) => (currency === 'robux' ? formatRobux(n) : formatUSD(n));

  const unusedPeople = savedPeople.filter(
    (p) => !shares.some((s) => s.name.trim().toLowerCase() === p.name.toLowerCase())
  );

  return (
    <div
      className="rounded-[14px] p-4 space-y-3.5"
      style={{
        background: 'var(--surface-subtle)',
        border: '1px solid var(--border)',
      }}
    >
      {/* Header + quick split presets */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Users className="w-3.5 h-3.5" style={{ color: 'var(--fg-secondary)' }} />
          <span className="text-[13px] font-semibold" style={{ color: 'var(--fg)' }}>
            People & Share Split (%)
          </span>
        </div>
        <div className="flex items-center gap-1.5 flex-wrap">
          {shares.length === 2 && (
            <>
              <motion.button
                type="button"
                whileTap={{ scale: 0.95 }}
                onClick={() => applyPreset([50, 50])}
                className="rounded-[7px] px-2 py-0.5 text-[11px] font-medium cursor-pointer"
                style={{
                  background: 'var(--surface)',
                  border: '1px solid var(--border)',
                  color: 'var(--fg-secondary)',
                }}
              >
                50 / 50
              </motion.button>
              <motion.button
                type="button"
                whileTap={{ scale: 0.95 }}
                onClick={() => applyPreset([60, 40])}
                className="rounded-[7px] px-2 py-0.5 text-[11px] font-medium cursor-pointer"
                style={{
                  background: 'var(--surface)',
                  border: '1px solid var(--border)',
                  color: 'var(--fg-secondary)',
                }}
              >
                60 / 40
              </motion.button>
              <motion.button
                type="button"
                whileTap={{ scale: 0.95 }}
                onClick={() => applyPreset([70, 30])}
                className="rounded-[7px] px-2 py-0.5 text-[11px] font-medium cursor-pointer"
                style={{
                  background: 'var(--surface)',
                  border: '1px solid var(--border)',
                  color: 'var(--fg-secondary)',
                }}
              >
                70 / 30
              </motion.button>
            </>
          )}
          {shares.length > 2 && (
            <motion.button
              type="button"
              whileTap={{ scale: 0.95 }}
              onClick={splitEvenly}
              className="inline-flex items-center gap-1 rounded-[7px] px-2 py-0.5 text-[11px] font-medium cursor-pointer"
              style={{
                background: 'var(--surface)',
                border: '1px solid var(--border)',
                color: 'var(--fg-secondary)',
              }}
            >
              <Sparkles className="w-3 h-3" />
              Split evenly
            </motion.button>
          )}
          <span
            className="tabular-nums rounded-full px-2.5 py-0.5 text-[11.5px] font-medium"
            style={{
              background: isComplete ? 'var(--success-bg)' : 'var(--other-bg)',
              color: isComplete ? 'var(--success)' : 'var(--other)',
            }}
          >
            {Math.round(totalPct * 10) / 10}%
            {isComplete ? ' ✓' : ` (${remaining > 0 ? `${remaining}% left` : `${Math.abs(remaining)}% over`})`}
          </span>
        </div>
      </div>

      {/* Live visual split bar with Ozzy "effort -> galaxy" glowing shimmer at 100% */}
      <div
        className="relative h-3 w-full rounded-full overflow-hidden flex gap-[3px] p-[2px]"
        style={{
          background: 'var(--border)',
          boxShadow: isComplete ? '0 0 18px rgba(56, 189, 248, 0.35)' : undefined,
        }}
      >
        {shares.map((s) => {
          const pct = Math.max(0, Math.min(100, Number(s.percentage) || 0));
          if (pct === 0) return null;
          const color = getPersonColor(s.name || s.id, savedPeople);
          return (
            <motion.div
              key={s.id}
              layout
              transition={springs.smooth}
              style={{ width: `${pct}%`, background: color }}
              className="relative h-full rounded-full overflow-hidden"
              title={`${s.name || 'Unnamed'}: ${pct}%`}
            >
              {isComplete && (
                <div className="absolute inset-0 flex items-center justify-around px-1 pointer-events-none">
                  {[0, 1, 2, 3, 4].map((dot) => (
                    <span
                      key={dot}
                      className="ozzy-galaxy-cell w-1 h-1 rounded-full bg-white/85"
                      style={{ animationDelay: `${dot * 180}ms` }}
                    />
                  ))}
                </div>
              )}
            </motion.div>
          );
        })}
      </div>

      {/* Share rows with interactive % sliders */}
      <div className="space-y-2.5">
        <AnimatePresence initial={false}>
          {shares.map((share) => {
            const color = getPersonColor(share.name || share.id, savedPeople);
            const cut = totalAmount > 0 ? (totalAmount * (Number(share.percentage) || 0)) / 100 : 0;

            return (
              <motion.div
                key={share.id}
                layout="position"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4, transition: { duration: 0.13 } }}
                transition={springs.snappy}
                className="rounded-[11px] p-2.5 space-y-2"
                style={{
                  background: 'var(--surface)',
                  border: '1px solid var(--border)',
                }}
              >
                <div className="flex items-center gap-2">
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ background: color }}
                  />
                  <input
                    type="text"
                    value={share.name}
                    onChange={(e) => updateRow(share.id, { name: e.target.value })}
                    placeholder="Person name..."
                    className="flex-1 min-w-0 rounded-[8px] px-2.5 py-1.5 text-[13px]"
                    style={{
                      background: 'var(--surface-subtle)',
                      border: '1px solid var(--border)',
                      color: 'var(--fg)',
                    }}
                  />
                  <div className="relative w-20 shrink-0">
                    <input
                      type="number"
                      min={0}
                      max={100}
                      step={1}
                      value={share.percentage === 0 ? '' : share.percentage}
                      onChange={(e) =>
                        updateRow(share.id, {
                          percentage: Math.max(0, Math.min(100, parseFloat(e.target.value) || 0)),
                        })
                      }
                      placeholder="0"
                      className="w-full tabular-nums rounded-[8px] pl-2.5 pr-6 py-1.5 text-[13px] font-medium text-right"
                      style={{
                        background: 'var(--surface-subtle)',
                        border: '1px solid var(--border)',
                        color: 'var(--fg)',
                      }}
                    />
                    <span
                      className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-[12px]"
                      style={{ color: 'var(--fg-muted)' }}
                    >
                      %
                    </span>
                  </div>
                  <span
                    className="tabular-nums text-[12px] font-medium w-20 text-right shrink-0 truncate"
                    style={{ color }}
                  >
                    {formatAmt(cut)}
                  </span>
                  <button
                    type="button"
                    onClick={() => removeRow(share.id)}
                    className="p-1.5 rounded-[7px] cursor-pointer hover:opacity-80"
                    style={{ color: 'var(--fg-muted)' }}
                    aria-label="Remove person"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* Tactile % range slider */}
                <input
                  type="range"
                  min={0}
                  max={100}
                  step={5}
                  value={share.percentage}
                  onChange={(e) => {
                    play('tick');
                    updateRow(share.id, { percentage: Number(e.target.value) });
                  }}
                  style={{ accentColor: color }}
                  className="w-full h-1.5 cursor-pointer"
                />
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>

      {/* Quick-add saved people + Add custom row */}
      <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
        <motion.button
          type="button"
          whileTap={{ scale: 0.96 }}
          onClick={() => addRow('')}
          className="inline-flex items-center gap-1 rounded-[8px] px-2.5 py-1 text-[12px] font-medium cursor-pointer"
          style={{
            background: 'var(--surface)',
            border: '1px solid var(--border-strong)',
            color: 'var(--fg)',
          }}
        >
          <Plus className="w-3.5 h-3.5" />
          Add person
        </motion.button>

        {unusedPeople.slice(0, 5).map((person) => (
          <motion.button
            key={person.name}
            type="button"
            whileTap={{ scale: 0.95 }}
            onClick={() => addRow(person.name)}
            className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11.5px] cursor-pointer transition-opacity hover:opacity-85"
            style={{
              background: 'var(--surface)',
              border: '1px solid var(--border)',
              color: 'var(--fg-secondary)',
            }}
          >
            <span className="w-2 h-2 rounded-full" style={{ background: person.color }} />+{' '}
            {person.name}
          </motion.button>
        ))}
      </div>
    </div>
  );
}
