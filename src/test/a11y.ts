import axe from "axe-core";
import { expect } from "vitest";

export async function expectNoA11yViolations(container: HTMLElement) {
  const results = await axe.run(container, {
    runOnly: {
      type: "tag",
      values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"],
    },
  });

  const summary = results.violations
    .map(
      (v) =>
        `${v.id} (${v.impact}): ${v.help} -> nodes: ${v.nodes
          .map((n) => n.target.join(" "))
          .join(", ")}`
    )
    .join("\n");

  expect(results.violations, summary).toEqual([]);
}
