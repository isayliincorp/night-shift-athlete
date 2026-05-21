"use client";

import { useEffect, useState } from "react";
import { TrendingUp, Loader2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useAppStore } from "@/store/appStore";
import { formatShortDate } from "@/lib/utils";
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, ReferenceLine, BarChart, Bar, Legend } from "recharts";

export default function NutritionHistoryPage() {
  const supabase = createClient();
  const { getCurrentPhaseTargets } = useAppStore();
  const targets = getCurrentPhaseTargets();
  const [chartData, setChartData] = useState<Array<{
    date: string; calories: number; protein: number; carbs: number; fat: number;
  }>>([]);
  const [loading, setLoading] = useState(true);
  const [period, setPeriod] = useState<30 | 60 | 90>(30);

  useEffect(() => {
    async function load() {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const since = new Date();
      since.setDate(since.getDate() - period);
      const sinceStr = since.toISOString().split("T")[0];

      const { data } = await supabase
        .from("nutrition_logs")
        .select("date, calories, protein_g, carbs_g, fat_g")
        .eq("user_id", user.id)
        .gte("date", sinceStr)
        .order("date");

      // Aggregate by day
      const byDay = new Map<string, { calories: number; protein: number; carbs: number; fat: number }>();
      (data ?? []).forEach(n => {
        const e = byDay.get(n.date) ?? { calories: 0, protein: 0, carbs: 0, fat: 0 };
        byDay.set(n.date, {
          calories: e.calories + n.calories,
          protein: e.protein + n.protein_g,
          carbs: e.carbs + n.carbs_g,
          fat: e.fat + n.fat_g,
        });
      });

      setChartData(Array.from(byDay.entries()).map(([date, d]) => ({
        date: formatShortDate(date),
        ...d,
        calories: Math.round(d.calories),
        protein: Math.round(d.protein),
        carbs: Math.round(d.carbs),
        fat: Math.round(d.fat),
      })));
      setLoading(false);
    }
    load();
  }, [period]);

  const last7 = chartData.slice(-7);
  const avgCals = last7.length ? Math.round(last7.reduce((s, d) => s + d.calories, 0) / last7.length) : 0;
  const avgProt = last7.length ? Math.round(last7.reduce((s, d) => s + d.protein, 0) / last7.length) : 0;

  if (loading) return <div className="flex items-center justify-center min-h-screen"><Loader2 size={24} className="animate-spin text-muted" /></div>;

  return (
    <div className="p-4 max-w-xl mx-auto">
      <div className="flex items-center gap-3 mb-6 pt-2">
        <TrendingUp size={22} className="text-amber-500" />
        <h1 className="font-heading text-2xl text-white tracking-wide">NUTRITION HISTORY</h1>
      </div>

      {/* 7-day averages */}
      <div className="grid grid-cols-2 gap-3 mb-4">
        <Card>
          <CardContent className="py-3 text-center">
            <div className="font-heading text-3xl text-amber-500">{avgCals}</div>
            <div className="text-muted text-xs font-heading tracking-wide">7-DAY AVG KCAL</div>
            {targets?.calories && <div className="text-muted text-[10px] mt-0.5">target: {targets.calories}</div>}
          </CardContent>
        </Card>
        <Card>
          <CardContent className="py-3 text-center">
            <div className="font-heading text-3xl text-blue-400">{avgProt}g</div>
            <div className="text-muted text-xs font-heading tracking-wide">7-DAY AVG PROTEIN</div>
            {targets?.protein && <div className="text-muted text-[10px] mt-0.5">target: {targets.protein}g</div>}
          </CardContent>
        </Card>
      </div>

      {/* Period selector */}
      <div className="flex gap-2 mb-4">
        {([30, 60, 90] as const).map(p => (
          <button key={p} onClick={() => setPeriod(p)}
            className={`flex-1 h-9 rounded-lg text-xs font-heading tracking-wide min-h-0 transition-colors ${period === p ? "bg-amber-500/10 text-amber-500 border border-amber-500/30" : "bg-surface border border-border text-muted"}`}>
            {p}D
          </button>
        ))}
      </div>

      {/* Calorie line chart */}
      <Card className="mb-4">
        <CardHeader><CardTitle>Daily Calories</CardTitle></CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={160}>
            <LineChart data={chartData} margin={{ top: 5, right: 5, bottom: 0, left: -20 }}>
              <XAxis dataKey="date" tick={{ fill: "#888", fontSize: 10 }} tickLine={false} axisLine={false} interval={Math.floor(chartData.length / 5)} />
              <YAxis tick={{ fill: "#888", fontSize: 10 }} tickLine={false} axisLine={false} domain={["auto", "auto"]} />
              <Tooltip contentStyle={{ background: "#1a1a1e", border: "1px solid #2a2a30", borderRadius: 8, fontSize: 12 }} labelStyle={{ color: "#888" }} itemStyle={{ color: "#fff" }} />
              {targets?.calories && <ReferenceLine y={targets.calories} stroke="#f59e0b" strokeDasharray="4 2" strokeOpacity={0.5} />}
              <Line type="monotone" dataKey="calories" stroke="#f59e0b" dot={false} strokeWidth={2} name="kcal" />
            </LineChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      {/* Macro stacked bar */}
      <Card>
        <CardHeader><CardTitle>Macro Breakdown</CardTitle></CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={160}>
            <BarChart data={chartData} margin={{ top: 5, right: 5, bottom: 0, left: -20 }}>
              <XAxis dataKey="date" tick={{ fill: "#888", fontSize: 10 }} tickLine={false} axisLine={false} interval={Math.floor(chartData.length / 5)} />
              <YAxis tick={{ fill: "#888", fontSize: 10 }} tickLine={false} axisLine={false} />
              <Tooltip contentStyle={{ background: "#1a1a1e", border: "1px solid #2a2a30", borderRadius: 8, fontSize: 12 }} />
              <Bar dataKey="protein" stackId="a" fill="#3b82f6" name="Protein" />
              <Bar dataKey="carbs" stackId="a" fill="#f59e0b" name="Carbs" />
              <Bar dataKey="fat" stackId="a" fill="#ef4444" name="Fat" />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>
    </div>
  );
}
