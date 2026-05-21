"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, Loader2, Dumbbell, Clock } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import type { Workout, WorkoutSet } from "@/lib/supabase/types";
import { formatDate, formatDuration } from "@/lib/utils";

export default function WorkoutDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const supabase = createClient();
  const [workout, setWorkout] = useState<Workout | null>(null);
  const [sets, setSets] = useState<WorkoutSet[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      const [wRes, sRes] = await Promise.all([
        supabase.from("workouts").select("*").eq("id", id).single(),
        supabase.from("workout_sets").select("*").eq("workout_id", id).eq("completed", true).order("exercise_name").order("set_number"),
      ]);
      setWorkout(wRes.data);
      setSets(sRes.data ?? []);
      setLoading(false);
    }
    load();
  }, [id]);

  if (loading) return <div className="flex items-center justify-center min-h-screen"><Loader2 size={24} className="animate-spin text-muted" /></div>;
  if (!workout) return <div className="p-4 text-muted">Workout not found.</div>;

  const exerciseGroups = sets.reduce((acc, s) => {
    if (!acc[s.exercise_name]) acc[s.exercise_name] = [];
    acc[s.exercise_name].push(s);
    return acc;
  }, {} as Record<string, WorkoutSet[]>);

  return (
    <div className="p-4 max-w-xl mx-auto">
      <button onClick={() => router.back()} className="flex items-center gap-2 text-muted hover:text-white mb-4 min-h-0 h-auto">
        <ArrowLeft size={16} /> Back
      </button>

      <div className="mb-6">
        <h1 className="font-heading text-2xl text-white tracking-wide">SESSION {workout.session_type}</h1>
        <p className="text-muted text-sm">{formatDate(workout.started_at.split("T")[0])}</p>
        <div className="flex gap-4 mt-2">
          <span className="text-white text-sm flex items-center gap-1"><Dumbbell size={12} className="text-muted" />{workout.total_volume_lb.toLocaleString()} lb</span>
          {workout.duration_mins && <span className="text-white text-sm flex items-center gap-1"><Clock size={12} className="text-muted" />{formatDuration(workout.duration_mins)}</span>}
          {workout.pr_count > 0 && <span className="text-amber-500 text-sm font-medium">{workout.pr_count} PR{workout.pr_count > 1 ? "s" : ""}</span>}
        </div>
      </div>

      {workout.ai_summary && (
        <Card className="mb-4">
          <CardHeader><CardTitle>AI Summary</CardTitle></CardHeader>
          <CardContent><p className="text-white text-sm leading-relaxed">{workout.ai_summary}</p></CardContent>
        </Card>
      )}

      <div className="flex flex-col gap-3">
        {Object.entries(exerciseGroups).map(([name, exSets]) => (
          <Card key={name}>
            <CardHeader><CardTitle>{name}</CardTitle></CardHeader>
            <CardContent className="pt-0">
              <div className="flex flex-col gap-1">
                {exSets.map((s) => (
                  <div key={s.id} className="flex items-center gap-3 text-sm py-1.5 border-b border-border last:border-0">
                    <span className="text-muted w-5">#{s.set_number}</span>
                    <span className="text-white font-medium">{s.weight_lb} lb</span>
                    <span className="text-muted">×</span>
                    <span className="text-white">{s.reps} reps</span>
                    <span className="text-muted text-xs ml-auto">RIR {s.rir}</span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {workout.notes && (
        <Card className="mt-4">
          <CardHeader><CardTitle>Notes</CardTitle></CardHeader>
          <CardContent><p className="text-muted text-sm">{workout.notes}</p></CardContent>
        </Card>
      )}
    </div>
  );
}
