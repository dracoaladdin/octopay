import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  CheckCircle2,
  Sparkles,
  Plus,
  DollarSign,
  FolderKanban,
  Info,
  ChevronDown,
  X,
} from 'lucide-react';
import { RobuxIcon } from './Icons';
import { PixelDecayBar } from './TransitionsPrimitives';
import { formatRobux, formatUSD } from '../lib/storage';
import { useSound } from '../lib/sounds';

export interface IslandEvent {
  id: string;
  title: string;
  subtitle?: string;
  tone: 'success' | 'robux' | 'info';
}

interface DynamicIslandProps {
  totalUsd: number;
  totalRobux: number;
  activeEvent: IslandEvent | null;
  onQuickLog: () => void;
  onQuickSend: () => void;
  onQuickProjects: () => void;
}

const ISLAND_SPRING = {
  type: 'spring' as const,
  stiffness: 410,
  damping: 32,
  mass: 0.82,
};

/**
 * Adaptive Liquid Glass Dynamic Island:
 * - Matches the exact frosted crystalline glass theme of the entire page in both
 *   Aero Sky Light Mode and Stratosphere Night Dark Mode!
 * - Uses ResizeObserver for zero-distortion width/height/borderRadius morphing.
 */
export function DynamicIsland({
  totalUsd,
  totalRobux,
  activeEvent,
  onQuickLog,
  onQuickSend,
  onQuickProjects,
}: DynamicIslandProps) {
  const { play } = useSound();
  const [expanded, setExpanded] = useState(false);

  const contentRef = useRef<HTMLDivElement | null>(null);
  const [bounds, setBounds] = useState<{ width: number; height: number }>({
    width: 224,
    height: 40,
  });

  const isAlert = Boolean(activeEvent);
  const mode: 'compact' | 'alert' | 'expanded' = isAlert
    ? 'alert'
    : expanded
      ? 'expanded'
      : 'compact';

  useEffect(() => {
    if (!expanded) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        play('close');
        setExpanded(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [expanded, play]);

  useLayoutEffect(() => {
    const el = contentRef.current;
    if (!el) return;

    const measure = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setBounds({
          width: Math.ceil(rect.width),
          height: Math.ceil(rect.height),
        });
      }
    };

    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [mode, activeEvent?.id, totalUsd, totalRobux]);

  const toneColor =
    activeEvent?.tone === 'robux'
      ? 'var(--roblox)'
      : activeEvent?.tone === 'info'
        ? 'var(--accent)'
        : 'var(--cashapp)';

  const toneBg =
    activeEvent?.tone === 'robux'
      ? 'var(--roblox-bg)'
      : activeEvent?.tone === 'info'
        ? 'var(--other-bg)'
        : 'var(--cashapp-bg)';

  const targetRadius = mode === 'expanded' ? 32 : mode === 'alert' ? 24 : 20;

  return (
    <>
      <AnimatePresence>
        {mode === 'expanded' && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, transition: { duration: 0.14 } }}
            onClick={() => {
              play('close');
              setExpanded(false);
            }}
            className="fixed inset-0 z-30 bg-slate-950/15 backdrop-blur-[2px]"
          />
        )}
      </AnimatePresence>

      <div className="fixed top-4 left-1/2 -translate-x-1/2 z-40 pointer-events-none flex justify-center">
        <motion.div
          animate={{
            width: bounds.width,
            height: bounds.height,
            borderRadius: targetRadius,
          }}
          transition={ISLAND_SPRING}
          whileTap={mode === 'compact' ? { scale: 0.96 } : undefined}
          onClick={() => {
            if (isAlert || expanded) return;
            play('pop');
            setExpanded(true);
          }}
          className="glass-rail pointer-events-auto relative overflow-hidden select-none"
          style={{
            cursor: mode === 'compact' ? 'pointer' : 'default',
            color: 'var(--fg)',
            willChange: 'width, height, border-radius',
          }}
        >
          <div ref={contentRef} className="w-max">
            <AnimatePresence mode="wait" initial={false}>
              {mode === 'compact' && (
                <motion.div
                  key="compact"
                  initial={{ opacity: 0, filter: 'blur(4px)' }}
                  animate={{ opacity: 1, filter: 'blur(0px)' }}
                  exit={{ opacity: 0, filter: 'blur(3px)', transition: { duration: 0.1 } }}
                  transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
                  className="h-10 px-4 flex items-center justify-center gap-2.5 text-[12px] whitespace-nowrap"
                >
                  <span className="relative flex h-2 w-2 shrink-0">
                    <span
                      className="animate-ping absolute inline-flex h-full w-full rounded-full opacity-75"
                      style={{ background: 'var(--accent)' }}
                    />
                    <span
                      className="relative inline-flex rounded-full h-2 w-2"
                      style={{ background: 'var(--accent)' }}
                    />
                  </span>
                  <span className="tabular-nums font-semibold tracking-tight">
                    {formatUSD(totalUsd)}
                  </span>
                  <span style={{ color: 'var(--fg-muted)', opacity: 0.5 }}>·</span>
                  <span
                    className="inline-flex items-center gap-1 tabular-nums font-semibold"
                    style={{ color: 'var(--roblox)' }}
                  >
                    <RobuxIcon className="w-3.5 h-3.5" />
                    {Math.round(totalRobux).toLocaleString('en-US')}
                  </span>
                  <ChevronDown
                    className="w-3 h-3 ml-0.5"
                    style={{ color: 'var(--fg-muted)' }}
                  />
                </motion.div>
              )}

              {mode === 'alert' && activeEvent && (
                <motion.div
                  key={`alert-${activeEvent.id}`}
                  initial={{ opacity: 0, scale: 0.94, filter: 'blur(4px)' }}
                  animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }}
                  exit={{
                    opacity: 0,
                    scale: 0.96,
                    filter: 'blur(3px)',
                    transition: { duration: 0.12 },
                  }}
                  transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                  className="relative px-4 pt-2.5 pb-3.5 flex items-center gap-3 w-[308px]"
                >
                  <motion.div
                    initial={{ scale: 0.6, rotate: -20 }}
                    animate={{ scale: 1, rotate: 0 }}
                    transition={ISLAND_SPRING}
                    className="w-7 h-7 rounded-full flex items-center justify-center shrink-0"
                    style={{
                      background: toneBg,
                      color: toneColor,
                    }}
                  >
                    {activeEvent.tone === 'robux' ? (
                      <Sparkles className="w-3.5 h-3.5" />
                    ) : activeEvent.tone === 'info' ? (
                      <Info className="w-3.5 h-3.5" />
                    ) : (
                      <CheckCircle2 className="w-4 h-4" />
                    )}
                  </motion.div>

                  <div className="min-w-0 flex-1">
                    <div className="text-[12.5px] font-semibold leading-tight truncate">
                      {activeEvent.title}
                    </div>
                    {activeEvent.subtitle && (
                      <div
                        className="text-[11px] truncate mt-0.5"
                        style={{ color: 'var(--fg-muted)' }}
                      >
                        {activeEvent.subtitle}
                      </div>
                    )}
                  </div>

                  {/* Ozzy Craft Pixel-Dying Timer Strip */}
                  <PixelDecayBar key={activeEvent.id} color={toneColor} durationMs={3100} />
                </motion.div>
              )}

              {mode === 'expanded' && (
                <motion.div
                  key="expanded"
                  initial={{ opacity: 0, filter: 'blur(5px)' }}
                  animate={{ opacity: 1, filter: 'blur(0px)' }}
                  exit={{ opacity: 0, filter: 'blur(4px)', transition: { duration: 0.11 } }}
                  transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                  className="w-[336px] p-4 space-y-3"
                >
                  {/* Header row */}
                  <div className="flex items-center justify-between gap-3 px-0.5">
                    <div className="flex items-center gap-2">
                      <span
                        className="w-2 h-2 rounded-full"
                        style={{ background: 'var(--accent)' }}
                      />
                      <span className="text-[12.5px] font-semibold tracking-tight">
                        OctoPay Live
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        play('close');
                        setExpanded(false);
                      }}
                      className="glass-inset t-press t-press--icon w-6 h-6 rounded-full flex items-center justify-center cursor-pointer"
                      style={{ color: 'var(--fg-secondary)' }}
                      aria-label="Collapse Dynamic Island"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {/* Concentric 16px stat tiles */}
                  <div className="grid grid-cols-2 gap-2.5">
                    <div className="glass-inset rounded-[16px] px-3.5 py-2.5">
                      <div
                        className="text-[11px] flex items-center gap-1.5"
                        style={{ color: 'var(--fg-muted)' }}
                      >
                        <DollarSign className="w-3 h-3" style={{ color: 'var(--cashapp)' }} />
                        Total USD
                      </div>
                      <div className="font-display text-[17px] font-semibold tabular-nums mt-0.5">
                        {formatUSD(totalUsd)}
                      </div>
                    </div>

                    <div className="glass-inset rounded-[16px] px-3.5 py-2.5">
                      <div
                        className="text-[11px] flex items-center gap-1.5"
                        style={{ color: 'var(--fg-muted)' }}
                      >
                        <RobuxIcon className="w-3.5 h-3.5" style={{ color: 'var(--roblox)' }} />
                        Total Robux
                      </div>
                      <div
                        className="font-display text-[17px] font-semibold tabular-nums mt-0.5"
                        style={{ color: 'var(--roblox)' }}
                      >
                        {formatRobux(totalRobux)}
                      </div>
                    </div>
                  </div>

                  {/* Concentric 14px quick-action dock */}
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      {
                        label: 'Log',
                        Icon: Plus,
                        onClick: onQuickLog,
                        bg: 'var(--other-bg)',
                        fg: 'var(--accent)',
                      },
                      {
                        label: 'Send',
                        Icon: DollarSign,
                        onClick: onQuickSend,
                        bg: 'var(--cashapp-bg)',
                        fg: 'var(--cashapp)',
                      },
                      {
                        label: 'Projects',
                        Icon: FolderKanban,
                        onClick: onQuickProjects,
                        bg: 'var(--roblox-bg)',
                        fg: 'var(--roblox)',
                      },
                    ].map(({ label, Icon, onClick, bg, fg }) => (
                      <motion.button
                        key={label}
                        type="button"
                        whileTap={{ scale: 0.94 }}
                        onClick={() => {
                          play('select');
                          setExpanded(false);
                          onClick();
                        }}
                        className="t-press rounded-[14px] py-2.5 px-2 flex flex-col items-center gap-1 text-[11.5px] font-semibold cursor-pointer"
                        style={{
                          background: bg,
                          color: fg,
                          border: '1px solid var(--border)',
                        }}
                      >
                        <Icon className="w-3.5 h-3.5" />
                        {label}
                      </motion.button>
                    ))}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </motion.div>
      </div>
    </>
  );
}
