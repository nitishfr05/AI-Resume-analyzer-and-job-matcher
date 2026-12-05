"use client";

import React, { useId, useRef } from "react";
import type { AnalysisMode } from "@/lib/schemas";
import { SAMPLE_PRESETS, type SamplePreset } from "@/lib/samples";

export interface FormValidationErrors {
  resumeText?: string;
  jobDescription?: string;
}

interface AnalyzerFormProps {
  resumeText: string;
  jobDescription: string;
  targetRole: string;
  focusMode: AnalysisMode;
  preferDemoMode: boolean;
  isLoading: boolean;
  validationErrors: FormValidationErrors;
  onResumeChange: (value: string) => void;
  onJobDescriptionChange: (value: string) => void;
  onTargetRoleChange: (value: string) => void;
  onFocusModeChange: (mode: AnalysisMode) => void;
  onPreferDemoModeChange: (checked: boolean) => void;
  onApplyPreset: (preset: SamplePreset) => void;
  onSubmit: (e: React.FormEvent<HTMLFormElement>) => void;
  onCancel: () => void;
}

const FOCUS_OPTIONS: Array<{
  value: AnalysisMode;
  title: string;
  description: string;
}> = [
  {
    value: "general",
    title: "Balanced Match",
    description: "Skills, relevance, metrics & ATS keywords",
  },
  {
    value: "ats",
    title: "ATS Keywords",
    description: "Strict alignment on required tools & phrasing",
  },
  {
    value: "impact",
    title: "Impact & Metrics",
    description: "Outcome ownership & STAR/XYZ quantification",
  },
];

export function AnalyzerForm({
  resumeText,
  jobDescription,
  targetRole,
  focusMode,
  preferDemoMode,
  isLoading,
  validationErrors,
  onResumeChange,
  onJobDescriptionChange,
  onTargetRoleChange,
  onFocusModeChange,
  onPreferDemoModeChange,
  onApplyPreset,
  onSubmit,
  onCancel,
}: AnalyzerFormProps) {
  const roleInputId = useId();
  const resumeId = useId();
  const resumeHintId = useId();
  const resumeErrId = useId();
  const jdId = useId();
  const jdHintId = useId();
  const jdErrId = useId();
  const demoToggleId = useId();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    onResumeChange(text.slice(0, 25000));
    e.target.value = "";
  };

  return (
    <section
      aria-labelledby="input-workspace-heading"
      className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"
    >
      <div className="flex flex-col gap-4 border-b border-slate-200 pb-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2
            id="input-workspace-heading"
            className="text-lg font-semibold text-slate-900"
          >
            1. Resume &amp; Target Job Input
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Load a sample scenario to explore immediately, or paste your own resume
            and job description.
          </p>
        </div>

        <div className="flex flex-wrap gap-2" role="group" aria-label="Sample scenarios">
          {SAMPLE_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => onApplyPreset(preset)}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-2 text-xs font-semibold text-indigo-900 hover:bg-indigo-100"
            >
              <span>{preset.label}</span>
              <span className="rounded bg-white px-1.5 py-0.5 text-[11px] font-medium text-indigo-800">
                {preset.badge}
              </span>
            </button>
          ))}
        </div>
      </div>

      <form onSubmit={onSubmit} noValidate className="mt-5 space-y-6">
        <div className="grid gap-5 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <label
              htmlFor={roleInputId}
              className="block text-sm font-semibold text-slate-900"
            >
              Target Role Title{" "}
              <span className="font-normal text-slate-600">(optional)</span>
            </label>
            <input
              id={roleInputId}
              type="text"
              value={targetRole}
              onChange={(e) => onTargetRoleChange(e.target.value)}
              maxLength={120}
              placeholder="e.g., Frontend Software Engineer"
              className="mt-1.5 block min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-500"
            />
          </div>

          <fieldset className="lg:col-span-8">
            <legend className="text-sm font-semibold text-slate-900">
              Analysis Focus Mode
            </legend>
            <div className="mt-1.5 grid gap-2.5 sm:grid-cols-3">
              {FOCUS_OPTIONS.map((option) => {
                const selected = focusMode === option.value;
                return (
                  <label
                    key={option.value}
                    className={`flex min-h-[44px] cursor-pointer flex-col rounded-xl border p-3 transition-colors ${
                      selected
                        ? "border-indigo-700 bg-indigo-50 text-indigo-950"
                        : "border-slate-300 bg-white text-slate-800 hover:bg-slate-50"
                    }`}
                  >
                    <span className="flex items-center gap-2 text-sm font-semibold">
                      <input
                        type="radio"
                        name="focusMode"
                        value={option.value}
                        checked={selected}
                        onChange={() => onFocusModeChange(option.value)}
                        className="h-4 w-4 accent-indigo-800"
                      />
                      {option.title}
                    </span>
                    <span className="mt-1 pl-6 text-xs text-slate-700">
                      {option.description}
                    </span>
                  </label>
                );
              })}
            </div>
          </fieldset>
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label
                htmlFor={resumeId}
                className="text-sm font-semibold text-slate-900"
              >
                Candidate Resume Text <span className="text-rose-700">*</span>
              </label>
              <div className="flex items-center gap-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".txt,.md,.markdown"
                  onChange={handleFileUpload}
                  aria-label="Upload resume text or markdown file"
                  className="sr-only"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex min-h-[36px] items-center rounded-md border border-slate-300 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-800 hover:bg-slate-100"
                >
                  Upload .txt / .md
                </button>
                {resumeText.length > 0 && (
                  <button
                    type="button"
                    onClick={() => onResumeChange("")}
                    className="inline-flex min-h-[36px] items-center rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
                  >
                    Clear
                  </button>
                )}
              </div>
            </div>

            <textarea
              id={resumeId}
              rows={11}
              value={resumeText}
              onChange={(e) => onResumeChange(e.target.value)}
              aria-invalid={Boolean(validationErrors.resumeText)}
              aria-describedby={
                validationErrors.resumeText
                  ? `${resumeHintId} ${resumeErrId}`
                  : resumeHintId
              }
              placeholder="Paste your skills, experience bullets, and projects..."
              className={`mt-2 block w-full rounded-xl border bg-white p-3.5 font-mono text-xs leading-relaxed text-slate-900 placeholder:text-slate-500 sm:text-sm ${
                validationErrors.resumeText
                  ? "border-rose-600 bg-rose-50/40"
                  : "border-slate-300"
              }`}
            />
            <div
              id={resumeHintId}
              className="mt-1.5 flex items-center justify-between text-xs text-slate-600"
            >
              <span>Minimum 80 characters. Plain text or Markdown.</span>
              <span className="font-mono">{resumeText.trim().length} / 25,000</span>
            </div>
            {validationErrors.resumeText && (
              <p
                id={resumeErrId}
                role="alert"
                className="mt-1.5 text-xs font-semibold text-rose-800"
              >
                {validationErrors.resumeText}
              </p>
            )}
          </div>

          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label
                htmlFor={jdId}
                className="text-sm font-semibold text-slate-900"
              >
                Target Job Description <span className="text-rose-700">*</span>
              </label>
              {jobDescription.length > 0 && (
                <button
                  type="button"
                  onClick={() => onJobDescriptionChange("")}
                  className="inline-flex min-h-[36px] items-center rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
                >
                  Clear
                </button>
              )}
            </div>

            <textarea
              id={jdId}
              rows={11}
              value={jobDescription}
              onChange={(e) => onJobDescriptionChange(e.target.value)}
              aria-invalid={Boolean(validationErrors.jobDescription)}
              aria-describedby={
                validationErrors.jobDescription
                  ? `${jdHintId} ${jdErrId}`
                  : jdHintId
              }
              placeholder="Paste the role's responsibilities, required qualifications, and nice-to-haves..."
              className={`mt-2 block w-full rounded-xl border bg-white p-3.5 font-mono text-xs leading-relaxed text-slate-900 placeholder:text-slate-500 sm:text-sm ${
                validationErrors.jobDescription
                  ? "border-rose-600 bg-rose-50/40"
                  : "border-slate-300"
              }`}
            />
            <div
              id={jdHintId}
              className="mt-1.5 flex items-center justify-between text-xs text-slate-600"
            >
              <span>Minimum 60 characters. Include required &amp; preferred sections.</span>
              <span className="font-mono">
                {jobDescription.trim().length} / 15,000
              </span>
            </div>
            {validationErrors.jobDescription && (
              <p
                id={jdErrId}
                role="alert"
                className="mt-1.5 text-xs font-semibold text-rose-800"
              >
                {validationErrors.jobDescription}
              </p>
            )}
          </div>
        </div>

        <div className="flex flex-col gap-4 border-t border-slate-200 pt-5 sm:flex-row sm:items-center sm:justify-between">
          <label
            htmlFor={demoToggleId}
            className="flex min-h-[44px] cursor-pointer items-center gap-2.5 text-sm text-slate-700"
          >
            <input
              id={demoToggleId}
              type="checkbox"
              checked={preferDemoMode}
              onChange={(e) => onPreferDemoModeChange(e.target.checked)}
              className="h-4 w-4 rounded accent-indigo-800"
            />
            <span>
              Run in deterministic offline heuristic mode{" "}
              <span className="text-xs text-slate-600">(zero LLM API call)</span>
            </span>
          </label>

          <div className="flex flex-wrap items-center gap-3">
            {isLoading && (
              <button
                type="button"
                onClick={onCancel}
                className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-100"
              >
                Cancel Request
              </button>
            )}
            <button
              type="submit"
              disabled={isLoading}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-indigo-800 px-6 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-900 disabled:cursor-not-allowed disabled:bg-indigo-400"
            >
              {isLoading ? "Analyzing Match & Gaps..." : "Analyze Role Fit"}
            </button>
          </div>
        </div>
      </form>
    </section>
  );
}
