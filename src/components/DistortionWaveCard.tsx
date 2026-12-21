import React, { useEffect, useId, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';

interface DistortionWaveCardProps {
  /** Increment this number to fire the upward optical liquid distortion wave */
  waveTrigger: number;
  variant?: 'cashapp' | 'roblox';
  borderBeam?: boolean;
  children: React.ReactNode;
  className?: string;
}

/**
 * True optical liquid Distortion Wave + rotating Border Beam (libraries.dev style).
 * Uses an SVG feTurbulence + feDisplacementMap filter during the sweep alongside
 * a prismatic cyan -> violet -> emerald glass crest that sweeps up from the
 * Confirm button, pulls the card softly down first, and leaves a luminous rim.
 */
export function DistortionWaveCard({
  waveTrigger,
  variant = 'cashapp',
  borderBeam = true,
  children,
  className = '',
}: DistortionWaveCardProps) {
  const uid = useId().replace(/:/g, '');
  const [sweeping, setSweeping] = useState(false);

  useEffect(() => {
    if (waveTrigger === 0) return;
    setSweeping(true);
    const t = window.setTimeout(() => setSweeping(false), 980);
    return () => window.clearTimeout(t);
  }, [waveTrigger]);

  const waveGradient =
    variant === 'roblox'
      ? 'linear-gradient(180deg, rgba(129,140,248,0) 0%, rgba(56,189,248,0.62) 24%, rgba(168,85,247,0.78) 50%, rgba(236,72,153,0.52) 76%, rgba(129,140,248,0) 100%)'
      : 'linear-gradient(180deg, rgba(16,185,129,0) 0%, rgba(56,189,248,0.62) 24%, rgba(139,92,246,0.72) 48%, rgba(16,185,129,0.68) 72%, rgba(52,211,153,0) 100%)';

  return (
    <motion.div
      animate={
        sweeping
          ? {
              scale: [1, 0.976, 1.012, 1],
              y: [0, 4, -2, 0],
            }
          : { scale: 1, y: 0 }
      }
      transition={{ duration: 0.78, ease: [0.22, 1, 0.36, 1] }}
      className={`relative rounded-[26px] p-[1.5px] overflow-hidden ${className}`}
      style={{ boxShadow: 'var(--shadow-float)' }}
    >
      {/* Hidden SVG Optical Refraction Filter */}
      <svg className="absolute w-0 h-0 pointer-events-none" aria-hidden="true">
        <defs>
          <filter id={`wave-refract-${uid}`}>
            <feTurbulence
              type="fractalNoise"
              baseFrequency="0.015 0.04"
              numOctaves="2"
              seed="3"
              result="noise"
            />
            <feDisplacementMap
              in="SourceGraphic"
              in2="noise"
              scale={sweeping ? 10 : 0}
              xChannelSelector="R"
              yChannelSelector="G"
            />
          </filter>
        </defs>
      </svg>

      {/* Rotating Orbital Border Beam */}
      {borderBeam && (
        <div
          className="pointer-events-none absolute -inset-[85%] aero-border-beam"
          style={{
            background:
              variant === 'roblox'
                ? 'conic-gradient(from 0deg, transparent 0deg, transparent 250deg, rgba(56,189,248,0.75) 295deg, rgba(139,92,246,0.98) 330deg, rgba(255,255,255,0.95) 348deg, transparent 360deg)'
                : 'conic-gradient(from 0deg, transparent 0deg, transparent 250deg, rgba(56,189,248,0.75) 295deg, rgba(16,185,129,0.95) 330deg, rgba(255,255,255,0.95) 348deg, transparent 360deg)',
          }}
        />
      )}

      {/* Inner Liquid Glass Card Surface */}
      <div className="glass-panel relative rounded-[24.5px] overflow-hidden">
        <motion.div
          animate={
            sweeping
              ? { filter: ['blur(0px)', 'blur(2.5px)', 'blur(0px)'] }
              : { filter: 'blur(0px)' }
          }
          transition={{ duration: 0.56, times: [0, 0.44, 1], ease: 'easeInOut' }}
          style={sweeping ? { filter: `url(#wave-refract-${uid})` } : undefined}
        >
          {children}
        </motion.div>

        {/* Upward Prismatic Distortion Wave */}
        <AnimatePresence>
          {sweeping && (
            <>
              <motion.div
                key={`wave-${waveTrigger}`}
                initial={{ y: '115%', opacity: 0.96, scaleY: 0.88 }}
                animate={{ y: '-128%', opacity: [0.96, 1, 0.88, 0], scaleY: [0.88, 1.24, 1] }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.84, ease: [0.16, 1, 0.3, 1] }}
                className="pointer-events-none absolute inset-x-[-14%] h-[62%] z-30"
                style={{
                  background: waveGradient,
                  backdropFilter: 'blur(11px) saturate(230%) brightness(1.14)',
                  WebkitBackdropFilter: 'blur(11px) saturate(230%) brightness(1.14)',
                  borderRadius: '48% 48% 36% 36% / 24% 24% 18% 18%',
                  mixBlendMode: 'screen',
                }}
              />

              <motion.div
                key={`crest-${waveTrigger}`}
                initial={{ y: '110%', opacity: 0.92 }}
                animate={{ y: '-124%', opacity: [0.92, 1, 0] }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
                className="pointer-events-none absolute inset-x-0 h-[15%] z-30 blur-md"
                style={{
                  background:
                    'radial-gradient(ellipse 72% 52% at 50% 50%, rgba(255,255,255,0.98), rgba(125,211,252,0.52) 55%, transparent 82%)',
                }}
              />

              <motion.div
                key={`halo-${waveTrigger}`}
                initial={{ opacity: 0 }}
                animate={{ opacity: [0, 0.85, 0] }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.92 }}
                className="pointer-events-none absolute inset-0 z-20 rounded-[24.5px]"
                style={{
                  boxShadow:
                    variant === 'roblox'
                      ? 'inset 0 0 34px rgba(129, 140, 248, 0.62), inset 0 0 14px rgba(56, 189, 248, 0.5)'
                      : 'inset 0 0 34px rgba(16, 185, 129, 0.58), inset 0 0 14px rgba(56, 189, 248, 0.5)',
                }}
              />
            </>
          )}
        </AnimatePresence>
      </div>
    </motion.div>
  );
}
