import { readFileSync, existsSync, writeFileSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { build, check, init, loadProject } from "../src/project";
import { serializeWhat } from "../src/what/serialize";
import { sampleWhat } from "./fixtures/sample-what";
import { readTree, writeTree } from "./helpers/openspec-cli";

const sample = () => writeTree(serializeWhat(sampleWhat()));
const change = sampleWhat().changeName;
const read = (root: string, p: string) => readFileSync(path.join(root, p), "utf8");
const loaded = (root: string) => {
  const result = loadProject(root);
  if (!result.ok) throw new Error(result.error);
  return result;
};

describe("build", () => {
  it("changes nothing on a spec it wrote", () => {
    const root = sample();
    const before = readTree(root);
    expect(build(root)).toEqual({ written: [], removed: [], dropped: [] });
    expect(readTree(root)).toEqual(before);
  });

  it("renames a hand-written use case file, adds it to the specs and to the tasks", () => {
    const root = sample();
    writeFileSync(
      path.join(root, "docs/product/use-cases/UC-03-new.md"),
      "# UC-03: Report an outdated answer\n\n**Primary actor:** Employee\n**Status:** Core\n**Release:** Release 1\n**Step:** Get an answer\n\n## Main Flow\n1. The employee flags an answer as outdated.\n",
    );
    const result = build(root);
    expect(result).toMatchObject({ removed: ["docs/product/use-cases/UC-03-new.md"] });
    expect(existsSync(path.join(root, "docs/product/use-cases/UC-03-report-an-outdated-answer.md"))).toBe(true);
    expect(read(root, `openspec/changes/${change}/tasks.md`)).toContain("UC-03: Report an outdated answer (Release 1)");
    expect(JSON.parse(read(root, "docs/product/product.json")).counters.nextUseCase).toBe(4);
  });

  it("gives a release added in releases.md its own id, so its use cases stay in it", () => {
    const root = sample();
    const releases = read(root, "docs/product/releases.md").replace("## Not Planned", "## Release 2: Keep documents current\n\n### Objectives\n- HR updates documents.\n\n### Reasoning\nAfter answers work.\n\n### Use Cases\n_None._\n\n## Not Planned");
    writeFileSync(path.join(root, "docs/product/releases.md"), releases);
    const uc = "docs/product/use-cases/UC-02-update-policy-documents.md";
    writeFileSync(path.join(root, uc), read(root, uc).replace("**Release:** Not planned", "**Release:** Release 2"));
    build(root);
    expect(JSON.parse(read(root, "docs/product/product.json")).releases).toEqual(["REL-01", "REL-02"]);
    expect(read(root, uc)).toContain("**Release:** Release 2");
    expect(read(root, `openspec/changes/${change}/tasks.md`)).toContain("UC-02: Update policy documents (Release 2)");
  });

  it("keeps the team's decisions, added tasks, ticks and the traces", () => {
    const root = sample();
    const design = `openspec/changes/${change}/design.md`;
    const tasks = `openspec/changes/${change}/tasks.md`;
    writeFileSync(path.join(root, design), read(root, design).replace(/## Decisions\n\n[\s\S]*$/, "## Decisions\n\n- A chat bot in Teams.\n"));
    writeFileSync(path.join(root, tasks), read(root, tasks).replace("- [ ] 1.1", "- [x] 1.1").replace("- [ ] 1.6", "- [ ] 1.6 Index the handbook\n- [ ] 1.7"));
    const meta = JSON.parse(read(root, "docs/product/product.json"));
    const traces = { delivers: [], serves: [{ item: "Passage", kind: "entity", useCases: ["UC-01"] }] };
    writeFileSync(path.join(root, "docs/product/product.json"), JSON.stringify({ ...meta, traces }));
    build(root);
    expect(read(root, design)).toContain("- A chat bot in Teams.");
    expect(read(root, tasks)).toMatch(/- \[x\] 1\.1 Implement/);
    expect(read(root, tasks)).toContain("- [ ] 1.7 Index the handbook");
    expect(JSON.parse(read(root, "docs/product/product.json")).traces).toEqual(traces);
  });

  it("removes a use case marked To delete", () => {
    const root = sample();
    const uc = "docs/product/use-cases/UC-02-update-policy-documents.md";
    writeFileSync(path.join(root, uc), read(root, uc).replace(/\*\*Status:\*\* \w+/, "**Status:** To delete"));
    build(root);
    expect(existsSync(path.join(root, uc))).toBe(false);
    expect(read(root, `openspec/changes/${change}/tasks.md`)).not.toContain("UC-02");
  });

  it("refuses, writing nothing, when it would drop text a person wrote", () => {
    const root = sample();
    const uc = "docs/product/use-cases/UC-02-update-policy-documents.md";
    writeFileSync(path.join(root, uc), `${read(root, uc)}\nOnly HR may publish on Fridays.\n`);
    const before = readTree(root);
    const result = build(root);
    expect(result).toMatchObject({ error: expect.stringContaining(`${uc}:`), lost: [{ file: uc, text: "Only HR may publish on Fridays." }] });
    expect(readTree(root)).toEqual(before);
  });

  it("finds dropped text in the brief, the proposal and the requirement specs", () => {
    const root = sample();
    const spec = `openspec/changes/${change}/specs/policy-answers/spec.md`;
    writeFileSync(path.join(root, "docs/product/brief.md"), read(root, "docs/product/brief.md").replace("# Product Brief\n", "# Product Brief\n\nDraft for the board.\n"));
    writeFileSync(path.join(root, `openspec/changes/${change}/proposal.md`), `${read(root, `openspec/changes/${change}/proposal.md`)}\n## Risks\n\nAdoption may be slow.\n`);
    writeFileSync(path.join(root, spec), read(root, spec).replace(/(- \*\*THEN\*\* .*)/, "$1\n- **AND** the answer cites its source"));
    const result = build(root);
    expect("lost" in result && result.lost?.map((l) => l.text)).toEqual(["Draft for the board.", "## Risks", "Adoption may be slow.", "- **AND** the answer cites its source"]);
  });

  it("doesn't count reformatting or regenerated lists as dropped text", () => {
    const root = sample();
    const uc = "docs/product/use-cases/UC-02-update-policy-documents.md";
    const edited = read(root, uc)
      .replace(/^# UC-02: .*$/m, "# UC-02: Replace policy documents")
      .replace(/^- /gm, "* ")
      .replace(/^(\d+)\. /gm, "$1) ");
    writeFileSync(path.join(root, uc), edited);
    const result = build(root);
    expect(result).not.toHaveProperty("error");
    expect(existsSync(path.join(root, "docs/product/use-cases/UC-02-replace-policy-documents.md"))).toBe(true);
  });

  it("drops the text with force", () => {
    const root = sample();
    const uc = "docs/product/use-cases/UC-02-update-policy-documents.md";
    writeFileSync(path.join(root, uc), `${read(root, uc)}\nOnly HR may publish on Fridays.\n`);
    expect(build(root, { force: true })).toMatchObject({ written: [uc] });
    expect(read(root, uc)).not.toContain("Fridays");
  });

  it("says what's missing when there is no spec", () => {
    expect(build(mkdtempSync(path.join(tmpdir(), "empty-")))).toEqual({ error: expect.stringContaining("init") });
  });
});

describe("check", () => {
  it("finds nothing wrong in the sample", () => {
    const report = check(loaded(sample()));
    expect(report.problems).toEqual([]);
    expect(report.stale).toEqual([]);
    expect(report.lost).toEqual([]);
  });

  it("reports text build would drop", () => {
    const root = sample();
    const uc = "docs/product/use-cases/UC-02-update-policy-documents.md";
    writeFileSync(path.join(root, uc), `${read(root, uc)}\nOnly HR may publish on Fridays.\n`);
    expect(check(loaded(root)).lost).toEqual([{ file: uc, line: expect.any(Number), text: "Only HR may publish on Fridays." }]);
  });

  it("names technologies by level, but not system names", () => {
    const root = sample();
    writeFileSync(path.join(root, "docs/product/business-rules.md"), read(root, "docs/product/business-rules.md").replace("policy documents.", "policy documents in Postgres."));
    const report = check(loaded(root));
    expect(report.problems).toContainEqual({ level: "behaviour", where: "docs/product/business-rules.md (BR-01)", message: expect.stringContaining("Postgres") });
    expect(report.problems.some((p) => /SharePoint|Teams/.test(p.message))).toBe(false);
  });

  it("only reports levels up to the one asked", () => {
    const root = sample();
    writeFileSync(path.join(root, "docs/product/brief.md"), read(root, "docs/product/brief.md").replace(/## Who It Is For\n\n.*\n/, "## Who It Is For\n\n_None._\n"));
    const spec = `openspec/changes/${change}/specs/policy-answers/spec.md`;
    writeFileSync(path.join(root, spec), read(root, spec).replace("The agent SHALL answer", "The agent answers"));
    expect(check(loaded(root), "direction").problems.map((p) => p.level)).toEqual(["direction"]);
    expect(check(loaded(root)).problems.map((p) => p.level)).toEqual(["direction", "engineering"]);
  });

  it("reports broken traces", () => {
    const root = sample();
    const meta = JSON.parse(read(root, "docs/product/product.json"));
    writeFileSync(path.join(root, "docs/product/product.json"), JSON.stringify({ ...meta, traces: { delivers: [], serves: [] } }));
    const messages = check(loaded(root)).problems.map((p) => p.message);
    expect(messages.some((m) => m.startsWith("No use case delivers this outcome"))).toBe(true);
    expect(messages).toContain('The entity "Passage" serves no use case.');
  });

  it("reports generated files that are out of date", () => {
    const root = sample();
    writeFileSync(path.join(root, "docs/product/use-cases/diagram.md"), "stale\n");
    expect(check(loaded(root)).stale).toEqual(["docs/product/use-cases/diagram.md"]);
  });
});

describe("init", () => {
  it("starts a spec that check reports as empty, level by level", () => {
    const root = mkdtempSync(path.join(tmpdir(), "init-"));
    expect(init(root, "create-toolshed", "2026-12-09")).toEqual(["docs/product/product.json", "openspec/changes/create-toolshed/.openspec.yaml", "openspec/config.yaml"]);
    const report = check(loaded(root), "direction");
    expect(report.problems.map((p) => p.message)).toContain("Say who the product is for.");
    expect(() => init(root, "create-toolshed")).toThrow("already exists");
  });

  it("refuses a change name OpenSpec wouldn't accept", () => {
    expect(() => init(mkdtempSync(path.join(tmpdir(), "init-")), "Create Toolshed")).toThrow("isn't a valid change name");
  });
});
