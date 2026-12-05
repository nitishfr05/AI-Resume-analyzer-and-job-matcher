import {
  AIModelPayloadSchema,
  deriveReadinessTier,
  type AnalyzeRequest,
  type BulletRewrite,
  type GapAnalysisResult,
  type InterviewPrepItem,
  type SkillGapItem,
} from "./schemas";

interface SkillSpec {
  name: string;
  patterns: RegExp[];
  category: SkillGapItem["category"];
}

const SKILL_CATALOG: SkillSpec[] = [
  { name: "TypeScript", patterns: [/\btypescript\b/i, /\bts\b/i], category: "Technical" },
  { name: "JavaScript", patterns: [/\bjavascript\b/i, /\bes20\d{2}\b/i], category: "Technical" },
  { name: "React", patterns: [/\breact(?:\s*19|\s*18|\.js)?\b/i], category: "Technical" },
  { name: "Next.js", patterns: [/\bnext\.?js\b/i, /\bapp router\b/i], category: "Architecture & Tools" },
  { name: "Tailwind CSS", patterns: [/\btailwind(?:\s*css)?\b/i], category: "Technical" },
  { name: "HTML5 & CSS3", patterns: [/\bhtml5?\b/i, /\bcss3?\b/i], category: "Technical" },
  { name: "Node.js", patterns: [/\bnode\.?js\b/i], category: "Technical" },
  { name: "Python", patterns: [/\bpython\b/i], category: "Technical" },
  { name: "FastAPI", patterns: [/\bfastapi\b/i], category: "Architecture & Tools" },
  { name: "PostgreSQL / SQL", patterns: [/\bpostgres(?:ql)?\b/i, /\bsql\b/i], category: "Technical" },
  {
    name: "WCAG 2.1 AA Accessibility",
    patterns: [/\bwcag\b/i, /\baccessibility\b/i, /\ba11y\b/i, /\baria\b/i, /\bscreen reader\b/i],
    category: "Domain & Process",
  },
  {
    name: "Automated Testing (Vitest/Jest/RTL)",
    patterns: [/\bvitest\b/i, /\bjest\b/i, /\breact testing library\b/i, /\bunit test/i],
    category: "Domain & Process",
  },
  {
    name: "E2E Testing (Playwright/Cypress)",
    patterns: [/\bplaywright\b/i, /\bcypress\b/i, /\bend-to-end\b/i, /\be2e\b/i],
    category: "Domain & Process",
  },
  {
    name: "axe / Lighthouse Audits",
    patterns: [/\baxe(?:-core)?\b/i, /\blighthouse\b/i, /\bwave\b/i],
    category: "Domain & Process",
  },
  {
    name: "Core Web Vitals & Performance",
    patterns: [/\bcore web vitals\b/i, /\blcp\b/i, /\bcls\b/i, /\binp\b/i, /\bbundle\b/i, /\bperformance\b/i],
    category: "Architecture & Tools",
  },
  {
    name: "LLM / AI Integration",
    patterns: [/\bllm\b/i, /\bgemini\b/i, /\bclaude\b/i, /\bopenai\b/i, /\bai api\b/i, /\bprompt/i],
    category: "Architecture & Tools",
  },
  {
    name: "Structured Output & Schema Validation",
    patterns: [/\bzod\b/i, /\bjson schema\b/i, /\bstructured output/i, /\bschema validation\b/i],
    category: "Architecture & Tools",
  },
  {
    name: "Resilience & Error Fallbacks",
    patterns: [/\bfallback/i, /\bretry\b/i, /\brate[- ]limit/i, /\berror state/i, /\bresilien/i],
    category: "Architecture & Tools",
  },
  {
    name: "REST / GraphQL APIs",
    patterns: [/\brest\b/i, /\bgraphql\b/i, /\bapi\b/i],
    category: "Technical",
  },
  {
    name: "Docker & Containerization",
    patterns: [/\bdocker\b/i, /\bcontainer/i],
    category: "Architecture & Tools",
  },
  {
    name: "CI/CD & Vercel Deployment",
    patterns: [/\bci\/cd\b/i, /\bgithub actions\b/i, /\bvercel\b/i, /\bnetlify\b/i],
    category: "Architecture & Tools",
  },
  {
    name: "Observability & Monitoring",
    patterns: [/\bobservability\b/i, /\bmonitoring\b/i, /\blatency\b/i, /\btelemetry\b/i],
    category: "Domain & Process",
  },
  {
    name: "RAG & Vector Search",
    patterns: [/\brag\b/i, /\bvector\b/i, /\bembedding/i],
    category: "Architecture & Tools",
  },
  {
    name: "Mentorship & Cross-Team Collaboration",
    patterns: [/\bmentor/i, /\bdesigners?\b/i, /\bcode review/i, /\bcross-functional\b/i],
    category: "Leadership & Collaboration",
  },
];

const RELATED_SYNONYMS: Record<string, RegExp[]> = {
  "Automated Testing (Vitest/Jest/RTL)": [/\btest/i, /\bqa\b/i],
  "E2E Testing (Playwright/Cypress)": [/\bintegration test/i, /\bqa\b/i],
  "WCAG 2.1 AA Accessibility": [/\bkeyboard\b/i, /\bresponsive\b/i, /\bsemantic\b/i],
  "Core Web Vitals & Performance": [/\boptimi[sz]/i, /\bfast\b/i, /\bmobile\b/i],
  "Resilience & Error Fallbacks": [/\bbug/i, /\bvalidation\b/i, /\berror\b/i],
  "Structured Output & Schema Validation": [/\bvalidation\b/i, /\bjson\b/i, /\btypescript\b/i],
};

function findEvidenceSnippet(text: string, patterns: RegExp[]): string | null {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  for (const line of lines) {
    if (patterns.some((re) => re.test(line))) {
      return line.length > 180 ? `${line.slice(0, 177)}...` : line;
    }
  }
  return null;
}

function splitPreferredSection(jd: string): { requiredPart: string; preferredPart: string } {
  const match = jd.search(/\b(preferred|nice[- ]to[- ]have|bonus|plus)\b/i);
  if (match === -1) {
    return { requiredPart: jd, preferredPart: "" };
  }
  return {
    requiredPart: jd.slice(0, match),
    preferredPart: jd.slice(match),
  };
}

function extractBullets(resumeText: string): string[] {
  const lines = resumeText
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length >= 25);

  const bulletLines = lines
    .filter((line) => /^[-•*]\s+/.test(line))
    .map((line) => line.replace(/^[-•*]\s+/, "").trim());

  if (bulletLines.length >= 2) {
    return bulletLines.slice(0, 4);
  }

  return lines
    .filter((line) => !/^skills\s*:/i.test(line) && line.includes(" "))
    .slice(0, 3);
}

function countQuantifiedSignals(resumeText: string): number {
  const matches = resumeText.match(/(\b\d+(?:\.\d+)?%|\$\d+|\b\d+\s*(?:ms|s|x|users|teams|engineers|pages|endpoints)\b)/gi);
  return matches ? matches.length : 0;
}

export function runDeterministicFallback(
  input: AnalyzeRequest,
  fallbackReason?: string
): GapAnalysisResult {
  const startedAt = Date.now();
  const { requiredPart, preferredPart } = splitPreferredSection(input.jobDescription);

  const jdSkills = SKILL_CATALOG.filter((spec) =>
    spec.patterns.some((re) => re.test(input.jobDescription))
  );

  // Ensure at least 4 skills even on unusual JDs by extracting significant nouns/terms
  const skills: SkillGapItem[] = [];
  for (const spec of jdSkills) {
    const isRequired =
      spec.patterns.some((re) => re.test(requiredPart)) ||
      !spec.patterns.some((re) => re.test(preferredPart));
    const importance: SkillGapItem["importance"] = isRequired ? "required" : "preferred";

    const directEvidence = findEvidenceSnippet(input.resumeText, spec.patterns);
    if (directEvidence) {
      skills.push({
        skill: spec.name,
        category: spec.category,
        status: "matched",
        importance,
        evidence: directEvidence,
        recommendation: `Keep "${spec.name}" prominent and attach a concrete outcome metric if possible.`,
      });
      continue;
    }

    const partialPatterns = RELATED_SYNONYMS[spec.name] ?? [];
    const partialEvidence = findEvidenceSnippet(input.resumeText, partialPatterns);
    if (partialEvidence) {
      skills.push({
        skill: spec.name,
        category: spec.category,
        status: "partial",
        importance,
        evidence: `Related experience found: "${partialEvidence}"`,
        recommendation: `Make ${spec.name} explicit in your bullet points and skill summary using the JD's exact terminology.`,
      });
      continue;
    }

    skills.push({
      skill: spec.name,
      category: spec.category,
      status: importance === "required" ? "missing-critical" : "missing-nice",
      importance,
      evidence: "Not found in resume",
      recommendation:
        importance === "required"
          ? `Add hands-on project or work evidence demonstrating ${spec.name} before applying.`
          : `Consider adding a concise project bullet or learning artifact covering ${spec.name}.`,
    });
  }

  if (skills.length < 3) {
    const fallbackTerms = [
      {
        skill: "Core Domain Alignment",
        category: "Domain & Process" as const,
        status: "partial" as const,
        importance: "required" as const,
        evidence: "General engineering background detected",
        recommendation: "Mirror the job description's top 3 action verbs and deliverables directly in your summary.",
      },
      {
        skill: "Measurable Delivery Impact",
        category: "Leadership & Collaboration" as const,
        status: countQuantifiedSignals(input.resumeText) > 0 ? ("matched" as const) : ("missing-critical" as const),
        importance: "required" as const,
        evidence:
          countQuantifiedSignals(input.resumeText) > 0
            ? "Quantified metrics present in resume bullets"
            : "No quantified metrics (%, ms, counts) detected",
        recommendation: "Quantify scope, latency, adoption, or defect reduction for your top 3 bullets.",
      },
      {
        skill: "Production Readiness & Testing",
        category: "Architecture & Tools" as const,
        status: /\btest|deploy|ci|git\b/i.test(input.resumeText) ? ("partial" as const) : ("missing-nice" as const),
        importance: "preferred" as const,
        evidence: /\btest|deploy|ci|git\b/i.test(input.resumeText)
          ? "Engineering workflow tooling mentioned"
          : "Not found in resume",
        recommendation: "Highlight automated testing, error handling, and deployment ownership.",
      },
    ];
    for (const item of fallbackTerms) {
      if (skills.length < 4) skills.push(item);
    }
  }

  const totalWeight = skills.reduce((acc, s) => acc + (s.importance === "required" ? 2 : 1), 0);
  const earnedWeight = skills.reduce((acc, s) => {
    const w = s.importance === "required" ? 2 : 1;
    if (s.status === "matched") return acc + w;
    if (s.status === "partial") return acc + w * 0.5;
    return acc;
  }, 0);

  const keywordRatio = totalWeight > 0 ? Math.round((earnedWeight / totalWeight) * 100) : 55;
  const techItems = skills.filter((s) => s.category === "Technical" || s.category === "Architecture & Tools");
  const techScore =
    techItems.length > 0
      ? Math.round(
          (techItems.reduce(
            (acc, s) => acc + (s.status === "matched" ? 1 : s.status === "partial" ? 0.5 : 0),
            0
          ) /
            techItems.length) *
            100
        )
      : keywordRatio;

  const quantifiedSignals = countQuantifiedSignals(input.resumeText);
  const impactScore = Math.min(95, 38 + quantifiedSignals * 14);
  const experienceScore = Math.min(
    95,
    Math.round(keywordRatio * 0.65 + (/\bexperience|intern|engineer|developer\b/i.test(input.resumeText) ? 28 : 15))
  );

  // Weight slightly by focusMode
  const overallScore = Math.min(
    98,
    Math.max(
      18,
      input.focusMode === "ats"
        ? Math.round(keywordRatio * 0.45 + techScore * 0.3 + experienceScore * 0.15 + impactScore * 0.1)
        : input.focusMode === "impact"
          ? Math.round(impactScore * 0.4 + experienceScore * 0.3 + techScore * 0.2 + keywordRatio * 0.1)
          : Math.round(techScore * 0.32 + experienceScore * 0.28 + keywordRatio * 0.22 + impactScore * 0.18)
    )
  );

  const missingCritical = skills.filter((s) => s.status === "missing-critical");
  const missingNames = missingCritical.slice(0, 3).map((s) => s.skill);

  const bullets = extractBullets(input.resumeText);
  const targetHint = missingNames[0] || skills[0]?.skill || "Role Requirements";
  const bulletRewrites: BulletRewrite[] = (bullets.length > 0 ? bullets : ["Contributed to web application features and collaborated with team members."])
    .slice(0, 3)
    .map((bullet, idx) => {
      const targetSkill = missingNames[idx] || skills[idx % skills.length]?.skill || targetHint;
      const hasMetric = /\d+%|\$\d+|\d+\s*(?:ms|s|x|users|teams)/i.test(bullet);
      const cleaned = bullet.replace(/\.$/, "");
      return {
        original: bullet,
        improved: hasMetric
          ? `${cleaned}, directly supporting ${targetSkill} standards and verified through automated quality checks.`
          : `${cleaned}, improving [key metric by X%] while aligning implementation with ${targetSkill} best practices.`,
        targetRequirement: targetSkill,
        rationale: hasMetric
          ? `Connects your existing quantified achievement explicitly to the JD's "${targetSkill}" requirement.`
          : `Converts a task-focused bullet into XYZ impact format (replace [key metric by X%] with your real data—never invent numbers).`,
      };
    });

  const interviewQuestions: InterviewPrepItem[] = (missingCritical.length > 0 ? missingCritical : skills.slice(0, 2))
    .slice(0, 3)
    .map((gap) => ({
      question: `How have you approached or implemented ${gap.skill} in a production or project setting, and what trade-offs did you evaluate?`,
      gapTargeted: gap.skill,
      framingTip:
        gap.status === "matched"
          ? "Walk through a concrete architecture decision, edge case, and measurable outcome from your resume."
          : `Bridge from adjacent work (${gap.evidence === "Not found in resume" ? "closest project" : "your existing stack"}) and explain how you validate ${gap.skill} in practice.`,
    }));

  const matchedCount = skills.filter((s) => s.status === "matched").length;
  const tier = deriveReadinessTier(overallScore);

  const executiveSummary =
    `Heuristic analysis (${input.focusMode.toUpperCase()} mode) found ${matchedCount} direct skill matches and ${missingCritical.length} critical gaps across ${skills.length} extracted JD requirements.` +
    (missingNames.length > 0
      ? ` Highest-ROI additions: ${missingNames.join(", ")}.`
      : " Core technical requirements are well covered; focus on quantifying impact.");

  const topNextActions = [
    missingNames[0]
      ? `Close the "${missingNames[0]}" gap by adding concrete implementation details or a focused portfolio proof point.`
      : "Tailor your top summary line to mirror the role's primary architecture and delivery outcomes.",
    quantifiedSignals < 2
      ? "Replace vague task phrasing in your top 3 bullets with real metrics (latency, test coverage, user count, or defect drop)."
      : "Keep your quantified bullets near the top of each role and align keywords with the required qualifications section.",
    "Run a quick verification pass on your updated resume against the exact job description keywords before submitting.",
  ];

  const validated = AIModelPayloadSchema.parse({
    overallScore,
    readinessTier: tier,
    executiveSummary,
    dimensionScores: {
      technicalSkills: techScore,
      experienceRelevance: experienceScore,
      impactAndMetrics: impactScore,
      atsKeywordCoverage: keywordRatio,
    },
    skills: skills.slice(0, 18),
    bulletRewrites,
    interviewQuestions,
    topNextActions,
  });

  return {
    ...validated,
    metadata: {
      source: "heuristic-fallback",
      model: "deterministic-nlp-v1",
      focusMode: input.focusMode,
      analyzedAt: new Date().toISOString(),
      latencyMs: Math.max(1, Date.now() - startedAt),
      fallbackReason,
    },
  };
}
