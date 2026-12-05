import { GoogleGenAI, Type, type Schema } from "@google/genai";
import {
  AIModelPayloadSchema,
  type AnalyzeRequest,
  type GapAnalysisResult,
} from "./schemas";

export const DEFAULT_GEMINI_MODEL = process.env.GEMINI_MODEL || "gemini-3.8-flash";
const GEMINI_TIMEOUT_MS = 22_000;

export class GeminiAnalyzerError extends Error {
  public readonly code: "CONFIG_MISSING" | "TIMEOUT" | "RATE_LIMITED" | "INVALID_RESPONSE" | "UPSTREAM_ERROR";

  constructor(
    message: string,
    code: "CONFIG_MISSING" | "TIMEOUT" | "RATE_LIMITED" | "INVALID_RESPONSE" | "UPSTREAM_ERROR"
  ) {
    super(message);
    this.name = "GeminiAnalyzerError";
    this.code = code;
  }
}

const RESPONSE_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    overallScore: {
      type: Type.INTEGER,
      description: "Overall resume-to-JD readiness score from 0 to 100.",
    },
    readinessTier: {
      type: Type.STRING,
      enum: ["Strong Fit", "Competitive", "Needs Tailoring", "Major Gaps"],
    },
    executiveSummary: {
      type: Type.STRING,
      description: "Concise 2-3 sentence objective assessment highlighting strengths and highest-leverage gaps.",
    },
    dimensionScores: {
      type: Type.OBJECT,
      properties: {
        technicalSkills: { type: Type.INTEGER },
        experienceRelevance: { type: Type.INTEGER },
        impactAndMetrics: { type: Type.INTEGER },
        atsKeywordCoverage: { type: Type.INTEGER },
      },
      required: [
        "technicalSkills",
        "experienceRelevance",
        "impactAndMetrics",
        "atsKeywordCoverage",
      ],
    },
    skills: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          skill: { type: Type.STRING },
          category: {
            type: Type.STRING,
            enum: [
              "Technical",
              "Architecture & Tools",
              "Domain & Process",
              "Leadership & Collaboration",
            ],
          },
          status: {
            type: Type.STRING,
            enum: ["matched", "partial", "missing-critical", "missing-nice"],
          },
          importance: {
            type: Type.STRING,
            enum: ["required", "preferred"],
          },
          evidence: {
            type: Type.STRING,
            description: "Exact evidence from resume or 'Not found in resume'.",
          },
          recommendation: { type: Type.STRING },
        },
        required: [
          "skill",
          "category",
          "status",
          "importance",
          "evidence",
          "recommendation",
        ],
      },
    },
    bulletRewrites: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          original: { type: Type.STRING },
          improved: { type: Type.STRING },
          targetRequirement: { type: Type.STRING },
          rationale: { type: Type.STRING },
        },
        required: ["original", "improved", "targetRequirement", "rationale"],
      },
    },
    interviewQuestions: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          question: { type: Type.STRING },
          gapTargeted: { type: Type.STRING },
          framingTip: { type: Type.STRING },
        },
        required: ["question", "gapTargeted", "framingTip"],
      },
    },
    topNextActions: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
  },
  required: [
    "overallScore",
    "readinessTier",
    "executiveSummary",
    "dimensionScores",
    "skills",
    "bulletRewrites",
    "interviewQuestions",
    "topNextActions",
  ],
};

function buildPrompt(input: AnalyzeRequest): string {
  const modeGuidance: Record<AnalyzeRequest["focusMode"], string> = {
    general:
      "Balance technical requirement coverage, real-world experience alignment, quantified outcomes, and ATS keyword visibility.",
    ats:
      "Prioritize exact ATS keyword alignment, missing required technologies/frameworks, and unambiguous skill naming from the job description.",
    impact:
      "Prioritize measurable business/engineering impact (STAR/XYZ framing), system ownership, and converting passive duties into outcome-driven bullets.",
  };

  return `Analyze how well the candidate resume matches the target job description.

Target Role Label: ${input.targetRole || "Not specified (infer from Job Description)"}
Focus Mode: ${input.focusMode} — ${modeGuidance[input.focusMode]}

Strict Grounding Rules:
1. Never invent experience, employers, tools, or numbers the candidate did not state.
2. In bulletRewrites, preserve facts from the resume. If a bullet lacks numbers, use explicit placeholders like [X%] or [N users] and tell the user to fill in real metrics.
3. Extract 6 to 14 concrete skills/requirements from the Job Description and classify each honestly as matched, partial, missing-critical, or missing-nice.
4. Provide 2 to 4 bullet rewrites referencing actual bullets/lines from the resume, 3 targeted interview prep questions focusing on weak/missing areas, and 3 concrete topNextActions.

--- RESUME ---
${input.resumeText}

--- JOB DESCRIPTION ---
${input.jobDescription}`;
}

export async function runGeminiAnalysis(
  input: AnalyzeRequest,
  apiKey: string | undefined = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY
): Promise<GapAnalysisResult> {
  if (!apiKey || !apiKey.trim()) {
    throw new GeminiAnalyzerError(
      "GEMINI_API_KEY is not configured on the server.",
      "CONFIG_MISSING"
    );
  }

  const startedAt = Date.now();
  const ai = new GoogleGenAI({ vertexai: false, apiKey: apiKey.trim() });

  const timeoutPromise = new Promise<never>((_, reject) => {
    const timer = setTimeout(() => {
      clearTimeout(timer);
      reject(new GeminiAnalyzerError("Gemini API request timed out after 22s.", "TIMEOUT"));
    }, GEMINI_TIMEOUT_MS);
  });

  try {
    const response = await Promise.race([
      ai.models.generateContent({
        model: DEFAULT_GEMINI_MODEL,
        contents: buildPrompt(input),
        config: {
          systemInstruction:
            "You are a calibrated principal engineering hiring manager and career coach. Be direct, evidence-based, and honest about gaps. Return strictly valid JSON matching the schema.",
          responseMimeType: "application/json",
          responseSchema: RESPONSE_SCHEMA,
        },
      }),
      timeoutPromise,
    ]);

    const rawText = response.text;
    if (!rawText) {
      throw new GeminiAnalyzerError("Gemini returned an empty response.", "INVALID_RESPONSE");
    }

    let parsedJson: unknown;
    try {
      parsedJson = JSON.parse(rawText);
    } catch {
      throw new GeminiAnalyzerError("Gemini returned malformed JSON.", "INVALID_RESPONSE");
    }

    const validated = AIModelPayloadSchema.safeParse(parsedJson);
    if (!validated.success) {
      throw new GeminiAnalyzerError(
        `Gemini JSON failed schema validation: ${validated.error.issues[0]?.message ?? "unknown issue"}`,
        "INVALID_RESPONSE"
      );
    }

    return {
      ...validated.data,
      metadata: {
        source: "gemini",
        model: DEFAULT_GEMINI_MODEL,
        focusMode: input.focusMode,
        analyzedAt: new Date().toISOString(),
        latencyMs: Math.max(1, Date.now() - startedAt),
      },
    };
  } catch (error) {
    if (error instanceof GeminiAnalyzerError) {
      throw error;
    }

    const message = error instanceof Error ? error.message : String(error);
    if (/429|rate limit|quota|resource_exhausted/i.test(message)) {
      throw new GeminiAnalyzerError("Gemini API rate limit or quota reached.", "RATE_LIMITED");
    }
    throw new GeminiAnalyzerError(`Gemini API request failed: ${message}`, "UPSTREAM_ERROR");
  }
}
