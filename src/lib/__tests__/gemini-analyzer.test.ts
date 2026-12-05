import { beforeEach, describe, expect, it, vi } from "vitest";
import { SAMPLE_PRESETS } from "../samples";

const mockGenerateContent = vi.fn();

vi.mock("@google/genai", () => {
  class MockGoogleGenAI {
    models = {
      generateContent: mockGenerateContent,
    };
  }
  return {
    GoogleGenAI: MockGoogleGenAI,
    Type: {
      OBJECT: "OBJECT",
      ARRAY: "ARRAY",
      STRING: "STRING",
      INTEGER: "INTEGER",
    },
  };
});

import { GeminiAnalyzerError, runGeminiAnalysis } from "../gemini-analyzer";

const VALID_PAYLOAD = {
  overallScore: 76,
  readinessTier: "Competitive",
  executiveSummary:
    "Strong React and TypeScript fundamentals align well; add explicit WCAG 2.1 AA testing and Core Web Vitals metrics.",
  dimensionScores: {
    technicalSkills: 84,
    experienceRelevance: 75,
    impactAndMetrics: 62,
    atsKeywordCoverage: 78,
  },
  skills: [
    {
      skill: "TypeScript & React",
      category: "Technical",
      status: "matched",
      importance: "required",
      evidence: "Built product filtering and checkout components in React and TypeScript",
      recommendation: "Keep prominent and quantify checkout throughput.",
    },
    {
      skill: "WCAG 2.1 AA Accessibility",
      category: "Domain & Process",
      status: "missing-critical",
      importance: "required",
      evidence: "Not found in resume",
      recommendation: "Document ARIA patterns and axe-core checks in your PulseBoard project.",
    },
    {
      skill: "Playwright E2E",
      category: "Domain & Process",
      status: "missing-nice",
      importance: "preferred",
      evidence: "Not found in resume",
      recommendation: "Add one end-to-end checkout flow test in Playwright.",
    },
  ],
  bulletRewrites: [
    {
      original: "Built product filtering and checkout components in React and TypeScript.",
      improved:
        "Built WCAG-compliant product filtering and checkout components in React and TypeScript, reducing form errors by [X%].",
      targetRequirement: "WCAG 2.1 AA Accessibility",
      rationale: "Connects existing UI work to accessibility and impact placeholders.",
    },
  ],
  interviewQuestions: [
    {
      question: "How do you verify keyboard navigation and screen reader semantics in React components?",
      gapTargeted: "WCAG 2.1 AA Accessibility",
      framingTip: "Explain roving tabindex, semantic landmarks, and automated axe-core assertions.",
    },
  ],
  topNextActions: [
    "Audit PulseBoard with axe DevTools and add the verified pass to your project bullets.",
    "Quantify checkout or filtering latency improvements using real measurements.",
  ],
};

describe("runGeminiAnalysis", () => {
  beforeEach(() => {
    mockGenerateContent.mockReset();
  });

  const sampleInput = {
    resumeText: SAMPLE_PRESETS[0].resumeText,
    jobDescription: SAMPLE_PRESETS[0].jobDescription,
    targetRole: SAMPLE_PRESETS[0].targetRole,
    focusMode: "general" as const,
    preferDemoMode: false,
  };

  it("throws CONFIG_MISSING when no API key is provided", async () => {
    await expect(runGeminiAnalysis(sampleInput, "")).rejects.toMatchObject({
      name: "GeminiAnalyzerError",
      code: "CONFIG_MISSING",
    });
  });

  it("parses and returns validated Gemini structured JSON", async () => {
    mockGenerateContent.mockResolvedValue({
      text: JSON.stringify(VALID_PAYLOAD),
    });

    const result = await runGeminiAnalysis(sampleInput, "test-api-key");
    expect(result.overallScore).toBe(76);
    expect(result.metadata.source).toBe("gemini");
    expect(mockGenerateContent).toHaveBeenCalledTimes(1);
  });

  it("throws INVALID_RESPONSE when Gemini returns malformed JSON", async () => {
    mockGenerateContent.mockResolvedValue({ text: "{not-valid-json" });

    await expect(runGeminiAnalysis(sampleInput, "test-api-key")).rejects.toBeInstanceOf(
      GeminiAnalyzerError
    );
    await expect(runGeminiAnalysis(sampleInput, "test-api-key")).rejects.toMatchObject({
      code: "INVALID_RESPONSE",
    });
  });

  it("throws RATE_LIMITED on 429 quota errors", async () => {
    mockGenerateContent.mockRejectedValue(new Error("429 RESOURCE_EXHAUSTED quota exceeded"));

    await expect(runGeminiAnalysis(sampleInput, "test-api-key")).rejects.toMatchObject({
      code: "RATE_LIMITED",
    });
  });
});
