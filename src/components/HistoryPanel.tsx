"use client";

import React from "react";
import type { SavedAnalysisEntry } from "@/lib/schemas";

interface HistoryPanelProps {
  entries: SavedAnalysisEntry[];
  onLoadEntry: (entry: SavedAnalysisEntry) => void;
  onDeleteEntry: (id: string) => void;
  onClearAll: () => void;
}

export function HistoryPanel({
  entries,
  onLoadEntry,
  onDeleteEntry,
  onClearAll,
}: HistoryPanelProps) {
  return (
    <section
      id="saved-history-panel"
      aria-labelledby="history-heading"
      className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 id="history-heading" className="text-base font-semibold text-slate-900">
            Recent Saved Analyses
          </h2>
          <p className="text-xs text-slate-600">
            Stored locally in your browser (localStorage). Never shared externally.
          </p>
        </div>

        {entries.length > 0 && (
          <button
            type="button"
            onClick={onClearAll}
            className="inline-flex min-h-[40px] items-center rounded-lg border border-rose-300 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-900 hover:bg-rose-100"
          >
            Clear History
          </button>
        )}
      </div>

      {entries.length === 0 ? (
        <p className="mt-4 text-sm text-slate-600">
          No saved runs yet. Run an analysis to save it automatically for quick comparison.
        </p>
      ) : (
        <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {entries.map((entry) => (
            <li
              key={entry.id}
              className="flex flex-col justify-between rounded-xl border border-slate-200 bg-slate-50 p-3.5"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate text-sm font-semibold text-slate-900">
                    {entry.targetRole || "Target Role"}
                  </span>
                  <span className="rounded-full bg-indigo-100 px-2.5 py-0.5 text-xs font-bold text-indigo-900">
                    {entry.result.overallScore}/100
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-600">
                  {entry.result.readinessTier} ·{" "}
                  {new Date(entry.createdAt).toLocaleDateString()}
                </p>
              </div>

              <div className="mt-3 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onLoadEntry(entry)}
                  className="inline-flex min-h-[36px] flex-1 items-center justify-center rounded-lg bg-indigo-800 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-900"
                >
                  Load
                </button>
                <button
                  type="button"
                  aria-label={`Delete saved run for ${entry.targetRole || "Target Role"}`}
                  onClick={() => onDeleteEntry(entry.id)}
                  className="inline-flex min-h-[36px] items-center justify-center rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                >
                  Remove
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
