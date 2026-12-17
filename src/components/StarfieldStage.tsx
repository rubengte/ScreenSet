import React from 'react';

interface StarPoint {
  cx: number;
  cy: number;
  r: number;
  opacity: number;
  gold?: boolean;
}

const STARS: StarPoint[] = [
  { cx: 12, cy: 14, r: 1.3, opacity: 0.75 },
  { cx: 24, cy: 9, r: 0.9, opacity: 0.5 },
  { cx: 38, cy: 19, r: 1.5, opacity: 0.8, gold: true },
  { cx: 52, cy: 11, r: 1.0, opacity: 0.55 },
  { cx: 68, cy: 16, r: 1.2, opacity: 0.7 },
  { cx: 84, cy: 10, r: 1.4, opacity: 0.8, gold: true },
  { cx: 91, cy: 24, r: 0.9, opacity: 0.45 },
  { cx: 16, cy: 33, r: 1.1, opacity: 0.6 },
  { cx: 29, cy: 28, r: 0.8, opacity: 0.4 },
  { cx: 76, cy: 32, r: 1.2, opacity: 0.65 },
  { cx: 88, cy: 42, r: 1.4, opacity: 0.75 },
  { cx: 9, cy: 54, r: 1.3, opacity: 0.7, gold: true },
  { cx: 22, cy: 62, r: 0.9, opacity: 0.5 },
  { cx: 41, cy: 74, r: 1.1, opacity: 0.55 },
  { cx: 64, cy: 68, r: 1.5, opacity: 0.8, gold: true },
  { cx: 81, cy: 59, r: 1.0, opacity: 0.5 },
  { cx: 92, cy: 77, r: 1.2, opacity: 0.65 },
  { cx: 15, cy: 84, r: 1.2, opacity: 0.65 },
  { cx: 31, cy: 89, r: 0.8, opacity: 0.45 },
  { cx: 55, cy: 86, r: 1.1, opacity: 0.6 },
  { cx: 74, cy: 88, r: 1.3, opacity: 0.7 },
  { cx: 46, cy: 37, r: 0.8, opacity: 0.35 },
  { cx: 60, cy: 45, r: 0.9, opacity: 0.4 },
];

export const StarfieldBackground: React.FC = () => {
  return (
    <svg
      className="pointer-events-none absolute inset-0 h-full w-full"
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <defs>
        <radialGradient id="stage-sky" cx="50%" cy="42%" r="72%">
          <stop offset="0%" stopColor="#121A31" stopOpacity="0.95" />
          <stop offset="65%" stopColor="#090D18" stopOpacity="0.98" />
          <stop offset="100%" stopColor="#05070D" stopOpacity="1" />
        </radialGradient>
      </defs>
      <rect width="100" height="100" fill="url(#stage-sky)" />
      {STARS.map((star, idx) => (
        <circle
          key={idx}
          cx={star.cx}
          cy={star.cy}
          r={star.r * 0.28}
          fill={star.gold ? '#F6E6B4' : '#E2E9F5'}
          opacity={star.opacity}
        />
      ))}
    </svg>
  );
};
