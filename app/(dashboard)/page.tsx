"use client";

import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { Play, RefreshCw, TrendingUp, Moon, Zap, Footprints, Loader2, ChevronRight } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useAppStore } from "@/store/appStore";
import { useWorkoutStore } from "@/store/workoutStore";
import { todayISO, formatShortDate, rollingAvg } from "@/lib/utils";
import { computeRecoveryScore, getTrainingReadiness, getReadinessLabel, getReadinessColor } from "@/lib/calculations/recoveryScore";
import { LineChart, Line, ResponsiveContainer, Tooltip } from "recharts";
import type { ProgramSession, DailyCheckin } from "@/lib/supabase/types";
import { cn } from "@/lib/utils";

export default function DashboardPage() {
  const router = useRouter();
  const supabase = createClient();
  const { profile, setProfile } = useAppStore();
  const workoutStore = useWorkoutStore();

  const [nutritionToday, setNutritionToday] = useState({ calories: 0, protein_g: 0, carbs_g: 0, fat_g: 0 });
  const [weightData, setWeightData] = useState<Array<{ date: string; weight: number }>>([]);
  const [nextSession, setNextSession] = useState<ProgramSession | null>(null);
  const [checkin, setCheckin] = useState<DailyCheckin | null>(null);
  const [aiTip, setAiTip] = useState<string | null>(null);
  const [tipLoading, setTipLoading] = useState(false);
  const [, setSavingCheckin] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);

  const today = todayISO();
  const targets = profile?.phases?.[profile.current_phase === "bulk" ? "bulk" : profile.current_phase === "maintenance" ? "maintenance" : "cut"];

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const loadData = useCallback(async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { router.push("/auth/login"); return; }
    setUserId(user.id);

    const [userRes, nutritionRes, weightRes, sessionsRes, checkinRes] = await Promise.all([
      supabase.from("users").select("profile").eq("id", user.id).single(),
      supabase.from("nutrition_logs").select("calories, protein_g, carbs_g, fat_g").eq("user_id", user.id).eq("date", today),
      supabase.from("body_logs").select("date, weight_lb").eq("user_id", user.id).not("weight_lb", "is", null).order("date", { ascending: false }).limit(14),
      supabase.from("program_sessions").select("*").eq("user_id", user.id).order("session_type").limit(1),
      supabase.from("daily_checkins").select("*").eq("user_id", user.id).eq("date", today).maybeSingle(),
    ]);

    if (userRes.data?.profile) setProfile(userRes.data.profile);

    const nut = (nutritionRes.data ?? []).reduce((acc, n) => ({
      calories: acc.calories + n.calories,
      protein_g: acc.protein_g + n.protein_g,
      carbs_g: acc.carbs_g + n.carbs_g,
      fat_g: acc.fat_g + n.fat_g,
    }), { calories: 0, protein_g: 0, carbs_g: 0, fat_g: 0 });
    setNutritionToday(nut);

    const weights = (weightRes.data ?? []).map(w => ({ date: w.date, weight: w.weight_lb! })).reverse();
    setWeightData(weights);

    setNextSession((sessionsRes.data ?? [])[0] ?? null);
    setCheckin(checkinRes.data);
  }, [today]);

  useEffect(() => { loadData(); }, [loadData]);

  async function fetchTip() {
    setTipLoading(true);
    try {
      const res = await fetch("/api/ai/daily-tip");
      const { tip } = await res.json();
      setAiTip(tip);
    } catch {}
    setTipLoading(false);
  }

  useEffect(() => { if (profile?.ai_features_enabled) fetchTip(); }, [profile]);

  async function saveCheckinField(field: string, value: number) {
    if (!userId) return;
    setSavingCheckin(true);
    const update = { user_id: userId, date: today, [field]: value };
    const { data } = await supabase
      .from("daily_checkins")
      .upsert(update, { onConflict: "user_id,date" })
      .select()
      .single();
    if (data) setCheckin(data);
    setSavingCheckin(false);
  }

  // Recovery score
  const recoveryScore = checkin ? computeRecoveryScore({
    sleep_hours: checkin.sleep_hours,
    sleep_quality: checkin.sleep_quality,
    fatigue: checkin.fatigue,
    mood: checkin.mood,
  }) : null;
  const readiness = recoveryScore !== null ? getTrainingReadiness(recoveryScore) : null;

  // Weight sparkline
  const rawWeights = weightData.map(d => d.weight);
  const avgWeights = rollingAvg(rawWeights, 7);
  const sparklineData = weightData.map((d, i) => ({
    date: formatShortDate(d.date),
    raw: d.weight,
    avg: avgWeights[i],
  }));

  function pct(val: number, target?: number) {
    if (!target) return 0;
    return Math.min(100, (val / target) * 100);
  }

  const phase = profile?.current_phase ?? "cut";
  const phaseLabel = phase === "bulk" ? "LEAN BULK" : phase === "maintenance" ? "MAINTAIN" : "CUT";

  return (
    <div className="p-4 max-w-xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between mb-5 pt-2">
        <div>
          <h1 className="font-heading text-2xl text-white tracking-wide">
            {profile?.name ? `HEY, ${profile.name.toUpperCase()}.` : "DASHBOARD"}
          </h1>
          <p className="text-muted text-sm capitalize">{new Date().toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" })}</p>
        </div>
        <div className="bg-amber-500/10 border border-amber-500/30 px-3 py-1.5 rounded-lg">
          <span className="font-heading text-amber-500 text-sm tracking-wide">{phaseLabel}</span>
        </div>
      </div>

      {/* Calorie Ring + Macros */}
      <Card className="mb-3">
        <CardContent className="py-4">
          <div className="flex items-center gap-4">
            <div className="relative shrink-0">
              <svg width="88" height="88">
                <circle cx="44" cy="44" r="36" fill="none" stroke="#2a2a30" strokeWidth="8" />
                <circle cx="44" cy="44" r="36" fill="none"
                  stroke="#f59e0b"
                  strokeWidth="8"
                  strokeDasharray={2 * Math.PI * 36}
                  strokeDashoffset={2 * Math.PI * 36 * (1 - pct(nutritionToday.calories, targets?.calories) / 100)}
                  strokeLinecap="round"
                  transform="rotate(-90 44 44)"
                  className="transition-all duration-700"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="font-heading text-xl text-white leading-none">{Math.round(nutritionToday.calories)}</span>
                <span className="text-muted text-[10px]">/ {targets?.calories ?? "—"}</span>
              </div>
            </div>
            <div className="flex-1">
              <div className="text-muted text-xs mb-2 font-heading tracking-wide">MACROS TODAY</div>
              {[
                { label: "Protein", val: nutritionToday.protein_g, target: targets?.protein, color: "#3b82f6" },
                { label: "Carbs", val: nutritionToday.carbs_g, target: targets?.carbs, color: "#f59e0b" },
                { label: "Fat", val: nutritionToday.fat_g, target: targets?.fat, color: "#ef4444" },
              ].map(({ label, val, target, color }) => (
                <div key={label} className="flex items-center gap-2 mb-1.5">
                  <span className="text-muted text-xs w-12">{label}</span>
                  <div className="flex-1 h-1.5 bg-border rounded-full overflow-hidden">
                    <div className="h-full rounded-full transition-all duration-500" style={{ width: `${pct(val, target)}%`, backgroundColor: color }} />
                  </div>
                  <span className="text-white text-xs w-12 text-right">{Math.round(val)}g</span>
                </div>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Today's Workout */}
      {nextSession && (
        <Card className="mb-3">
          <CardContent className="py-3">
            <div className="flex items-center justify-between">
              <div>
                <div className="font-heading text-sm text-muted tracking-wide mb-0.5">NEXT SESSION</div>
                <div className="font-heading text-lg text-white tracking-wide">{nextSession.name}</div>
                <div className="text-muted text-sm">{nextSession.focus}</div>
              </div>
              <Button size="sm" onClick={() => router.push("/workout")}>
                <Play size={14} className="ml-0.5" />
                {workoutStore.isActive ? "Continue" : "Start"}
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Recovery + Check-in */}
      <Card className="mb-3">
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>TODAY&apos;S CHECK-IN</CardTitle>
            {recoveryScore !== null && readiness && (
              <div className="flex items-center gap-2">
                <span className="font-heading text-lg text-white">{recoveryScore}</span>
                <span className="text-xs font-heading" style={{ color: getReadinessColor(readiness) }}>
                  {getReadinessLabel(readiness).toUpperCase()}
                </span>
              </div>
            )}
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 gap-3">
            {[
              { key: "sleep_quality", label: "Sleep", icon: Moon, value: checkin?.sleep_quality },
              { key: "fatigue", label: "Fatigue", icon: Zap, value: checkin?.fatigue },
            ].map(({ key, label, icon: Icon, value }) => (
              <div key={key}>
                <div className="flex items-center gap-1.5 mb-2">
                  <Icon size={12} className="text-muted" />
                  <span className="text-muted text-xs font-heading tracking-wide">{label.toUpperCase()}</span>
                </div>
                <div className="flex gap-1.5">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button
                      key={n}
                      onClick={() => saveCheckinField(key, n)}
                      className={cn(
                        "flex-1 h-8 rounded border text-xs font-heading min-h-0 transition-all",
                        value === n
                          ? "bg-amber-500 border-amber-500 text-black font-bold"
                          : "border-border text-muted hover:border-amber-500/50"
                      )}
                    >{n}</button>
                  ))}
                </div>
              </div>
            ))}
          </div>

          {/* Steps */}
          <div className="mt-3 flex items-center gap-3">
            <Footprints size={14} className="text-muted shrink-0" />
            <input
              type="number"
              placeholder="Steps today"
              defaultValue={checkin?.steps ?? ""}
              onBlur={(e) => { const v = parseInt(e.target.value); if (v > 0) saveCheckinField("steps", v); }}
              className="flex-1 bg-surface border border-border rounded-lg px-3 h-9 text-sm text-white placeholder:text-muted focus:border-amber-500 focus:outline-none min-h-0"
            />
          </div>
        </CardContent>
      </Card>

      {/* Weight sparkline */}
      {sparklineData.length > 2 && (
        <Card className="mb-3">
          <CardContent className="py-3">
            <div className="flex items-center justify-between mb-2">
              <span className="text-muted text-xs font-heading tracking-wide">WEIGHT — 14 DAYS</span>
              {weightData.length > 0 && (
                <span className="font-heading text-white text-base">
                  {weightData[weightData.length - 1].weight.toFixed(1)} <span className="text-muted text-xs">lb</span>
                </span>
              )}
            </div>
            <ResponsiveContainer width="100%" height={60}>
              <LineChart data={sparklineData}>
                <Line type="monotone" dataKey="raw" stroke="#2a2a30" dot={false} strokeWidth={1} connectNulls />
                <Line type="monotone" dataKey="avg" stroke="#f59e0b" dot={false} strokeWidth={2} connectNulls />
                <Tooltip
                  contentStyle={{ background: "#1a1a1e", border: "1px solid #2a2a30", borderRadius: 6, fontSize: 11 }}
                  labelStyle={{ color: "#888" }}
                  itemStyle={{ color: "#fff" }}
                />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      )}

      {/* AI Daily Tip */}
      {profile?.ai_features_enabled && (
        <Card className="mb-3 border-blue-500/20 bg-blue-500/5">
          <CardContent className="py-3">
            <div className="flex items-start justify-between gap-3">
              <div className="flex-1">
                <div className="text-blue-400 text-xs font-heading tracking-wide mb-1">AI COACHING TIP</div>
                {tipLoading ? (
                  <div className="flex items-center gap-2 text-muted text-sm"><Loader2 size={12} className="animate-spin" /> Generating...</div>
                ) : aiTip ? (
                  <p className="text-white text-sm leading-relaxed">{aiTip}</p>
                ) : (
                  <p className="text-muted text-sm">Tap refresh for today&apos;s tip.</p>
                )}
              </div>
              <button onClick={fetchTip} disabled={tipLoading} className="text-muted hover:text-blue-400 min-h-0 h-auto shrink-0 mt-0.5">
                <RefreshCw size={14} className={tipLoading ? "animate-spin" : ""} />
              </button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Quick nav links */}
      <div className="grid grid-cols-4 gap-2">
        {[
          { label: "Nutrition", href: "/nutrition" },
          { label: "Program", href: "/program" },
          { label: "Supplements", href: "/supplements" },
          { label: "AI Coach", href: "/ai-coach" },
        ].map(({ label, href }) => (
          <button key={href} onClick={() => router.push(href)}
            className="flex items-center justify-center gap-1 h-10 bg-surface border border-border rounded-lg text-muted text-xs font-heading tracking-wide hover:text-white hover:border-[#3a3a42] transition-all min-h-0">
            {label} <ChevronRight size={10} />
          </button>
        ))}
      </div>
    </div>
  );
}
