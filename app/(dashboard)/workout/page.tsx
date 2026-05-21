"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { Play, Clock, Dumbbell, ChevronRight, Plus, Flag, AlertTriangle, Loader2, Check } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { useWorkoutStore } from "@/store/workoutStore";
import { ExerciseCard } from "@/components/workout/ExerciseCard";
import { RestTimer } from "@/components/workout/RestTimer";
import { MuscleMap } from "@/components/workout/MuscleMap";
import { useRestTimer } from "@/hooks/useRestTimer";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { ActiveExercise, ProgramSession, SessionExercise } from "@/lib/supabase/types";
import { formatDuration, secsToMMSS } from "@/lib/utils";
import { epley1RM } from "@/lib/calculations/oneRepMax";

export default function WorkoutPage() {
  const router = useRouter();
  const supabase = createClient();
  const workoutStore = useWorkoutStore();
  const restTimer = useRestTimer();

  const [sessions, setSessions] = useState<ProgramSession[]>([]);
  const [loading, setLoading] = useState(true);
  const [sessionLoading, setSessionLoading] = useState(false);
  const [showFinishConfirm, setShowFinishConfirm] = useState(false);
  const [finishLoading, setFinishLoading] = useState(false);
  const [workoutComplete, setWorkoutComplete] = useState<{ summary?: string; prList: string[] } | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const [personalBests, setPersonalBests] = useState<Map<string, { weight_lb: number; reps: number; e1rm: number }>>(new Map());

  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (workoutStore.isActive && workoutStore.startedAt) {
      interval = setInterval(() => {
        setElapsed(Math.floor((Date.now() - new Date(workoutStore.startedAt!).getTime()) / 1000));
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [workoutStore.isActive, workoutStore.startedAt]);

  useEffect(() => {
    async function load() {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data } = await supabase
        .from("program_sessions")
        .select("*")
        .eq("user_id", user.id)
        .order("session_type");

      setSessions(data ?? []);

      // Load PRs
      const { data: sets } = await supabase
        .from("workout_sets")
        .select("exercise_name, weight_lb, reps")
        .eq("user_id", user.id)
        .eq("completed", true);

      const bests = new Map<string, { weight_lb: number; reps: number; e1rm: number }>();
      (sets ?? []).forEach((s) => {
        const e1rm = epley1RM(s.weight_lb, s.reps);
        const existing = bests.get(s.exercise_name);
        if (!existing || e1rm > existing.e1rm) {
          bests.set(s.exercise_name, { weight_lb: s.weight_lb, reps: s.reps, e1rm });
        }
      });
      setPersonalBests(bests);
      setLoading(false);
    }
    load();
  }, []);

  const isPR = useCallback((name: string, weight: number, reps: number) => {
    const existing = personalBests.get(name);
    if (!existing) return weight > 0 && reps > 0;
    return epley1RM(weight, reps) > existing.e1rm;
  }, [personalBests]);

  async function startSession(session: ProgramSession) {
    setSessionLoading(true);
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const exercises = session.exercises as unknown as SessionExercise[];

    // Load previous bests for this session's exercises
    const exerciseNames = exercises.map((e) => e.exercise_name);
    const { data: prevSets } = await supabase
      .from("workout_sets")
      .select("exercise_name, weight_lb, reps, workout_id")
      .eq("user_id", user.id)
      .eq("completed", true)
      .in("exercise_name", exerciseNames)
      .order("created_at", { ascending: false });

    const lastByExercise = new Map<string, { weight_lb: number; reps: number }>();
    (prevSets ?? []).forEach((s) => {
      if (!lastByExercise.has(s.exercise_name)) {
        lastByExercise.set(s.exercise_name, { weight_lb: s.weight_lb, reps: s.reps });
      }
    });

    // Create workout record
    const { data: workout } = await supabase
      .from("workouts")
      .insert({
        user_id: user.id,
        session_type: session.session_type,
        started_at: new Date().toISOString(),
        total_volume_lb: 0,
        pr_count: 0,
      })
      .select()
      .single();

    if (!workout) { setSessionLoading(false); return; }

    const activeExercises: ActiveExercise[] = exercises.map((ex) => ({
      exercise_name: ex.exercise_name,
      target_sets: ex.sets,
      rep_range_low: ex.rep_range_low,
      rep_range_high: ex.rep_range_high,
      rir_target: ex.rir_target,
      rest_secs: ex.rest_secs,
      notes: ex.notes,
      previous_best: lastByExercise.get(ex.exercise_name) ?? null,
      sets: Array.from({ length: ex.sets }, (_, i) => ({
        set_number: i + 1,
        weight_lb: lastByExercise.get(ex.exercise_name)?.weight_lb ?? 0,
        reps: ex.rep_range_low,
        rir: ex.rir_target,
        completed: false,
      })),
    }));

    workoutStore.startWorkout({
      sessionType: session.session_type,
      sessionName: session.name,
      exercises: activeExercises,
      workoutId: workout.id,
    });

    setSessionLoading(false);
  }

  async function finishWorkout() {
    setFinishLoading(true);
    const { data: { user } } = await supabase.auth.getUser();
    if (!user || !workoutStore.workoutId) { setFinishLoading(false); return; }

    const completedSets = workoutStore.exercises.flatMap((ex, exIdx) =>
      ex.sets.filter((s) => s.completed).map((s) => ({
        workout_id: workoutStore.workoutId!,
        user_id: user.id,
        exercise_name: ex.exercise_name,
        exercise_id: ex.exercise_id ?? null,
        set_number: s.set_number,
        weight_lb: s.weight_lb,
        reps: s.reps,
        rir: s.rir,
        completed: true,
      }))
    );

    // Save all sets
    if (completedSets.length > 0) {
      await supabase.from("workout_sets").insert(completedSets);
    }

    // Calculate PRs
    const prList: string[] = [];
    workoutStore.exercises.forEach((ex) => {
      ex.sets.filter(s => s.completed).forEach((s) => {
        if (isPR(ex.exercise_name, s.weight_lb, s.reps)) {
          if (!prList.includes(ex.exercise_name)) prList.push(ex.exercise_name);
        }
      });
    });

    const durationMins = Math.round(elapsed / 60);

    await supabase.from("workouts").update({
      finished_at: new Date().toISOString(),
      total_volume_lb: workoutStore.totalVolume,
      duration_mins: durationMins,
      pr_count: prList.length,
      notes: workoutStore.notes || null,
    }).eq("id", workoutStore.workoutId);

    // Trigger AI summary
    let aiSummary: string | undefined;
    try {
      const res = await fetch("/api/ai/workout-summary", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ workout_id: workoutStore.workoutId }),
      });
      const data = await res.json();
      aiSummary = data.summary;
    } catch {}

    setWorkoutComplete({ summary: aiSummary, prList });
    workoutStore.finishWorkout();
    setFinishLoading(false);
    setShowFinishConfirm(false);
  }

  // Muscles worked
  const workedMuscles = workoutStore.exercises.flatMap((ex) => {
    // Rough mapping from exercise name
    const lower = ex.exercise_name.toLowerCase();
    const muscles: string[] = [];
    if (lower.includes("bench") || lower.includes("press") || lower.includes("fly")) muscles.push("chest");
    if (lower.includes("pull") || lower.includes("row") || lower.includes("lat")) muscles.push("lats", "mid_back");
    if (lower.includes("squat") || lower.includes("leg press") || lower.includes("hack")) muscles.push("quads");
    if (lower.includes("deadlift") || lower.includes("rdl") || lower.includes("curl")) muscles.push("hamstrings");
    if (lower.includes("shoulder") || lower.includes("press") || lower.includes("lateral")) muscles.push("side_delt");
    if (lower.includes("bicep") || lower.includes("curl")) muscles.push("biceps");
    if (lower.includes("tricep") || lower.includes("pushdown") || lower.includes("dip")) muscles.push("triceps");
    if (lower.includes("calf")) muscles.push("calves");
    if (lower.includes("glute") || lower.includes("hip thrust")) muscles.push("glutes");
    return muscles;
  });

  if (workoutComplete) {
    return (
      <div className="min-h-screen p-4 max-w-xl mx-auto">
        <div className="text-center mb-8 pt-8">
          <div className="w-20 h-20 bg-green-500/20 border border-green-500/30 rounded-full flex items-center justify-center mx-auto mb-4">
            <Check size={36} className="text-green-400" />
          </div>
          <h1 className="font-heading text-3xl text-white tracking-wide">WORKOUT COMPLETE</h1>
        </div>

        <div className="grid grid-cols-3 gap-3 mb-6">
          {[
            { label: "Duration", value: formatDuration(Math.round(elapsed / 60)) },
            { label: "Volume", value: `${Math.round(workoutStore.totalVolume).toLocaleString()} lb` },
            { label: "PRs", value: String(workoutComplete.prList.length) },
          ].map(({ label, value }) => (
            <Card key={label}>
              <CardContent className="py-3 text-center">
                <div className="font-heading text-2xl text-white">{value}</div>
                <div className="text-muted text-xs font-heading tracking-wide mt-0.5">{label}</div>
              </CardContent>
            </Card>
          ))}
        </div>

        {workoutComplete.prList.length > 0 && (
          <Card className="mb-4 border-amber-500/30 bg-amber-500/5">
            <CardContent className="py-3">
              <div className="font-heading text-amber-500 text-xs tracking-wide mb-2">🏆 PERSONAL RECORDS</div>
              {workoutComplete.prList.map((pr) => (
                <div key={pr} className="text-white text-sm py-1 border-b border-amber-500/10 last:border-0">{pr}</div>
              ))}
            </CardContent>
          </Card>
        )}

        <MuscleMap worked={workedMuscles} className="mb-6" />

        {workoutComplete.summary && (
          <Card className="mb-6">
            <CardHeader><CardTitle>AI Summary</CardTitle></CardHeader>
            <CardContent>
              <p className="text-white text-sm leading-relaxed">{workoutComplete.summary}</p>
            </CardContent>
          </Card>
        )}

        <Button className="w-full" onClick={() => { setWorkoutComplete(null); router.push("/"); }}>
          Done
        </Button>
      </div>
    );
  }

  if (workoutStore.isActive) {
    return (
      <div className="min-h-screen pb-32">
        {/* Header */}
        <div className="sticky top-0 z-40 bg-background border-b border-border px-4 py-3 flex items-center justify-between">
          <div>
            <div className="font-heading text-lg text-white tracking-wide">SESSION {workoutStore.sessionType}</div>
            <div className="text-muted text-xs flex items-center gap-1.5">
              <Clock size={11} />
              {secsToMMSS(elapsed)} elapsed
            </div>
          </div>
          <div className="flex items-center gap-2">
            <div className="text-muted text-xs text-right">
              <div className="font-heading text-white text-base">{Math.round(workoutStore.totalVolume).toLocaleString()}</div>
              <div>lb volume</div>
            </div>
            <Button size="sm" variant="danger" onClick={() => setShowFinishConfirm(true)}>
              <Flag size={14} /> Finish
            </Button>
          </div>
        </div>

        {/* Exercise list */}
        <div className="flex flex-col gap-4 p-4">
          {workoutStore.exercises.map((ex, exIdx) => (
            <ExerciseCard
              key={exIdx}
              exercise={ex}
              exerciseIdx={exIdx}
              onRestStart={(secs) => restTimer.start(secs)}
              isPR={isPR}
            />
          ))}

          {/* Workout notes */}
          <Card>
            <CardContent className="py-3">
              <textarea
                value={workoutStore.notes}
                onChange={(e) => workoutStore.updateNotes(e.target.value)}
                placeholder="Workout notes..."
                className="w-full bg-transparent text-sm text-white placeholder:text-muted resize-none focus:outline-none"
                rows={2}
              />
            </CardContent>
          </Card>
        </div>

        {/* Finish confirm */}
        {showFinishConfirm && (
          <div className="fixed inset-0 z-50 bg-black/70 flex items-end">
            <div className="bg-surface border-t border-border rounded-t-2xl p-6 w-full">
              <div className="flex items-center gap-3 mb-4">
                <AlertTriangle className="text-amber-500 shrink-0" size={20} />
                <div>
                  <div className="font-heading text-white text-base">Finish workout?</div>
                  <div className="text-muted text-sm">
                    {workoutStore.exercises.flatMap(e => e.sets.filter(s => s.completed)).length} sets logged
                  </div>
                </div>
              </div>
              <div className="flex gap-3">
                <Button variant="secondary" onClick={() => setShowFinishConfirm(false)} className="flex-1">
                  Cancel
                </Button>
                <Button onClick={finishWorkout} disabled={finishLoading} className="flex-1">
                  {finishLoading ? <Loader2 size={14} className="animate-spin" /> : "Finish"}
                </Button>
              </div>
            </div>
          </div>
        )}

        <RestTimer
          remaining={restTimer.remaining}
          total={120}
          active={restTimer.active}
          onStop={restTimer.stop}
          onAdjust={restTimer.adjust}
        />
      </div>
    );
  }

  // Session picker
  return (
    <div className="p-4 max-w-xl mx-auto">
      <div className="flex items-center gap-3 mb-6 pt-2">
        <Dumbbell size={22} className="text-amber-500" />
        <h1 className="font-heading text-2xl text-white tracking-wide">START WORKOUT</h1>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 size={24} className="animate-spin text-muted" />
        </div>
      ) : sessions.length === 0 ? (
        <Card className="py-10 text-center">
          <CardContent>
            <p className="text-muted mb-4">No sessions yet. Go to Program to load your blueprint.</p>
            <Button variant="secondary" onClick={() => router.push("/program")}>Open Program</Button>
          </CardContent>
        </Card>
      ) : (
        <div className="flex flex-col gap-3">
          {sessions.map((session) => (
            <button
              key={session.id}
              onClick={() => startSession(session)}
              disabled={sessionLoading}
              className="flex items-center justify-between p-4 bg-surface border border-border rounded-xl hover:border-amber-500/50 transition-all text-left min-h-0 h-auto"
            >
              <div>
                <div className="font-heading text-lg text-white tracking-wide">{session.name}</div>
                <div className="text-muted text-sm">{session.focus}</div>
                <div className="text-muted text-xs mt-1">
                  {(session.exercises as unknown as SessionExercise[]).length} exercises
                </div>
              </div>
              <div className="flex items-center gap-2">
                {sessionLoading ? <Loader2 size={16} className="animate-spin text-muted" /> : (
                  <div className="w-9 h-9 bg-amber-500/10 border border-amber-500/30 rounded-lg flex items-center justify-center">
                    <Play size={14} className="text-amber-500 ml-0.5" />
                  </div>
                )}
              </div>
            </button>
          ))}

          <button
            onClick={() => router.push("/workout/history")}
            className="flex items-center justify-between p-4 bg-transparent border border-border rounded-xl hover:border-[#3a3a42] transition-all text-left min-h-0 h-auto mt-2"
          >
            <span className="text-muted text-sm">View workout history</span>
            <ChevronRight size={16} className="text-muted" />
          </button>
        </div>
      )}
    </div>
  );
}
