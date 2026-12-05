"use client";

import React, { useId, useRef, useState } from "react";
import type { GapAnalysisResult } from "@/lib/schemas";
import { BulletRewriteList } from "./BulletRewriteList";
import { InterviewPrepPanel } from "./InterviewPrepPanel";
import { SkillGapMatrix } from "./SkillGapMatrix";

interface ResultsTabsProps {
  result: GapAnalysisResult;
  addressedSkills: string[];
  onToggleAddressed: (skillName: string) => void;
}

type TabKey = "skills" | "rewrites" | "interview";

export function ResultsTabs({
  result,
  addressedSkills,
  onToggleAddressed,
}: ResultsTabsProps) {
  const [activeTab, setActiveTab] = useState<TabKey>("skills");
  const baseId = useId();
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const tabs: Array<{ key: TabKey; label: string; count: number }> = [
    { key: "skills", label: "Skill-Gap Matrix", count: result.skills.length },
    { key: "rewrites", label: "Bullet Rewrites", count: result.bulletRewrites.length },
    {
      key: "interview",
      label: "Interview Prep & Actions",
      count: result.interviewQuestions.length,
    },
  ];

  const handleKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>, idx: number) => {
    let nextIndex: number | null = null;
    if (e.key === "ArrowRight") nextIndex = (idx + 1) % tabs.length;
    else if (e.key === "ArrowLeft") nextIndex = (idx - 1 + tabs.length) % tabs.length;
    else if (e.key === "Home") nextIndex = 0;
    else if (e.key === "End") nextIndex = tabs.length - 1;

    if (nextIndex !== null) {
      e.preventDefault();
      setActiveTab(tabs[nextIndex].key);
      tabRefs.current[nextIndex]?.focus();
    }
  };

  return (
    <section
      aria-label="Detailed gap analysis sections"
      className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"
    >
      <div
        role="tablist"
        aria-label="Analysis report tabs"
        className="flex flex-wrap gap-2 border-b border-slate-200 pb-4"
      >
        {tabs.map((tab, idx) => {
          const selected = activeTab === tab.key;
          const tabId = `${baseId}-tab-${tab.key}`;
          const panelId = `${baseId}-panel-${tab.key}`;

          return (
            <button
              key={tab.key}
              ref={(el) => {
                tabRefs.current[idx] = el;
              }}
              id={tabId}
              type="button"
              role="tab"
              aria-selected={selected}
              aria-controls={panelId}
              tabIndex={selected ? 0 : -1}
              onClick={() => setActiveTab(tab.key)}
              onKeyDown={(e) => handleKeyDown(e, idx)}
              className={`inline-flex min-h-[44px] items-center gap-2 rounded-xl border px-4 py-2 text-sm font-semibold transition-colors ${
                selected
                  ? "border-indigo-800 bg-indigo-800 text-white"
                  : "border-slate-300 bg-slate-50 text-slate-800 hover:bg-slate-100"
              }`}
            >
              <span>{tab.label}</span>
              <span
                className={`rounded-full px-2 py-0.5 text-xs ${
                  selected
                    ? "bg-indigo-950 text-indigo-100"
                    : "bg-slate-200 text-slate-800"
                }`}
              >
                {tab.count}
              </span>
            </button>
          );
        })}
      </div>

      <div className="mt-5">
        <div
          id={`${baseId}-panel-skills`}
          role="tabpanel"
          aria-labelledby={`${baseId}-tab-skills`}
          hidden={activeTab !== "skills"}
        >
          {activeTab === "skills" && (
            <SkillGapMatrix
              skills={result.skills}
              addressedSkills={addressedSkills}
              onToggleAddressed={onToggleAddressed}
            />
          )}
        </div>

        <div
          id={`${baseId}-panel-rewrites`}
          role="tabpanel"
          aria-labelledby={`${baseId}-tab-rewrites`}
          hidden={activeTab !== "rewrites"}
        >
          {activeTab === "rewrites" && (
            <BulletRewriteList rewrites={result.bulletRewrites} />
          )}
        </div>

        <div
          id={`${baseId}-panel-interview`}
          role="tabpanel"
          aria-labelledby={`${baseId}-tab-interview`}
          hidden={activeTab !== "interview"}
        >
          {activeTab === "interview" && (
            <InterviewPrepPanel
              questions={result.interviewQuestions}
              topNextActions={result.topNextActions}
            />
          )}
        </div>
      </div>
    </section>
  );
}
