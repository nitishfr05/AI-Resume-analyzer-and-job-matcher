"use client";

import React, { useState } from "react";
import { formatAnalysisAsMarkdown } from "@/lib/export-markdown";
import type { GapAnalysisResult } from "@/lib/schemas";

interface ScoreOverviewProps {
  result: GapAnalysisResult;
  targetRole: string;
  addressedSkillsCount: number;
  projectedBonusPoints: number;
}

const DIMENSION_LABELS: Array<{
  key: keyof GapAnalysisResult["dimensionScores"];
  label: string;
}> = [
  { key: "technicalSkills", label: "Technical Skills" },
  { key: "experienceRelevance", label: "Experience Relevance" },
  { key: "impactAndMetrics", label: "Impact & Metrics" },
  { key: "atsKeywordCoverage", label: "ATS Keyword Coverage" },
];

export function ScoreOverview({
  result,
  targetRole,
  addressedSkillsCount,
  projectedBonusPoints,
}: ScoreOverviewProps) {
  const [copyMessage, setCopyMessage] = useState("");
  const projectedScore = Math.min(99, result.overallScore + projectedBonusPoints);

  const handleCopyMarkdown = async () => {
    try {
      const md = formatAnalysisAsMarkdown(result, targetRole);
      await navigator.clipboard.writeText(md);
      setCopyMessage("Full Markdown report copied to clipboard.");
    } catch {
      setCopyMessage("Unable to access clipboard; use Download Report instead.");
    }
    setTimeout(() => setCopyMessage(""), 3500);
  };

  const handleDownloadMarkdown = () => {
    const md = formatAnalysisAsMarkdown(result, targetRole);
    const blob = new Blob([md], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    const slug = (targetRole.trim() || "rolefit-report")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-");
    link.download = `${slug}-gap-analysis.md`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    setCopyMessage("Markdown report downloaded.");
    setTimeout(() => setCopyMessage(""), 3500);
  };

  const tierStyles: Record<GapAnalysisResult["readinessTier"], string> = {
    "Strong Fit": "border-emerald-300 bg-emerald-50 text-emerald-900",
    Competitive: "border-indigo-300 bg-indigo-50 text-indigo-900",
    "Needs Tailoring": "border-amber-300 bg-amber-50 text-amber-950",
    "Major Gaps": "border-rose-300 bg-rose-50 text-rose-900",
  };

  const isFallback = result.metadata.source === "heuristic-fallback";

  return (
    <section
      aria-labelledby="score-overview-heading"
      className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"
    >
      {isFallback && result.metadata.fallbackReason && (
        <div
          role="status"
          className="mb-5 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-950"
        >
          <p className="font-semibold">
            Running Deterministic Heuristic Fallback Engine
          </p>
          <p className="mt-0.5 text-xs text-amber-900">
            {result.metadata.fallbackReason}
          </p>
        </div>
      )}

      <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
          <div className="flex h-28 w-28 shrink-0 flex-col items-center justify-center rounded-2xl border-2 border-indigo-200 bg-indigo-50 text-indigo-950">
            <span className="text-3xl font-extrabold tracking-tight">
              {result.overallScore}
            </span>
            <span className="text-xs font-semibold text-indigo-800">
              out of 100
            </span>
          </div>

          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2
                id="score-overview-heading"
                className="text-xl font-bold text-slate-900"
              >
                Role-Fit Assessment
              </h2>
              <span
                className={`inline-flex items-center rounded-full border px-3 py-0.5 text-xs font-semibold ${tierStyles[result.readinessTier]}`}
              >
                {result.readinessTier}
              </span>
              <span className="inline-flex items-center rounded-full border border-slate-300 bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-800">
                {result.metadata.source === "gemini"
                  ? `AI: ${result.metadata.model}`
                  : "Fallback: Heuristic NLP"}
              </span>
            </div>

            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-700">
              {result.executiveSummary}
            </p>

            {addressedSkillsCount > 0 && (
              <p className="mt-2 inline-flex items-center gap-1.5 rounded-lg border border-emerald-300 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-900">
                Projected Score with {addressedSkillsCount} checked gap
                {addressedSkillsCount === 1 ? "" : "s"} addressed:{" "}
                <span className="font-bold">{projectedScore}/100</span> (+
                {projectedScore - result.overallScore} pts)
              </p>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleCopyMarkdown}
            className="inline-flex min-h-[44px] items-center rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-100"
          >
            Copy Markdown
          </button>
          <button
            type="button"
            onClick={handleDownloadMarkdown}
            className="inline-flex min-h-[44px] items-center rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800"
          >
            Download Report
          </button>
        </div>
      </div>

      <p role="status" aria-live="polite" className="mt-2 min-h-[1rem] text-xs font-medium text-indigo-800">
        {copyMessage}
      </p>

      <div className="mt-6 grid gap-4 border-t border-slate-200 pt-5 sm:grid-cols-2 lg:grid-cols-4">
        {DIMENSION_LABELS.map(({ key, label }) => {
          const score = result.dimensionScores[key];
          return (
            <div key={key} className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-800">
                <span>{label}</span>
                <span className="font-mono text-sm font-bold text-slate-900">
                  {score}%
                </span>
              </div>
              <div
                role="progressbar"
                aria-label={label}
                aria-valuenow={score}
                aria-valuemin={0}
                aria-valuemax={100}
                className="mt-2.5 h-2.5 w-full overflow-hidden rounded-full bg-slate-200"
              >
                <div
                  className={`h-full rounded-full transition-all ${
                    score >= 75
                      ? "bg-emerald-700"
                      : score >= 55
                        ? "bg-indigo-700"
                        : "bg-amber-600"
                  }`}
                  style={{ width: `${score}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
