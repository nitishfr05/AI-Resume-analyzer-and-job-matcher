"use client";

import React from "react";

interface HeaderProps {
  aiModeLabel: string;
  isLiveAi: boolean;
  historyCount: number;
  onToggleHistory: () => void;
  showHistory: boolean;
}

export function Header({
  aiModeLabel,
  isLiveAi,
  historyCount,
  onToggleHistory,
  showHistory,
}: HeaderProps) {
  return (
    <header className="border-b border-slate-200 bg-white">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-indigo-800 focus:px-4 focus:py-2.5 focus:text-sm focus:font-semibold focus:text-white focus:shadow-lg"
      >
        Skip to main content
      </a>

      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-6">
        <div className="flex items-center gap-3">
          <div
            aria-hidden="true"
            className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-800 text-white shadow-sm"
          >
            <svg
              className="h-5 w-5"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M9 11l3 3L22 4" />
              <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />
            </svg>
          </div>
          <div>
            <p className="text-lg font-bold tracking-tight text-slate-900">
              RoleFit AI
            </p>
            <p className="text-xs font-medium text-slate-600">
              Structured Resume &amp; Job-Match Gap Analyzer
            </p>
          </div>
        </div>

        <nav aria-label="Workbench utilities" className="flex flex-wrap items-center gap-3">
          <span
            className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold ${
              isLiveAi
                ? "border-emerald-300 bg-emerald-50 text-emerald-900"
                : "border-amber-300 bg-amber-50 text-amber-950"
            }`}
          >
            <span
              aria-hidden="true"
              className={`h-2 w-2 rounded-full ${
                isLiveAi ? "bg-emerald-700" : "bg-amber-700"
              }`}
            />
            {aiModeLabel}
          </span>

          <button
            type="button"
            onClick={onToggleHistory}
            aria-expanded={showHistory}
            aria-controls="saved-history-panel"
            className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-800 hover:bg-slate-100"
          >
            <span>Saved Runs</span>
            <span className="rounded-full bg-slate-200 px-2 py-0.5 text-xs font-semibold text-slate-900">
              {historyCount}
            </span>
          </button>
        </nav>
      </div>
    </header>
  );
}
