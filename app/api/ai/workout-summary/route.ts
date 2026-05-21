import { NextRequest, NextResponse } from "next/server";
import OpenAI from "openai";
import { createClient } from "@/lib/supabase/server";

export async function POST(req: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { workout_id } = await req.json();

  const { data: userData } = await supabase.from("users").select("profile").eq("id", user.id).single();
  const apiKey = userData?.profile?.openai_api_key;
  if (!apiKey) return NextResponse.json({ summary: null });

  // Fetch workout data
  const [workoutRes, setsRes, prevWorkoutRes] = await Promise.all([
    supabase.from("workouts").select("*").eq("id", workout_id).single(),
    supabase.from("workout_sets").select("*").eq("workout_id", workout_id).eq("completed", true),
    supabase.from("workouts").select("total_volume_lb, session_type, started_at").eq("user_id", user.id).order("started_at", { ascending: false }).limit(5),
  ]);

  const workout = workoutRes.data;
  const sets = setsRes.data ?? [];
  const prevWorkouts = prevWorkoutRes.data ?? [];

  if (!workout) return NextResponse.json({ summary: null });

  const prevSameSession = prevWorkouts.filter(w => w.session_type === workout.session_type && w.started_at !== workout.started_at);
  const volumeChange = prevSameSession.length > 0
    ? ((workout.total_volume_lb - prevSameSession[0].total_volume_lb) / prevSameSession[0].total_volume_lb * 100).toFixed(1)
    : null;

  const exerciseSummary = sets.reduce((acc, s) => {
    if (!acc[s.exercise_name]) acc[s.exercise_name] = [];
    acc[s.exercise_name].push(`${s.weight_lb}lb×${s.reps}@RIR${s.rir}`);
    return acc;
  }, {} as Record<string, string[]>);

  const setsSummary = Object.entries(exerciseSummary)
    .map(([name, entries]) => `${name}: ${(entries as string[]).join(", ")}`)
    .join("\n");

  const prompt = `Write a 3-4 sentence post-workout summary for a night-shift officer who just completed Session ${workout.session_type}.
Data:
- Total volume: ${workout.total_volume_lb} lb${volumeChange ? ` (${parseFloat(volumeChange) > 0 ? "+" : ""}${volumeChange}% vs last ${workout.session_type})` : ""}
- Duration: ${workout.duration_mins ?? "?"} minutes
- PRs: ${workout.pr_count}
- Sets:
${setsSummary}

Be specific. Reference actual numbers. End with one actionable suggestion for next time. No preamble.`;

  try {
    const client = new OpenAI({ apiKey });
    const res = await client.chat.completions.create({
      model: userData?.profile?.openai_model ?? "gpt-4o",
      messages: [{ role: "user", content: prompt }],
      max_tokens: 200,
      temperature: 0.7,
    });
    const summary = res.choices[0]?.message?.content?.trim() ?? "";

    // Save summary to workout
    await supabase.from("workouts").update({ ai_summary: summary }).eq("id", workout_id);

    return NextResponse.json({ summary });
  } catch {
    return NextResponse.json({ summary: null });
  }
}
