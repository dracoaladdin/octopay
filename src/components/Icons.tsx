import React from 'react';

interface IconProps extends React.SVGProps<SVGSVGElement> {
  className?: string;
}

/**
 * Crisp Robux (R$) hexagon-nut icon — the iconic Roblox currency / Gamepass mark.
 * Uses currentColor so it inherits theme & accent styling cleanly at any size.
 */
export function RobuxIcon({ className = 'w-4 h-4', ...props }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
      {...props}
    >
      {/* Outer rounded hexagon */}
      <path
        d="M11 2.45a2 2 0 0 1 2 0l6.65 3.84a2 2 0 0 1 1 1.73v7.68a2 2 0 0 1-1 1.73L13 21.27a2 2 0 0 1-2 0l-6.65-3.84a2 2 0 0 1-1-1.73V8.02a2 2 0 0 1 1-1.73L11 2.45Z"
        stroke="currentColor"
        strokeWidth="2.1"
        strokeLinejoin="round"
      />
      {/* Inner hexagon ring */}
      <path
        d="M11.35 5.42a1.3 1.3 0 0 1 1.3 0l4.35 2.51a1.3 1.3 0 0 1 .65 1.13v5.02a1.3 1.3 0 0 1-.65 1.13l-4.35 2.51a1.3 1.3 0 0 1-1.3 0L7 15.21a1.3 1.3 0 0 1-.65-1.13V9.06A1.3 1.3 0 0 1 7 7.93l4.35-2.51Z"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
        opacity="0.7"
      />
      {/* Center solid square */}
      <rect x="9.6" y="9.6" width="4.8" height="4.8" rx="0.9" fill="currentColor" />
    </svg>
  );
}
