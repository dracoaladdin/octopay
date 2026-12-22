import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Plus, DollarSign, Sparkles, ArrowDownLeft, ArrowUpRight, Calendar } from 'lucide-react';
import { ConnectedAccounts, CurrencyType, MascotMood, WorkspaceMode } from '../types';
import { formatRobux, formatUSD } from '../lib/storage';
import { OctopusMascot } from './OctopusMascot';
import { OdometerNumber } from './OdometerNumber';
import { ConfettiBurst } from './DopamineEffects';
import { RobuxIcon } from './Icons';
import { springs } from '../lib/motion';
import { useSound } from '../lib/sounds';

interface HeroStageProps {
  workspaceMode: WorkspaceMode;
  onChangeMode: (mode: WorkspaceMode) => void;
  totalUsd: number;
  usdCount: number;
  monthUsd: number;
  totalRobux: number;
  robuxCount: number;
  monthRobux: number;
  totalLogs: number;
  projectCount: number;
  peopleCount: number;
  accounts: ConnectedAccounts;
  mascotMood: MascotMood;
  mascotMsg: string;
  burstKey: number;
  onMascotPoke: (label: string, line: string) => void;
  onMascotCelebrate: (line: string) => void;
  onLogPayment: () => void;
  onQuickSendCashApp: () => void;
  onQuickSendRoblox: () => void;
}

/**
 * Open-Sky Editorial Hero Stage (replaces boxed SaaS header/KPI cards).
 * Lets the full-bleed futuristic sky & liquid ribbons shine directly behind
 * giant 3D-drum Odometer totals, the living Plush Octopus companion, and
 * tactile Liquid Glass action pills.
 */
export function HeroStage({
  workspaceMode,
  onChangeMode,
  totalUsd,
  usdCount,
  monthUsd,
  totalRobux,
  robuxCount,
  monthRobux,
  totalLogs,
  projectCount,
  peopleCount,
  accounts,
  mascotMood,
  mascotMsg,
  burstKey,
  onMascotPoke,
  onMascotCelebrate,
  onLogPayment,
  onQuickSendCashApp,
  onQuickSendRoblox,
}: HeroStageProps) {
  const { play } = useSound();
  const [heroCurrency, setHeroCurrency] = useState<CurrencyType>('usd');

  const isRobux = heroCurrency === 'robux';
  const isIncoming = workspaceMode === 'incoming';

  return (
    <section className="relative pt-14 pb-2">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-8">
        {/* Left: Living Octopus + Open-Sky Giant Odometer Balance */}
        <div className="flex flex-col sm:flex-row sm:items-center gap-6">
          {/* Interactive Plush Octopus */}
          <div className="relative self-start sm:self-center">
            <ConfettiBurst burstKey={burstKey} />
            <OctopusMascot
              mood={mascotMood}
              size={102}
              onPoke={onMascotPoke}
              onCelebrate={onMascotCelebrate}
            />
          </div>

          <div className="space-y-3">
            {/* Mode Switcher + Currency Switcher + Companion Whisper */}
            <div className="flex flex-wrap items-center gap-2.5">
              <div className="glass-rail inline-flex items-center rounded-full p-1">
                {(
                  [
                    { id: 'incoming' as const, label: 'Getting Paid', Icon: ArrowDownLeft },
                    { id: 'outgoing' as const, label: 'Sending Out', Icon: ArrowUpRight },
                  ] as const
                ).map(({ id, label, Icon }) => {
                  const active = workspaceMode === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => {
                        play('select');
                        onChangeMode(id);
                      }}
                      className="relative px-3 py-1 rounded-full text-[11.5px] font-semibold cursor-pointer transition-colors"
                      style={{ color: active ? 'var(--fg)' : 'var(--fg-muted)' }}
                    >
                      {active && (
                        <motion.span
                          layoutId="hero-mode-pill"
                          transition={springs.morph}
                          className="liquid-pill absolute inset-0 rounded-full"
                        />
                      )}
                      <span className="relative z-10 inline-flex items-center gap-1">
                        <Icon
                          className="w-3 h-3"
                          style={{ color: id === 'incoming' ? 'var(--cashapp)' : 'var(--accent)' }}
                        />
                        {label}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="glass-rail inline-flex items-center rounded-full p-1">
                {(['usd', 'robux'] as const).map((curr) => {
                  const active = heroCurrency === curr;
                  return (
                    <button
                      key={curr}
                      type="button"
                      onClick={() => {
                        play('select');
                        setHeroCurrency(curr);
                      }}
                      className="relative px-3 py-1 rounded-full text-[11.5px] font-semibold cursor-pointer transition-colors"
                      style={{ color: active ? 'var(--fg)' : 'var(--fg-muted)' }}
                    >
                      {active && (
                        <motion.span
                          layoutId="hero-balance-pill"
                          transition={springs.morph}
                          className="liquid-pill absolute inset-0 rounded-full"
                        />
                      )}
                      <span className="relative z-10 inline-flex items-center gap-1">
                        {curr === 'usd' ? (
                          <>
                            <DollarSign className="w-3 h-3 text-emerald-500" />
                            {isIncoming ? 'USD Made' : 'USD Spent'}
                          </>
                        ) : (
                          <>
                            <RobuxIcon className="w-3 h-3 text-indigo-500" />
                            {isIncoming ? 'Robux Made' : 'Robux Spent'}
                          </>
                        )}
                      </span>
                    </button>
                  );
                })}
              </div>

              <AnimatePresence mode="wait">
                <motion.div
                  key={mascotMsg}
                  initial={{ opacity: 0, x: -6, filter: 'blur(3px)' }}
                  animate={{ opacity: 1, x: 0, filter: 'blur(0px)' }}
                  exit={{ opacity: 0, x: -4, filter: 'blur(2px)' }}
                  transition={{ duration: 0.2 }}
                  className="glass-rail inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11.5px] font-medium"
                  style={{ color: 'var(--fg-secondary)' }}
                >
                  <Sparkles className="w-3 h-3 shrink-0" style={{ color: 'var(--accent)' }} />
                  <span className="truncate max-w-[260px]">{mascotMsg}</span>
                </motion.div>
              </AnimatePresence>
            </div>

            {/* Giant Crisp Open-Sky Odometer Number */}
            <div className="flex flex-wrap items-baseline gap-4">
              <div className="font-display text-[44px] sm:text-[56px] font-bold tracking-tight leading-none text-white sky-text">
                <OdometerNumber text={isRobux ? formatRobux(totalRobux) : formatUSD(totalUsd)} />
              </div>

              {/* Always-visible companion currency glass pill */}
              <motion.button
                type="button"
                whileHover={{ scale: 1.04 }}
                whileTap={{ scale: 0.96 }}
                onClick={() => {
                  play('select');
                  setHeroCurrency(isRobux ? 'usd' : 'robux');
                }}
                className="glass-rail inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-[13px] font-semibold cursor-pointer"
                title="Click to spotlight this total"
              >
                {isRobux ? (
                  <>
                    <DollarSign className="w-3.5 h-3.5" style={{ color: 'var(--cashapp)' }} />
                    <span className="tabular-nums">{formatUSD(totalUsd)}</span>
                    <span className="text-[11px] font-normal" style={{ color: 'var(--fg-muted)' }}>
                      ({usdCount})
                    </span>
                  </>
                ) : (
                  <>
                    <RobuxIcon className="w-3.5 h-3.5" style={{ color: 'var(--roblox)' }} />
                    <span className="tabular-nums" style={{ color: 'var(--roblox)' }}>
                      {formatRobux(totalRobux)}
                    </span>
                    <span className="text-[11px] font-normal" style={{ color: 'var(--fg-muted)' }}>
                      ({robuxCount})
                    </span>
                  </>
                )}
              </motion.button>
            </div>

            {/* Subtle Stats Meta Line */}
            <div className="flex flex-wrap items-center gap-2 text-[12px] text-white/90 sky-text font-medium">
              <span className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 bg-white/18 border border-white/30 text-white text-[11.5px] font-semibold">
                <Calendar className="w-3 h-3" />
                This month:{' '}
                <span className="tabular-nums">
                  {isRobux ? formatRobux(monthRobux) : formatUSD(monthUsd)}
                </span>
              </span>
              <span className="opacity-50">·</span>
              <span className="tabular-nums">
                {totalLogs} {isIncoming ? 'payouts logged' : 'logged payments'}
              </span>
              <span className="opacity-50">·</span>
              <span className="tabular-nums">{projectCount} projects</span>
              <span className="opacity-50">·</span>
              <span className="tabular-nums">{peopleCount} people on shares</span>
              {accounts.cashappConnected && (
                <>
                  <span className="opacity-50">·</span>
                  <span className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 bg-emerald-500/25 border border-emerald-300/40 text-emerald-100 text-[11px]">
                    {accounts.cashappTag}
                  </span>
                </>
              )}
              {accounts.robloxConnected && (
                <>
                  <span className="opacity-50">·</span>
                  <span className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 bg-indigo-500/30 border border-indigo-300/40 text-indigo-100 text-[11px]">
                    @{accounts.robloxUsername}
                  </span>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Right: Floating Liquid Glass Quick Action Trio */}
        <div className="flex flex-wrap items-center gap-2.5 lg:pb-1">
          <motion.button
            type="button"
            whileHover={{ scale: 1.03, y: -1 }}
            whileTap={{ scale: 0.96 }}
            transition={springs.playful}
            onClick={() => {
              play('open');
              onLogPayment();
            }}
            className="metal-btn inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-[13px] font-semibold cursor-pointer"
            style={{ background: 'var(--accent)', color: 'var(--accent-fg)' }}
          >
            <Plus className="w-4 h-4 stroke-[2.5]" />
            {isIncoming ? 'Log Payout' : 'Log Payment'}
          </motion.button>

          <motion.button
            type="button"
            whileHover={{ scale: 1.03, y: -1 }}
            whileTap={{ scale: 0.96 }}
            transition={springs.playful}
            onClick={() => {
              play('select');
              onQuickSendCashApp();
            }}
            className="glass-rail inline-flex items-center gap-1.5 rounded-full px-4 py-2.5 text-[12.5px] font-semibold cursor-pointer"
            style={{ color: 'var(--fg)' }}
          >
            <DollarSign className="w-3.5 h-3.5" style={{ color: 'var(--cashapp)' }} />
            Cash App
          </motion.button>

          <motion.button
            type="button"
            whileHover={{ scale: 1.03, y: -1 }}
            whileTap={{ scale: 0.96 }}
            transition={springs.playful}
            onClick={() => {
              play('select');
              onQuickSendRoblox();
            }}
            className="glass-rail inline-flex items-center gap-1.5 rounded-full px-4 py-2.5 text-[12.5px] font-semibold cursor-pointer"
            style={{ color: 'var(--fg)' }}
          >
            <RobuxIcon className="w-3.5 h-3.5" style={{ color: 'var(--roblox)' }} />
            Gamepass
          </motion.button>
        </div>
      </div>
    </section>
  );
}
