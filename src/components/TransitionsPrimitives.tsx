import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Copy, Check, Trash2 } from 'lucide-react';
import { useSound } from '../lib/sounds';

/* =========================================================================
   1. Jakub Antalik 53-copy-to-clipboard:
      Cross-blur icon swap (scale 0.25 + blur 4px) + smoothly width-easing
      floating tooltip pill ("Copy" -> "Copied") with zero layout jump.
   ========================================================================= */
interface CopyButtonProps {
  value: string;
  label?: string;
  className?: string;
}

export function CopyButton({ value, label = 'Copy', className = '' }: CopyButtonProps) {
  const { play } = useSound();
  const [copied, setCopied] = useState(false);
  const [hovered, setHovered] = useState(false);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, []);

  const handleCopy = (e: React.MouseEvent) => {
    e.stopPropagation();
    navigator.clipboard?.writeText(value).catch(() => {});
    play('pop');
    setCopied(true);
    if (timerRef.current) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => setCopied(false), 1600);
  };

  const showTip = hovered || copied;
  const tipText = copied ? 'Copied' : label;

  return (
    <div className={`relative inline-flex items-center ${className}`}>
      <button
        type="button"
        data-copied={copied ? 'true' : 'false'}
        onClick={handleCopy}
        onPointerEnter={() => setHovered(true)}
        onPointerLeave={() => setHovered(false)}
        className="t-press t-press--icon t-copy-btn w-8 h-8 rounded-full flex items-center justify-center cursor-pointer"
        style={{
          background: 'var(--glass-inset)',
          border: '1px solid var(--border)',
          color: 'var(--fg-secondary)',
        }}
        aria-label={copied ? 'Copied' : label}
      >
        <Copy className="t-copy-svg t-copy-icon w-3.5 h-3.5" />
        <Check className="t-copy-svg t-copy-check w-3.5 h-3.5" />
      </button>

      {/* Width-easing floating tooltip */}
      <AnimatePresence>
        {showTip && (
          <motion.span
            layout
            initial={{ opacity: 0, y: 4, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 2, scale: 0.96, transition: { duration: 0.08 } }}
            transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
            role="status"
            aria-live="polite"
            className="pointer-events-none absolute bottom-[calc(100%+7px)] left-1/2 -translate-x-1/2 rounded-full px-2.5 py-1 text-[11px] font-medium whitespace-nowrap z-30"
            style={{
              background: 'var(--glass-bg-elevated)',
              border: '1px solid var(--border-strong)',
              color: 'var(--fg)',
              boxShadow: 'var(--shadow-card)',
              backdropFilter: 'blur(16px)',
            }}
          >
            <AnimatePresence mode="wait" initial={false}>
              <motion.span
                key={tipText}
                initial={{ opacity: 0, filter: 'blur(2px)' }}
                animate={{ opacity: 1, filter: 'blur(0px)' }}
                exit={{ opacity: 0, filter: 'blur(2px)' }}
                transition={{ duration: 0.14 }}
                className="block"
              >
                {tipText}
              </motion.span>
            </AnimatePresence>
          </motion.span>
        )}
      </AnimatePresence>
    </div>
  );
}

/* =========================================================================
   2. Ozzy Craft "hold to confirm, but billiards":
      Hold down to roll a glossy ball along the pill rail into the pocket
      with subtle rising ticks -> drops into the pocket & triggers action!
   ========================================================================= */
interface HoldBilliardsButtonProps {
  label?: string;
  doneLabel?: string;
  tone?: 'danger' | 'confirm';
  onConfirm: () => void;
  className?: string;
}

export function HoldBilliardsButton({
  label = 'Hold to delete',
  doneLabel = 'Deleted',
  tone = 'danger',
  onConfirm,
  className = '',
}: HoldBilliardsButtonProps) {
  const { play } = useSound();
  const [holding, setHolding] = useState(false);
  const [progress, setProgress] = useState(0);
  const [done, setDone] = useState(false);
  const startRef = useRef(0);
  const rafRef = useRef<number | null>(null);
  const lastStepRef = useRef(0);

  const DURATION = 760;

  useEffect(() => {
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  const beginHold = (e: React.PointerEvent) => {
    if (done || e.button !== 0) return;
    setHolding(true);
    startRef.current = performance.now();
    lastStepRef.current = 0;

    const tick = (now: number) => {
      const p = Math.min(1, (now - startRef.current) / DURATION);
      setProgress(p);
      const step = Math.floor(p * 6);
      if (step > lastStepRef.current) {
        lastStepRef.current = step;
        play('tick');
      }
      if (p >= 1) {
        setHolding(false);
        setDone(true);
        play(tone === 'danger' ? 'delete' : 'coin');
        window.setTimeout(() => {
          onConfirm();
        }, 280);
        return;
      }
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
  };

  const cancelHold = () => {
    if (!holding) return;
    setHolding(false);
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    setProgress(0);
  };

  const bgGradient =
    tone === 'danger'
      ? 'linear-gradient(180deg, rgba(225, 29, 72, 0.92) 0%, rgba(159, 18, 57, 0.96) 100%)'
      : 'linear-gradient(180deg, rgba(16, 185, 129, 0.92) 0%, rgba(5, 150, 105, 0.96) 100%)';

  return (
    <button
      type="button"
      onPointerDown={beginHold}
      onPointerUp={cancelHold}
      onPointerLeave={cancelHold}
      onPointerCancel={cancelHold}
      className={`t-press relative h-9 min-w-[162px] rounded-full px-3.5 overflow-hidden select-none touch-none cursor-pointer flex items-center justify-between gap-2 text-white text-[12px] font-semibold ${className}`}
      style={{
        background: bgGradient,
        boxShadow:
          'inset 0 1.5px 0 rgba(255,255,255,0.34), inset 0 -2px 0 rgba(0,0,0,0.22), 0 4px 14px rgba(0,0,0,0.2)',
      }}
      aria-label={label}
    >
      {/* Subtle rolling energy wake behind the ball */}
      <div
        className="pointer-events-none absolute inset-y-0 left-0 bg-white/20"
        style={{
          width: `${done ? 100 : progress * 100}%`,
          transition: holding ? 'none' : 'width 180ms cubic-bezier(0.22, 1, 0.36, 1)',
        }}
      />

      {/* Rolling glossy cue ball */}
      <motion.span
        animate={{
          x: done ? 116 : progress * 116,
          scale: done ? 0 : holding ? 1.06 : 1,
          opacity: done ? 0 : 1,
        }}
        transition={holding ? { duration: 0.04 } : { duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
        className="relative z-10 w-5 h-5 rounded-full shrink-0 flex items-center justify-center"
        style={{
          background: 'radial-gradient(circle at 32% 30%, #ffffff 0%, #e2e8f0 65%, #94a3b8 100%)',
          boxShadow: '0 2px 5px rgba(0,0,0,0.35)',
        }}
      >
        <Trash2 className="w-2.5 h-2.5 text-rose-700" />
      </motion.span>

      {/* Centered Label */}
      <span className="pointer-events-none absolute inset-0 flex items-center justify-center text-[12px] font-semibold tracking-tight">
        {done ? doneLabel : label}
      </span>

      {/* Dark recessed billiards pocket on the right */}
      <span
        className="relative z-10 w-5 h-5 rounded-full shrink-0 flex items-center justify-center"
        style={{
          background: 'rgba(10, 10, 16, 0.68)',
          boxShadow: 'inset 0 2px 4px rgba(0,0,0,0.65), 0 1px 0 rgba(255,255,255,0.22)',
        }}
      >
        {done && <Check className="w-3 h-3 text-emerald-300 stroke-[3]" />}
      </span>
    </button>
  );
}

/* =========================================================================
   3. Ozzy Craft "pixel-dying toasts":
      Crisp 24-pixel matrix decay strip along the bottom edge of alerts
      where pixels burn out organically across the timer duration.
   ========================================================================= */
const PIXEL_ORDER = [
  11, 2, 19, 6, 15, 0, 22, 9, 4, 17, 13, 1, 20, 7, 16, 3, 23, 10, 5, 18, 14, 8, 21, 12,
];

interface PixelDecayBarProps {
  color: string;
  durationMs?: number;
}

export function PixelDecayBar({ color, durationMs = 3100 }: PixelDecayBarProps) {
  const [litMask, setLitMask] = useState<boolean[]>(() => Array(24).fill(true));

  useEffect(() => {
    const start = performance.now();
    let raf = 0;

    const tick = (now: number) => {
      const elapsed = now - start;
      const ratio = Math.min(1, elapsed / durationMs);
      const extinguishedCount = Math.floor(ratio * PIXEL_ORDER.length);
      const next = Array(24).fill(true);
      for (let i = 0; i < extinguishedCount; i++) {
        next[PIXEL_ORDER[i]] = false;
      }
      setLitMask(next);
      if (ratio < 1) {
        raf = requestAnimationFrame(tick);
      }
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [durationMs]);

  return (
    <div
      className="pointer-events-none absolute bottom-1 left-4 right-4 flex items-center justify-between gap-[3px]"
      aria-hidden="true"
    >
      {litMask.map((lit, i) => (
        <span
          key={i}
          className="h-[3px] flex-1 rounded-[1px]"
          style={{
            background: color,
            opacity: lit ? 0.85 : 0.08,
            transform: lit ? 'scale(1)' : 'scale(0.55)',
            transition: 'opacity 180ms ease-out, transform 180ms ease-out',
          }}
        />
      ))}
    </div>
  );
}
