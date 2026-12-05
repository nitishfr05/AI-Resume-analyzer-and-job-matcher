import { NextResponse } from "next/server";
import { runDeterministicFallback } from "@/lib/fallback-analyzer";
import { GeminiAnalyzerError, runGeminiAnalysis } from "@/lib/gemini-analyzer";
import { AnalyzeRequestSchema } from "@/lib/schemas";

export async function POST(request: Request) {
  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json(
      {
        error: "Invalid JSON request body.",
        code: "INVALID_JSON",
      },
      { status: 400 }
    );
  }

  const parsed = AnalyzeRequestSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: parsed.error.issues[0]?.message ?? "Validation failed.",
        code: "VALIDATION_ERROR",
        issues: parsed.error.issues.map((issue) => ({
          field: issue.path.join("."),
          message: issue.message,
        })),
      },
      { status: 400 }
    );
  }

  const input = parsed.data;
  const hasApiKey = Boolean(process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY);

  if (input.preferDemoMode || !hasApiKey) {
    const reason = input.preferDemoMode
      ? "Demo heuristic mode selected by user."
      : "No GEMINI_API_KEY configured on server; using deterministic heuristic analyzer.";
    const fallbackResult = runDeterministicFallback(input, reason);
    return NextResponse.json(fallbackResult, {
      status: 200,
      headers: {
        "X-Analysis-Source": fallbackResult.metadata.source,
        "X-Latency-Ms": String(fallbackResult.metadata.latencyMs),
      },
    });
  }

  try {
    const result = await runGeminiAnalysis(input);
    return NextResponse.json(result, {
      status: 200,
      headers: {
        "X-Analysis-Source": result.metadata.source,
        "X-Latency-Ms": String(result.metadata.latencyMs),
      },
    });
  } catch (error) {
    const reason =
      error instanceof GeminiAnalyzerError
        ? `${error.code}: ${error.message}`
        : "Unexpected Gemini error; degraded safely to deterministic heuristic analyzer.";

    // Safe degradation: return deterministic structured analysis instead of a hard 500 crash
    const fallbackResult = runDeterministicFallback(input, reason);
    return NextResponse.json(fallbackResult, {
      status: 200,
      headers: {
        "X-Analysis-Source": fallbackResult.metadata.source,
        "X-Fallback-Reason": error instanceof GeminiAnalyzerError ? error.code : "UPSTREAM_ERROR",
        "X-Latency-Ms": String(fallbackResult.metadata.latencyMs),
      },
    });
  }
}
