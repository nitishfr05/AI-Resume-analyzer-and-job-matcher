import type { GapAnalysisResult } from "./schemas";

export function formatAnalysisAsMarkdown(
  result: GapAnalysisResult,
  targetRole: string
): string {
  const roleTitle = targetRole.trim() || "Target Role";
  const lines: string[] = [
    `# RoleFit AI — Gap Analysis Report: ${roleTitle}`,
    "",
    `- **Overall Match Score:** ${result.overallScore}/100 (${result.readinessTier})`,
    `- **Focus Mode:** ${result.metadata.focusMode.toUpperCase()}`,
    `- **Analysis Engine:** ${result.metadata.source === "gemini" ? `Google Gemini (${result.metadata.model})` : `Deterministic Heuristic Fallback (${result.metadata.model})`}`,
    `- **Generated At:** ${result.metadata.analyzedAt}`,
    "",
    "## Executive Summary",
    result.executiveSummary,
    "",
    "## Dimension Breakdown",
    `- Technical Skills: ${result.dimensionScores.technicalSkills}/100`,
    `- Experience Relevance: ${result.dimensionScores.experienceRelevance}/100`,
    `- Impact & Metrics: ${result.dimensionScores.impactAndMetrics}/100`,
    `- ATS Keyword Coverage: ${result.dimensionScores.atsKeywordCoverage}/100`,
    "",
    "## Skill-Gap Matrix",
  ];

  for (const item of result.skills) {
    lines.push(
      `- **[${item.status.toUpperCase()}] ${item.skill}** (${item.category}, ${item.importance})`,
      `  - Evidence: ${item.evidence}`,
      `  - Action: ${item.recommendation}`
    );
  }

  lines.push("", "## Tailored Bullet Rewrites");
  result.bulletRewrites.forEach((rewrite, idx) => {
    lines.push(
      `### ${idx + 1}. Targets: ${rewrite.targetRequirement}`,
      `- **Before:** ${rewrite.original}`,
      `- **After:** ${rewrite.improved}`,
      `- **Why:** ${rewrite.rationale}`,
      ""
    );
  });

  lines.push("## Targeted Interview Prep");
  result.interviewQuestions.forEach((q, idx) => {
    lines.push(
      `${idx + 1}. **${q.question}** _(Targets: ${q.gapTargeted})_`,
      `   - Framing tip: ${q.framingTip}`
    );
  });

  lines.push("", "## Top Next Actions");
  result.topNextActions.forEach((action, idx) => {
    lines.push(`${idx + 1}. ${action}`);
  });

  return lines.join("\n");
}
