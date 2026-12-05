# Deployment Checklist (FE-11) — RoleFit AI

**Application:** RoleFit AI (Resume & Job-Match Gap Analyzer)  
**Target Platform:** Vercel (Next.js 16 App Router)  
**Last Verified:** 2026-12-05  

## 1. Pre-Deployment Code & Quality Gates

- [x] **TypeScript & Linting:** `npm run lint` passes with 0 errors and 0 warnings.
- [x] **Production Build:** `npm run build` succeeds (`/` static prerendered; `/api/analyze` and `/api/health` dynamic server routes).
- [x] **Unit & Integration Tests:** `npm run test:coverage` passes (`5/5` suites, `21/21` tests, `82.18%` line coverage, `10/10` components covered).
- [x] **Automated Accessibility:** `axe-core` (`wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa`) passes with 0 violations on initial and results states.
- [x] **Lighthouse Audit (Mobile):** Performance `99`, Accessibility `100`, Best Practices `100`, SEO `100` against `next start`.

## 2. Environment & Secrets Hygiene

- [x] **Server-Only API Keys:** `GEMINI_API_KEY` is read exclusively in server route handlers (`src/app/api/analyze/route.ts`, `src/app/api/health/route.ts`)—never prefixed with `NEXT_PUBLIC_`.
- [x] **Environment Template:** `.env.example` documents `GEMINI_API_KEY` and optional `GEMINI_MODEL` (`gemini-3.8-flash`).
- [x] **Gitignore Verified:** `.env*` is ignored (with `!.env.example` exception) so secrets cannot be committed.
- [x] **Zero-Key Safe Mode:** App runs end-to-end via deterministic heuristic fallback even if `GEMINI_API_KEY` is unset in preview deployments.

## 3. Resilience, Failure Modes & Error Handling

- [x] **Input Bounds & Validation:** Zod enforces min/max lengths (`resumeText`: 80–25,000 chars; `jobDescription`: 60–15,000 chars) on both client and `/api/analyze`.
- [x] **Timeout & Cancellation:** Server enforces a 22s timeout on Gemini calls; client exposes a **Cancel Request** button backed by `AbortController`.
- [x] **Graceful Degradation:** Malformed JSON, 429 quotas, or timeouts from Gemini fall back safely to `runDeterministicFallback` and surface `X-Analysis-Source: heuristic-fallback` + UI notice.
- [x] **Client Error Recovery:** `ErrorBoundary` and `src/app/error.tsx` provide non-destructive reset states; network failures offer one-click client-side heuristic analysis.

## 4. Monitoring & Rollback Plan

- [x] **Health Endpoint:** `GET /api/health` returns `{ status: "ok", aiMode, model, timestamp }` for uptime probes.
- [x] **Response Telemetry Headers:** `/api/analyze` emits `X-Analysis-Source`, `X-Fallback-Reason`, and `X-Latency-Ms` for Vercel Runtime Logs.
- [x] **Rollback Procedure:**
  1. Open Vercel Project → **Deployments**.
  2. Select the last known healthy production deployment and click **Promote to Production** (instant atomic rollback), **or** run `git revert <bad-commit> && git push origin main` to trigger a clean rebuild from `main`.

## 5. Sign-Off

- **Prepared & Verified By:** Nitish (`nitishfr05`)  
- **Status:** Ready for GitHub push & Vercel production deployment.
