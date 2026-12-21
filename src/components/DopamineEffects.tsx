import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { CheckCircle2, Sparkles, Info } from 'lucide-react';
import { springs } from '../lib/motion';

export interface ToastItem {
  id: string;
  title: string;
  subtitle?: string;
  tone?: 'success' | 'info' | 'robux';
}

interface ToastStackProps {
  toasts: ToastItem[];
  onDismiss: (id: string) => void;
}

/**
 * Floating toast stack inspired by beUI & Kobra Systems:
 * springs in cleanly with an animated progress bar and click-to-dismiss.
 */
export function ToastStack({ toasts, onDismiss }: ToastStackProps) {
  return (
    <div className="fixed bottom-5 right-5 z-50 flex flex-col gap-2.5 pointer-events-none max-w-[340px] w-full">
      <AnimatePresence initial={false}>
        {toasts.map((t) => {
          const accent =
            t.tone === 'robux'
              ? 'var(--roblox)'
              : t.tone === 'info'
                ? 'var(--fg)'
                : 'var(--cashapp)';
          const Icon =
            t.tone === 'robux' ? Sparkles : t.tone === 'info' ? Info : CheckCircle2;

          return (
            <motion.button
              key={t.id}
              type="button"
              layout
              initial={{ opacity: 0, y: 18, scale: 0.94, filter: 'blur(4px)' }}
              animate={{ opacity: 1, y: 0, scale: 1, filter: 'blur(0px)' }}
              exit={{ opacity: 0, y: 8, scale: 0.96, transition: { duration: 0.14 } }}
              transition={springs.playful}
              onClick={() => onDismiss(t.id)}
              className="pointer-events-auto relative overflow-hidden rounded-[14px] px-4 py-3 text-left flex items-start gap-3 cursor-pointer"
              style={{
                background: 'var(--surface)',
                border: '1px solid var(--border-strong)',
                boxShadow: 'var(--shadow-float)',
              }}
            >
              <div
                className="w-7 h-7 rounded-[9px] flex items-center justify-center shrink-0 mt-0.5"
                style={{
                  background:
                    t.tone === 'robux'
                      ? 'var(--roblox-bg)'
                      : t.tone === 'info'
                        ? 'var(--surface-subtle)'
                        : 'var(--cashapp-bg)',
                  color: accent,
                }}
              >
                <Icon className="w-4 h-4" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-[13px] font-semibold leading-snug">{t.title}</div>
                {t.subtitle && (
                  <div className="text-[12px] mt-0.5 truncate" style={{ color: 'var(--fg-muted)' }}>
                    {t.subtitle}
                  </div>
                )}
              </div>
              {/* Smooth countdown bar */}
              <motion.div
                initial={{ scaleX: 1 }}
                animate={{ scaleX: 0 }}
                transition={{ duration: 3.2, ease: 'linear' }}
                style={{ background: accent, transformOrigin: 'left' }}
                className="absolute bottom-0 left-0 right-0 h-[2px] opacity-60"
              />
            </motion.button>
          );
        })}
      </AnimatePresence>
    </div>
  );
}

interface ConfettiBurstProps {
  burstKey: number;
}

const PARTICLES = Array.from({ length: 18 }, (_, i) => {
  const angle = (i / 18) * Math.PI * 2 + (i % 3) * 0.14;
  const dist = 56 + (i % 4) * 24;
  const colors = ['#10b981', '#6366f1', '#f59e0b', '#ec4899', '#06b6d4', '#8b5cf6'];
  return {
    id: i,
    x: Math.cos(angle) * dist,
    y: Math.sin(angle) * dist - 18,
    rotate: (i % 2 === 0 ? 1 : -1) * (90 + i * 25),
    color: colors[i % colors.length],
    size: i % 3 === 0 ? 7 : 5,
    isCircle: i % 2 === 0,
  };
});

/**
 * Satisfying lightweight confetti burst (Transitions.dev / Bencho inspired)
 * triggered when logging or sending a payment.
 */
export function ConfettiBurst({ burstKey }: ConfettiBurstProps) {
  if (burstKey === 0) return null;

  return (
    <div
      key={burstKey}
      className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-visible z-30"
      aria-hidden="true"
    >
      {PARTICLES.map((p) => (
        <motion.span
          key={p.id}
          initial={{ opacity: 1, x: 0, y: 0, scale: 0.4, rotate: 0 }}
          animate={{
            opacity: [1, 1, 0],
            x: p.x,
            y: p.y,
            scale: [0.4, 1.15, 0.7],
            rotate: p.rotate,
          }}
          transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
          style={{
            position: 'absolute',
            width: p.size,
            height: p.isCircle ? p.size : p.size * 1.5,
            borderRadius: p.isCircle ? '999px' : '2px',
            background: p.color,
          }}
        />
      ))}
    </div>
  );
}
