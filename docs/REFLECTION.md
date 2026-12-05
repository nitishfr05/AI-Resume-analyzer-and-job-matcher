# Engineering Reflection — RoleFit AI

## What Was Hardest? Why?

The hardest part was designing the AI integration so it stays **honest, schema-safe, and verifiable** when things go wrong. Early drafts of LLM resume tools often feel impressive on the happy path until they either hallucinate metrics ("increased revenue by 42%") that the candidate never achieved, return malformed JSON, or collapse into a generic 500 error when an API key is missing or rate-limited. Building a strict contract between `responseSchema` in `@google/genai`, runtime Zod validation (`AIModelPayloadSchema`), prompt-level non-fabrication rules (`[X%]` placeholders), and a genuine deterministic NLP fallback (`runDeterministicFallback`) required thinking through every boundary—especially ensuring the fallback produces the exact same typed structure without pretending to be an LLM.

## What Would I Do Differently Next Time?

Next time, I would add a **Playwright end-to-end test in GitHub Actions** running against `next start` from day one alongside a lightweight prompt-evaluation fixture set. While Vitest + React Testing Library + `axe-core` caught component, API-contract, and accessibility bugs fast, real browser E2E checks validate computed CSS contrast, mobile viewport overflow, and keyboard focus movement across real layout shifts. I would also design the resume parser around a normalized internal intermediate representation early on so adding optional PDF upload later wouldn't require touching form state assumptions.

## One Thing I Learned That Surprised Me

Two concrete surprises stood out during verification:
1. **Testing accessibility catches subtle UX bugs that visual inspection misses:** In `ScoreOverview`, adding a visually hidden `aria-live="polite"` element alongside a visible confirmation text caused `Testing Library` to find duplicate text nodes—which meant screen-reader users would have heard *"Full Markdown report copied to clipboard"* twice. Fixing it to a single visible `role="status" aria-live="polite"` region simplified the DOM and improved screen-reader ergonomics simultaneously.
2. **Next.js 16 `cacheComponents` and React 19 ESLint rules push better architecture:** Initially reading `process.env.GEMINI_API_KEY` inside the root Server Component conflicted with `cacheComponents: true`, and hydrating `localStorage` inside `useEffect` triggered React 19's `react-hooks/set-state-in-effect` rule. Moving runtime AI-mode detection to `/api/health` and history persistence to `useSyncExternalStore` gave us a static prerendered landing shell (**99 mobile Lighthouse Performance**) and cleaner state synchronization.
