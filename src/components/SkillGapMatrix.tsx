"use client";

import React, { useState } from "react";
import type { SkillGapItem, SkillStatus } from "@/lib/schemas";

interface SkillGapMatrixProps {
  skills: SkillGapItem[];
  addressedSkills: string[];
  onToggleAddressed: (skillName: string) => void;
}

type FilterOption = "all" | SkillStatus;

const STATUS_META: Record<
  SkillStatus,
  { label: string; symbol: string; badgeClass: string }
> = {
  matched: {
    label: "Matched",
    symbol: "✓",
    badgeClass: "border-emerald-300 bg-emerald-50 text-emerald-900",
  },
  partial: {
    label: "Partial / Transferable",
    symbol: "◐",
    badgeClass: "border-amber-400 bg-amber-50 text-amber-950",
  },
  "missing-critical": {
    label: "Missing (Critical)",
    symbol: "!",
    badgeClass: "border-rose-300 bg-rose-50 text-rose-900",
  },
  "missing-nice": {
    label: "Missing (Nice-to-Have)",
    symbol: "○",
    badgeClass: "border-slate-300 bg-slate-100 text-slate-800",
  },
};

export function SkillGapMatrix({
  skills,
  addressedSkills,
  onToggleAddressed,
}: SkillGapMatrixProps) {
  const [filter, setFilter] = useState<FilterOption>("all");

  const counts = {
    all: skills.length,
    "missing-critical": skills.filter((s) => s.status === "missing-critical").length,
    partial: skills.filter((s) => s.status === "partial").length,
    matched: skills.filter((s) => s.status === "matched").length,
    "missing-nice": skills.filter((s) => s.status === "missing-nice").length,
  };

  const visibleSkills =
    filter === "all" ? skills : skills.filter((s) => s.status === filter);

  const filterButtons: Array<{ id: FilterOption; label: string }> = [
    { id: "all", label: `All (${counts.all})` },
    { id: "missing-critical", label: `Critical Gaps (${counts["missing-critical"]})` },
    { id: "partial", label: `Partial (${counts.partial})` },
    { id: "matched", label: `Matched (${counts.matched})` },
    { id: "missing-nice", label: `Nice-to-Have (${counts["missing-nice"]})` },
  ];

  return (
    <div>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3 className="text-base font-semibold text-slate-900">
            Extracted JD Requirements vs. Resume Evidence
          </h3>
          <p className="text-xs text-slate-600">
            Check off gaps as you update your resume draft to preview your projected readiness score.
          </p>
        </div>

        <div className="flex flex-wrap gap-2" role="group" aria-label="Filter skills by match status">
          {filterButtons.map((btn) => {
            const active = filter === btn.id;
            return (
              <button
                key={btn.id}
                type="button"
                aria-pressed={active}
                onClick={() => setFilter(btn.id)}
                className={`inline-flex min-h-[40px] items-center rounded-lg border px-3 py-1.5 text-xs font-semibold ${
                  active
                    ? "border-indigo-800 bg-indigo-800 text-white"
                    : "border-slate-300 bg-white text-slate-800 hover:bg-slate-100"
                }`}
              >
                {btn.label}
              </button>
            );
          })}
        </div>
      </div>

      {visibleSkills.length === 0 ? (
        <p className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-700">
          No requirements match this filter.
        </p>
      ) : (
        <ul className="mt-4 grid gap-3.5 md:grid-cols-2">
          {visibleSkills.map((item) => {
            const meta = STATUS_META[item.status];
            const isGap = item.status !== "matched";
            const isAddressed = addressedSkills.includes(item.skill);
            return (
              <li
                key={item.skill}
                className={`flex flex-col justify-between rounded-xl border p-4 ${
                  isAddressed
                    ? "border-emerald-300 bg-emerald-50/40"
                    : "border-slate-200 bg-white"
                }`}
              >
                <div>
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <span className="text-sm font-bold text-slate-900">
                      {item.skill}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${meta.badgeClass}`}
                    >
                      <span aria-hidden="true">{meta.symbol}</span>
                      {meta.label}
                    </span>
                  </div>

                  <p className="mt-1 text-xs font-medium text-slate-600">
                    {item.category} ·{" "}
                    <span className="capitalize">{item.importance}</span>
                  </p>

                  <dl className="mt-3 space-y-2 text-xs">
                    <div>
                      <dt className="font-semibold text-slate-700">Resume Evidence:</dt>
                      <dd className="mt-0.5 text-slate-800">{item.evidence}</dd>
                    </div>
                    <div>
                      <dt className="font-semibold text-slate-700">Recommended Action:</dt>
                      <dd className="mt-0.5 text-slate-800">{item.recommendation}</dd>
                    </div>
                  </dl>
                </div>

                {isGap && (
                  <label className="mt-4 flex min-h-[36px] cursor-pointer items-center gap-2 border-t border-slate-200 pt-3 text-xs font-semibold text-slate-800">
                    <input
                      type="checkbox"
                      checked={isAddressed}
                      onChange={() => onToggleAddressed(item.skill)}
                      className="h-4 w-4 rounded accent-emerald-700"
                    />
                    <span>Mark as addressed in my resume draft</span>
                  </label>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
