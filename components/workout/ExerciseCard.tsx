"use client";

import { useState } from "react";
import { ChevronDown, ChevronUp, Plus, MessageCircle, Loader2 } from "lucide-react";
import type { ActiveExercise } from "@/lib/supabase/types";
import { SetRow } from "./SetRow";
import { useWorkoutStore } from "@/store/workoutStore";
import { cn } from "@/lib/utils";

interface ExerciseCardProps {
  exercise: ActiveExercise;
  exerciseIdx: number;
  onRestStart: (secs: number) => void;
  isPR: (exerciseName: string, weight: number, reps: number) => boolean;
}

export function ExerciseCard({ exercise, exerciseIdx, onRestStart, isPR }: ExerciseCardProps) {
  const { updateSet, completeSet, addSet, updateExerciseNotes } = useWorkoutStore();
  const [notesOpen, setNotesOpen] = useState(false);
  const [aiOpen, setAiOpen] = useState(false);
  const [aiQuestion, setAiQuestion] = useState("");
  const [aiAnswer, setAiAnswer] = useState("");
  const [aiLoading, setAiLoading] = useState(false);

  const completedSets = exercise.sets.filter((s) => s.completed).length;
  const allComplete = completedSets === exercise.sets.length && exercise.sets.length > 0;

  function handleSetComplete(setIdx: number) {
    completeSet(exerciseIdx, setIdx);
    onRestStart(exercise.rest_secs);
  }

  async function handleAskAI() {
    if (!aiQuestion.trim()) return;
    setAiLoading(true);
    setAiAnswer("");
    try {
      const res = await fetch("/api/ai/exercise-coach", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question: aiQuestion,
          exercise_name: exercise.exercise_name,
          current_sets: exercise.sets,
          target_rir: exercise.rir_target,
          recent_history: [],
        }),
      });
      const { answer } = await res.json();
      setAiAnswer(answer);
    } catch {
      setAiAnswer("AI unavailable right now.");
    } finally {
      setAiLoading(false);
    }
  }

  return (
    <div className={cn(
      "bg-surface border rounded-xl overflow-hidden transition-all",
      allComplete ? "border-green-500/30" : "border-border"
    )}>
      {/* Header */}
      <div className="flex items-start justify-between p-4 pb-3">
        <div className="flex-1">
          <div className="flex items-center gap-2">
            <h3 className="font-heading text-lg text-white tracking-wide leading-tight">{exercise.exercise_name}</h3>
            {allComplete && <span className="text-green-400 text-xs font-heading">✓ DONE</span>}
          </div>
          <div className="flex items-center gap-3 mt-1">
            <span className="text-muted text-xs">{exercise.target_sets} × {exercise.rep_range_low}–{exercise.rep_range_high} @ RIR {exercise.rir_target}</span>
            {exercise.previous_best && (
              <span className="text-muted text-xs">
                Last: {exercise.previous_best.weight_lb}lb × {exercise.previous_best.reps}
              </span>
            )}
          </div>
        </div>
        <div className="flex gap-2 shrink-0">
          <button
            onClick={() => setAiOpen(!aiOpen)}
            className={cn(
              "w-8 h-8 rounded-lg flex items-center justify-center border transition-colors min-h-0",
              aiOpen ? "border-blue-500/50 text-blue-400 bg-blue-500/10" : "border-border text-muted hover:text-blue-400"
            )}
            title="Ask AI"
          >
            <MessageCircle size={14} />
          </button>
          <button
            onClick={() => setNotesOpen(!notesOpen)}
            className="w-8 h-8 rounded-lg flex items-center justify-center border border-border text-muted hover:text-white min-h-0"
            title="Notes"
          >
            {notesOpen ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
          </button>
        </div>
      </div>

      {/* Sets */}
      <div className="flex flex-col gap-2 px-3 pb-3">
        {exercise.sets.map((set, setIdx) => {
          const isNewPR = set.completed && isPR(exercise.exercise_name, set.weight_lb, set.reps);
          return (
            <div key={setIdx} className="relative">
              {isNewPR && (
                <div className="absolute -top-1 -right-1 z-10">
                  <span className="bg-amber-500 text-black text-[9px] font-heading px-1.5 py-0.5 rounded tracking-wide">PR!</span>
                </div>
              )}
              <SetRow
                set={set}
                onChange={(data) => updateSet(exerciseIdx, setIdx, data)}
                onComplete={() => handleSetComplete(setIdx)}
              />
            </div>
          );
        })}

        <button
          onClick={() => addSet(exerciseIdx)}
          className="flex items-center gap-2 text-muted text-xs hover:text-white py-2 px-3 rounded-lg border border-dashed border-border hover:border-[#3a3a42] transition-colors min-h-0 h-auto mt-1"
        >
          <Plus size={12} /> Add set
        </button>
      </div>

      {/* Notes */}
      {notesOpen && (
        <div className="px-3 pb-3">
          <textarea
            value={exercise.notes ?? ""}
            onChange={(e) => updateExerciseNotes(exerciseIdx, e.target.value)}
            placeholder="Notes for this exercise..."
            className="w-full bg-background border border-border rounded-lg p-3 text-sm text-white placeholder:text-muted resize-none focus:border-amber-500 focus:outline-none"
            rows={2}
          />
        </div>
      )}

      {/* AI panel */}
      {aiOpen && (
        <div className="px-3 pb-3 border-t border-border pt-3 bg-blue-500/5">
          <div className="flex gap-2 mb-3">
            <input
              value={aiQuestion}
              onChange={(e) => setAiQuestion(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleAskAI()}
              placeholder="Ask about this exercise..."
              className="flex-1 bg-background border border-border rounded-lg px-3 h-9 text-sm text-white placeholder:text-muted focus:border-blue-500 focus:outline-none min-h-0"
            />
            <button
              onClick={handleAskAI}
              disabled={aiLoading || !aiQuestion.trim()}
              className="px-3 h-9 bg-blue-500 text-white text-sm rounded-lg hover:bg-blue-400 disabled:opacity-40 min-h-0"
            >
              {aiLoading ? <Loader2 size={14} className="animate-spin" /> : "Ask"}
            </button>
          </div>
          {aiAnswer && (
            <div className="text-sm text-white bg-background border border-border rounded-lg p-3 leading-relaxed">
              {aiAnswer}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
