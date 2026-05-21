import type { UserProfile } from "@/lib/supabase/types";

interface ContextData {
  profile?: UserProfile;
  recentWeights?: Array<{ date: string; weight_lb: number }>;
  recentNutrition?: Array<{ date: string; calories: number; protein_g: number; carbs_g: number; fat_g: number }>;
  recentWorkouts?: Array<{
    session_type: string; started_at: string; total_volume_lb: number; pr_count: number; notes?: string | null;
    sets?: Array<{ exercise_name: string; weight_lb: number; reps: number; rir: number }>;
  }>;
  recentCheckins?: Array<{ date: string; sleep_hours?: number | null; sleep_quality?: number | null; fatigue?: number | null; mood?: number | null }>;
  programSessions?: Array<{ name: string; focus: string; session_type: string }>;
  activeDocuments?: Array<{ filename: string; extracted_text?: string | null }>;
}

export function buildAIContext(data: ContextData): string {
  const { profile, recentWeights = [], recentNutrition = [], recentWorkouts = [], recentCheckins = [], programSessions = [], activeDocuments = [] } = data;

  const lines: string[] = ["=== USER CONTEXT ===\n"];

  if (profile) {
    const phase = profile.current_phase ?? "unknown";
    const targets = profile.phases?.[phase === "bulk" ? "bulk" : phase === "maintenance" ? "maintenance" : "cut"];
    lines.push(`Profile: ${profile.name ?? "Officer"}, rotating night-shift schedule`);
    if (profile.height_in) lines.push(`Height: ${Math.floor(profile.height_in / 12)}'${profile.height_in % 12}"`);
    lines.push(`Current Phase: ${phase.toUpperCase()}`);
    if (targets) {
      lines.push(`Phase Targets: ${targets.calories} kcal | ${targets.protein}g protein | ${targets.carbs}g carbs | ${targets.fat}g fat`);
    }
    if (profile.training_time) lines.push(`Training Time: ${profile.training_time}`);
    lines.push("");
  }

  if (recentWeights.length > 0) {
    lines.push("=== BODY WEIGHT (last 14 days) ===");
    const last14 = recentWeights.slice(-14);
    last14.forEach((w) => lines.push(`${w.date}: ${w.weight_lb} lb`));
    if (last14.length >= 7) {
      const avg = last14.slice(-7).reduce((s, w) => s + w.weight_lb, 0) / Math.min(7, last14.length);
      lines.push(`7-day average: ${avg.toFixed(1)} lb`);
    }
    lines.push("");
  }

  if (recentNutrition.length > 0) {
    lines.push("=== NUTRITION (last 7 days avg) ===");
    const last7 = recentNutrition.slice(-7);
    const avg = {
      cal: last7.reduce((s, n) => s + n.calories, 0) / last7.length,
      prot: last7.reduce((s, n) => s + n.protein_g, 0) / last7.length,
      carb: last7.reduce((s, n) => s + n.carbs_g, 0) / last7.length,
      fat: last7.reduce((s, n) => s + n.fat_g, 0) / last7.length,
    };
    lines.push(`Average: ${avg.cal.toFixed(0)} kcal | ${avg.prot.toFixed(0)}g protein | ${avg.carb.toFixed(0)}g carbs | ${avg.fat.toFixed(0)}g fat`);
    lines.push("");
  }

  if (recentWorkouts.length > 0) {
    lines.push("=== RECENT WORKOUTS (last 3) ===");
    recentWorkouts.slice(0, 3).forEach((w) => {
      lines.push(`${w.started_at.substring(0, 10)} — Session ${w.session_type} | Volume: ${w.total_volume_lb} lb | PRs: ${w.pr_count}`);
      if (w.notes) lines.push(`  Notes: ${w.notes}`);
    });
    lines.push("");
  }

  if (recentCheckins.length > 0) {
    lines.push("=== RECOVERY (last 7 days avg) ===");
    const last7 = recentCheckins.slice(-7);
    const avgSleep = last7.filter((c) => c.sleep_quality).reduce((s, c) => s + (c.sleep_quality ?? 3), 0) / last7.filter((c) => c.sleep_quality).length;
    const avgFatigue = last7.filter((c) => c.fatigue).reduce((s, c) => s + (c.fatigue ?? 3), 0) / last7.filter((c) => c.fatigue).length;
    lines.push(`Average sleep quality: ${avgSleep.toFixed(1)}/5 | Average fatigue: ${avgFatigue.toFixed(1)}/5`);
    lines.push("");
  }

  if (programSessions.length > 0) {
    lines.push("=== PROGRAM SESSIONS ===");
    programSessions.forEach((s) => lines.push(`Session ${s.session_type}: ${s.name} — ${s.focus}`));
    lines.push("");
  }

  if (activeDocuments.length > 0) {
    lines.push("=== ACTIVATED PROGRAM DOCUMENTS ===");
    activeDocuments.forEach((doc) => {
      lines.push(`--- ${doc.filename} ---`);
      if (doc.extracted_text) {
        // Truncate to avoid overwhelming the context
        lines.push(doc.extracted_text.substring(0, 3000));
      }
    });
    lines.push("");
  }

  return lines.join("\n");
}
