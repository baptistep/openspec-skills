import { describe, expect, it } from "vitest";
import { technologyInValue } from "./technology";
import { sampleWhat } from "../../test/fixtures/sample-what";
import { serializeWhat } from "./serialize";

const changeDir = "openspec/changes/create-hr-policy-assistant";
const productDir = "docs/product";

describe("serializeWhat", () => {
  const files = serializeWhat(sampleWhat());

  it("writes an OpenSpec change in the default schema and the product folder", () => {
    expect(Object.keys(files).sort()).toEqual(
      [
        "openspec/config.yaml",
        "openspec/specs/.gitkeep",
        "openspec/changes/archive/.gitkeep",
        `${changeDir}/.openspec.yaml`,
        `${changeDir}/proposal.md`,
        `${changeDir}/design.md`,
        `${changeDir}/tasks.md`,
        `${changeDir}/specs/business-rules/spec.md`,
        `${changeDir}/specs/policy-answers/spec.md`,
        `${changeDir}/specs/policy-documents/spec.md`,
        `${productDir}/product.json`,
        `${productDir}/brief.md`,
        `${productDir}/releases.md`,
        `${productDir}/use-cases/diagram.md`,
        `${productDir}/use-cases/UC-01-ask-a-policy-question.md`,
        `${productDir}/use-cases/UC-02-update-policy-documents.md`,
        `${productDir}/business-rules.md`,
        `${productDir}/entities.md`,
        `${productDir}/systems.md`,
        `${productDir}/autonomy.md`,
      ].sort(),
    );
  });

  it("declares OpenSpec's default schema, with no schema definition or product metadata in openspec/", () => {
    expect(files["openspec/config.yaml"]).toBe("schema: spec-driven\n");
    expect(files[`${changeDir}/.openspec.yaml`]).toBe("schema: spec-driven\ncreated: 2026-10-20\n");
    expect(Object.keys(files).some((p) => p.startsWith("openspec/schemas/") || p.endsWith("factory.json"))).toBe(false);
  });

  it.each([
    `${changeDir}/proposal.md`,
    `${changeDir}/design.md`,
    `${changeDir}/tasks.md`,
    `${changeDir}/specs/policy-answers/spec.md`,
    `${changeDir}/specs/business-rules/spec.md`,
    `${productDir}/product.json`,
    `${productDir}/use-cases/diagram.md`,
    `${productDir}/use-cases/UC-01-ask-a-policy-question.md`,
    `${productDir}/business-rules.md`,
    `${productDir}/entities.md`,
    `${productDir}/systems.md`,
  ])("renders %s", (file) => {
    expect(files[file]).toMatchSnapshot();
  });

  it("folds each use case into the capability that cites it, with one scenario per flow", () => {
    const answers = files[`${changeDir}/specs/policy-answers/spec.md`];
    expect(answers).toContain("### Requirement: UC-01: Ask a policy question");
    const uc01 = answers.slice(answers.indexOf("### Requirement: UC-01"));
    expect(uc01.match(/^#### Scenario:/gm)?.length).toBe(1 + sampleWhat().useCases[0].alternateFlows.length);
    expect(uc01).toMatch(/SHALL let .* \(UC-01, BR-01, BR-02\)\./);
  });

  it("writes each business rule as a requirement of business-rules", () => {
    const rules = files[`${changeDir}/specs/business-rules/spec.md`];
    for (const r of sampleWhat().businessRules) expect(rules).toContain(`### Requirement: ${r.id}: ${r.name}`);
    expect(rules).toContain("MUST respect this rule");
  });

  it("lists every exported capability in the proposal", () => {
    const proposal = files[`${changeDir}/proposal.md`];
    for (const id of ["policy-answers", "policy-documents", "business-rules"]) expect(proposal).toContain(`- \`${id}\`:`);
  });

  it("orders tasks by release, as unchecked boxes", () => {
    const base = sampleWhat();
    // UC-02 is planned in Release 1 and UC-01 in Release 2.
    const what = { ...base, releases: [...base.releases, { id: "REL-02", headline: "", objectives: [], reasoning: "" }], useCases: base.useCases.map((u) => ({ ...u, release: u.id === "UC-02" ? "REL-01" : "REL-02", dependsOn: [] })) };
    const tasks = serializeWhat(what)[`${changeDir}/tasks.md`];
    expect(tasks).toContain("## 1. UC-02: Update policy documents (Release 1)");
    expect(tasks.indexOf("UC-02")).toBeLessThan(tasks.indexOf("UC-01"));
    expect(tasks.split("\n").filter((l) => l.startsWith("- ")).every((l) => /^- \[ \] \d+\.\d+ /.test(l))).toBe(true);
  });

  it("builds a use case after the ones it depends on in the same release, whatever the map order", () => {
    const base = sampleWhat();
    const what = { ...base, useCases: [{ ...base.useCases[1], status: "core" as const, release: "REL-01" }, base.useCases[0]] };
    const tasks = serializeWhat(what)[`${changeDir}/tasks.md`];
    expect(tasks.indexOf("## 1. UC-01")).toBeGreaterThan(-1);
    expect(serializeWhat(what)[`${changeDir}/specs/policy-documents/spec.md`]).toContain("(UC-02, BR-03). It depends on UC-01.");
  });

  it("lists the releases in the proposal", () => {
    expect(files[`${changeDir}/proposal.md`]).toContain("## Releases\n\n### Release 1: Employees get policy answers without emailing HR");
  });

  it("keeps the design free of technology names", () => {
    expect(technologyInValue(files[`${changeDir}/design.md`])).toEqual([]);
  });

  it("writes an empty systems list as None", () => {
    const what = { ...sampleWhat(), systems: [] };
    expect(serializeWhat(what)[`${productDir}/systems.md`]).toBe("# Systems and Connections\n\n_None._\n");
  });

  it("is deterministic", () => {
    expect(serializeWhat(sampleWhat())).toEqual(files);
  });

  it("keeps user text from opening headings or closing diagram labels", () => {
    const what = sampleWhat();
    what.proposal.why = "# not a heading";
    what.useCases[0].name = 'Ask "anything"';
    const out = serializeWhat(what);
    expect(out[`${changeDir}/proposal.md`]).toContain("\\# not a heading");
    expect(out[`${productDir}/use-cases/diagram.md`]).toContain("#quot;anything#quot;");
  });
});
