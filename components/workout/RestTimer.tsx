"use client";

import { secsToMMSS } from "@/lib/utils";

interface RestTimerProps {
  remaining: number;
  total: number;
  active: boolean;
  onStop: () => void;
  onAdjust: (delta: number) => void;
}

export function RestTimer({ remaining, total, active, onStop, onAdjust }: RestTimerProps) {
  if (!active && remaining === 0) return null;

  const progress = total > 0 ? (remaining / total) * 100 : 0;
  const circumference = 2 * Math.PI * 20;
  const strokeDashoffset = circumference - (progress / 100) * circumference;

  return (
    <div className="fixed bottom-24 right-4 md:bottom-8 md:right-6 z-50">
      <div className="bg-surface border border-border rounded-2xl p-3 flex flex-col items-center gap-2 shadow-xl">
        {/* SVG ring */}
        <div className="relative w-14 h-14">
          <svg width="56" height="56" className="rotate-[-90deg]">
            <circle cx="28" cy="28" r="20" fill="none" stroke="#2a2a30" strokeWidth="4" />
            <circle
              cx="28" cy="28" r="20" fill="none"
              stroke={remaining <= 10 ? "#ef4444" : remaining <= 30 ? "#f59e0b" : "#3b82f6"}
              strokeWidth="4"
              strokeDasharray={circumference}
              strokeDashoffset={strokeDashoffset}
              strokeLinecap="round"
              className="transition-all duration-1000"
            />
          </svg>
          <div className="absolute inset-0 flex items-center justify-center">
            <span className="font-heading text-sm text-white">{secsToMMSS(remaining)}</span>
          </div>
        </div>

        {/* Adjust buttons */}
        <div className="flex gap-1">
          <button onClick={() => onAdjust(-15)} className="text-muted text-xs hover:text-white min-h-0 h-6 px-2 rounded border border-border">−15</button>
          <button onClick={onStop} className="text-muted text-xs hover:text-red-400 min-h-0 h-6 px-2 rounded border border-border">✕</button>
          <button onClick={() => onAdjust(15)} className="text-muted text-xs hover:text-white min-h-0 h-6 px-2 rounded border border-border">+15</button>
        </div>
      </div>
    </div>
  );
}
