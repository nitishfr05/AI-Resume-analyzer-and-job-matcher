"use client";

import React, { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { runDeterministicFallback } from "@/lib/fallback-analyzer";
import { SAMPLE_PRESETS, type SamplePreset } from "@/lib/samples";
import {
  AnalyzeRequestSchema,
  type AnalysisMode,
  type GapAnalysisResult,
  type SavedAnalysisEntry,
} from "@/lib/schemas";
import { AnalyzerForm, type FormValidationErrors } from "./AnalyzerForm";
import { ErrorBoundary } from "./ErrorBoundary";
import { Header } from "./Header";
import { HistoryPanel } from "./HistoryPanel";
import { ResultsTabs } from "./ResultsTabs";
import { ScoreOverview } from "./ScoreOverview";

const HISTORY_STORAGE_KEY = "rolefit_history_v1";
const HISTORY_EVENT = "rolefit-history-updated";
const MAX_HISTORY = 5;
const EMPTY_HISTORY: SavedAnalysisEntry[] = [];

let cachedRawHistory: string | null = null;
let cachedParsedHistory: SavedAnalysisEntry[] = EMPTY_HISTORY;

function subscribeHistory(onStoreChange: () => void) {
  const handleChange = () => onStoreChange();
  window.addEventListener("storage", handleChange);
  window.addEventListener(HISTORY_EVENT, handleChange);
  return () => {
    window.removeEventListener("storage", handleChange);
    window.removeEventListener(HISTORY_EVENT, handleChange);
  };
}

function getHistorySnapshot(): SavedAnalysisEntry[] {
  try {
    const raw = localStorage.getItem(HISTORY_STORAGE_KEY);
    if (raw === cachedRawHistory) {
      return cachedParsedHistory;
    }
    cachedRawHistory = raw;
    if (!raw) {
      cachedParsedHistory = EMPTY_HISTORY;
      return cachedParsedHistory;
    }
    const parsed = JSON.parse(raw) as SavedAnalysisEntry[];
    cachedParsedHistory = Array.isArray(parsed)
      ? parsed.slice(0, MAX_HISTORY)
      : EMPTY_HISTORY;
    return cachedParsedHistory;
  } catch {
    return EMPTY_HISTORY;
  }
}

function getServerHistorySnapshot(): SavedAnalysisEntry[] {
  return EMPTY_HISTORY;
}

interface RoleFitWorkbenchProps {
  initialAiLive: boolean;
}

export function RoleFitWorkbench({ initialAiLive }: RoleFitWorkbenchProps) {
  const defaultPreset = SAMPLE_PRESETS[0];

  const [resumeText, setResumeText] = useState(defaultPreset.resumeText);
  const [jobDescription, setJobDescription] = useState(defaultPreset.jobDescription);
  const [targetRole, setTargetRole] = useState(defaultPreset.targetRole);
  const [focusMode, setFocusMode] = useState<AnalysisMode>(defaultPreset.focusMode);
  const [preferDemoMode, setPreferDemoMode] = useState(false);
  const [serverAiLive, setServerAiLive] = useState(initialAiLive);

  const [validationErrors, setValidationErrors] = useState<FormValidationErrors>({});
  const [apiError, setApiError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [statusMessage, setStatusMessage] = useState("");
  const [result, setResult] = useState<GapAnalysisResult | null>(null);
  const [addressedSkills, setAddressedSkills] = useState<string[]>([]);

  const history = useSyncExternalStore(
    subscribeHistory,
    getHistorySnapshot,
    getServerHistorySnapshot
  );
  const [showHistory, setShowHistory] = useState(false);

  const abortRef = useRef<AbortController | null>(null);
  const resultsRegionRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/health")
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { aiMode?: string } | null) => {
        if (active && data?.aiMode === "live-gemini") {
          setServerAiLive(true);
        }
      })
      .catch(() => {
        // Ignore transient health check errors
      });
    return () => {
      active = false;
    };
  }, []);

  const persistHistory = (next: SavedAnalysisEntry[]) => {
    try {
      const serialized = JSON.stringify(next);
      localStorage.setItem(HISTORY_STORAGE_KEY, serialized);
      cachedRawHistory = serialized;
      cachedParsedHistory = next;
    } catch {
      // Ignore storage quota errors
    }
    window.dispatchEvent(new Event(HISTORY_EVENT));
  };

  const saveResultToHistory = (analysis: GapAnalysisResult, role: string) => {
    const entry: SavedAnalysisEntry = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      targetRole: role.trim() || "Target Role",
      createdAt: new Date().toISOString(),
      result: analysis,
      resumePreview: resumeText.slice(0, 120),
      jdPreview: jobDescription.slice(0, 120),
    };
    const next = [entry, ...history].slice(0, MAX_HISTORY);
    persistHistory(next);
  };

  const validateInputs = (): boolean => {
    const parsed = AnalyzeRequestSchema.safeParse({
      resumeText,
      jobDescription,
      targetRole,
      focusMode,
      preferDemoMode,
    });

    if (parsed.success) {
      setValidationErrors({});
      return true;
    }

    const errors: FormValidationErrors = {};
    for (const issue of parsed.error.issues) {
      const key = issue.path[0];
      if (key === "resumeText" && !errors.resumeText) {
        errors.resumeText = issue.message;
      } else if (key === "jobDescription" && !errors.jobDescription) {
        errors.jobDescription = issue.message;
      }
    }
    setValidationErrors(errors);
    return false;
  };

  const handleAnalyze = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setApiError(null);

    if (!validateInputs()) {
      setStatusMessage("Please resolve the form validation errors before analyzing.");
      return;
    }

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setIsLoading(true);
    setStatusMessage("Analyzing resume against job description...");

    try {
      const response = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          resumeText,
          jobDescription,
          targetRole,
          focusMode,
          preferDemoMode,
        }),
        signal: controller.signal,
      });

      const payload = await response.json();
      if (!response.ok) {
        setApiError(payload?.error || "Analysis request failed.");
        setStatusMessage("Analysis failed. See error details.");
        return;
      }

      const analysis = payload as GapAnalysisResult;
      setResult(analysis);
      setAddressedSkills([]);
      saveResultToHistory(analysis, targetRole);
      setStatusMessage(
        `Analysis complete. Overall match score ${analysis.overallScore} out of 100 (${analysis.readinessTier}).`
      );
      resultsRegionRef.current?.focus();
    } catch (err) {
      if (err instanceof Error && err.name === "AbortError") {
        setStatusMessage("Analysis request cancelled.");
      } else {
        setApiError(
          "Network error reaching the analysis endpoint. You can retry or run the offline heuristic fallback immediately."
        );
        setStatusMessage("Network error during analysis.");
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleRunClientFallback = () => {
    setApiError(null);
    if (!validateInputs()) return;
    const fallback = runDeterministicFallback(
      {
        resumeText,
        jobDescription,
        targetRole,
        focusMode,
        preferDemoMode: true,
      },
      "Ran client-side deterministic heuristic fallback after user request."
    );
    setResult(fallback);
    setAddressedSkills([]);
    saveResultToHistory(fallback, targetRole);
    setStatusMessage(
      `Offline heuristic analysis complete. Score ${fallback.overallScore} out of 100.`
    );
  };

  const handleCancel = () => {
    abortRef.current?.abort();
    setIsLoading(false);
  };

  const handleApplyPreset = (preset: SamplePreset) => {
    setResumeText(preset.resumeText);
    setJobDescription(preset.jobDescription);
    setTargetRole(preset.targetRole);
    setFocusMode(preset.focusMode);
    setValidationErrors({});
    setApiError(null);
    setStatusMessage(`Loaded sample scenario: ${preset.label}.`);
  };

  const handleToggleAddressed = (skillName: string) => {
    setAddressedSkills((prev) =>
      prev.includes(skillName)
        ? prev.filter((item) => item !== skillName)
        : [...prev, skillName]
    );
  };

  const projectedBonusPoints = useMemo(() => {
    if (!result) return 0;
    return addressedSkills.reduce((acc, skillName) => {
      const match = result.skills.find((s) => s.skill === skillName);
      if (!match) return acc;
      if (match.status === "missing-critical") return acc + 4;
      if (match.status === "partial") return acc + 2;
      if (match.status === "missing-nice") return acc + 1;
      return acc;
    }, 0);
  }, [result, addressedSkills]);

  const aiModeLabel =
    serverAiLive && !preferDemoMode
      ? "Gemini 3.8 Flash Ready"
      : "Heuristic Fallback Mode";

  return (
    <div className="flex min-h-screen flex-col">
      <Header
        aiModeLabel={aiModeLabel}
        isLiveAi={serverAiLive && !preferDemoMode}
        historyCount={history.length}
        showHistory={showHistory}
        onToggleHistory={() => setShowHistory((prev) => !prev)}
      />

      <main
        id="main-content"
        className="mx-auto w-full max-w-6xl flex-1 space-y-6 px-4 py-6 sm:px-6 sm:py-8"
      >
        <section className="rounded-2xl border border-indigo-200 bg-gradient-to-br from-indigo-50 via-white to-slate-50 p-5 sm:p-6">
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            Turn vague job rejections into a concrete action plan
          </h1>
          <p className="mt-2 max-w-3xl text-sm leading-relaxed text-slate-700 sm:text-base">
            Compare your resume against any job description to get a calibrated
            match score, evidence-backed skill-gap matrix, honest STAR/XYZ bullet
            rewrites, and targeted interview questions—backed by structured JSON
            validation and safe offline fallback.
          </p>
        </section>

        {showHistory && (
          <HistoryPanel
            entries={history}
            onLoadEntry={(entry) => {
              setResult(entry.result);
              setTargetRole(entry.targetRole);
              setAddressedSkills([]);
              setShowHistory(false);
              setStatusMessage(`Loaded saved analysis for ${entry.targetRole}.`);
            }}
            onDeleteEntry={(id) =>
              persistHistory(history.filter((item) => item.id !== id))
            }
            onClearAll={() => persistHistory([])}
          />
        )}

        <ErrorBoundary>
          <AnalyzerForm
            resumeText={resumeText}
            jobDescription={jobDescription}
            targetRole={targetRole}
            focusMode={focusMode}
            preferDemoMode={preferDemoMode}
            isLoading={isLoading}
            validationErrors={validationErrors}
            onResumeChange={(value) => {
              setResumeText(value);
              if (validationErrors.resumeText) {
                setValidationErrors((prev) => ({ ...prev, resumeText: undefined }));
              }
            }}
            onJobDescriptionChange={(value) => {
              setJobDescription(value);
              if (validationErrors.jobDescription) {
                setValidationErrors((prev) => ({
                  ...prev,
                  jobDescription: undefined,
                }));
              }
            }}
            onTargetRoleChange={setTargetRole}
            onFocusModeChange={setFocusMode}
            onPreferDemoModeChange={setPreferDemoMode}
            onApplyPreset={handleApplyPreset}
            onSubmit={handleAnalyze}
            onCancel={handleCancel}
          />

          <div role="status" aria-live="polite" className="sr-only">
            {statusMessage}
          </div>

          {apiError && (
            <div
              role="alert"
              className="rounded-2xl border border-rose-300 bg-rose-50 p-5 text-rose-950"
            >
              <p className="text-sm font-bold">Analysis could not reach AI service</p>
              <p className="mt-1 text-sm text-rose-900">{apiError}</p>
              <div className="mt-3 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={handleRunClientFallback}
                  className="inline-flex min-h-[44px] items-center rounded-xl bg-rose-800 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-900"
                >
                  Run Offline Heuristic Fallback
                </button>
              </div>
            </div>
          )}

          {isLoading && (
            <section
              aria-busy="true"
              aria-label="Loading gap analysis"
              className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6"
            >
              <div className="h-6 w-56 animate-pulse rounded bg-slate-200" />
              <div className="grid gap-4 sm:grid-cols-4">
                {[0, 1, 2, 3].map((idx) => (
                  <div
                    key={idx}
                    className="h-20 animate-pulse rounded-xl bg-slate-100"
                  />
                ))}
              </div>
              <div className="h-44 animate-pulse rounded-xl bg-slate-100" />
            </section>
          )}

          {!isLoading && result && (
            <div
              ref={resultsRegionRef}
              tabIndex={-1}
              className="space-y-6 outline-none"
            >
              <ScoreOverview
                result={result}
                targetRole={targetRole}
                addressedSkillsCount={addressedSkills.length}
                projectedBonusPoints={projectedBonusPoints}
              />
              <ResultsTabs
                result={result}
                addressedSkills={addressedSkills}
                onToggleAddressed={handleToggleAddressed}
              />
            </div>
          )}
        </ErrorBoundary>
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-5 text-xs text-slate-600 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p>
            RoleFit AI — Built with Next.js, TypeScript, Tailwind CSS, Zod &amp;
            Google Gemini.
          </p>
          <p>
            WCAG 2.1 AA · Structured JSON Schema · Safe Deterministic Fallback
          </p>
        </div>
      </footer>
    </div>
  );
}
