import React from 'react';
import { useReducedMotion } from 'motion/react';

interface OdometerNumberProps {
  /** Pre-formatted string such as "$495", "$1,250.50", or "R$ 7,300" */
  text: string;
  className?: string;
}

const DIGITS = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'];

/**
 * True vertical rolling-drum odometer counter (Transitions.dev + Arc UI + affectUI).
 * Each numeric digit spins independently on its own 0-9 reel with tabular-nums
 * and Transitions.dev's signature drum curve cubic-bezier(0.35, -0.02, 0.43, 1).
 */
export function OdometerNumber({ text, className = '' }: OdometerNumberProps) {
  const prefersReduced = useReducedMotion();

  if (prefersReduced) {
    return <span className={`tabular-nums ${className}`}>{text}</span>;
  }

  const chars = text.split('');

  return (
    <span
      className={`inline-flex items-baseline tabular-nums leading-none ${className}`}
      aria-label={text}
    >
      {chars.map((char, idx) => {
        const digit = Number(char);
        const isDigit = char >= '0' && char <= '9' && !Number.isNaN(digit);

        if (!isDigit) {
          return (
            <span key={`sep-${idx}-${char}`} className="inline-block whitespace-pre">
              {char}
            </span>
          );
        }

        // Index from right so place values stay anchored when digits are added/removed
        const placeKey = `d-${chars.length - idx}`;

        return (
          <span
            key={placeKey}
            className="relative inline-block overflow-hidden align-baseline"
            style={{ height: '1.12em', lineHeight: '1.12em' }}
            aria-hidden="true"
          >
            <span
              className="flex flex-col will-change-transform"
              style={{
                transform: `translate3d(0, -${digit * 10}%, 0)`,
                transition: 'transform 520ms cubic-bezier(0.35, -0.02, 0.43, 1)',
              }}
            >
              {DIGITS.map((d) => (
                <span key={d} className="block text-center" style={{ height: '1.12em' }}>
                  {d}
                </span>
              ))}
            </span>
          </span>
        );
      })}
    </span>
  );
}
