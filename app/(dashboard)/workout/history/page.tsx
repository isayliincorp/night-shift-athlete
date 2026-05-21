"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ChevronRight, TrendingUp, Loader2, Clock, Dumbbell } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { Card, CardContent } from "@/components/ui/card";
import type { Workout } from "@/lib/supabase/types";
import { formatDate, formatDuration } from "@/lib/utils";

export default function WorkoutHistoryPage() {
  const router = useRouter();
  const supabase = createClient();
  const [workouts, setWorkouts] = useState<Workout[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      const { data } = await supabase
        .from("workouts")
        .select("*")
        .eq("user_id", user.id)
        .order("started_at", { ascending: false })
        .limit(50);
      setWorkouts(data ?? []);
      setLoading(false);
    }
    load();
  }, []);

  if (loading) return (
    <div className="flex items-center justify-center min-h-screen">
      <Loader2 size={24} className="animate-spin text-muted" />
    </div>
  );

  return (
    <div className="p-4 max-w-xl mx-auto">
      <div className="flex items-center gap-3 mb-6 pt-2">
        <TrendingUp size={22} className="text-amber-500" />
        <h1 className="font-heading text-2xl text-white tracking-wide">WORKOUT HISTORY</h1>
      </div>

      {workouts.length === 0 ? (
        <Card className="py-10 text-center">
          <CardContent>
            <p className="text-muted">No workouts logged yet.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="flex flex-col gap-3">
          {workouts.map((w) => (
            <button
              key={w.id}
              onClick={() => router.push(`/workout/${w.id}`)}
              className="flex items-center justify-between p-4 bg-surface border border-border rounded-xl hover:border-[#3a3a42] text-left min-h-0 h-auto transition-all"
            >
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-1">
                  <span className="font-heading text-base text-white">Session {w.session_type}</span>
                  {w.pr_count > 0 && (
                    <span className="bg-amber-500/20 text-amber-500 text-[10px] font-heading px-1.5 py-0.5 rounded border border-amber-500/30">
                      {w.pr_count} PR
                    </span>
                  )}
                </div>
                <div className="text-muted text-xs">{formatDate(w.started_at.split("T")[0])}</div>
                <div className="flex gap-4 mt-1.5">
                  <span className="text-muted text-xs flex items-center gap-1">
                    <Dumbbell size={10} />
                    {w.total_volume_lb.toLocaleString()} lb
                  </span>
                  {w.duration_mins && (
                    <span className="text-muted text-xs flex items-center gap-1">
                      <Clock size={10} />
                      {formatDuration(w.duration_mins)}
                    </span>
                  )}
                </div>
              </div>
              <ChevronRight size={16} className="text-muted shrink-0" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
