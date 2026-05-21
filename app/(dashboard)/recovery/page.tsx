"use client";

import { useEffect, useState, useCallback } from "react";
import { Moon, Zap, Heart, Footprints, Loader2, TrendingUp } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { DailyCheckin } from "@/lib/supabase/types";
import { todayISO, formatShortDate } from "@/lib/utils";
import { computeRecoveryScore, getTrainingReadiness, getReadinessLabel, getReadinessColor } from "@/lib/calculations/recoveryScore";
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer } from "recharts";
import { cn } from "@/lib/utils";

export default function RecoveryPage() {
  const supabase = createClient();
  const [checkins, setCheckins] = useState<DailyCheckin[]>([]);
  const [today, setToday] = useState<DailyCheckin | null>(null);
  const [loading, setLoading] = useState(true);
  const [userId, setUserId] = useState<string | null>(null);

  const load = useCallback(async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    setUserId(user.id);

    const { data } = await supabase
      .from("daily_checkins")
      .select("*")
      .eq("user_id", user.id)
      .order("date", { ascending: false })
      .limit(14);

    const all = data ?? [];
    setCheckins(all);
    setToday(all.find(c => c.date === todayISO()) ?? null);
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  async function updateField(field: string, value: number) {
    if (!userId) return;
    const { data } = await supabase
      .from("daily_checkins")
      .upsert({ user_id: userId, date: todayISO(), [field]: value }, { onConflict: "user_id,date" })
      .select().single();
    if (data) { setToday(data); load(); }
  }

  const score = today ? computeRecoveryScore({
    sleep_hours: today.sleep_hours,
    sleep_quality: today.sleep_quality,
    fatigue: today.fatigue,
    mood: today.mood,
  }) : null;
  const readiness = score !== null ? getTrainingReadiness(score) : null;

  const chartData = checkins.slice().reverse().map(c => ({
    date: formatShortDate(c.date),
    score: computeRecoveryScore({ sleep_hours: c.sleep_hours, sleep_quality: c.sleep_quality, fatigue: c.fatigue, mood: c.mood }),
    sleep: c.sleep_quality ?? null,
    fatigue: c.fatigue ? 6 - c.fatigue : null, // invert: high fatigue = bad
    mood: c.mood ?? null,
  }));

  if (loading) return <div className="flex items-center justify-center min-h-screen"><Loader2 size={24} className="animate-spin text-muted" /></div>;

  const FIELDS = [
    { key: "sleep_quality", label: "Sleep Quality", icon: Moon, value: today?.sleep_quality },
    { key: "fatigue", label: "Fatigue (1=low)", icon: Zap, value: today?.fatigue },
    { key: "mood", label: "Mood / Stress", icon: Heart, value: today?.mood },
  ];

  return (
    <div className="p-4 max-w-xl mx-auto">
      <div className="flex items-center gap-3 mb-6 pt-2">
        <TrendingUp size={22} className="text-amber-500" />
        <h1 className="font-heading text-2xl text-white tracking-wide">RECOVERY</h1>
      </div>

      {/* Recovery Score */}
      {score !== null && readiness && (
        <Card className="mb-4" style={{ borderColor: `${getReadinessColor(readiness)}40` }}>
          <CardContent className="py-4">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-muted text-xs font-heading tracking-wide mb-1">TODAY&apos;S RECOVERY SCORE</div>
                <div className="font-heading text-5xl text-white">{score}</div>
                <div className="text-sm font-heading tracking-wide mt-1" style={{ color: getReadinessColor(readiness) }}>
                  {getReadinessLabel(readiness).toUpperCase()}
                </div>
              </div>
              <div className="relative w-20 h-20">
                <svg width="80" height="80">
                  <circle cx="40" cy="40" r="32" fill="none" stroke="#2a2a30" strokeWidth="7" />
                  <circle cx="40" cy="40" r="32" fill="none"
                    stroke={getReadinessColor(readiness)}
                    strokeWidth="7"
                    strokeDasharray={2 * Math.PI * 32}
                    strokeDashoffset={2 * Math.PI * 32 * (1 - score / 100)}
                    strokeLinecap="round"
                    transform="rotate(-90 40 40)"
                    className="transition-all duration-700"
                  />
                </svg>
                <div className="absolute inset-0 flex items-center justify-center">
                  <span className="font-heading text-sm text-white">{score}%</span>
                </div>
              </div>
            </div>

            {readiness === "rest" && (
              <div className="mt-3 pt-3 border-t border-border text-sm text-muted">
                Your recovery score is low. Consider a full rest day or very light activity only.
              </div>
            )}
            {readiness === "autoregulate" && (
              <div className="mt-3 pt-3 border-t border-border text-sm text-muted">
                Autoregulate down: drop 1 exercise per session, cap RIR at 3.
              </div>
            )}
            {readiness === "deload" && (
              <div className="mt-3 pt-3 border-t border-border text-sm text-muted">
                Deload sets: reduce working weight by 10–15%, focus on form.
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Check-in inputs */}
      <Card className="mb-4">
        <CardHeader><CardTitle>TODAY&apos;S CHECK-IN</CardTitle></CardHeader>
        <CardContent>
          <div className="flex flex-col gap-4">
            {/* Sleep hours */}
            <div>
              <div className="flex items-center gap-2 mb-2">
                <Moon size={13} className="text-muted" />
                <span className="text-muted text-xs font-heading tracking-wide">SLEEP HOURS</span>
              </div>
              <input
                type="number"
                defaultValue={today?.sleep_hours ?? ""}
                onBlur={e => { const v = parseFloat(e.target.value); if (!isNaN(v)) updateField("sleep_hours", v); }}
                step="0.5" min="0" max="12" placeholder="7.5"
                className="w-full bg-surface border border-border rounded-lg px-3 h-10 text-sm text-white placeholder:text-muted focus:border-amber-500 focus:outline-none min-h-0"
              />
            </div>

            {FIELDS.map(({ key, label, icon: Icon, value }) => (
              <div key={key}>
                <div className="flex items-center gap-2 mb-2">
                  <Icon size={13} className="text-muted" />
                  <span className="text-muted text-xs font-heading tracking-wide">{label.toUpperCase()}</span>
                </div>
                <div className="flex gap-2">
                  {[1, 2, 3, 4, 5].map(n => (
                    <button key={n} onClick={() => updateField(key, n)}
                      className={cn(
                        "flex-1 h-10 rounded-lg border text-sm font-heading min-h-0 transition-all",
                        value === n ? "bg-amber-500 border-amber-500 text-black font-bold" : "border-border text-muted hover:border-amber-500/50"
                      )}>
                      {n}
                    </button>
                  ))}
                </div>
              </div>
            ))}

            {/* Steps */}
            <div>
              <div className="flex items-center gap-2 mb-2">
                <Footprints size={13} className="text-muted" />
                <span className="text-muted text-xs font-heading tracking-wide">STEPS</span>
              </div>
              <input
                type="number"
                defaultValue={today?.steps ?? ""}
                onBlur={e => { const v = parseInt(e.target.value); if (!isNaN(v)) updateField("steps", v); }}
                placeholder="8000"
                className="w-full bg-surface border border-border rounded-lg px-3 h-10 text-sm text-white placeholder:text-muted focus:border-amber-500 focus:outline-none min-h-0"
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* 14-day trend */}
      {chartData.length > 1 && (
        <Card>
          <CardHeader><CardTitle>14-DAY RECOVERY TREND</CardTitle></CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={140}>
              <LineChart data={chartData} margin={{ top: 5, right: 5, bottom: 0, left: -20 }}>
                <XAxis dataKey="date" tick={{ fill: "#888", fontSize: 10 }} tickLine={false} axisLine={false} interval={2} />
                <YAxis domain={[0, 100]} tick={{ fill: "#888", fontSize: 10 }} tickLine={false} axisLine={false} />
                <Tooltip contentStyle={{ background: "#1a1a1e", border: "1px solid #2a2a30", borderRadius: 8, fontSize: 12 }} labelStyle={{ color: "#888" }} itemStyle={{ color: "#fff" }} />
                <Line type="monotone" dataKey="score" stroke="#f59e0b" dot={{ r: 3 }} strokeWidth={2} name="Score" connectNulls />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
