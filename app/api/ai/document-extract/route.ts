import { NextRequest, NextResponse } from "next/server";
import OpenAI from "openai";
import { createClient } from "@/lib/supabase/server";
import { DOCUMENT_EXTRACTION_PROMPT } from "@/lib/openai/systemPrompt";

export async function POST(req: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { text, document_id } = await req.json();
  if (!text) return NextResponse.json({ error: "No text provided" }, { status: 400 });

  const { data: userData } = await supabase.from("users").select("profile").eq("id", user.id).single();
  const apiKey = userData?.profile?.openai_api_key;
  if (!apiKey) return NextResponse.json({ error: "No API key" }, { status: 400 });

  try {
    const client = new OpenAI({ apiKey });
    const res = await client.chat.completions.create({
      model: "gpt-4o",
      messages: [
        { role: "system", content: DOCUMENT_EXTRACTION_PROMPT },
        { role: "user", content: text.substring(0, 15000) },
      ],
      max_tokens: 4000,
      temperature: 0.1,
      response_format: { type: "json_object" },
    });

    const raw = res.choices[0]?.message?.content ?? "{}";
    let parsed: Record<string, unknown>;
    try { parsed = JSON.parse(raw); } catch { parsed = {}; }

    // Save to document
    if (document_id) {
      await supabase.from("documents")
        .update({ processed_json: parsed as import("@/lib/supabase/types").Json })
        .eq("id", document_id)
        .eq("user_id", user.id);
    }

    return NextResponse.json({ data: parsed });
  } catch (err: unknown) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "Extraction failed" }, { status: 500 });
  }
}
