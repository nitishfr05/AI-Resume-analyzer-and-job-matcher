import { beforeEach, describe, expect, it, vi } from "vitest";
import { SAMPLE_PRESETS } from "@/lib/samples";

const mockRunGemini = vi.hoisted(() => vi.fn());

vi.mock("@/lib/gemini-analyzer", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/gemini-analyzer")>();
  return {
    ...actual,
    runGeminiAnalysis: mockRunGemini,
  };
});

import { POST as analyzePost } from "../analyze/route";
import { GET as healthGet } from "../health/route";
import { GeminiAnalyzerError } from "@/lib/gemini-analyzer";

describe("API routes /api/health and /api/analyze", () => {
  beforeEach(() => {
    mockRunGemini.mockReset();
    delete process.env.GEMINI_API_KEY;
    delete process.env.GOOGLE_API_KEY;
  });

  it("GET /api/health reports fallback mode when key is absent and live-gemini when set", async () => {
    const res1 = await healthGet();
    const json1 = await res1.json();
    expect(res1.status).toBe(200);
    expect(json1.status).toBe("ok");
    expect(json1.aiMode).toBe("deterministic-fallback");

    process.env.GEMINI_API_KEY = "dummy-key";
    const res2 = await healthGet();
    const json2 = await res2.json();
    expect(json2.aiMode).toBe("live-gemini");
  });

  it("POST /api/analyze returns 400 on invalid JSON", async () => {
    const req = new Request("http://localhost/api/analyze", {
      method: "POST",
      body: "{bad",
    });
    const res = await analyzePost(req);
    expect(res.status).toBe(400);
    const body = await res.json();
    expect(body.code).toBe("INVALID_JSON");
  });

  it("POST /api/analyze returns 400 on short resume/JD validation error", async () => {
    const req = new Request("http://localhost/api/analyze", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        resumeText: "Too short",
        jobDescription: "Also short",
      }),
    });
    const res = await analyzePost(req);
    expect(res.status).toBe(400);
    const body = await res.json();
    expect(body.code).toBe("VALIDATION_ERROR");
    expect(body.issues.length).toBeGreaterThanOrEqual(2);
  });

  it("POST /api/analyze degrades safely to deterministic fallback when Gemini throws", async () => {
    process.env.GEMINI_API_KEY = "dummy-key";
    mockRunGemini.mockRejectedValue(
      new GeminiAnalyzerError("Rate limited", "RATE_LIMITED")
    );

    const req = new Request("http://localhost/api/analyze", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        resumeText: SAMPLE_PRESETS[0].resumeText,
        jobDescription: SAMPLE_PRESETS[0].jobDescription,
        targetRole: SAMPLE_PRESETS[0].targetRole,
        focusMode: "general",
        preferDemoMode: false,
      }),
    });

    const res = await analyzePost(req);
    expect(res.status).toBe(200);
    expect(res.headers.get("X-Analysis-Source")).toBe("heuristic-fallback");
    expect(res.headers.get("X-Fallback-Reason")).toBe("RATE_LIMITED");
    const body = await res.json();
    expect(body.metadata.source).toBe("heuristic-fallback");
    expect(body.metadata.fallbackReason).toContain("RATE_LIMITED");
  });
});
