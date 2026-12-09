import { describe, expect, it } from "vitest";
import { sampleWhat } from "../../test/fixtures/sample-what";
import { behaviourProblems, dataProblems, traceGaps, type Traces } from "./traces";

const what = sampleWhat();
const [ask, keep] = what.proposal.whatChanges;
const delivers: Traces["delivers"] = [
  { outcome: ask, useCases: ["UC-01"] },
  { outcome: keep, useCases: ["UC-02"] },
];
const serves: Traces["serves"] = [
  { item: "Policy Document", kind: "entity", useCases: ["UC-01", "UC-02"] },
  { item: "Passage", kind: "entity", useCases: ["UC-01"] },
  { item: "Microsoft Teams", kind: "system", useCases: ["UC-01"] },
  { item: "SharePoint", kind: "system", useCases: ["UC-02"] },
];

describe("behaviourProblems", () => {
  it("finds nothing when every outcome is delivered and every use case delivers one", () => {
    expect(behaviourProblems(what, delivers)).toEqual([]);
  });

  it("matches outcomes regardless of case and surrounding spaces", () => {
    expect(behaviourProblems(what, delivers.map((d) => ({ ...d, outcome: ` ${d.outcome.toUpperCase()} ` })))).toEqual([]);
  });

  it("reports an outcome no use case delivers, and a use case that delivers nothing", () => {
    expect(behaviourProblems(what, [delivers[0]])).toEqual([
      `No use case delivers this outcome of the proposal: "${keep}".`,
      'UC-02 "Update policy documents" delivers none of the outcomes in the proposal.',
    ]);
  });

  it("doesn't count a trace to a use case that doesn't exist", () => {
    expect(behaviourProblems(what, [delivers[0], { outcome: keep, useCases: ["UC-09"] }])).toContain(
      `No use case delivers this outcome of the proposal: "${keep}".`,
    );
  });
});

describe("dataProblems", () => {
  it("finds nothing when every entity and system serves a use case", () => {
    expect(dataProblems(what, serves)).toEqual([]);
  });

  it("reports entities, systems and autonomy rules that serve no use case", () => {
    const withRule = { ...what, autonomyRules: [{ id: "AR-01", action: "Send emails", system: "Gmail", level: "alone" as const, limits: "", reversible: false, note: "" }] };
    expect(dataProblems(withRule, serves.filter((s) => s.item !== "Passage" && s.item !== "SharePoint"))).toEqual([
      'The entity "Passage" serves no use case.',
      'The system "SharePoint" serves no use case.',
      'AR-01 "Send emails" serves no use case.',
    ]);
  });

  it("doesn't let an entity serve a system's trace", () => {
    expect(dataProblems(what, [...serves.filter((s) => s.item !== "Passage"), { item: "Passage", kind: "system", useCases: ["UC-01"] }])).toEqual([
      'The entity "Passage" serves no use case.',
    ]);
  });
});

describe("traceGaps", () => {
  it("reports nothing for projects drafted before traces", () => {
    expect(traceGaps(what, undefined)).toEqual([]);
    expect(traceGaps(what, { delivers: [], serves: [] })).toEqual([]);
  });

  it("reports a use case beyond the direction", () => {
    const withExport = { ...what, useCases: [...what.useCases, { ...what.useCases[0], id: "UC-04", name: "Export a report" }] };
    expect(traceGaps(withExport, { delivers, serves })).toEqual([{ kind: "useCase", id: "UC-04", message: "UC-04 isn't covered by the direction." }]);
  });

  it("reports an outcome nothing delivers", () => {
    const withMore = { ...what, proposal: { ...what.proposal, whatChanges: [...what.proposal.whatChanges, "Managers see trends."] } };
    expect(traceGaps(withMore, { delivers, serves })).toEqual([{ kind: "outcome", outcome: "Managers see trends.", message: "Nothing delivers: Managers see trends." }]);
  });
});

describe("traceGaps with work in progress", () => {
  it("ignores a use case to confirm, and says when only work in progress delivers an outcome", () => {
    const base = sampleWhat();
    const wip = { ...base, useCases: base.useCases.map((u) => (u.id === "UC-02" ? { ...u, status: "toConfirm" as const, release: null } : u)) };
    expect(traceGaps(wip, { delivers: [delivers[0], { outcome: keep, useCases: ["UC-02"] }], serves })).toEqual([
      { kind: "outcome", outcome: keep, message: `Nothing confirmed delivers: ${keep}` },
    ]);
  });
});
