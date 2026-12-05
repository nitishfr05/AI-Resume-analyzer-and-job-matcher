import { z } from "zod";

export const AnalysisModeSchema = z.enum(["general", "ats", "impact"]);
export type AnalysisMode = z.infer<typeof AnalysisModeSchema>;

export const AnalyzeRequestSchema = z.object({
  resumeText: z
    .string()
    .trim()
    .min(80, "Resume text must be at least 80 characters so we can evaluate real experience.")
    .max(25000, "Resume text exceeds the 25,000-character limit."),
  jobDescription: z
    .string()
    .trim()
    .min(60, "Job description must be at least 60 characters so we can extract requirements.")
    .max(15000, "Job description exceeds the 15,000-character limit."),
  targetRole: z
    .string()
    .trim()
    .max(120, "Target role must be 120 characters or fewer.")
    .optional()
    .default(""),
  focusMode: AnalysisModeSchema.default("general"),
  preferDemoMode: z.boolean().optional().default(false),
});

export type AnalyzeRequest = z.infer<typeof AnalyzeRequestSchema>;

export const SkillStatusSchema = z.enum([
  "matched",
  "partial",
  "missing-critical",
  "missing-nice",
]);
export type SkillStatus = z.infer<typeof SkillStatusSchema>;

export const SkillCategorySchema = z.enum([
  "Technical",
  "Architecture & Tools",
  "Domain & Process",
  "Leadership & Collaboration",
]);

export const SkillGapItemSchema = z.object({
  skill: z.string().min(1).max(80),
  category: SkillCategorySchema,
  status: SkillStatusSchema,
  importance: z.enum(["required", "preferred"]),
  evidence: z.string().min(1).max(260),
  recommendation: z.string().min(1).max(320),
});
export type SkillGapItem = z.infer<typeof SkillGapItemSchema>;

export const BulletRewriteSchema = z.object({
  original: z.string().min(1).max(400),
  improved: z.string().min(1).max(500),
  targetRequirement: z.string().min(1).max(160),
  rationale: z.string().min(1).max(300),
});
export type BulletRewrite = z.infer<typeof BulletRewriteSchema>;

export const InterviewPrepItemSchema = z.object({
  question: z.string().min(1).max(280),
  gapTargeted: z.string().min(1).max(120),
  framingTip: z.string().min(1).max(320),
});
export type InterviewPrepItem = z.infer<typeof InterviewPrepItemSchema>;

export const DimensionScoresSchema = z.object({
  technicalSkills: z.number().int().min(0).max(100),
  experienceRelevance: z.number().int().min(0).max(100),
  impactAndMetrics: z.number().int().min(0).max(100),
  atsKeywordCoverage: z.number().int().min(0).max(100),
});
export type DimensionScores = z.infer<typeof DimensionScoresSchema>;

export const ReadinessTierSchema = z.enum([
  "Strong Fit",
  "Competitive",
  "Needs Tailoring",
  "Major Gaps",
]);
export type ReadinessTier = z.infer<typeof ReadinessTierSchema>;

export const AIModelPayloadSchema = z.object({
  overallScore: z.number().int().min(0).max(100),
  readinessTier: ReadinessTierSchema,
  executiveSummary: z.string().min(20).max(600),
  dimensionScores: DimensionScoresSchema,
  skills: z.array(SkillGapItemSchema).min(3).max(18),
  bulletRewrites: z.array(BulletRewriteSchema).min(1).max(6),
  interviewQuestions: z.array(InterviewPrepItemSchema).min(1).max(5),
  topNextActions: z.array(z.string().min(5).max(220)).min(2).max(4),
});
export type AIModelPayload = z.infer<typeof AIModelPayloadSchema>;

export const AnalysisMetadataSchema = z.object({
  source: z.enum(["gemini", "heuristic-fallback"]),
  model: z.string(),
  focusMode: AnalysisModeSchema,
  analyzedAt: z.string(),
  latencyMs: z.number().nonnegative(),
  fallbackReason: z.string().optional(),
});

export const GapAnalysisResultSchema = AIModelPayloadSchema.extend({
  metadata: AnalysisMetadataSchema,
});
export type GapAnalysisResult = z.infer<typeof GapAnalysisResultSchema>;

export interface SavedAnalysisEntry {
  id: string;
  targetRole: string;
  createdAt: string;
  result: GapAnalysisResult;
  resumePreview: string;
  jdPreview: string;
}

export function deriveReadinessTier(score: number): ReadinessTier {
  if (score >= 82) return "Strong Fit";
  if (score >= 65) return "Competitive";
  if (score >= 45) return "Needs Tailoring";
  return "Major Gaps";
}
