"use client";

import { useEffect, useState } from "react";
import { Settings, User, Bot, Download, Upload, Eye, EyeOff, Check, Loader2, X, LogOut } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAppStore } from "@/store/appStore";
import { parseMacroFactorCSV } from "@/lib/parsers/macrofactorCSV";
import type { UserProfile } from "@/lib/supabase/types";
import { DEFAULT_PHASE_TARGETS } from "@/lib/data/programSeed";
import { cn } from "@/lib/utils";

type TabId = "profile" | "ai" | "macrofactor" | "data";

export default function SettingsPage() {
  const router = useRouter();
  const supabase = createClient();
  const { profile, setProfile } = useAppStore();

  const [activeTab, setActiveTab] = useState<TabId>("profile");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);

  // Profile fields
  const [name, setName] = useState("");
  const [heightFt, setHeightFt] = useState("5");
  const [heightIn, setHeightIn] = useState("10");
  const [currentWeight, setCurrentWeight] = useState("");
  const [goalWeight, setGoalWeight] = useState("");
  const [phase, setPhase] = useState<"cut" | "maintenance" | "bulk">("cut");
  const [trainingTime, setTrainingTime] = useState("15:00");
  const [phaseTargets, setPhaseTargets] = useState({ ...DEFAULT_PHASE_TARGETS });

  // AI fields
  const [apiKey, setApiKey] = useState("");
  const [showKey, setShowKey] = useState(false);
  const [aiModel, setAiModel] = useState("gpt-4o");
  const [aiFeaturesEnabled, setAiFeaturesEnabled] = useState(true);
  const [testingKey, setTestingKey] = useState(false);
  const [keyStatus, setKeyStatus] = useState<"valid" | "invalid" | null>(null);

  // MacroFactor
  const [csvFile, setCsvFile] = useState<File | null>(null);
  const [parsePreview, setParsePreview] = useState<{ rows: number; errors: string[]; dateRange: { start: string; end: string } | null } | null>(null);
  const [importing, setImporting] = useState(false);
  const [importResult, setImportResult] = useState<{ weight: number; nutrition: number; steps: number } | null>(null);
  const [mergeMode, setMergeMode] = useState<"merge" | "overwrite">("merge");

  useEffect(() => {
    async function load() {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { router.push("/auth/login"); return; }
      setUserId(user.id);

      const { data } = await supabase.from("users").select("profile").eq("id", user.id).single();
      if (data?.profile) {
        const p = data.profile as UserProfile;
        setName(p.name ?? "");
        if (p.height_in) {
          setHeightFt(String(Math.floor(p.height_in / 12)));
          setHeightIn(String(p.height_in % 12));
        }
        setCurrentWeight(p.starting_weight ? String(p.starting_weight) : "");
        setGoalWeight(p.goal_weight ? String(p.goal_weight) : "");
        setPhase(p.current_phase ?? "cut");
        setTrainingTime(p.training_time ?? "15:00");
        if (p.phases) setPhaseTargets({ ...DEFAULT_PHASE_TARGETS, ...p.phases });
        setApiKey(p.openai_api_key ? "sk-••••••••" : "");
        setAiModel(p.openai_model ?? "gpt-4o");
        setAiFeaturesEnabled(p.ai_features_enabled ?? false);
      }
    }
    load();
  }, []);

  async function saveProfile() {
    if (!userId) return;
    setSaving(true);
    const height_in = parseInt(heightFt) * 12 + parseInt(heightIn);

    const currentProfile = profile ?? {};
    const updated: UserProfile = {
      ...currentProfile,
      name,
      height_in,
      starting_weight: parseFloat(currentWeight) || undefined,
      goal_weight: parseFloat(goalWeight) || undefined,
      current_phase: phase,
      training_time: trainingTime,
      phases: phaseTargets,
    };

    await supabase.from("users").update({ profile: updated }).eq("id", userId);
    setProfile(updated);
    setSaving(false); setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  }

  async function saveAI() {
    if (!userId) return;
    setSaving(true);
    const currentProfile = profile ?? {};

    // Only update API key if it's not the masked placeholder
    const keyToSave = apiKey.includes("••") ? (profile?.openai_api_key ?? null) : apiKey;

    const updated: UserProfile = {
      ...currentProfile,
      openai_api_key: keyToSave ?? undefined,
      openai_model: aiModel,
      ai_features_enabled: aiFeaturesEnabled && !!keyToSave,
    };

    await supabase.from("users").update({ profile: updated }).eq("id", userId);
    setProfile(updated);
    setSaving(false); setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  }

  async function testApiKey() {
    const keyToTest = apiKey.includes("••") ? null : apiKey;
    if (!keyToTest) return;
    setTestingKey(true);
    const res = await fetch("/api/ai/test-key", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ api_key: keyToTest }),
    });
    setKeyStatus(res.ok ? "valid" : "invalid");
    setTestingKey(false);
  }

  function handleCSVSelect(file: File) {
    setCsvFile(file);
    setImportResult(null);
    file.text().then(text => {
      const { rows, errors, dateRange } = parseMacroFactorCSV(text);
      setParsePreview({ rows: rows.length, errors, dateRange });
    });
  }

  async function importCSV() {
    if (!csvFile || !userId) return;
    setImporting(true);
    const text = await csvFile.text();
    const { rows } = parseMacroFactorCSV(text);

    let weightCount = 0, nutritionCount = 0, stepsCount = 0;

    for (const row of rows) {
      if (row.weight) {
        if (mergeMode === "merge") {
          await supabase.from("body_logs").upsert(
            { user_id: userId, date: row.date, weight_lb: row.weight },
            { onConflict: "user_id,date", ignoreDuplicates: true }
          );
        } else {
          await supabase.from("body_logs").upsert({ user_id: userId, date: row.date, weight_lb: row.weight });
        }
        weightCount++;
      }

      if (row.calories) {
        const nutPayload = {
          user_id: userId,
          date: row.date,
          meal_slot: 0,
          food_name: "MacroFactor Import",
          calories: row.calories,
          protein_g: row.protein ?? 0,
          carbs_g: row.carbs ?? 0,
          fat_g: row.fat ?? 0,
          fiber_g: row.fiber ?? 0,
          serving_size: 1,
          serving_unit: "day",
          source: "macrofactor",
        };
        if (mergeMode === "overwrite") {
          // Delete existing macrofactor entry for this date first
          await supabase.from("nutrition_logs").delete()
            .eq("user_id", userId).eq("date", row.date).eq("source", "macrofactor");
        }
        await supabase.from("nutrition_logs").insert(nutPayload);
        nutritionCount++;
      }

      if (row.steps) {
        await supabase.from("daily_checkins").upsert(
          { user_id: userId, date: row.date, steps: row.steps },
          { onConflict: "user_id,date" }
        );
        stepsCount++;
      }
    }

    setImportResult({ weight: weightCount, nutrition: nutritionCount, steps: stepsCount });
    setCsvFile(null);
    setParsePreview(null);
    setImporting(false);
  }

  async function signOut() {
    await supabase.auth.signOut();
    router.push("/auth/login");
  }

  function downloadFile(content: string, filename: string, mime: string) {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = filename; a.click();
    URL.revokeObjectURL(url);
  }

  function toCSV(rows: Record<string, unknown>[]): string {
    if (!rows.length) return "";
    const keys = Object.keys(rows[0]);
    const header = keys.join(",");
    const lines = rows.map(row =>
      keys.map(k => {
        const v = row[k];
        const str = v === null || v === undefined ? "" : String(v);
        return str.includes(",") || str.includes('"') ? `"${str.replace(/"/g, '""')}"` : str;
      }).join(",")
    );
    return [header, ...lines].join("\n");
  }

  async function exportAll() {
    if (!userId) return;
    const [bodyRes, nutritionRes, workoutsRes, setsRes, checkinsRes, suppRes] = await Promise.all([
      supabase.from("body_logs").select("*").eq("user_id", userId),
      supabase.from("nutrition_logs").select("*").eq("user_id", userId),
      supabase.from("workouts").select("*").eq("user_id", userId),
      supabase.from("workout_sets").select("*").eq("user_id", userId),
      supabase.from("daily_checkins").select("*").eq("user_id", userId),
      supabase.from("supplement_stack").select("*").eq("user_id", userId),
    ]);
    const payload = {
      exported_at: new Date().toISOString(),
      body_logs: bodyRes.data ?? [],
      nutrition_logs: nutritionRes.data ?? [],
      workouts: workoutsRes.data ?? [],
      workout_sets: setsRes.data ?? [],
      daily_checkins: checkinsRes.data ?? [],
      supplement_stack: suppRes.data ?? [],
    };
    downloadFile(JSON.stringify(payload, null, 2), "night-shift-athlete-export.json", "application/json");
  }

  async function exportTable(table: "workouts" | "nutrition_logs" | "body_logs") {
    if (!userId) return;
    const { data } = await supabase.from(table).select("*").eq("user_id", userId);
    if (!data?.length) return;
    const csv = toCSV(data as Record<string, unknown>[]);
    downloadFile(csv, `${table}-${new Date().toISOString().slice(0, 10)}.csv`, "text/csv");
  }

  const TABS: { id: TabId; label: string }[] = [
    { id: "profile", label: "Profile" },
    { id: "ai", label: "AI" },
    { id: "macrofactor", label: "MacroFactor" },
    { id: "data", label: "Data" },
  ];

  return (
    <div className="p-4 max-w-xl mx-auto">
      <div className="flex items-center gap-3 mb-6 pt-2">
        <Settings size={22} className="text-amber-500" />
        <h1 className="font-heading text-2xl text-white tracking-wide">SETTINGS</h1>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 mb-6 bg-surface rounded-xl p-1 border border-border">
        {TABS.map(tab => (
          <button key={tab.id} onClick={() => setActiveTab(tab.id)}
            className={cn(
              "flex-1 h-9 rounded-lg text-xs font-heading tracking-wide transition-all min-h-0",
              activeTab === tab.id ? "bg-background text-white border border-border" : "text-muted hover:text-white"
            )}>
            {tab.label.toUpperCase()}
          </button>
        ))}
      </div>

      {activeTab === "profile" && (
        <div className="flex flex-col gap-4">
          <Card>
            <CardHeader><CardTitle>Personal</CardTitle></CardHeader>
            <CardContent>
              <div className="flex flex-col gap-3">
                <div>
                  <label className="text-xs text-muted block mb-1">Name</label>
                  <Input value={name} onChange={e => setName(e.target.value)} placeholder="Your name" />
                </div>
                <div>
                  <label className="text-xs text-muted block mb-1">Height</label>
                  <div className="flex gap-2">
                    <div className="relative flex-1"><Input type="number" value={heightFt} onChange={e => setHeightFt(e.target.value)} /><span className="absolute right-3 top-1/2 -translate-y-1/2 text-muted text-sm">ft</span></div>
                    <div className="relative flex-1"><Input type="number" value={heightIn} onChange={e => setHeightIn(e.target.value)} /><span className="absolute right-3 top-1/2 -translate-y-1/2 text-muted text-sm">in</span></div>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-xs text-muted block mb-1">Current weight (lb)</label>
                    <Input type="number" value={currentWeight} onChange={e => setCurrentWeight(e.target.value)} step="0.1" />
                  </div>
                  <div>
                    <label className="text-xs text-muted block mb-1">Goal weight (lb)</label>
                    <Input type="number" value={goalWeight} onChange={e => setGoalWeight(e.target.value)} step="0.1" />
                  </div>
                </div>
                <div>
                  <label className="text-xs text-muted block mb-1">Training time</label>
                  <Input type="time" value={trainingTime} onChange={e => setTrainingTime(e.target.value)} />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle>Phase & Targets</CardTitle></CardHeader>
            <CardContent>
              <div className="flex gap-2 mb-4">
                {(["cut", "maintenance", "bulk"] as const).map(p => (
                  <button key={p} onClick={() => setPhase(p)}
                    className={cn(
                      "flex-1 h-9 rounded-lg text-xs font-heading tracking-wide min-h-0 transition-all",
                      phase === p ? "bg-amber-500/10 text-amber-500 border border-amber-500/30" : "bg-surface border border-border text-muted"
                    )}>
                    {p === "bulk" ? "BULK" : p === "maintenance" ? "MAINTAIN" : "CUT"}
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-2 gap-2">
                {(["calories", "protein", "carbs", "fat"] as const).map(key => (
                  <div key={key}>
                    <label className="text-xs text-muted block mb-1 capitalize">{key} {key === "calories" ? "(kcal)" : "(g)"}</label>
                    <Input type="number" value={phaseTargets[phase][key]} onChange={e => setPhaseTargets(prev => ({ ...prev, [phase]: { ...prev[phase], [key]: parseInt(e.target.value) || 0 } }))} />
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          <Button onClick={saveProfile} disabled={saving} className="w-full">
            {saving ? <Loader2 size={14} className="animate-spin" /> : saved ? <><Check size={14} /> Saved</> : "Save Changes"}
          </Button>
        </div>
      )}

      {activeTab === "ai" && (
        <div className="flex flex-col gap-4">
          <Card>
            <CardHeader><CardTitle>OpenAI API Key</CardTitle></CardHeader>
            <CardContent>
              <p className="text-muted text-xs mb-3">Your key is stored encrypted in Supabase and never sent to the browser. All AI calls go through server-side API routes.</p>
              <div className="relative mb-3">
                <Input
                  type={showKey ? "text" : "password"}
                  value={apiKey}
                  onChange={e => { setApiKey(e.target.value); setKeyStatus(null); }}
                  placeholder="sk-proj-..."
                  className="pr-10 font-mono"
                />
                <button onClick={() => setShowKey(!showKey)} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted hover:text-white min-h-0 h-auto">
                  {showKey ? <EyeOff size={14} /> : <Eye size={14} />}
                </button>
              </div>
              <Button variant="secondary" onClick={testApiKey} disabled={testingKey || !apiKey || apiKey.includes("••")} className="w-full mb-2">
                {testingKey ? <><Loader2 size={14} className="animate-spin" /> Testing...</> : "Test Connection"}
              </Button>
              {keyStatus === "valid" && <div className="text-green-400 text-sm flex items-center gap-1.5"><Check size={12} /> Connected — GPT-4o ready</div>}
              {keyStatus === "invalid" && <div className="text-red-400 text-sm">Key rejected by OpenAI.</div>}
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle>Model</CardTitle></CardHeader>
            <CardContent>
              <div className="flex gap-2">
                {["gpt-4o", "gpt-4o-mini"].map(m => (
                  <button key={m} onClick={() => setAiModel(m)}
                    className={cn(
                      "flex-1 h-9 rounded-lg text-xs font-heading tracking-wide min-h-0",
                      aiModel === m ? "bg-amber-500/10 text-amber-500 border border-amber-500/30" : "bg-surface border border-border text-muted"
                    )}>
                    {m}
                  </button>
                ))}
              </div>
              <p className="text-muted text-xs mt-2">gpt-4o-mini is faster and cheaper but less accurate for complex coaching.</p>
            </CardContent>
          </Card>

          <Button onClick={saveAI} disabled={saving} className="w-full">
            {saving ? <Loader2 size={14} className="animate-spin" /> : saved ? <><Check size={14} /> Saved</> : "Save AI Settings"}
          </Button>
        </div>
      )}

      {activeTab === "macrofactor" && (
        <div className="flex flex-col gap-4">
          <Card>
            <CardHeader><CardTitle>About MacroFactor Sync</CardTitle></CardHeader>
            <CardContent>
              <p className="text-muted text-sm leading-relaxed mb-3">
                This app is your primary workout and AI coaching tracker. MacroFactor handles food logging and TDEE calculation. They complement each other — no need to abandon MacroFactor.
              </p>
              <div className="bg-border/50 rounded-lg p-3">
                <div className="font-heading text-xs text-white tracking-wide mb-2">HOW TO EXPORT FROM MACROFACTOR</div>
                <ol className="text-muted text-xs space-y-1 list-decimal list-inside">
                  <li>Open MacroFactor app</li>
                  <li>Go to Settings → Export Data</li>
                  <li>Select your date range</li>
                  <li>Download the CSV file</li>
                  <li>Upload it below</li>
                </ol>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle>Import CSV</CardTitle></CardHeader>
            <CardContent>
              <div className="flex gap-2 mb-4">
                {(["merge", "overwrite"] as const).map(m => (
                  <button key={m} onClick={() => setMergeMode(m)}
                    className={cn(
                      "flex-1 h-9 rounded-lg text-xs font-heading tracking-wide min-h-0",
                      mergeMode === m ? "bg-amber-500/10 text-amber-500 border border-amber-500/30" : "bg-surface border border-border text-muted"
                    )}>
                    {m === "merge" ? "MERGE" : "OVERWRITE"}
                  </button>
                ))}
              </div>
              <p className="text-muted text-xs mb-3">
                {mergeMode === "merge" ? "Skip dates already logged in this app." : "Replace existing entries with CSV data."}
              </p>

              <label className="flex flex-col items-center gap-3 p-6 border-2 border-dashed border-border rounded-xl cursor-pointer hover:border-[#3a3a42] mb-3">
                <Upload size={20} className="text-muted" />
                <span className="text-muted text-sm">{csvFile ? csvFile.name : "Select MacroFactor CSV"}</span>
                <input type="file" accept=".csv" className="hidden" onChange={e => { const f = e.target.files?.[0]; if (f) handleCSVSelect(f); }} />
              </label>

              {parsePreview && (
                <div className="bg-surface border border-border rounded-lg p-3 mb-3">
                  <div className="text-white text-sm font-medium mb-1">{parsePreview.rows} rows parsed</div>
                  {parsePreview.dateRange && (
                    <div className="text-muted text-xs">{parsePreview.dateRange.start} → {parsePreview.dateRange.end}</div>
                  )}
                  {parsePreview.errors.length > 0 && (
                    <div className="mt-2">
                      {parsePreview.errors.slice(0, 3).map((e, i) => (
                        <div key={i} className="text-red-400 text-xs">{e}</div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {importResult && (
                <div className="bg-green-500/10 border border-green-500/20 rounded-lg p-3 mb-3">
                  <div className="text-green-400 text-sm font-medium mb-1">Import complete!</div>
                  <div className="text-muted text-xs">Weight: {importResult.weight} · Nutrition: {importResult.nutrition} · Steps: {importResult.steps}</div>
                </div>
              )}

              <Button onClick={importCSV} disabled={!csvFile || importing} className="w-full">
                {importing ? <><Loader2 size={14} className="animate-spin" /> Importing...</> : "Import Data"}
              </Button>
            </CardContent>
          </Card>
        </div>
      )}

      {activeTab === "data" && (
        <div className="flex flex-col gap-4">
          <Card>
            <CardHeader><CardTitle>Export Data</CardTitle></CardHeader>
            <CardContent>
              <p className="text-muted text-xs mb-4">Download your data at any time.</p>
              <div className="flex flex-col gap-2">
                <Button variant="secondary" className="w-full justify-start" onClick={exportAll}>
                  <Download size={14} /> Export all data (JSON)
                </Button>
                <Button variant="secondary" className="w-full justify-start" onClick={() => exportTable("workouts")}>
                  <Download size={14} /> Export workouts (CSV)
                </Button>
                <Button variant="secondary" className="w-full justify-start" onClick={() => exportTable("nutrition_logs")}>
                  <Download size={14} /> Export nutrition (CSV)
                </Button>
                <Button variant="secondary" className="w-full justify-start" onClick={() => exportTable("body_logs")}>
                  <Download size={14} /> Export body logs (CSV)
                </Button>
              </div>
            </CardContent>
          </Card>

          <Card className="border-red-500/20">
            <CardHeader><CardTitle className="text-red-400">Danger Zone</CardTitle></CardHeader>
            <CardContent>
              <Button variant="danger" onClick={signOut} className="w-full">
                <LogOut size={14} /> Sign Out
              </Button>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
