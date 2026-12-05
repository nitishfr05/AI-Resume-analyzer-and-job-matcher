import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { runDeterministicFallback } from "@/lib/fallback-analyzer";
import { SAMPLE_PRESETS } from "@/lib/samples";
import { expectNoA11yViolations } from "@/test/a11y";
import { RoleFitWorkbench } from "../RoleFitWorkbench";

describe("RoleFitWorkbench integration & accessibility", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("renders with zero WCAG 2.1 AA axe violations on initial load", async () => {
    const { container } = render(<RoleFitWorkbench initialAiLive={false} />);
    expect(
      screen.getByRole("heading", {
        name: /turn vague job rejections into a concrete action plan/i,
      })
    ).toBeInTheDocument();

    await expectNoA11yViolations(container);
  });

  it("shows accessible field validation errors when inputs are too short", async () => {
    const user = userEvent.setup();
    render(<RoleFitWorkbench initialAiLive={false} />);

    const clearButtons = screen.getAllByRole("button", { name: /^clear$/i });
    await user.click(clearButtons[0]);
    await user.click(screen.getByRole("button", { name: /analyze role fit/i }));

    const alerts = await screen.findAllByRole("alert");
    expect(alerts.some((el) => /at least 80 characters/i.test(el.textContent || ""))).toBe(
      true
    );
  });

  it("submits analysis, navigates ARIA tabs with keyboard, updates projected score, and passes axe audit", async () => {
    const user = userEvent.setup();
    const mockResult = runDeterministicFallback({
      resumeText: SAMPLE_PRESETS[0].resumeText,
      jobDescription: SAMPLE_PRESETS[0].jobDescription,
      targetRole: SAMPLE_PRESETS[0].targetRole,
      focusMode: "general",
      preferDemoMode: true,
    });

    vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
      const url = typeof input === "string" ? input : input.toString();
      if (url.includes("/api/health")) {
        return new Response(JSON.stringify({ status: "ok", aiMode: "live-gemini" }), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        });
      }
      return new Response(JSON.stringify(mockResult), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    });

    const { container } = render(<RoleFitWorkbench initialAiLive={true} />);

    await user.click(screen.getByRole("button", { name: /analyze role fit/i }));

    await waitFor(() => {
      expect(
        screen.getByRole("heading", { name: /role-fit assessment/i })
      ).toBeInTheDocument();
    });

    // Check interactive skill gap checkbox updates projected score
    const checkboxes = screen.getAllByRole("checkbox", {
      name: /mark as addressed in my resume draft/i,
    });
    expect(checkboxes.length).toBeGreaterThan(0);
    await user.click(checkboxes[0]);
    expect(screen.getByText(/projected score with 1 checked gap/i)).toBeInTheDocument();

    // Keyboard ArrowRight switches tablist from Skill-Gap Matrix to Bullet Rewrites
    const firstTab = screen.getByRole("tab", { name: /skill-gap matrix/i });
    firstTab.focus();
    await user.keyboard("{ArrowRight}");
    const rewritesTab = screen.getByRole("tab", { name: /bullet rewrites/i });
    expect(rewritesTab).toHaveAttribute("aria-selected", "true");
    expect(screen.getByText(/honesty & grounding guardrail/i)).toBeInTheDocument();

    // Saved history count updated to 1
    expect(screen.getByRole("button", { name: /saved runs/i })).toHaveTextContent("1");

    await expectNoA11yViolations(container);
  });

  it("recovers safely via offline heuristic fallback when network fails", async () => {
    const user = userEvent.setup();
    vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
      const url = typeof input === "string" ? input : input.toString();
      if (url.includes("/api/health")) {
        return new Response(JSON.stringify({ status: "ok", aiMode: "live-gemini" }), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        });
      }
      throw new Error("Network down");
    });

    render(<RoleFitWorkbench initialAiLive={true} />);
    await user.click(screen.getByRole("button", { name: /analyze role fit/i }));

    const fallbackBtn = await screen.findByRole("button", {
      name: /run offline heuristic fallback/i,
    });
    await user.click(fallbackBtn);

    expect(
      await screen.findByRole("heading", { name: /role-fit assessment/i })
    ).toBeInTheDocument();
  });
});
