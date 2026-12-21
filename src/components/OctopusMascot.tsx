import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { BloubBot } from '@meowsora/bloub';
import type { ExpressionId } from '@meowsora/bloub';
import { PlushBot } from '@meowsora/bloub/plush';
import type { PlushState } from '@meowsora/bloub/plush';
import { MascotMood } from '../types';
import { springs } from '../lib/motion';
import { useSound } from '../lib/sounds';

interface HeaderOctopusLogoProps {
  isDark: boolean;
  size?: number;
}

/**
 * Crisp 2D black-and-white octopus icon for the website header.
 * Uses BloubBot shape="octopus" in monochrome ink with pointer tracking + hover wink.
 */
export function HeaderOctopusLogo({ isDark, size = 34 }: HeaderOctopusLogoProps) {
  const [hovered, setHovered] = useState(false);

  return (
    <motion.div
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      whileHover={{ scale: 1.08, rotate: -4 }}
      whileTap={{ scale: 0.92 }}
      transition={springs.playful}
      className="relative flex items-center justify-center shrink-0 select-none"
      style={{ width: size, height: size }}
      aria-label="OctoPay 2D octopus logo"
    >
      <BloubBot
        shape="octopus"
        color={isDark ? '#f4f4f5' : '#111113'}
        paper={isDark ? '#121214' : '#ffffff'}
        size={size}
        state="idle"
        expression={hovered ? 'happy' : 'neutral'}
        follow
      />
    </motion.div>
  );
}

interface OctopusMascotProps {
  mood: MascotMood;
  message?: string;
  onPoke?: (feelingLabel: string, line: string) => void;
  onCelebrate?: (line: string) => void;
  size?: number;
}

interface FeelingSpec {
  label: string;
  state: PlushState;
  expression: ExpressionId;
  glow: string;
  line: string;
}

const CLICK_FEELINGS: FeelingSpec[] = [
  { label: 'wink', state: 'wink', expression: 'happy', glow: '#8b5cf6', line: 'Hehe, hey there!' },
  { label: 'giggling', state: 'idle', expression: 'laughing', glow: '#10b981', line: 'That tickles my tentacles!' },
  { label: 'proud', state: 'idle', expression: 'proud', glow: '#6366f1', line: 'Budget looking clean today.' },
  { label: 'shy', state: 'idle', expression: 'shy', glow: '#ec4899', line: 'Oh! You noticed me.' },
  { label: 'woah', state: 'wide', expression: 'surprised', glow: '#f59e0b', line: 'Whoa — try holding me down!' },
];

/**
 * Expressive, living animated plush octopus mascot powered by @meowsora/bloub.
 * - Tracks pointer with its eyes
 * - Reacts to typing anywhere on the page with keystroke bounces + thinking dots
 * - Quick click cycles playful feelings (wink, laughing, proud, shy, surprised)
 * - Press & hold squishes and charges up a glow ring, then launches into a celebration spin!
 * - Falls asleep if idle for 25s and wakes up with a surprised hop when you return
 */
export function OctopusMascot({
  mood,
  message,
  onPoke,
  onCelebrate,
  size = 86,
}: OctopusMascotProps) {
  const { play } = useSound();

  // Typing reactivity
  const [isTyping, setIsTyping] = useState(false);
  const [typePulse, setTypePulse] = useState(0);
  const typingTimerRef = useRef<number | null>(null);

  // Idle / Sleepy reactivity
  const [isAsleep, setIsAsleep] = useState(false);
  const [justWoke, setJustWoke] = useState(false);
  const idleTimerRef = useRef<number | null>(null);

  // Click & Hold reactivity
  const [clickFeeling, setClickFeeling] = useState<FeelingSpec | null>(null);
  const clickIndexRef = useRef(0);
  const clickTimerRef = useRef<number | null>(null);

  const [isHolding, setIsHolding] = useState(false);
  const [holdProgress, setHoldProgress] = useState(0); // 0 to 1
  const [overheld, setOverheld] = useState(false);
  const [launchSpin, setLaunchSpin] = useState(0);
  const holdStartRef = useRef<number>(0);
  const holdRafRef = useRef<number | null>(null);
  const lastTickStepRef = useRef<number>(0);

  // Global typing & activity listener
  useEffect(() => {
    const resetIdle = () => {
      if (idleTimerRef.current) window.clearTimeout(idleTimerRef.current);
      setIsAsleep((wasAsleep) => {
        if (wasAsleep) {
          setJustWoke(true);
          window.setTimeout(() => setJustWoke(false), 1200);
        }
        return false;
      });
      idleTimerRef.current = window.setTimeout(() => {
        setIsAsleep(true);
      }, 26000);
    };

    const onKeyDown = (e: KeyboardEvent) => {
      resetIdle();
      const target = e.target as HTMLElement | null;
      const isEditable =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable);
      if (!isEditable) return;
      if (e.key === 'Shift' || e.key === 'Control' || e.key === 'Alt' || e.key === 'Meta') return;

      setIsTyping(true);
      setTypePulse((p) => p + 1);
      if (typingTimerRef.current) window.clearTimeout(typingTimerRef.current);
      typingTimerRef.current = window.setTimeout(() => {
        setIsTyping(false);
      }, 900);
    };

    const onPointerMove = () => {
      if (isAsleep) resetIdle();
    };

    resetIdle();
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('pointerdown', resetIdle);
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('pointerdown', resetIdle);
      window.removeEventListener('pointermove', onPointerMove);
      if (typingTimerRef.current) window.clearTimeout(typingTimerRef.current);
      if (idleTimerRef.current) window.clearTimeout(idleTimerRef.current);
    };
  }, [isAsleep]);

  // Press & Hold charge animation loop
  const handlePointerDown = (e: React.PointerEvent) => {
    if (e.button !== 0) return;
    setIsAsleep(false);
    setIsHolding(true);
    setOverheld(false);
    setHoldProgress(0);
    holdStartRef.current = performance.now();
    lastTickStepRef.current = 0;

    const tick = (now: number) => {
      const elapsed = now - holdStartRef.current;
      const progress = Math.min(1, Math.max(0, (elapsed - 160) / 800));
      setHoldProgress(progress);

      const step = Math.floor(progress * 6);
      if (step > lastTickStepRef.current && step > 0) {
        lastTickStepRef.current = step;
        play('tick');
      }

      if (elapsed > 1900) {
        setOverheld(true);
      }
      holdRafRef.current = requestAnimationFrame(tick);
    };
    holdRafRef.current = requestAnimationFrame(tick);
  };

  const endHold = (cancelled = false) => {
    if (!isHolding) return;
    setIsHolding(false);
    if (holdRafRef.current) cancelAnimationFrame(holdRafRef.current);

    const elapsed = performance.now() - holdStartRef.current;
    const wasCharged = !cancelled && holdProgress >= 0.75;
    const wasShortClick = !cancelled && elapsed < 260;

    setHoldProgress(0);
    setOverheld(false);

    if (wasCharged) {
      // Supercharged release!
      play('strum');
      play('coin');
      setLaunchSpin((s) => s + 1);
      const spec: FeelingSpec = {
        label: 'supercharged!',
        state: 'notify',
        expression: 'laughing',
        glow: '#f59e0b',
        line: 'BOING!! Supercharged octopus energy!',
      };
      setClickFeeling(spec);
      onCelebrate?.(spec.line);
      if (clickTimerRef.current) window.clearTimeout(clickTimerRef.current);
      clickTimerRef.current = window.setTimeout(() => setClickFeeling(null), 2400);
    } else if (wasShortClick) {
      // Playful quick tap
      play('wink');
      const spec = CLICK_FEELINGS[clickIndexRef.current % CLICK_FEELINGS.length];
      clickIndexRef.current += 1;
      setClickFeeling(spec);
      onPoke?.(spec.label, spec.line);
      if (clickTimerRef.current) window.clearTimeout(clickTimerRef.current);
      clickTimerRef.current = window.setTimeout(() => setClickFeeling(null), 2000);
    }
  };

  // Resolve current state, expression, feeling label & aura glow
  let plushState: PlushState = 'idle';
  let expression: ExpressionId = 'attentive';
  let feelingLabel = 'vibing';
  let glowColor = '#8b5cf6';

  if (isHolding && holdProgress > 0.05) {
    if (overheld) {
      plushState = 'failed';
      expression = 'angry';
      feelingLabel = 'let gooo!';
      glowColor = '#ef4444';
    } else if (holdProgress > 0.6) {
      plushState = 'wide';
      expression = 'excited';
      feelingLabel = 'ready!!';
      glowColor = '#f59e0b';
    } else {
      plushState = 'idle';
      expression = 'shy';
      feelingLabel = 'charging...';
      glowColor = '#ec4899';
    }
  } else if (clickFeeling) {
    plushState = clickFeeling.state;
    expression = clickFeeling.expression;
    feelingLabel = clickFeeling.label;
    glowColor = clickFeeling.glow;
  } else if (isTyping) {
    plushState = 'thinking';
    expression = 'curious';
    feelingLabel = 'listening...';
    glowColor = '#6366f1';
  } else if (justWoke) {
    plushState = 'wide';
    expression = 'surprised';
    feelingLabel = 'awake!';
    glowColor = '#06b6d4';
  } else if (isAsleep) {
    plushState = 'asleep';
    expression = 'sleepy';
    feelingLabel = 'napping';
    glowColor = '#14b8a6';
  } else if (mood === 'excited') {
    plushState = 'notify';
    expression = 'excited';
    feelingLabel = 'hyped!';
    glowColor = '#10b981';
  } else if (mood === 'happy') {
    plushState = 'idle';
    expression = 'happy';
    feelingLabel = 'happy';
    glowColor = '#10b981';
  } else if (mood === 'thinking') {
    plushState = 'thinking';
    expression = 'curious';
    feelingLabel = 'thinking';
    glowColor = '#6366f1';
  } else if (mood === 'sad') {
    plushState = 'idle';
    expression = 'sad';
    feelingLabel = 'aww';
    glowColor = '#f43f5e';
  } else if (mood === 'surprised') {
    plushState = 'wide';
    expression = 'surprised';
    feelingLabel = 'whoa!';
    glowColor = '#f59e0b';
  } else if (mood === 'wink') {
    plushState = 'wink';
    expression = 'happy';
    feelingLabel = 'wink';
    glowColor = '#8b5cf6';
  }

  // Body physics animation (squish on hold, hop on type, gentle float on idle)
  const ringRadius = size / 2 + 5;
  const ringCirc = 2 * Math.PI * ringRadius;

  return (
    <div className="relative inline-flex flex-col items-center select-none">
      <div className="relative flex items-center justify-center">
        {/* Prismatic Voice-Ring style aura halo (libraries.dev inspired) */}
        <motion.div
          animate={{
            opacity: isHolding ? 0.85 : isTyping ? 0.55 : clickFeeling ? 0.65 : 0.24,
            scale: isHolding ? 1.04 + holdProgress * 0.2 : isTyping ? 1.08 : 1,
          }}
          transition={{ duration: 0.25 }}
          className="pointer-events-none absolute rounded-full p-[2px] prismatic-ring-spin blur-[2px]"
          style={{
            width: size + 16,
            height: size + 16,
            background:
              overheld
                ? 'conic-gradient(from 0deg, #ef4444, #f97316, #fb7185, #ef4444)'
                : `conic-gradient(from 0deg, ${glowColor}, #38bdf8, #a855f7, #ec4899, #34d399, ${glowColor})`,
            WebkitMask:
              'radial-gradient(farthest-side, transparent calc(100% - 3.5px), #000 calc(100% - 2px))',
            mask:
              'radial-gradient(farthest-side, transparent calc(100% - 3.5px), #000 calc(100% - 2px))',
          }}
        />

        {/* Soft feeling-colored aura glow */}
        <motion.div
          animate={{
            backgroundColor: glowColor,
            opacity: isHolding ? 0.34 + holdProgress * 0.25 : isTyping ? 0.24 : 0.16,
            scale: isHolding ? 0.94 + holdProgress * 0.28 : isTyping ? 1.1 : 1,
          }}
          transition={{ duration: 0.25 }}
          className="pointer-events-none absolute rounded-full blur-xl"
          style={{ width: size * 0.94, height: size * 0.94 }}
        />

        {/* Charge progress ring when holding */}
        {isHolding && holdProgress > 0.02 && (
          <svg
            width={size + 18}
            height={size + 18}
            className="pointer-events-none absolute -rotate-90"
          >
            <circle
              cx={(size + 18) / 2}
              cy={(size + 18) / 2}
              r={ringRadius}
              fill="none"
              stroke="var(--border)"
              strokeWidth="3"
            />
            <circle
              cx={(size + 18) / 2}
              cy={(size + 18) / 2}
              r={ringRadius}
              fill="none"
              stroke={overheld ? '#ef4444' : glowColor}
              strokeWidth="3.5"
              strokeLinecap="round"
              strokeDasharray={ringCirc}
              strokeDashoffset={ringCirc * (1 - holdProgress)}
            />
          </svg>
        )}

        {/* Interactive animated body */}
        <motion.button
          type="button"
          onPointerDown={handlePointerDown}
          onPointerUp={() => endHold(false)}
          onPointerLeave={() => endHold(true)}
          onPointerCancel={() => endHold(true)}
          animate={
            isHolding
              ? {
                  scaleX: 1 + holdProgress * 0.18,
                  scaleY: 1 - holdProgress * 0.18,
                  y: holdProgress * 7,
                  x: overheld ? [-2, 2, -2, 2, 0] : 0,
                  rotate: 0,
                }
              : launchSpin > 0 && clickFeeling?.label === 'supercharged!'
                ? {
                    y: [0, -22, 0],
                    rotate: [0, -14, 14, 0],
                    scaleX: [1, 0.9, 1.12, 1],
                    scaleY: [1, 1.16, 0.92, 1],
                  }
                : isTyping
                  ? {
                      y: typePulse % 2 === 0 ? -4 : -1,
                      scaleX: typePulse % 2 === 0 ? 1.06 : 0.97,
                      scaleY: typePulse % 2 === 0 ? 0.95 : 1.04,
                      rotate: typePulse % 2 === 0 ? -3.5 : 3.5,
                    }
                  : {
                      y: [0, -4, 0],
                      scaleX: 1,
                      scaleY: 1,
                      rotate: 0,
                    }
          }
          transition={
            isHolding
              ? { duration: 0.12 }
              : isTyping
                ? springs.snappy
                : clickFeeling?.label === 'supercharged!'
                  ? { duration: 0.55, ease: [0.22, 1, 0.36, 1] }
                  : {
                      y: { duration: 3.2, repeat: Infinity, ease: 'easeInOut' },
                      scaleX: springs.smooth,
                      scaleY: springs.smooth,
                    }
          }
          whileHover={isHolding ? undefined : { scale: 1.06 }}
          className="relative cursor-pointer rounded-2xl p-1 touch-none"
          title="Click to poke · Hold to charge!"
          aria-label="Interactive animated octopus mascot"
        >
          <PlushBot
            shape="octopus"
            color="#2563eb"
            state={plushState}
            expression={expression}
            follow
            size={size}
          />
        </motion.button>

        {/* Floating typing indicator dots when typing */}
        <AnimatePresence>
          {isTyping && (
            <motion.div
              initial={{ opacity: 0, scale: 0.7, y: 4 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.7, y: 4 }}
              transition={springs.snappy}
              className="pointer-events-none absolute -top-2 -right-2 rounded-full px-2 py-1 flex items-center gap-0.5"
              style={{
                background: 'var(--surface)',
                border: '1px solid var(--border-strong)',
                boxShadow: 'var(--shadow-card)',
              }}
            >
              {[0, 1, 2].map((i) => (
                <motion.span
                  key={i}
                  animate={{ y: [0, -3, 0] }}
                  transition={{ duration: 0.45, repeat: Infinity, delay: i * 0.1 }}
                  className="w-1 h-1 rounded-full"
                  style={{ background: '#6366f1' }}
                />
              ))}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Tiny live feeling pill right under Octo */}
      <AnimatePresence mode="wait">
        <motion.span
          key={feelingLabel}
          initial={{ opacity: 0, y: 3, scale: 0.92 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -2, scale: 0.92 }}
          transition={{ duration: 0.16 }}
          className="mt-0.5 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10.5px] font-medium"
          style={{
            background: 'var(--surface-subtle)',
            border: '1px solid var(--border)',
            color: 'var(--fg-secondary)',
          }}
        >
          <span
            className="w-1.5 h-1.5 rounded-full"
            style={{ background: glowColor }}
          />
          {feelingLabel}
        </motion.span>
      </AnimatePresence>

      {message && (
        <span className="sr-only" role="status">
          {message}
        </span>
      )}
    </div>
  );
}
