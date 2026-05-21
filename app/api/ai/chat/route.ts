import { NextRequest } from "next/server";
import OpenAI from "openai";
import { createClient } from "@/lib/supabase/server";
import { buildAIContext } from "@/lib/openai/contextBuilder";
import { AI_COACH_SYSTEM_PROMPT } from "@/lib/openai/systemPrompt";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return new Response("Unauthorized", { status: 401 });

  const { messages, conversation_id } = await req.json();

  // Fetch user profile and API key
  const { data: userData } = await supabase
    .from("users")
    .select("profile")
    .eq("id", user.id)
    .single();

  const apiKey = userData?.profile?.openai_api_key;
  if (!apiKey) return new Response("No API key configured", { status: 400 });

  // Build context
  const [weightsRes, nutritionRes, workoutsRes, checkinsRes, sessionsRes, docsRes] = await Promise.all([
    supabase.from("body_logs").select("date, weight_lb").eq("user_id", user.id).not("weight_lb", "is", null).order("date", { ascending: false }).limit(14),
    supabase.from("nutrition_logs").select("date, calories, protein_g, carbs_g, fat_g").eq("user_id", user.id).order("date", { ascending: false }).limit(70),
    supabase.from("workouts").select("session_type, started_at, total_volume_lb, pr_count, notes").eq("user_id", user.id).order("started_at", { ascending: false }).limit(3),
    supabase.from("daily_checkins").select("date, sleep_hours, sleep_quality, fatigue, mood").eq("user_id", user.id).order("date", { ascending: false }).limit(7),
    supabase.from("program_sessions").select("name, focus, session_type").eq("user_id", user.id),
    supabase.from("documents").select("filename, extracted_text").eq("user_id", user.id).eq("is_active", true),
  ]);

  // Aggregate daily nutrition
  const nutritionByDay = new Map<string, { calories: number; protein_g: number; carbs_g: number; fat_g: number }>();
  (nutritionRes.data ?? []).forEach((n) => {
    const existing = nutritionByDay.get(n.date) ?? { calories: 0, protein_g: 0, carbs_g: 0, fat_g: 0 };
    nutritionByDay.set(n.date, {
      calories: existing.calories + n.calories,
      protein_g: existing.protein_g + n.protein_g,
      carbs_g: existing.carbs_g + n.carbs_g,
      fat_g: existing.fat_g + n.fat_g,
    });
  });

  const context = buildAIContext({
    profile: userData?.profile,
    recentWeights: (weightsRes.data ?? []).map(w => ({ date: w.date, weight_lb: w.weight_lb! })).reverse(),
    recentNutrition: Array.from(nutritionByDay.entries()).slice(-7).map(([date, n]) => ({ date, ...n })),
    recentWorkouts: workoutsRes.data ?? [],
    recentCheckins: checkinsRes.data ?? [],
    programSessions: sessionsRes.data ?? [],
    activeDocuments: docsRes.data ?? [],
  });

  const model = userData?.profile?.openai_model ?? "gpt-4o";

  const client = new OpenAI({ apiKey });
  const stream = await client.chat.completions.create({
    model,
    stream: true,
    messages: [
      { role: "system", content: AI_COACH_SYSTEM_PROMPT + "\n\n" + context },
      ...messages,
    ],
    max_tokens: 1000,
    temperature: 0.7,
  });

  // Save user message and create streaming response
  if (conversation_id && messages.length > 0) {
    const lastMsg = messages[messages.length - 1];
    if (lastMsg.role === "user") {
      await supabase.from("ai_messages").insert({
        conversation_id,
        user_id: user.id,
        role: "user",
        content: lastMsg.content,
      });
    }
  }

  // Stream the response
  const encoder = new TextEncoder();
  let fullResponse = "";

  const readable = new ReadableStream({
    async start(controller) {
      for await (const chunk of stream) {
        const text = chunk.choices[0]?.delta?.content ?? "";
        if (text) {
          fullResponse += text;
          controller.enqueue(encoder.encode(`data: ${JSON.stringify({ text })}\n\n`));
        }
      }

      // Save assistant message
      if (conversation_id && fullResponse) {
        await supabase.from("ai_messages").insert({
          conversation_id,
          user_id: user.id,
          role: "assistant",
          content: fullResponse,
        });
        await supabase.from("ai_conversations").update({ updated_at: new Date().toISOString() }).eq("id", conversation_id);
      }

      controller.enqueue(encoder.encode("data: [DONE]\n\n"));
      controller.close();
    },
  });

  return new Response(readable, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      Connection: "keep-alive",
    },
  });
}
