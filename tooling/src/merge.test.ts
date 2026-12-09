import { describe, expect, it } from "vitest";
import { mergeDesign, mergeTasks } from "./merge";

const design = `# Design: Toolshed

## Context

Neighbours lend tools.

## Data Model

_None._

## Decisions

Technology choices are made by the team. Record each one here before building.
`;

describe("mergeDesign", () => {
  it("returns the generated design when there is none yet", () => {
    expect(mergeDesign(design, undefined)).toBe(design);
  });

  it("keeps the existing Decisions and regenerates the rest", () => {
    const existing = design.replace("Neighbours lend tools.", "Old context.").replace(/Technology choices.*\n/, "- Stack: a web app with a relational store.\n");
    const merged = mergeDesign(design, existing);
    expect(merged).toContain("Neighbours lend tools.");
    expect(merged).not.toContain("Old context.");
    expect(merged).toContain("- Stack: a web app with a relational store.");
  });

  it("keeps sections the generator doesn't write, before Decisions", () => {
    const existing = design.replace("## Decisions", "## Risks / Trade-offs\n\nDeposits may put people off.\n\n## Decisions");
    const merged = mergeDesign(design, existing);
    expect(merged.indexOf("## Risks / Trade-offs")).toBeGreaterThan(merged.indexOf("## Data Model"));
    expect(merged.indexOf("## Risks / Trade-offs")).toBeLessThan(merged.indexOf("## Decisions"));
  });

  it("doesn't take a heading inside a code block for a section", () => {
    const existing = design.replace("## Decisions\n", "## Decisions\n\n```\n## not a heading\n```\n");
    expect(mergeDesign(design, existing)).toContain("## not a heading");
  });
});

const tasks = `# Tasks: Toolshed

## 1. UC-01: Borrow a tool (Release 1)

- [ ] 1.1 Implement "Borrow" (lending) and verify its scenarios pass as tests
- [ ] 1.2 Verify the UC-01 main flow end to end

## 2. Checks

- [ ] 2.1 Run \`openspec validate create-toolshed --strict\` and verify it passes
- [ ] 2.2 Run the tests and verify they all pass
`;

describe("mergeTasks", () => {
  it("returns the generated tasks when there are none yet", () => {
    expect(mergeTasks(tasks, undefined)).toEqual({ markdown: tasks, dropped: [] });
  });

  it("is stable: merging the generated tasks into themselves changes nothing", () => {
    expect(mergeTasks(tasks, tasks).markdown).toBe(tasks);
  });

  it("keeps ticks and added tasks, even when the use case moved release", () => {
    const existing = tasks
      .replace("- [ ] 1.1 Implement", "- [x] 1.1 Implement")
      .replace("- [ ] 1.2 Verify the UC-01", "- [ ] 1.2 Add the loans table and its migration\n  - with an index on the borrower\n- [ ] 1.3 Verify the UC-01");
    const moved = tasks.replace("(Release 1)", "(Release 2)");
    const { markdown } = mergeTasks(moved, existing);
    expect(markdown).toContain("## 1. UC-01: Borrow a tool (Release 2)");
    expect(markdown).toContain('- [x] 1.1 Implement "Borrow"');
    expect(markdown).toContain("- [ ] 1.2 Verify the UC-01 main flow end to end");
    expect(markdown).toContain("- [ ] 1.3 Add the loans table and its migration\n  - with an index on the borrower");
  });

  it("keeps groups it doesn't write before the checks", () => {
    const existing = tasks.replace("## 2. Checks", "## 2. Project setup\n\n- [x] 2.1 Create the repository\n\n## 3. Checks");
    const { markdown } = mergeTasks(tasks, existing);
    expect(markdown).toContain("## 2. Project setup\n\n- [x] 2.1 Create the repository");
    expect(markdown).toContain("## 3. Checks");
  });

  it("drops the group of a removed use case and reports the tasks added to it", () => {
    const existing = tasks.replace(
      "## 2. Checks",
      '## 2. UC-02: Return a tool (Release 1)\n\n- [ ] 2.1 Implement "Return" (lending) and verify its scenarios pass as tests\n- [ ] 2.2 Send the return receipt\n\n## 3. Checks',
    );
    const { markdown, dropped } = mergeTasks(tasks, existing);
    expect(markdown).not.toContain("UC-02");
    expect(dropped).toEqual(["UC-02: Return a tool (Release 1): Send the return receipt"]);
  });

  it("doesn't keep a generated task whose requirement was renamed", () => {
    const existing = tasks.replace('"Borrow"', '"Borrow a tool"');
    expect(mergeTasks(tasks, existing).markdown).not.toContain('"Borrow a tool"');
  });
});
