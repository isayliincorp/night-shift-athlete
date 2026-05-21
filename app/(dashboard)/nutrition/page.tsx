"use client";

import { useEffect, useState, useCallback } from "react";
import { Utensils, Plus, Search, ChevronLeft, ChevronRight, X, Loader2, Barcode } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { NutritionLog } from "@/lib/supabase/types";
import { todayISO, formatShortDate, debounce } from "@/lib/utils";
import { useAppStore } from "@/store/appStore";
import { cn } from "@/lib/utils";

const MEAL_SLOTS = [
  { slot: 1, label: "Meal 1 — Pre-workout", time: "2:00 PM" },
  { slot: 2, label: "Meal 2 — Post-workout", time: "5:30 PM" },
  { slot: 3, label: "Meal 3 — Early shift", time: "9:00 PM" },
  { slot: 4, label: "Meal 4 — Late shift", time: "2:00 AM" },
  { slot: 5, label: "Meal 5 — Pre-sleep", time: "7:30 AM" },
];

interface FoodItem {
  food_name: string;
  calories: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
  fiber_g: number;
  serving_size: number;
  serving_unit: string;
  source: string;
}

interface OFFProduct {
  product_name?: string;
  nutriments?: {
    "energy-kcal_100g"?: number;
    "proteins_100g"?: number;
    "carbohydrates_100g"?: number;
    "fat_100g"?: number;
    "fiber_100g"?: number;
  };
}

export default function NutritionPage() {
  const supabase = createClient();
  const { getCurrentPhaseTargets } = useAppStore();
  const targets = getCurrentPhaseTargets();

  const [date, setDate] = useState(todayISO());
  const [logs, setLogs] = useState<NutritionLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeSlot, setActiveSlot] = useState<number | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<FoodItem[]>([]);
  const [searching, setSearching] = useState(false);
  const [addingFood, setAddingFood] = useState<FoodItem | null>(null);
  const [servingMultiplier, setServingMultiplier] = useState("1");
  const [saving, setSaving] = useState(false);
  const [quickMacros, setQuickMacros] = useState(false);
  const [qm, setQm] = useState({ name: "", calories: "", protein: "", carbs: "", fat: "" });

  const load = useCallback(async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    const { data } = await supabase
      .from("nutrition_logs")
      .select("*")
      .eq("user_id", user.id)
      .eq("date", date)
      .order("created_at");
    setLogs(data ?? []);
    setLoading(false);
  }, [date]);

  useEffect(() => { load(); }, [load]);

  const searchOFF = useCallback(
    debounce(async (q: string) => {
      if (q.length < 2) { setSearchResults([]); return; }
      setSearching(true);
      try {
        const res = await fetch(
          `https://world.openfoodfacts.org/cgi/search.pl?search_terms=${encodeURIComponent(q)}&search_simple=1&action=process&json=1&page_size=10`
        );
        const data = await res.json();
        const items: FoodItem[] = (data.products ?? [])
          .filter((p: OFFProduct) => p.product_name && p.nutriments?.["energy-kcal_100g"])
          .map((p: OFFProduct) => ({
            food_name: p.product_name,
            calories: Math.round((p.nutriments?.["energy-kcal_100g"] ?? 0) * 1) ,
            protein_g: Math.round((p.nutriments?.["proteins_100g"] ?? 0) * 10) / 10,
            carbs_g: Math.round((p.nutriments?.["carbohydrates_100g"] ?? 0) * 10) / 10,
            fat_g: Math.round((p.nutriments?.["fat_100g"] ?? 0) * 10) / 10,
            fiber_g: Math.round((p.nutriments?.["fiber_100g"] ?? 0) * 10) / 10,
            serving_size: 100,
            serving_unit: "g",
            source: "openfoodfacts",
          }));
        setSearchResults(items);
      } catch { setSearchResults([]); }
      setSearching(false);
    }, 300) as (q: string) => void,
    []
  );

  useEffect(() => { searchOFF(searchQuery); }, [searchQuery]);

  async function addFood(food: FoodItem, multiplier: number) {
    setSaving(true);
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { setSaving(false); return; }

    await supabase.from("nutrition_logs").insert({
      user_id: user.id,
      date,
      meal_slot: activeSlot ?? 1,
      food_name: food.food_name,
      calories: Math.round(food.calories * multiplier),
      protein_g: Math.round(food.protein_g * multiplier * 10) / 10,
      carbs_g: Math.round(food.carbs_g * multiplier * 10) / 10,
      fat_g: Math.round(food.fat_g * multiplier * 10) / 10,
      fiber_g: Math.round(food.fiber_g * multiplier * 10) / 10,
      serving_size: food.serving_size * multiplier,
      serving_unit: food.serving_unit,
      source: food.source,
    });

    setAddingFood(null); setServingMultiplier("1");
    setActiveSlot(null); setSearchQuery(""); setSearchResults([]);
    await load();
    setSaving(false);
  }

  async function addQuickMacros() {
    setSaving(true);
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { setSaving(false); return; }
    await supabase.from("nutrition_logs").insert({
      user_id: user.id, date,
      meal_slot: activeSlot ?? 1,
      food_name: qm.name || "Custom food",
      calories: parseFloat(qm.calories) || 0,
      protein_g: parseFloat(qm.protein) || 0,
      carbs_g: parseFloat(qm.carbs) || 0,
      fat_g: parseFloat(qm.fat) || 0,
      fiber_g: 0,
      serving_size: 1,
      serving_unit: "serving",
      source: "manual",
    });
    setQm({ name: "", calories: "", protein: "", carbs: "", fat: "" });
    setQuickMacros(false); setActiveSlot(null);
    await load();
    setSaving(false);
  }

  async function deleteLog(id: string) {
    await supabase.from("nutrition_logs").delete().eq("id", id);
    setLogs(prev => prev.filter(l => l.id !== id));
  }

  // Totals
  const totals = logs.reduce((acc, l) => ({
    calories: acc.calories + l.calories,
    protein_g: acc.protein_g + l.protein_g,
    carbs_g: acc.carbs_g + l.carbs_g,
    fat_g: acc.fat_g + l.fat_g,
  }), { calories: 0, protein_g: 0, carbs_g: 0, fat_g: 0 });

  function pct(val: number, target?: number) {
    if (!target) return 0;
    return Math.min(100, (val / target) * 100);
  }

  function macroColor(val: number, target?: number) {
    if (!target) return "text-white";
    const p = val / target;
    if (p >= 0.9 && p <= 1.1) return "text-green-400";
    if (p >= 0.75) return "text-amber-500";
    return "text-white";
  }

  const prevDate = () => {
    const d = new Date(date + "T00:00:00");
    d.setDate(d.getDate() - 1);
    setDate(d.toISOString().split("T")[0]);
  };

  const nextDate = () => {
    const d = new Date(date + "T00:00:00");
    d.setDate(d.getDate() + 1);
    const next = d.toISOString().split("T")[0];
    if (next <= todayISO()) setDate(next);
  };

  return (
    <div className="p-4 max-w-xl mx-auto">
      {/* Header */}
      <div className="flex items-center gap-3 mb-4 pt-2">
        <Utensils size={22} className="text-amber-500" />
        <h1 className="font-heading text-2xl text-white tracking-wide">NUTRITION</h1>
      </div>

      {/* Date nav */}
      <div className="flex items-center justify-between mb-4">
        <button onClick={prevDate} className="w-9 h-9 flex items-center justify-center rounded-lg border border-border text-muted hover:text-white min-h-0">
          <ChevronLeft size={16} />
        </button>
        <span className="font-heading text-sm text-white tracking-wide">
          {date === todayISO() ? "TODAY" : formatShortDate(date).toUpperCase()}
        </span>
        <button onClick={nextDate} disabled={date >= todayISO()} className="w-9 h-9 flex items-center justify-center rounded-lg border border-border text-muted hover:text-white disabled:opacity-30 min-h-0">
          <ChevronRight size={16} />
        </button>
      </div>

      {/* Summary ring + macro bars */}
      <Card className="mb-4">
        <CardContent className="py-4">
          <div className="flex items-center gap-4">
            {/* Calorie circle */}
            <div className="relative shrink-0">
              <svg width="80" height="80">
                <circle cx="40" cy="40" r="32" fill="none" stroke="#2a2a30" strokeWidth="7" />
                <circle cx="40" cy="40" r="32" fill="none"
                  stroke="#f59e0b"
                  strokeWidth="7"
                  strokeDasharray={2 * Math.PI * 32}
                  strokeDashoffset={2 * Math.PI * 32 * (1 - pct(totals.calories, targets?.calories) / 100)}
                  strokeLinecap="round"
                  transform="rotate(-90 40 40)"
                  className="transition-all duration-500"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="font-heading text-base text-white leading-none">{Math.round(totals.calories)}</span>
                <span className="text-muted text-[9px]">kcal</span>
              </div>
            </div>

            {/* Macro bars */}
            <div className="flex-1 flex flex-col gap-2">
              {[
                { label: "Protein", val: totals.protein_g, target: targets?.protein, color: "#3b82f6", unit: "g" },
                { label: "Carbs", val: totals.carbs_g, target: targets?.carbs, color: "#f59e0b", unit: "g" },
                { label: "Fat", val: totals.fat_g, target: targets?.fat, color: "#ef4444", unit: "g" },
              ].map(({ label, val, target, color, unit }) => (
                <div key={label}>
                  <div className="flex justify-between items-center mb-0.5">
                    <span className="text-muted text-xs">{label}</span>
                    <span className={cn("text-xs font-medium", macroColor(val, target))}>
                      {Math.round(val)}{unit} {target ? `/ ${target}${unit}` : ""}
                    </span>
                  </div>
                  <div className="h-1.5 bg-border rounded-full overflow-hidden">
                    <div className="h-full rounded-full transition-all duration-500" style={{ width: `${pct(val, target)}%`, backgroundColor: color }} />
                  </div>
                </div>
              ))}
            </div>
          </div>
          {targets && (
            <div className="mt-3 pt-3 border-t border-border text-center">
              <span className="text-muted text-xs">{Math.max(0, (targets.calories ?? 0) - Math.round(totals.calories))} kcal remaining</span>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Meal slots */}
      {MEAL_SLOTS.map(({ slot, label, time }) => {
        const slotLogs = logs.filter(l => l.meal_slot === slot);
        const slotCals = slotLogs.reduce((s, l) => s + l.calories, 0);
        return (
          <Card key={slot} className="mb-3">
            <div className="flex items-center justify-between px-4 py-3 border-b border-border">
              <div>
                <span className="font-heading text-sm text-white tracking-wide">{label}</span>
                <span className="text-muted text-xs ml-2">{time}</span>
              </div>
              <div className="flex items-center gap-2">
                {slotCals > 0 && <span className="text-muted text-xs">{Math.round(slotCals)} kcal</span>}
                <button
                  onClick={() => { setActiveSlot(slot); setQuickMacros(false); }}
                  className="w-7 h-7 flex items-center justify-center rounded border border-border text-muted hover:text-amber-500 hover:border-amber-500/50 min-h-0 transition-colors"
                >
                  <Plus size={14} />
                </button>
              </div>
            </div>
            {slotLogs.length > 0 && (
              <CardContent className="pt-2 pb-2">
                {slotLogs.map(l => (
                  <div key={l.id} className="flex items-center justify-between py-1.5 border-b border-border last:border-0">
                    <div className="flex-1 min-w-0">
                      <span className="text-white text-sm truncate block">{l.food_name}</span>
                      <span className="text-muted text-xs">{l.serving_size}{l.serving_unit} · {Math.round(l.protein_g)}g P · {Math.round(l.carbs_g)}g C · {Math.round(l.fat_g)}g F</span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-white text-sm">{Math.round(l.calories)}</span>
                      <button onClick={() => deleteLog(l.id)} className="text-muted hover:text-red-400 min-h-0 h-auto"><X size={12} /></button>
                    </div>
                  </div>
                ))}
              </CardContent>
            )}
          </Card>
        );
      })}

      {/* Food search modal */}
      {activeSlot !== null && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-end">
          <div className="bg-surface border-t border-border rounded-t-2xl w-full max-h-[80vh] flex flex-col">
            <div className="flex items-center justify-between px-4 py-3 border-b border-border shrink-0">
              <span className="font-heading text-white tracking-wide">ADD FOOD — Meal {activeSlot}</span>
              <button onClick={() => { setActiveSlot(null); setSearchQuery(""); setSearchResults([]); setAddingFood(null); setQuickMacros(false); }} className="text-muted hover:text-white min-h-0 h-auto"><X size={18} /></button>
            </div>

            {/* Quick macros toggle */}
            <div className="flex gap-2 px-4 pt-3 shrink-0">
              <button onClick={() => setQuickMacros(false)} className={cn("flex-1 h-9 rounded-lg text-xs font-heading tracking-wide min-h-0", !quickMacros ? "bg-amber-500/10 text-amber-500 border border-amber-500/30" : "bg-background border border-border text-muted")}>SEARCH</button>
              <button onClick={() => setQuickMacros(true)} className={cn("flex-1 h-9 rounded-lg text-xs font-heading tracking-wide min-h-0", quickMacros ? "bg-amber-500/10 text-amber-500 border border-amber-500/30" : "bg-background border border-border text-muted")}>QUICK MACROS</button>
            </div>

            <div className="overflow-y-auto flex-1 px-4 py-3">
              {quickMacros ? (
                <div className="flex flex-col gap-3">
                  <Input placeholder="Food name (optional)" value={qm.name} onChange={e => setQm({ ...qm, name: e.target.value })} />
                  <div className="grid grid-cols-2 gap-2">
                    {[["calories", "Calories (kcal)"], ["protein", "Protein (g)"], ["carbs", "Carbs (g)"], ["fat", "Fat (g)"]].map(([k, label]) => (
                      <div key={k}>
                        <label className="text-xs text-muted block mb-1">{label}</label>
                        <Input type="number" value={qm[k as keyof typeof qm]} onChange={e => setQm({ ...qm, [k]: e.target.value })} />
                      </div>
                    ))}
                  </div>
                  <Button onClick={addQuickMacros} disabled={saving} className="w-full">
                    {saving ? <Loader2 size={14} className="animate-spin" /> : "Add"}
                  </Button>
                </div>
              ) : addingFood ? (
                <div>
                  <div className="mb-3">
                    <div className="font-medium text-white mb-1">{addingFood.food_name}</div>
                    <div className="text-muted text-xs">Per {addingFood.serving_size}{addingFood.serving_unit}: {addingFood.calories} kcal · {addingFood.protein_g}g P · {addingFood.carbs_g}g C · {addingFood.fat_g}g F</div>
                  </div>
                  <div className="flex items-center gap-3 mb-4">
                    <label className="text-muted text-sm">Servings:</label>
                    <Input type="number" value={servingMultiplier} onChange={e => setServingMultiplier(e.target.value)} className="w-20" step="0.5" min="0.25" />
                    <span className="text-white text-sm">{Math.round(addingFood.calories * parseFloat(servingMultiplier || "1"))} kcal</span>
                  </div>
                  <div className="flex gap-2">
                    <Button variant="secondary" onClick={() => setAddingFood(null)} className="flex-1">Back</Button>
                    <Button onClick={() => addFood(addingFood, parseFloat(servingMultiplier || "1"))} disabled={saving} className="flex-1">
                      {saving ? <Loader2 size={14} className="animate-spin" /> : "Add"}
                    </Button>
                  </div>
                </div>
              ) : (
                <>
                  <div className="relative mb-3">
                    <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
                    <Input
                      className="pl-9"
                      placeholder="Search foods..."
                      value={searchQuery}
                      onChange={e => setSearchQuery(e.target.value)}
                      autoFocus
                    />
                    {searching && <Loader2 size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted animate-spin" />}
                  </div>
                  {searchResults.map((item, i) => (
                    <button key={i} onClick={() => setAddingFood(item)}
                      className="w-full flex items-center justify-between py-3 border-b border-border last:border-0 text-left min-h-0 h-auto hover:bg-border/30 px-2 rounded transition-colors">
                      <div>
                        <div className="text-white text-sm">{item.food_name}</div>
                        <div className="text-muted text-xs">per 100g · {item.protein_g}g P · {item.carbs_g}g C · {item.fat_g}g F</div>
                      </div>
                      <span className="text-amber-500 text-sm font-medium shrink-0 ml-2">{item.calories} kcal</span>
                    </button>
                  ))}
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
