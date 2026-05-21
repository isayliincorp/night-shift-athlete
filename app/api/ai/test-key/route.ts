import { NextRequest, NextResponse } from "next/server";
import OpenAI from "openai";

export async function POST(req: NextRequest) {
  const { api_key } = await req.json();
  if (!api_key || !api_key.startsWith("sk-")) {
    return NextResponse.json({ error: "Invalid key format" }, { status: 400 });
  }
  try {
    const client = new OpenAI({ apiKey: api_key });
    await client.models.list();
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Key rejected" }, { status: 401 });
  }
}
