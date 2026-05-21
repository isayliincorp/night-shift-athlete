import { NextRequest, NextResponse } from "next/server";
import OpenAI from "openai";
import { createClient } from "@/lib/supabase/server";
import { MID_WORKOUT_SYSTEM_PROMPT } from "@/lib/openai/systemPrompt";

export async function POST(req: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { question, exercise_name, current_sets, target_rir, recent_history } = await req.json();

  const { data: userData } = await supabase.from("users").select("profile").eq("id", user.id).single();
  const apiKey = userData?.profile?.openai_api_key;
  if (!apiKey) return NextResponse.json({ answer: "Connect an OpenAI API key in Settings to use mid-workout coaching." });

  const context = `Exercise: ${exercise_name}
Target RIR: ${target_rir}
Current session sets: ${JSON.stringify(current_sets)}
Last 3 sessions: ${JSON.stringify(recent_history)}

Question: ${question}`;

  try {
    const client = new OpenAI({ apiKey });
    const res = await client.chat.completions.create({
      model: userData?.profile?.openai_model ?? "gpt-4o",
      messages: [
        { role: "system", content: MID_WORKOUT_SYSTEM_PROMPT },
        { role: "user", content: context },
      ],
      max_tokens: 150,
      temperature: 0.7,
    });
    const answer = res.choices[0]?.message?.content?.trim() ?? "";
    return NextResponse.json({ answer });
  } catch {
    return NextResponse.json({ answer: "AI unavailable. Check your API key in Settings." });
  }
}
