import type { AnalysisMode } from "./schemas";

export interface SamplePreset {
  id: string;
  label: string;
  badge: string;
  targetRole: string;
  focusMode: AnalysisMode;
  resumeText: string;
  jobDescription: string;
}

export const SAMPLE_PRESETS: SamplePreset[] = [
  {
    id: "frontend-intern-mid",
    label: "Frontend Engineer (Mid Fit)",
    badge: "React + A11y",
    targetRole: "Frontend Software Engineer",
    focusMode: "general",
    resumeText: `Jordan Patel — Software Engineer
Skills: React, TypeScript, Next.js, Tailwind CSS, JavaScript (ES2023), HTML5, CSS3, Git, REST APIs, Jest.

Experience:
Frontend Developer Intern | BrightCart Labs (May 2025 – Aug 2025)
- Built product filtering and checkout components in React and TypeScript for the storefront web app.
- Worked with designers to convert Figma mockups into responsive Tailwind CSS pages.
- Fixed UI bugs reported by QA and added unit tests for form validation helpers.
- Integrated REST API endpoints for cart state and order confirmation.

Projects:
PulseBoard — Personal Finance Tracker (Next.js, Tailwind, Chart.js)
- Created a dashboard for tracking monthly expenses and savings goals with local storage persistence.
- Improved page layout for mobile screens and added keyboard shortcuts for quick entry.`,
    jobDescription: `Frontend Software Engineer (Full-Stack Product Team)
We are looking for a Frontend Software Engineer who cares deeply about accessible, resilient, and fast user interfaces.

Required Qualifications:
- Strong proficiency in TypeScript, React, and Next.js (App Router).
- Experience building WCAG 2.1 AA accessible components (ARIA roles, keyboard navigation, screen reader testing with axe or Lighthouse).
- Proven ability to write automated tests using Vitest or Jest and React Testing Library.
- Experience optimizing Core Web Vitals (LCP, CLS, INP) and bundle performance.
- Familiarity with structured LLM / AI API integration, streaming or error fallbacks.

Preferred Qualifications:
- Experience with Playwright or Cypress end-to-end testing.
- CI/CD pipelines (GitHub Actions) and Vercel deployment observability.`,
  },
  {
    id: "ai-product-stretch",
    label: "AI Product Engineer (Stretch Role)",
    badge: "LLM + Systems",
    targetRole: "AI Product Engineer",
    focusMode: "ats",
    resumeText: `Amina Hassan — Full-Stack Developer
Skills: Python, FastAPI, React, TypeScript, PostgreSQL, Docker, Git, OpenAI API, Tailwind CSS.

Experience:
Junior Web Developer | CivicNotes (Jan 2025 – Present)
- Developed internal dashboard pages in React and connected them to a FastAPI backend.
- Maintained PostgreSQL queries and wrote migration scripts for user notes.
- Built a prototype summarize button calling an LLM endpoint to condense meeting transcripts.
- Containerized the development environment using Docker Compose.

Education:
B.S. in Computer Science (2024) — Coursework in Distributed Systems, Databases, HCI.`,
    jobDescription: `AI Product Engineer
Join our applied AI squad shipping reliable, evaluated LLM workflows to production.

Must-Have Skills:
- Production experience with TypeScript, Next.js, and server-side LLM orchestration (Gemini, Claude, or OpenAI).
- Structured JSON schema enforcement (Zod / JSON Schema), prompt evaluation harnesses, and safe fallback strategies.
- Observability, latency/cost tracking, rate-limit handling, and automated regression testing.
- Strong product intuition for UX error states, loading skeletons, and human-in-the-loop controls.

Nice-to-Have:
- Vector search / RAG pipelines, streaming responses, and WCAG accessibility compliance.`,
  },
  {
    id: "fullstack-strong",
    label: "Senior UI Engineer (Strong Match)",
    badge: "85+ Fit",
    targetRole: "Staff / Senior Frontend Engineer",
    focusMode: "impact",
    resumeText: `Elena Rostova — Senior Frontend Engineer
Skills: TypeScript, React 19, Next.js App Router, Tailwind CSS, Vitest, Playwright, axe-core, Lighthouse CI, Node.js, Vercel, Zod, Gemini API.

Experience:
Senior Frontend Engineer | MetricFlow (2023 – Present)
- Architected a WCAG 2.1 AA accessible design system in React and TypeScript adopted across 14 product teams, cutting UI defects by 38%.
- Led Core Web Vitals optimization across checkout flows, reducing LCP from 3.4s to 1.6s and boosting conversion by 6.2%.
- Integrated structured LLM workflow helpers with Zod schema validation, timeout guards, and deterministic fallbacks (99.94% availability).
- Built automated Vitest + Playwright + axe-core CI gates blocking accessibility regressions prior to Vercel production deploys.

Frontend Engineer | CloudLedger (2021 – 2023)
- Migrated legacy SPA views to Next.js server components, trimming client JS bundle size by 42%.
- Mentored 4 junior engineers through weekly code reviews and testing workshops.`,
    jobDescription: `Senior Frontend Engineer — Design Systems & AI Experience
Requirements:
- 4+ years building production React and TypeScript applications with Next.js App Router.
- Deep expertise in WCAG 2.1 AA accessibility, axe-core / WAVE audits, and keyboard-first interactions.
- Demonstrable track record improving Core Web Vitals (LCP, CLS) with measurable business impact.
- Experience integrating AI APIs safely with schema validation, fallback states, and automated testing (Vitest, Playwright).
- Mentorship experience and ownership of CI/CD quality gates.`,
  },
];
