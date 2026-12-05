import { describe, expect, it } from "vitest";
import { formatAnalysisAsMarkdown } from "../export-markdown";
import { runDeterministicFallback } from "../fallback-analyzer";
import { SAMPLE_PRESETS } from "../samples";
import { GapAnalysisResultSchema } from "../schemas";

describe("runDeterministicFallback", () => {
  it("produces schema-valid analysis with matched and missing skills", () => {
    const preset = SAMPLE_PRESETS[0];
    const result = runDeterministicFallback(
      {
        resumeText: preset.resumeText,
        jobDescription: preset.jobDescription,
        targetRole: preset.targetRole,
        focusMode: "general",
        preferDemoMode: true,
      },
      "Test fallback reason"
    );

    const parsed = GapAnalysisResultSchema.safeParse(result);
    expect(parsed.success).toBe(true);
    expect(result.metadata.source).toBe("heuristic-fallback");
    expect(result.metadata.fallbackReason).toBe("Test fallback reason");
    expect(result.skills.some((s) => s.status === "matched")).toBe(true);
    expect(result.skills.some((s) => s.status === "missing-critical")).toBe(true);
  });

  it("scores a strong-fit resume higher than a stretch-role resume", () => {
    const stretch = runDeterministicFallback({
      resumeText: SAMPLE_PRESETS[1].resumeText,
      jobDescription: SAMPLE_PRESETS[1].jobDescription,
      targetRole: SAMPLE_PRESETS[1].targetRole,
      focusMode: "ats",
      preferDemoMode: true,
    });

    const strong = runDeterministicFallback({
      resumeText: SAMPLE_PRESETS[2].resumeText,
      jobDescription: SAMPLE_PRESETS[2].jobDescription,
      targetRole: SAMPLE_PRESETS[2].targetRole,
      focusMode: "impact",
      preferDemoMode: true,
    });

    expect(strong.overallScore).toBeGreaterThan(stretch.overallScore);
    expect(strong.dimensionScores.impactAndMetrics).toBeGreaterThan(
      stretch.dimensionScores.impactAndMetrics
    );
  });

  it("uses placeholders instead of fabricating metrics in bullet rewrites", () => {
    const result = runDeterministicFallback({
      resumeText: `Experience:
- Built user onboarding forms in React and TypeScript for internal tools.
- Fixed layout issues on mobile devices and collaborated with backend engineers.`,
      jobDescription: `Looking for a React and TypeScript developer with WCAG accessibility and Vitest testing experience.`,
      targetRole: "Frontend Developer",
      focusMode: "impact",
      preferDemoMode: true,
    });

    expect(result.bulletRewrites.length).toBeGreaterThan(0);
    expect(result.bulletRewrites[0].improved).toContain("[key metric by X%]");
  });

  it("formats a complete Markdown export report", () => {
    const result = runDeterministicFallback({
      resumeText: SAMPLE_PRESETS[0].resumeText,
      jobDescription: SAMPLE_PRESETS[0].jobDescription,
      targetRole: "Frontend Engineer",
      focusMode: "general",
      preferDemoMode: true,
    });

    const markdown = formatAnalysisAsMarkdown(result, "Frontend Engineer");
    expect(markdown).toContain("# RoleFit AI — Gap Analysis Report: Frontend Engineer");
    expect(markdown).toContain("## Skill-Gap Matrix");
    expect(markdown).toContain("## Tailored Bullet Rewrites");
    expect(markdown).toContain("## Targeted Interview Prep");
  });
});
