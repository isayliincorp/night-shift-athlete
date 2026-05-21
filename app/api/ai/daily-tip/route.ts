import { NextRequest, NextResponse } from "next/server";
import OpenAI from "openai";
import { createClient } from "@/lib/supabase/server";

export async function GET(req: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { data: userData } = await supabase.from("users").select("profile").eq("id", user.id).single();
  const apiKey = userData?.profile?.openai_api_key;
  if (!apiKey) return NextResponse.json({ tip: null });

  const profile = userData?.profile;
  const phase = profile?.current_phase ?? "cut";

  const [checkins, weights] = await Promise.all([
    supabase.from("daily_checkins").select("sleep_quality, fatigue").eq("user_id", user.id).order("date", { ascending: false }).limit(3),
    supabase.from("body_logs").select("weight_lb").eq("user_id", user.id).order("date", { ascending: false }).limit(7),
  ]);

  const avgSleep = (checkins.data ?? []).filter(c => c.sleep_quality).map(c => c.sleep_quality).reduce((s, v) => (s ?? 0) + (v ?? 0), 0) ?? 0;
  const avgFatigue = (checkins.data ?? []).filter(c => c.fatigue).map(c => c.fatigue).reduce((s, v) => (s ?? 0) + (v ?? 0), 0) ?? 0;
  const count = checkins.data?.length ?? 1;

  const prompt = `Give a single, direct, evidence-based coaching tip for a rotating night-shift officer who is:
- In a ${phase} phase
- Recent average sleep quality: ${count > 0 ? (avgSleep / count).toFixed(1) : "unknown"}/5
- Recent average fatigue: ${count > 0 ? (avgFatigue / count).toFixed(1) : "unknown"}/5
One sentence. No preamble. No "tip:" prefix. Be specific and actionable.`;

  try {
    const client = new OpenAI({ apiKey });
    const res = await client.chat.completions.create({
      model: profile?.openai_model ?? "gpt-4o",
      messages: [{ role: "user", content: prompt }],
      max_tokens: 100,
      temperature: 0.9,
    });
    const tip = res.choices[0]?.message?.content?.trim() ?? "";
    return NextResponse.json({ tip });
  } catch {
    return NextResponse.json({ tip: null });
  }
}
