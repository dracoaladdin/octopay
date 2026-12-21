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
 * True iOS Dynamic Island (beUI ResizeObserver technique):
 * - Measures inner content box cleanly so width, height, and borderRadius (22 -> 32)
 *   animate with zero layout-scale distortion and zero corner clipping.
 * - Pure obsidian Liquid Glass with concentric inner radii (32px outer / 16px inner)
 *   and a razor-thin specular rim (no clipping overlay blobs).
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

  // Close on Escape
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

  // Measure real inner content dimensions continuously (silky smooth height & width morph!)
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
      ? '#818cf8'
      : activeEvent?.tone === 'info'
        ? '#38bdf8'
        : '#34d399';

  // Smooth numeric borderRadius (never 999 -> 28 which causes Framer Motion corner snap!)
  const targetRadius = mode === 'expanded' ? 32 : mode === 'alert' ? 26 : 20;

  return (
    <>
      {/* Subtle click-outside veil when expanded so the island cleanly separates from hero numbers */}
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
            className="fixed inset-0 z-30 bg-slate-950/20 backdrop-blur-[2px]"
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
          className="pointer-events-auto relative overflow-hidden select-none"
          style={{
            cursor: mode === 'compact' ? 'pointer' : 'default',
            background:
              'linear-gradient(180deg, rgba(14, 21, 38, 0.94) 0%, rgba(7, 11, 22, 0.97) 100%)',
            backdropFilter: 'blur(28px) saturate(200%)',
            WebkitBackdropFilter: 'blur(28px) saturate(200%)',
            boxShadow:
              'inset 0 1px 0 rgba(255, 255, 255, 0.24), inset 0 0 0 1px rgba(255, 255, 255, 0.11), 0 18px 44px rgba(2, 8, 24, 0.52), 0 4px 12px rgba(2, 8, 24, 0.34)',
            color: '#f4f8ff',
            willChange: 'width, height, border-radius',
          }}
        >
          {/* Measured inner container — never gets stretched by layout transforms */}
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
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-sky-400 opacity-75" />
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-sky-300" />
                  </span>
                  <span className="tabular-nums font-semibold tracking-tight">
                    {formatUSD(totalUsd)}
                  </span>
                  <span className="text-white/25">·</span>
                  <span className="inline-flex items-center gap-1 tabular-nums font-semibold text-indigo-300">
                    <RobuxIcon className="w-3.5 h-3.5" />
                    {Math.round(totalRobux).toLocaleString('en-US')}
                  </span>
                  <ChevronDown className="w-3 h-3 text-white/45 ml-0.5" />
                </motion.div>
              )}

              {mode === 'alert' && activeEvent && (
                <motion.div
                  key={`alert-${activeEvent.id}`}
                  initial={{ opacity: 0, scale: 0.94, filter: 'blur(4px)' }}
                  animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }}
                  exit={{ opacity: 0, scale: 0.96, filter: 'blur(3px)', transition: { duration: 0.12 } }}
                  transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                  className="relative px-4 pt-2.5 pb-3.5 flex items-center gap-3 w-[308px]"
                >
                  <motion.div
                    initial={{ scale: 0.6, rotate: -20 }}
                    animate={{ scale: 1, rotate: 0 }}
                    transition={ISLAND_SPRING}
                    className="w-7 h-7 rounded-full flex items-center justify-center shrink-0"
                    style={{
                      background: `${toneColor}26`,
                      color: toneColor,
                      boxShadow: `0 0 14px ${toneColor}48`,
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
                      <div className="text-[11px] text-sky-200/70 truncate mt-0.5">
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
                      <span className="w-2 h-2 rounded-full bg-sky-400 shadow-[0_0_8px_#38bdf8]" />
                      <span className="text-[12.5px] font-semibold tracking-tight text-white/95">
                        OctoPay Live
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        play('close');
                        setExpanded(false);
                      }}
                      className="w-6 h-6 rounded-full flex items-center justify-center bg-white/8 hover:bg-white/15 text-white/65 hover:text-white transition-colors cursor-pointer"
                      aria-label="Collapse Dynamic Island"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {/* Concentric 16px stat tiles (32px outer - 16px pad = 16px inner!) */}
                  <div className="grid grid-cols-2 gap-2.5">
                    <div className="rounded-[16px] px-3.5 py-2.5 bg-white/[0.06] ring-1 ring-inset ring-white/[0.09]">
                      <div className="text-[11px] text-sky-200/65 flex items-center gap-1.5">
                        <DollarSign className="w-3 h-3 text-emerald-400" />
                        Total USD
                      </div>
                      <div className="font-display text-[17px] font-semibold tabular-nums mt-0.5 text-white">
                        {formatUSD(totalUsd)}
                      </div>
                    </div>

                    <div className="rounded-[16px] px-3.5 py-2.5 bg-white/[0.06] ring-1 ring-inset ring-white/[0.09]">
                      <div className="text-[11px] text-sky-200/65 flex items-center gap-1.5">
                        <RobuxIcon className="w-3.5 h-3.5 text-indigo-300" />
                        Total Robux
                      </div>
                      <div className="font-display text-[17px] font-semibold tabular-nums text-indigo-300 mt-0.5">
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
                        cls: 'bg-sky-400/15 hover:bg-sky-400/24 text-sky-200 ring-sky-300/20',
                      },
                      {
                        label: 'Send',
                        Icon: DollarSign,
                        onClick: onQuickSend,
                        cls: 'bg-emerald-400/15 hover:bg-emerald-400/24 text-emerald-200 ring-emerald-300/20',
                      },
                      {
                        label: 'Projects',
                        Icon: FolderKanban,
                        onClick: onQuickProjects,
                        cls: 'bg-indigo-400/15 hover:bg-indigo-400/24 text-indigo-200 ring-indigo-300/20',
                      },
                    ].map(({ label, Icon, onClick, cls }) => (
                      <motion.button
                        key={label}
                        type="button"
                        whileTap={{ scale: 0.94 }}
                        onClick={() => {
                          play('select');
                          setExpanded(false);
                          onClick();
                        }}
                        className={`rounded-[14px] py-2.5 px-2 flex flex-col items-center gap-1 text-[11.5px] font-medium cursor-pointer ring-1 ring-inset transition-colors ${cls}`}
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
