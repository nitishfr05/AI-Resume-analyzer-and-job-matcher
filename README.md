# RoleFit AI — Structured Resume & Job-Match Gap Analyzer

> **Capstone Portfolio Entry** · Built with Next.js 16 (App Router), TypeScript, Tailwind CSS, Zod, Google Gemini (`@google/genai`), Vitest, and `axe-core`.

- **Live Application:** _Pending Vercel deployment from this repository (see [Deployment & Operations](#deployment--operations))_
- **Repository:** [https://github.com/nitishfr05/AI-Resume-analyzer-and-job-matcher](https://github.com/nitishfr05/AI-Resume-analyzer-and-job-matcher)

---

## Project Brief

Job seekers—especially early-career and transitioning software engineers—frequently receive silent rejections because their resumes fail to surface the exact skills, architectural framing, or measurable outcomes a job description prioritizes, while generic AI chatbots return vague praise instead of actionable, honest diagnostics. **RoleFit AI** solves this for engineering candidates and career coaches by comparing a candidate's resume against a target job description to generate a calibrated 0–100 match score, a filterable evidence-backed skill-gap matrix, non-fabricating STAR/XYZ bullet rewrites (using explicit `[metric]` placeholders instead of invented numbers), and targeted interview probes. I chose this problem because it turns LLM structured-output generation into a verifiable, everyday engineering workflow where schema enforcement, deterministic fallbacks, and WCAG 2.1 AA accessibility directly determine user trust.

---

## Quick Start (< 5 Minutes)

### Prerequisites
- Node.js `>= 20` (tested on `v24.15.0`)
- npm `>= 10`
- *(Optional)* A Google Gemini API key from [Google AI Studio](https://aistudio.google.com/apikey)

### Local Setup & Run

```bash
npm install
cp .env.example .env.local   # Optional: add GEMINI_API_KEY=... (works without a key in fallback mode)
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser. Click any of the three **Sample Scenarios** (`Frontend Engineer`, `AI Product Engineer`, or `Senior UI Engineer`) and select **Analyze Role Fit**.

> **Zero-Key Demo Guarantee:** If `GEMINI_API_KEY` is omitted, RoleFit AI automatically runs its deterministic NLP/keyword-matrix fallback engine so local evaluators and CI pipelines can test the complete workflow immediately.

---

## Architecture Overview

```mermaid
flowchart LR
    UI["RoleFitWorkbench (Client UI)"] -->|"POST /api/analyze (Zod validated)"| API["Next.js Route Handler"]
    UI -->|"GET /api/health"| Health["Health & Mode Probe"]
    API -->|"GEMINI_API_KEY present"| Gemini["Gemini 3.8 Flash (@google/genai + responseSchema)"]
    Gemini -->|"Zod AIModelPayloadSchema"| Result["Structured GapAnalysisResult"]
    Gemini -.->|"Timeout / 429 / Invalid JSON"| Fallback["Deterministic Heuristic Analyzer"]
    API -->|"No key or Demo toggle"| Fallback
    Fallback --> Result
    Result --> UI
    UI -->|"Opt-in localStorage"| History["Saved Runs (Max 5)"]
```

### Key Modules

| Path | Responsibility |
| :--- | :--- |
| [src/app/page.tsx](file:///d:/Flyrank-capstone/src/app/page.tsx) | Static prerendered entry page loading the client workbench for fast LCP. |
| [src/app/api/analyze/route.ts](file:///d:/Flyrank-capstone/src/app/api/analyze/route.ts) | Validates payloads with Zod, calls Gemini, and safely degrades to heuristic fallback on upstream errors. |
| [src/app/api/health/route.ts](file:///d:/Flyrank-capstone/src/app/api/health/route.ts) | Observability endpoint returning service status, active AI mode, and model ID. |
| [src/lib/schemas.ts](file:///d:/Flyrank-capstone/src/lib/schemas.ts) | Single source of truth for request/response Zod schemas and TypeScript types. |
| [src/lib/gemini-analyzer.ts](file:///d:/Flyrank-capstone/src/lib/gemini-analyzer.ts) | `@google/genai` client with strict `responseSchema`, 22s timeout guard, and typed error classification. |
| [src/lib/fallback-analyzer.ts](file:///d:/Flyrank-capstone/src/lib/fallback-analyzer.ts) | Deterministic skill-catalog + synonym + quantified-signal scorer with STAR/XYZ placeholder rewrites. |
| [src/components/AnalyzerForm.tsx](file:///d:/Flyrank-capstone/src/components/AnalyzerForm.tsx) | Accessible inputs, `.txt`/`.md` upload, focus-mode radio group, validation alerts, and `AbortController` cancel. |
| [src/components/ScoreOverview.tsx](file:///d:/Flyrank-capstone/src/components/ScoreOverview.tsx) | Score gauge, 4 ARIA progress bars, projected gap-closure score, and Markdown copy/download. |
| [src/components/ResultsTabs.tsx](file:///d:/Flyrank-capstone/src/components/ResultsTabs.tsx) | WAI-ARIA keyboard-navigable tablist (`ArrowLeft`/`ArrowRight`/`Home`/`End`). |
| [src/components/SkillGapMatrix.tsx](file:///d:/Flyrank-capstone/src/components/SkillGapMatrix.tsx) | Filterable skill matrix with interactive gap-closure checkboxes. |
| [src/components/BulletRewriteList.tsx](file:///d:/Flyrank-capstone/src/components/BulletRewriteList.tsx) | Before/After XYZ bullet comparisons with one-click copy and grounding notice. |
| [src/components/InterviewPrepPanel.tsx](file:///d:/Flyrank-capstone/src/components/InterviewPrepPanel.tsx) | Gap-probing interview questions paired with framing tips and top 3 next actions. |
| [src/components/ErrorBoundary.tsx](file:///d:/Flyrank-capstone/src/components/ErrorBoundary.tsx) | Client render recovery boundary alongside [src/app/error.tsx](file:///d:/Flyrank-capstone/src/app/error.tsx). |

---

## AI Integration Explained

- **Why Google Gemini (`gemini-3.8-flash`):** Resume-to-JD analysis requires low-latency reasoning over ~2,000–5,000 tokens of unstructured text while enforcing strict JSON structure. `gemini-3.8-flash` via the official `@google/genai` SDK supports native `responseMimeType: "application/json"` with `responseSchema`, keeping server latency snappy without brittle regex parsing.
- **Prompt & Grounding Strategy:** Defined in [src/lib/gemini-analyzer.ts](file:///d:/Flyrank-capstone/src/lib/gemini-analyzer.ts). The prompt adapts scoring emphasis based on `focusMode` (`general`, `ats`, or `impact`) and enforces four grounding rules:
  1. Never invent employers, tools, or metrics absent from the candidate's resume.
  2. Insert explicit placeholders (`[X%]`, `[N users]`) when rewriting unquantified bullets.
  3. Extract 6–14 JD skills classified honestly (`matched`, `partial`, `missing-critical`, `missing-nice`) with direct resume evidence quotes.
  4. Generate 3 targeted interview questions probing the candidate's weakest or missing requirements.
- **Validation & Safe Degradation:** Every Gemini response is parsed and validated against `AIModelPayloadSchema` via Zod. If the key is missing, the 22s timeout trips, Gemini returns HTTP 429, or JSON fails schema validation, `/api/analyze` classifies the failure (`CONFIG_MISSING`, `TIMEOUT`, `RATE_LIMITED`, `INVALID_RESPONSE`) and degrades safely to `runDeterministicFallback`, clearly labeling the source in both response headers (`X-Analysis-Source`) and a visible UI status banner.

---

## Testing Evidence

Run the full test suite and coverage report locally:

```bash
npm run test:coverage
npm run lint
npm run build
```

Observed results from `npm run test:coverage` (Vitest v5.1.2, `jsdom`, React Testing Library, `axe-core`):
- **Test Suites:** `5 passed (5)` · **Tests:** `21 passed (21)`
- **Overall Coverage:** `79.95%` Statements · `70.23%` Branches · `76.8%` Functions · **`82.18%` Lines**
- **Component Coverage:** **10/10 components covered** (`76.84%` lines across `src/components/`)
- **API & Core Logic Coverage:** `93.00%` lines across `src/lib/`, `100%` on `/api/health`, `78.94%` on `/api/analyze`

What is tested:
- [src/lib/__tests__/fallback-analyzer.test.ts](file:///d:/Flyrank-capstone/src/lib/__tests__/fallback-analyzer.test.ts): schema validity, strong vs. stretch score calibration, metric placeholder honesty, Markdown export.
- [src/lib/__tests__/gemini-analyzer.test.ts](file:///d:/Flyrank-capstone/src/lib/__tests__/gemini-analyzer.test.ts): missing key classification, valid structured JSON parsing, malformed JSON rejection, 429 rate-limit handling.
- [src/app/api/__tests__/analyze-route.test.ts](file:///d:/Flyrank-capstone/src/app/api/__tests__/analyze-route.test.ts): `/api/health` mode reporting, 400 invalid JSON, 400 Zod validation errors, 200 safe fallback degradation when Gemini throws.
- [src/components/__tests__/RoleFitWorkbench.test.tsx](file:///d:/Flyrank-capstone/src/components/__tests__/RoleFitWorkbench.test.tsx): form validation alerts, full submission workflow, projected score checkbox calculation, WAI-ARIA `ArrowRight` tab switching, network error -> offline heuristic fallback recovery, and `axe-core` WCAG 2.1 AA audits.
- [src/components/__tests__/ResultsComponents.test.tsx](file:///d:/Flyrank-capstone/src/components/__tests__/ResultsComponents.test.tsx): `ScoreOverview`, `SkillGapMatrix`, `BulletRewriteList`, `InterviewPrepPanel`, `HistoryPanel`, `ErrorBoundary`, and `axe-core` assertions.

---

## Performance & Accessibility Audit

### Mobile Lighthouse Audit (against `next start` production build)
- **Performance:** `99 / 100`
- **Accessibility:** `100 / 100`
- **Best Practices:** `100 / 100`
- **SEO:** `100 / 100`

### Automated `axe-core` Audit (`wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa`)
- **0 violations** across initial workbench load, populated results view, bullet rewrites, interview prep, and history panel.

### Concrete Improvements Made From Audits & Checks
1. **Eliminated Duplicate Screen-Reader Copy Announcements:** `ScoreOverview` originally rendered both an `sr-only` `aria-live="polite"` paragraph and a visible confirmation paragraph for clipboard feedback, causing Testing Library duplicate-node errors and double screen-reader announcements. Consolidated into a single visible `<p role="status" aria-live="polite">` element.
2. **Static Prerendering + Health Probe for 99 Lighthouse Performance:** Under Next.js 16 `cacheComponents: true`, reading `process.env.GEMINI_API_KEY` dynamically in `page.tsx` blocked static shell prerendering. Moving live key detection to `/api/health` probed asynchronously on mount kept `/` static while preserving accurate runtime status badges.
3. **Hydration-Safe History Storage:** Replaced `useEffect` `setState` initialization with React 19's `useSyncExternalStore` in `RoleFitWorkbench.tsx` to prevent cascading client renders and satisfy `react-hooks/set-state-in-effect`.

---

## Deployment & Operations

- **Deployment Checklist:** See [docs/DEPLOYMENT_CHECKLIST.md](file:///d:/Flyrank-capstone/docs/DEPLOYMENT_CHECKLIST.md) (FE-11 completed & signed off).
- **Safe Failure Modes:**
  - *Short/Empty Inputs:* Blocked client-side and server-side (`400 VALIDATION_ERROR`) with accessible `role="alert"` field errors.
  - *Gemini API Unavailable / Quota / Timeout:* Automatically degrades server-side to `runDeterministicFallback` (`200 OK` + `X-Analysis-Source: heuristic-fallback` + amber status banner).
  - *Network Disconnect:* Client catches `fetch` failure and offers a one-click **Run Offline Heuristic Fallback** button executing locally in the browser.
  - *Unexpected UI Crash:* Caught by `ErrorBoundary` and `src/app/error.tsx` with non-destructive reset controls.
- **Monitoring & Rollback:**
  - Point uptime monitors (e.g., UptimeRobot / Vercel Health Checks) at `GET /api/health` (`status: "ok"` + active `aiMode`).
  - Inspect `X-Analysis-Source`, `X-Fallback-Reason`, and `X-Latency-Ms` headers in Vercel Function logs to catch Gemini quota spikes or latency regressions.
  - **Rollback Plan:** Redeploy the previous green commit from `main` or promote the prior immutable deployment in the Vercel Dashboard (< 30 seconds).

---

## Known Limitations & Future Improvements

- **Plain-Text / Markdown Upload Only:** PDF and `.docx` binary parsing was intentionally deferred to avoid heavy client-side parser bundles (`pdfjs-dist`); candidates paste text or upload `.txt`/`.md` files. Adding server-side PDF extraction behind an explicit size limit is the natural next step.
- **Heuristic Fallback Dictionary Scope:** The offline deterministic analyzer relies on a curated engineering skill catalog (~24 skill families), so non-software roles benefit more from live Gemini mode.
- **No Persistent Server Database:** Recent runs (up to 5) are stored strictly in browser `localStorage` for privacy and zero-auth simplicity.
- **Future Enhancements:** Side-by-side diff highlighting for rewritten resumes, Playwright E2E CI workflow on pull requests, and custom skill-catalog weights per seniority level.

---

## Reflection

See [docs/REFLECTION.md](file:///d:/Flyrank-capstone/docs/REFLECTION.md) for the full 1-page engineering reflection.
