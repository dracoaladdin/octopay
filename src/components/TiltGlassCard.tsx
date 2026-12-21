import React, { useRef, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { springs } from '../lib/motion';

interface TiltGlassCardProps {
  children: React.ReactNode;
  className?: string;
  /** Enable subtle 3D pointer tilt (default true, gentle 3.5deg max) */
  tilt?: boolean;
  onClick?: () => void;
  style?: React.CSSProperties;
}

/**
 * iOS Liquid Glass card with pointer-tracking specular glare & subtle 3D tilt
 * inspired by affectUI's Tilt Card & Kobra's Payment Card.
 */
export function TiltGlassCard({
  children,
  className = '',
  tilt = true,
  onClick,
  style,
}: TiltGlassCardProps) {
  const ref = useRef<HTMLDivElement | null>(null);
  const prefersReduced = useReducedMotion();
  const [glare, setGlare] = useState({ x: 50, y: 20, opacity: 0 });
  const [rot, setRot] = useState({ rx: 0, ry: 0 });

  const handleMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (prefersReduced || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    setGlare({ x: px * 100, y: py * 100, opacity: 1 });
    if (tilt) {
      setRot({
        rx: (0.5 - py) * 4.5,
        ry: (px - 0.5) * 5.5,
      });
    }
  };

  const handleLeave = () => {
    setGlare((g) => ({ ...g, opacity: 0 }));
    setRot({ rx: 0, ry: 0 });
  };

  return (
    <motion.div
      ref={ref}
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
      onClick={onClick}
      animate={
        prefersReduced || !tilt
          ? undefined
          : {
              rotateX: rot.rx,
              rotateY: rot.ry,
            }
      }
      transition={springs.smooth}
      style={{
        transformPerspective: 1000,
        transformStyle: 'preserve-3d',
        ...style,
      }}
      className={`glass-panel overflow-hidden ${className}`}
    >
      {/* Pointer-following liquid specular glare */}
      <div
        className="pointer-events-none absolute inset-0 rounded-[inherit] transition-opacity duration-300 z-20"
        style={{
          opacity: glare.opacity,
          background: `radial-gradient(280px circle at ${glare.x}% ${glare.y}%, rgba(255, 255, 255, 0.24), rgba(125, 211, 252, 0.08) 42%, transparent 72%)`,
        }}
      />
      {children}
    </motion.div>
  );
}
