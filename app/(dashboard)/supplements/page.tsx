"use client";

import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { Plus, Pill, Flame, Check, Trash2, X } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { todayISO } from "@/lib/utils";
import type { SupplementStack } from "@/lib/supabase/types";

const TIMING_LABELS: Record<string, string> = {
  morning: "Morning",
  pre_workout: "Pre-Workout",
  post_workout: "Post-Workout",
  with_meals: "With Meals",
  evening: "Evening",
  bedtime: "Bedtime",
};

const TIMING_OPTIONS = Object.keys(TIMING_LABELS);

export default function SupplementsPage() {
  const router = useRouter();
  const supabase = createClient();

  const [userId, setUserId] = useState<string | null>(null);
  const [supplements, setSupplements] = useState<SupplementStack[]>([]);
  const [takenToday, setTakenToday] = useState<Record<string, boolean>>({});
  const [streak, setStreak] = useState(0);
  const [loading, setLoading] = useState(true);

  // Add form state
  const [showAdd, setShowAdd] = useState(false);
  const [newName, setNewName] = useState("");
  const [newDose, setNewDose] = useState("");
  const [newTiming, setNewTiming] = useState("with_meals");
  const [saving, setSaving] = useState(false);

  const today = todayISO();

  const loadData = useCallback(async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { router.push("/auth/login"); return; }
    setUserId(user.id);

    const [stackRes, checkinRes, pastCheckinsRes] = await Promise.all([
      supabase.from("supplement_stack").select("*").eq("user_id", user.id).eq("is_active", true).order("timing"),
      supabase.from("daily_checkins").select("supplement_log").eq("user_id", user.id).eq("date", today).maybeSingle(),
      // Last 30 days for streak
      supabase.from("daily_checkins").select("date, supplement_log").eq("user_id", user.id).order("date", { ascending: false }).limit(30),
    ]);

    const stack = stackRes.data ?? [];
    setSupplements(stack);

    const log = (checkinRes.data?.supplement_log ?? {}) as Record<string, boolean>;
    setTakenToday(log);

    // Calculate streak: consecutive days where all active supps were taken
    if (stack.length > 0) {
      const ids = stack.map(s => s.id);
      let streakCount = 0;
      const pastRows = pastCheckinsRes.data ?? [];
      // Skip today from streak (don't count partial days)
      for (const row of pastRows) {
        if (row.date === today) continue;
        const rowLog = (row.supplement_log ?? {}) as Record<string, boolean>;
        const allTaken = ids.every(id => rowLog[id] === true);
        if (allTaken) { streakCount++; } else { break; }
      }
      setStreak(streakCount);
    }

    setLoading(false);
  }, [today]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { loadData(); }, [loadData]);

  async function toggleSupplement(suppId: string) {
    if (!userId) return;
    const newLog = { ...takenToday, [suppId]: !takenToday[suppId] };
    setTakenToday(newLog);
    await supabase.from("daily_checkins").upsert(
      { user_id: userId, date: today, supplement_log: newLog },
      { onConflict: "user_id,date" }
    );
  }

  async function addSupplement() {
    if (!userId || !newName.trim()) return;
    setSaving(true);
    const { data } = await supabase.from("supplement_stack").insert({
      user_id: userId,
      name: newName.trim(),
      dose_mg: newDose ? parseFloat(newDose) : null,
      timing: newTiming,
      is_active: true,
    }).select().single();
    if (data) {
      setSupplements(prev => [...prev, data].sort((a, b) => a.timing.localeCompare(b.timing)));
    }
    setNewName(""); setNewDose(""); setNewTiming("with_meals");
    setShowAdd(false);
    setSaving(false);
  }

  async function deleteSupplement(suppId: string) {
    await supabase.from("supplement_stack").delete().eq("id", suppId);
    setSupplements(prev => prev.filter(s => s.id !== suppId));
    const newLog = { ...takenToday };
    delete newLog[suppId];
    setTakenToday(newLog);
  }

  const takenCount = supplements.filter(s => takenToday[s.id]).length;
  const allTaken = supplements.length > 0 && takenCount === supplements.length;

  // Group by timing
  const grouped = supplements.reduce((acc, s) => {
    if (!acc[s.timing]) acc[s.timing] = [];
    acc[s.timing].push(s);
    return acc;
  }, {} as Record<string, SupplementStack[]>);

  if (loading) {
    return (
      <div className="p-4 max-w-xl mx-auto flex items-center justify-center h-48">
        <div className="w-6 h-6 border-2 border-amber-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="p-4 max-w-xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between mb-5 pt-2">
        <div>
          <h1 className="font-heading text-2xl text-white tracking-wide">SUPPLEMENTS</h1>
          <p className="text-muted text-sm">
            {supplements.length === 0
              ? "No supplements added yet"
              : allTaken
              ? "All done for today"
              : `${takenCount} / ${supplements.length} taken today`}
          </p>
        </div>
        {streak > 0 && (
          <div className="flex flex-col items-center bg-amber-500/10 border border-amber-500/30 px-3 py-1.5 rounded-lg">
            <div className="flex items-center gap-1">
              <Flame size={14} className="text-amber-500" />
              <span className="font-heading text-amber-500 text-lg leading-none">{streak}</span>
            </div>
            <span className="text-muted text-[10px] font-heading tracking-wide">DAY STREAK</span>
          </div>
        )}
      </div>

      {/* Progress bar */}
      {supplements.length > 0 && (
        <div className="mb-4 h-1.5 bg-border rounded-full overflow-hidden">
          <div
            className="h-full bg-amber-500 rounded-full transition-all duration-500"
            style={{ width: `${(takenCount / supplements.length) * 100}%` }}
          />
        </div>
      )}

      {/* Supplement groups */}
      {supplements.length === 0 ? (
        <Card className="mb-4">
          <CardContent className="py-8 text-center">
            <Pill size={32} className="text-muted mx-auto mb-3" />
            <p className="text-muted text-sm">Add your supplement stack below.</p>
            <p className="text-muted text-xs mt-1">Track daily adherence and build a streak.</p>
          </CardContent>
        </Card>
      ) : (
        Object.entries(grouped).map(([timing, supps]) => (
          <Card key={timing} className="mb-3">
            <CardHeader>
              <CardTitle>{TIMING_LABELS[timing] ?? timing}</CardTitle>
            </CardHeader>
            <CardContent className="pt-0">
              <div className="space-y-2">
                {supps.map((supp) => {
                  const taken = !!takenToday[supp.id];
                  return (
                    <div key={supp.id} className="flex items-center gap-3">
                      <button
                        onClick={() => toggleSupplement(supp.id)}
                        className={cn(
                          "w-7 h-7 rounded-full border-2 flex items-center justify-center shrink-0 transition-all active:scale-90",
                          taken
                            ? "bg-amber-500 border-amber-500"
                            : "border-border hover:border-amber-500/50"
                        )}
                      >
                        {taken && <Check size={13} strokeWidth={3} className="text-black" />}
                      </button>
                      <div className="flex-1 min-w-0">
                        <span className={cn(
                          "text-sm font-body transition-colors",
                          taken ? "text-muted line-through" : "text-white"
                        )}>
                          {supp.name}
                        </span>
                        {supp.dose_mg && (
                          <span className="text-muted text-xs ml-1.5">
                            {supp.dose_mg >= 1000
                              ? `${(supp.dose_mg / 1000).toFixed(1)}g`
                              : `${supp.dose_mg}mg`}
                          </span>
                        )}
                      </div>
                      <button
                        onClick={() => deleteSupplement(supp.id)}
                        className="text-muted hover:text-red-400 transition-colors p-1"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        ))
      )}

      {/* Add supplement form */}
      {showAdd ? (
        <Card className="mb-4">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>ADD SUPPLEMENT</CardTitle>
              <button onClick={() => setShowAdd(false)} className="text-muted hover:text-white">
                <X size={16} />
              </button>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            <input
              type="text"
              placeholder="Name (e.g. Creatine Monohydrate)"
              value={newName}
              onChange={e => setNewName(e.target.value)}
              className="w-full bg-surface border border-border rounded-lg px-3 h-10 text-sm text-white placeholder:text-muted focus:border-amber-500 focus:outline-none"
            />
            <div className="flex gap-2">
              <input
                type="number"
                placeholder="Dose (mg)"
                value={newDose}
                onChange={e => setNewDose(e.target.value)}
                className="flex-1 bg-surface border border-border rounded-lg px-3 h-10 text-sm text-white placeholder:text-muted focus:border-amber-500 focus:outline-none"
              />
              <select
                value={newTiming}
                onChange={e => setNewTiming(e.target.value)}
                className="flex-1 bg-surface border border-border rounded-lg px-3 h-10 text-sm text-white focus:border-amber-500 focus:outline-none"
              >
                {TIMING_OPTIONS.map(t => (
                  <option key={t} value={t}>{TIMING_LABELS[t]}</option>
                ))}
              </select>
            </div>
            <Button
              className="w-full"
              onClick={addSupplement}
              disabled={saving || !newName.trim()}
            >
              {saving ? "Adding..." : "Add to Stack"}
            </Button>
          </CardContent>
        </Card>
      ) : (
        <button
          onClick={() => setShowAdd(true)}
          className="w-full h-11 border border-dashed border-border rounded-lg text-muted text-sm font-heading tracking-wide hover:border-amber-500/40 hover:text-white transition-all flex items-center justify-center gap-2"
        >
          <Plus size={14} />
          ADD SUPPLEMENT
        </button>
      )}
    </div>
  );
}
