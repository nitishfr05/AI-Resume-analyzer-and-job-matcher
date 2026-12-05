import { NextResponse } from "next/server";
import { DEFAULT_GEMINI_MODEL } from "@/lib/gemini-analyzer";

export async function GET() {
  const geminiConfigured = Boolean(
    process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY
  );

  return NextResponse.json(
    {
      status: "ok",
      service: "rolefit-ai",
      aiMode: geminiConfigured ? "live-gemini" : "deterministic-fallback",
      model: geminiConfigured ? DEFAULT_GEMINI_MODEL : "deterministic-nlp-v1",
      timestamp: new Date().toISOString(),
    },
    { status: 200 }
  );
}
