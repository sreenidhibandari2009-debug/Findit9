import React from 'react';
import { motion } from 'motion/react';

interface ScoreRingProps {
  score: number;
  size?: number;
  strokeWidth?: number;
  label?: string;
}

export const ScoreRing: React.FC<ScoreRingProps> = ({
  score,
  size = 76,
  strokeWidth = 7,
  label,
}) => {
  const clamped = Math.max(0, Math.min(100, Math.round(score)));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / 100) * circumference;

  const strokeClass =
    clamped >= 80
      ? 'stroke-emerald-600 dark:stroke-emerald-400'
      : clamped >= 60
      ? 'stroke-blue-600 dark:stroke-blue-400'
      : 'stroke-amber-600 dark:stroke-amber-400';

  const statusText =
    clamped >= 80 ? 'Strong' : clamped >= 60 ? 'Moderate' : 'Low';

  return (
    <div className="inline-flex flex-col items-center gap-1 shrink-0">
      <div className="relative flex items-center justify-center" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="-rotate-90" aria-hidden="true">
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            strokeWidth={strokeWidth}
            className="stroke-slate-200 dark:stroke-slate-800"
          />
          <motion.circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={circumference}
            initial={{ strokeDashoffset: circumference }}
            animate={{ strokeDashoffset: offset }}
            transition={{ duration: 0.75, ease: [0.16, 1, 0.3, 1] }}
            className={strokeClass}
          />
        </svg>
        <span className="absolute font-mono tabular-nums text-sm font-bold text-slate-900 dark:text-slate-100">
          {clamped}%
        </span>
      </div>
      <span className="text-[11px] font-medium text-slate-600 dark:text-slate-400">
        {label || `${statusText} match`}
      </span>
    </div>
  );
};
