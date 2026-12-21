/**
 * Motion tokens synthesized from Arc UI, beUI, Transitions.dev, and Kobra Systems.
 * - Routine UI stays under 300ms; exits are faster than entrances.
 * - Critically damped springs (bounce: 0) keep dashboard surfaces calm and jitter-free.
 */
export const springs = {
  snappy: { type: 'spring' as const, stiffness: 460, damping: 28, mass: 0.8 },
  smooth: { type: 'spring' as const, stiffness: 320, damping: 26, mass: 0.9 },
  // iPhone Liquid Glass droplet glide (silky with subtle liquid inertia)
  morph: { type: 'spring' as const, stiffness: 370, damping: 24, mass: 0.85 },
  playful: { type: 'spring' as const, stiffness: 420, damping: 22, mass: 0.85 },
};

export const easings = {
  enter: [0.22, 1, 0.36, 1] as const,
  exit: [0.4, 0, 0.6, 1] as const,
  inOut: [0.65, 0, 0.35, 1] as const,
};

export const durations = {
  instant: 0.12,
  exit: 0.14,
  standard: 0.2,
  considered: 0.32,
};
