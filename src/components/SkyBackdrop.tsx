import React, { useEffect } from 'react';
import { motion, useMotionValue, useSpring, useTransform, useReducedMotion } from 'motion/react';

interface SkyBackdropProps {
  isDark: boolean;
}

/**
 * Full-bleed cleaned futuristic sky & liquid-glass ribbon backdrop
 * with gentle breathing drift, subtle mouse parallax, and light/dark harmony.
 */
export function SkyBackdrop({ isDark }: SkyBackdropProps) {
  const prefersReduced = useReducedMotion();

  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);
  const smoothX = useSpring(mouseX, { stiffness: 40, damping: 24 });
  const smoothY = useSpring(mouseY, { stiffness: 40, damping: 24 });

  const imgX = useTransform(smoothX, [-1, 1], [-16, 16]);
  const imgY = useTransform(smoothY, [-1, 1], [-12, 12]);

  useEffect(() => {
    if (prefersReduced) return;
    const onMove = (e: MouseEvent) => {
      const nx = (e.clientX / window.innerWidth) * 2 - 1;
      const ny = (e.clientY / window.innerHeight) * 2 - 1;
      mouseX.set(nx);
      mouseY.set(ny);
    };
    window.addEventListener('mousemove', onMove, { passive: true });
    return () => window.removeEventListener('mousemove', onMove);
  }, [prefersReduced, mouseX, mouseY]);

  return (
    <div
      className="fixed inset-0 z-0 overflow-hidden pointer-events-none select-none"
      aria-hidden="true"
    >
      {/* Oversized photo layer for seamless parallax & gentle drift */}
      <motion.div
        style={{
          x: prefersReduced ? 0 : imgX,
          y: prefersReduced ? 0 : imgY,
        }}
        className="absolute -inset-6"
      >
        <img
          src={`${import.meta.env.BASE_URL}sky-backdrop.jpg`}
          alt=""
          className="w-full h-full object-cover object-center aero-ribbon-float transition-all duration-700"
          style={{
            filter: isDark
              ? 'brightness(0.56) contrast(1.12) saturate(1.18)'
              : 'brightness(1.02) contrast(1.02) saturate(1.06)',
          }}
        />
      </motion.div>

      {/* Subtle atmospheric veil so frosted glass cards remain ultra-legible */}
      <div
        className="absolute inset-0 transition-colors duration-500"
        style={{
          background: isDark
            ? 'linear-gradient(180deg, rgba(5, 16, 38, 0.36) 0%, rgba(4, 12, 29, 0.56) 100%)'
            : 'linear-gradient(180deg, rgba(235, 246, 255, 0.08) 0%, rgba(224, 240, 255, 0.22) 100%)',
        }}
      />
    </div>
  );
}
