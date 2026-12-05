"use client";

import React from "react";
import type { InterviewPrepItem } from "@/lib/schemas";

interface InterviewPrepPanelProps {
  questions: InterviewPrepItem[];
  topNextActions: string[];
}

export function InterviewPrepPanel({
  questions,
  topNextActions,
}: InterviewPrepPanelProps) {
  return (
    <div className="grid gap-6 lg:grid-cols-12">
      <div className="space-y-4 lg:col-span-7">
        <h3 className="text-base font-semibold text-slate-900">
          Likely Interview Probes on Your Gaps
        </h3>
        {questions.map((item, idx) => (
          <article
            key={`${item.gapTargeted}-${idx}`}
            className="rounded-xl border border-slate-200 bg-white p-4"
          >
            <span className="inline-flex rounded-full border border-amber-300 bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-950">
              Probes: {item.gapTargeted}
            </span>
            <p className="mt-2 text-sm font-semibold text-slate-900">
              {idx + 1}. {item.question}
            </p>
            <p className="mt-2 text-xs leading-relaxed text-slate-700">
              <span className="font-semibold text-slate-900">Framing Tip:</span>{" "}
              {item.framingTip}
            </p>
          </article>
        ))}
      </div>

      <div className="lg:col-span-5">
        <div className="rounded-xl border border-indigo-200 bg-indigo-50/70 p-5">
          <h3 className="text-base font-semibold text-indigo-950">
            Highest-ROI Next Actions
          </h3>
          <ol className="mt-3 space-y-3">
            {topNextActions.map((action, idx) => (
              <li
                key={idx}
                className="flex items-start gap-3 rounded-lg border border-indigo-200 bg-white p-3 text-sm text-slate-800"
              >
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-indigo-800 text-xs font-bold text-white">
                  {idx + 1}
                </span>
                <span className="leading-relaxed">{action}</span>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </div>
  );
}
