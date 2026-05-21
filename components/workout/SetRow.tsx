"use client";

import { Check } from "lucide-react";
import type { ActiveSet } from "@/lib/supabase/types";
import { cn, vibrate } from "@/lib/utils";

interface SetRowProps {
  set: ActiveSet;
  onChange: (data: Partial<ActiveSet>) => void;
  onComplete: () => void;
}

export function SetRow({ set, onChange, onComplete }: SetRowProps) {
  function handleComplete() {
    if (set.completed) return;
    vibrate(50);
    onComplete();
  }

  return (
    <div className={cn(
      "flex items-center gap-2 py-2 px-3 rounded-lg transition-colors",
      set.completed ? "bg-green-500/10 border border-green-500/20" : "bg-background border border-border"
    )}>
      <span className="text-muted text-xs font-heading w-5 shrink-0">{set.set_number}</span>

      {/* Weight */}
      <div className="flex items-center gap-1 flex-1">
        <button
          onClick={() => onChange({ weight_lb: Math.max(0, (set.weight_lb || 0) - 2.5) })}
          className="text-muted hover:text-white w-7 h-7 flex items-center justify-center rounded border border-border text-sm min-h-0"
        >−</button>
        <input
          type="number"
          value={set.weight_lb || ""}
          onChange={(e) => onChange({ weight_lb: parseFloat(e.target.value) || 0 })}
          className="w-16 text-center bg-surface border border-border rounded text-white text-sm h-8 focus:border-amber-500 focus:outline-none min-h-0"
          placeholder="0"
          step="2.5"
        />
        <button
          onClick={() => onChange({ weight_lb: (set.weight_lb || 0) + 2.5 })}
          className="text-muted hover:text-white w-7 h-7 flex items-center justify-center rounded border border-border text-sm min-h-0"
        >+</button>
        <span className="text-muted text-xs">lb</span>
      </div>

      {/* Reps */}
      <div className="flex items-center gap-1">
        <button
          onClick={() => onChange({ reps: Math.max(0, (set.reps || 0) - 1) })}
          className="text-muted hover:text-white w-7 h-7 flex items-center justify-center rounded border border-border text-sm min-h-0"
        >−</button>
        <input
          type="number"
          value={set.reps || ""}
          onChange={(e) => onChange({ reps: parseInt(e.target.value) || 0 })}
          className="w-12 text-center bg-surface border border-border rounded text-white text-sm h-8 focus:border-amber-500 focus:outline-none min-h-0"
          placeholder="0"
        />
        <button
          onClick={() => onChange({ reps: (set.reps || 0) + 1 })}
          className="text-muted hover:text-white w-7 h-7 flex items-center justify-center rounded border border-border text-sm min-h-0"
        >+</button>
        <span className="text-muted text-xs">reps</span>
      </div>

      {/* RIR */}
      <div className="flex items-center gap-1">
        <input
          type="number"
          value={set.rir ?? ""}
          onChange={(e) => onChange({ rir: parseInt(e.target.value) ?? 2 })}
          className="w-10 text-center bg-surface border border-border rounded text-white text-sm h-8 focus:border-amber-500 focus:outline-none min-h-0"
          placeholder="2"
          min={0}
          max={5}
        />
        <span className="text-muted text-xs">RIR</span>
      </div>

      {/* Complete button */}
      <button
        onClick={handleComplete}
        disabled={set.completed}
        className={cn(
          "w-9 h-9 rounded-lg flex items-center justify-center border transition-all shrink-0 min-h-0",
          set.completed
            ? "bg-green-500/20 border-green-500/40 text-green-400"
            : "border-border text-muted hover:border-green-500 hover:text-green-400"
        )}
      >
        <Check size={16} strokeWidth={2.5} />
      </button>
    </div>
  );
}
