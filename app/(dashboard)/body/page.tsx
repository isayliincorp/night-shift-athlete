"use client";

import { useEffect, useState, useCallback } from "react";
import { Activity, Plus, Camera, Loader2, TrendingUp, TrendingDown, Minus } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { BodyLog } from "@/lib/supabase/types";
import { todayISO, formatShortDate, rollingAvg } from "@/lib/utils";
import { navyBodyFat, calculateFFMI } from "@/lib/calculations/bodyFat";
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, ReferenceLine } from "recharts";
import { useAppStore } from "@/store/appStore";

export default function BodyPage() {
  const supabase = createClient();
  const { profile } = useAppStore();
  const [logs, setLogs] = useState<BodyLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [weight, setWeight] = useState("");
  const [waist, setWaist] = useState("");
  const [neck, setNeck] = useState("");
  const [notes, setNotes] = useState("");
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [activeTab, setActiveTab] = useState<"weight" | "composition">("weight");

  const load = useCallback(async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    const { data } = await supabase
      .from("body_logs")
      .select("*")
      .eq("user_id", user.id)
      .order("date", { ascending: true })
      .limit(90);
    setLogs(data ?? []);
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  async function handleSave() {
    if (!weight) return;
    setSaving(true);
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { setSaving(false); return; }

    let photoUrls: string[] = [];
    if (photoFile) {
      // Compress and upload
      const path = `${user.id}/${todayISO()}_${Date.now()}.jpg`;
      const { data: uploadData } = await supabase.storage
        .from("progress-photos")
        .upload(path, photoFile, { upsert: true });
      if (uploadData) photoUrls = [uploadData.path];
    }

    await supabase.from("body_logs").upsert({
      user_id: user.id,
      date: todayISO(),
      weight_lb: parseFloat(weight),
      waist_in: waist ? parseFloat(waist) : null,
      neck_in: neck ? parseFloat(neck) : null,
      notes: notes || null,
      photo_urls: photoUrls,
    });

    setShowForm(false);
    setWeight(""); setWaist(""); setNeck(""); setNotes(""); setPhotoFile(null);
    await load();
    setSaving(false);
  }

  const weightData = logs.filter(l => l.weight_lb).map(l => ({ date: l.date, weight: l.weight_lb! }));
  const rawWeights = weightData.map(d => d.weight);
  const avgWeights = rollingAvg(rawWeights, 7);
  const chartData = weightData.map((d, i) => ({
    date: formatShortDate(d.date),
    raw: d.weight,
    avg: avgWeights[i] ? Math.round((avgWeights[i]! * 10)) / 10 : null,
  }));

  const latest = logs.filter(l => l.weight_lb).at(-1);
  const weekAgo = logs.filter(l => l.weight_lb).at(-8);
  const trend = latest && weekAgo ? latest.weight_lb! - weekAgo.weight_lb! : null;

  const bodyFat = latest?.waist_in && latest?.neck_in && profile?.height_in
    ? navyBodyFat({ waist_in: latest.waist_in, neck_in: latest.neck_in, height_in: profile.height_in })
    : null;

  const ffmi = latest?.weight_lb && bodyFat && profile?.height_in
    ? calculateFFMI(latest.weight_lb, profile.height_in, bodyFat)
    : null;

  if (loading) return <div className="flex items-center justify-center min-h-screen"><Loader2 size={24} className="animate-spin text-muted" /></div>;

  return (
    <div className="p-4 max-w-xl mx-auto">
      <div className="flex items-center justify-between mb-6 pt-2">
        <div className="flex items-center gap-3">
          <Activity size={22} className="text-amber-500" />
          <h1 className="font-heading text-2xl text-white tracking-wide">BODY COMP</h1>
        </div>
        <Button size="sm" onClick={() => setShowForm(!showForm)}>
          <Plus size={14} /> Log
        </Button>
      </div>

      {/* Log form */}
      {showForm && (
        <Card className="mb-4 border-amber-500/30">
          <CardHeader><CardTitle>Today&apos;s Log</CardTitle></CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-3 mb-3">
              <div>
                <label className="text-xs text-muted block mb-1">Weight (lb) *</label>
                <Input type="number" value={weight} onChange={e => setWeight(e.target.value)} placeholder="205.5" step="0.1" />
              </div>
              <div>
                <label className="text-xs text-muted block mb-1">Waist (in)</label>
                <Input type="number" value={waist} onChange={e => setWaist(e.target.value)} placeholder="34.0" step="0.1" />
              </div>
              <div>
                <label className="text-xs text-muted block mb-1">Neck (in)</label>
                <Input type="number" value={neck} onChange={e => setNeck(e.target.value)} placeholder="15.5" step="0.1" />
              </div>
              <div>
                <label className="text-xs text-muted block mb-1">Photo</label>
                <label className="flex items-center gap-2 h-11 px-3 bg-surface border border-border rounded-lg cursor-pointer hover:border-amber-500/50 transition-colors">
                  <Camera size={14} className="text-muted" />
                  <span className="text-muted text-sm">{photoFile ? photoFile.name.slice(0, 12) + "..." : "Add photo"}</span>
                  <input type="file" accept="image/*" capture="environment" onChange={e => setPhotoFile(e.target.files?.[0] ?? null)} className="hidden" />
                </label>
              </div>
            </div>
            <Input value={notes} onChange={e => setNotes(e.target.value)} placeholder="Notes (optional)" className="mb-3" />
            <div className="flex gap-2">
              <Button variant="secondary" onClick={() => setShowForm(false)} className="flex-1">Cancel</Button>
              <Button onClick={handleSave} disabled={saving || !weight} className="flex-1">
                {saving ? <Loader2 size={14} className="animate-spin" /> : "Save"}
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Stats row */}
      <div className="grid grid-cols-4 gap-2 mb-4">
        {[
          { label: "Current", value: latest?.weight_lb ? `${latest.weight_lb.toFixed(1)}` : "—", unit: "lb" },
          { label: "7-day Δ", value: trend !== null ? `${trend > 0 ? "+" : ""}${trend.toFixed(1)}` : "—", unit: "lb", color: trend !== null ? (trend < 0 ? "text-blue-400" : trend > 0 ? "text-red-400" : "text-muted") : "text-white" },
          { label: "Body Fat", value: bodyFat !== null ? `${bodyFat.toFixed(1)}` : "—", unit: "%" },
          { label: "FFMI", value: ffmi !== null ? `${ffmi.toFixed(1)}` : "—", unit: "" },
        ].map(({ label, value, unit, color }) => (
          <Card key={label}>
            <CardContent className="py-3 text-center px-2">
              <div className={`font-heading text-xl ${color ?? "text-white"}`}>{value}{unit && <span className="text-xs text-muted ml-0.5">{unit}</span>}</div>
              <div className="text-muted text-[10px] font-heading tracking-wide mt-0.5">{label}</div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Tabs */}
      <div className="flex gap-2 mb-4">
        {(["weight", "composition"] as const).map(tab => (
          <button key={tab} onClick={() => setActiveTab(tab)}
            className={`flex-1 h-9 rounded-lg text-xs font-heading tracking-wide transition-colors min-h-0 ${activeTab === tab ? "bg-amber-500/10 text-amber-500 border border-amber-500/30" : "bg-surface border border-border text-muted"}`}>
            {tab === "weight" ? "WEIGHT" : "COMPOSITION"}
          </button>
        ))}
      </div>

      {/* Weight chart */}
      {activeTab === "weight" && chartData.length > 1 && (
        <Card className="mb-4">
          <CardHeader><CardTitle>Body Weight — 90 Days</CardTitle></CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={180}>
              <LineChart data={chartData} margin={{ top: 5, right: 5, bottom: 0, left: -20 }}>
                <XAxis dataKey="date" tick={{ fill: "#888", fontSize: 10 }} tickLine={false} axisLine={false} interval={Math.floor(chartData.length / 5)} />
                <YAxis tick={{ fill: "#888", fontSize: 10 }} tickLine={false} axisLine={false} domain={["auto", "auto"]} />
                <Tooltip
                  contentStyle={{ background: "#1a1a1e", border: "1px solid #2a2a30", borderRadius: 8, fontSize: 12 }}
                  labelStyle={{ color: "#888" }}
                  itemStyle={{ color: "#fff" }}
                />
                <Line type="monotone" dataKey="raw" stroke="#2a2a30" dot={{ r: 2, fill: "#3a3a42" }} strokeWidth={1} name="Daily" connectNulls />
                <Line type="monotone" dataKey="avg" stroke="#f59e0b" dot={false} strokeWidth={2.5} name="7-day avg" connectNulls />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      )}

      {/* Recent logs */}
      <Card>
        <CardHeader><CardTitle>Recent Entries</CardTitle></CardHeader>
        <CardContent className="pt-0">
          {logs.length === 0 ? (
            <p className="text-muted text-sm py-4 text-center">No logs yet.</p>
          ) : (
            <div className="flex flex-col">
              {logs.slice(-10).reverse().map((log) => (
                <div key={log.id} className="flex items-center justify-between py-2.5 border-b border-border last:border-0">
                  <div>
                    <span className="text-white text-sm">{formatShortDate(log.date)}</span>
                    {log.notes && <span className="text-muted text-xs ml-2">{log.notes}</span>}
                  </div>
                  <div className="flex items-center gap-3 text-right">
                    {log.weight_lb && <span className="text-white text-sm font-medium">{log.weight_lb.toFixed(1)} lb</span>}
                    {log.waist_in && <span className="text-muted text-xs">{log.waist_in}" waist</span>}
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
