import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { runDeterministicFallback } from "@/lib/fallback-analyzer";
import { SAMPLE_PRESETS } from "@/lib/samples";
import { expectNoA11yViolations } from "@/test/a11y";
import { BulletRewriteList } from "../BulletRewriteList";
import { ErrorBoundary } from "../ErrorBoundary";
import { HistoryPanel } from "../HistoryPanel";
import { InterviewPrepPanel } from "../InterviewPrepPanel";
import { ScoreOverview } from "../ScoreOverview";
import { SkillGapMatrix } from "../SkillGapMatrix";

const sampleResult = runDeterministicFallback(
  {
    resumeText: SAMPLE_PRESETS[0].resumeText,
    jobDescription: SAMPLE_PRESETS[0].jobDescription,
    targetRole: SAMPLE_PRESETS[0].targetRole,
    focusMode: "general",
    preferDemoMode: true,
  },
  "Demo mode"
);

describe("Individual result & resilience components", () => {
  it("ScoreOverview renders dimension progressbars and copies markdown cleanly", async () => {
    const user = userEvent.setup();
    const { container } = render(
      <ScoreOverview
        result={sampleResult}
        targetRole="Frontend Software Engineer"
        addressedSkillsCount={0}
        projectedBonusPoints={0}
      />
    );

    expect(screen.getAllByRole("progressbar")).toHaveLength(4);
    await user.click(screen.getByRole("button", { name: /copy markdown/i }));
    expect(
      screen.getByText(/full markdown report copied to clipboard/i)
    ).toBeInTheDocument();
    await expectNoA11yViolations(container);
  });

  it("SkillGapMatrix filters by status accurately", async () => {
    const user = userEvent.setup();
    const onToggle = vi.fn();
    render(
      <SkillGapMatrix
        skills={sampleResult.skills}
        addressedSkills={[]}
        onToggleAddressed={onToggle}
      />
    );

    await user.click(screen.getByRole("button", { name: /matched \(/i }));
    const matchedBadges = screen.getAllByText("Matched");
    expect(matchedBadges.length).toBeGreaterThan(0);
    expect(screen.queryByText("Missing (Critical)")).not.toBeInTheDocument();
  });

  it("BulletRewriteList copies improved bullet and passes axe", async () => {
    const user = userEvent.setup();
    const { container } = render(
      <BulletRewriteList rewrites={sampleResult.bulletRewrites} />
    );

    const copyButtons = screen.getAllByRole("button", {
      name: /copy improved bullet/i,
    });
    await user.click(copyButtons[0]);
    expect(screen.getByText(/copied improved bullet/i)).toBeInTheDocument();
    await expectNoA11yViolations(container);
  });

  it("InterviewPrepPanel and HistoryPanel render accessibly and support load/delete", async () => {
    const user = userEvent.setup();
    const onLoad = vi.fn();
    const onDelete = vi.fn();
    const onClear = vi.fn();

    const { container } = render(
      <div>
        <InterviewPrepPanel
          questions={sampleResult.interviewQuestions}
          topNextActions={sampleResult.topNextActions}
        />
        <HistoryPanel
          entries={[
            {
              id: "1",
              targetRole: "Frontend Engineer",
              createdAt: "2026-12-05T12:00:00.000Z",
              result: sampleResult,
              resumePreview: "Preview",
              jdPreview: "JD Preview",
            },
          ]}
          onLoadEntry={onLoad}
          onDeleteEntry={onDelete}
          onClearAll={onClear}
        />
      </div>
    );

    await user.click(screen.getByRole("button", { name: /^load$/i }));
    expect(onLoad).toHaveBeenCalledTimes(1);

    await user.click(
      screen.getByRole("button", { name: /delete saved run for frontend engineer/i })
    );
    expect(onDelete).toHaveBeenCalledWith("1");
    await expectNoA11yViolations(container);
  });

  it("ErrorBoundary catches child rendering errors and recovers", async () => {
    const user = userEvent.setup();
    const consoleSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    let shouldThrow = true;

    function FlakyChild() {
      if (shouldThrow) throw new Error("Simulated crash");
      return <p>Recovered child</p>;
    }

    render(
      <ErrorBoundary>
        <FlakyChild />
      </ErrorBoundary>
    );

    expect(screen.getByRole("alert")).toHaveTextContent(/simulated crash/i);
    shouldThrow = false;
    await user.click(screen.getByRole("button", { name: /reset panel/i }));
    expect(screen.getByText("Recovered child")).toBeInTheDocument();
    consoleSpy.mockRestore();
  });
});
