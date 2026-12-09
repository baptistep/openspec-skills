import { describe, expect, it } from "vitest";
import { sampleWhat } from "../../test/fixtures/sample-what";
import {
  withoutStepNumber,
  addBusinessRule,
  addUseCase,
  deleteBusinessRule,
  deleteUseCase,
  addRelease,
  moveRelease,
  addStep,
  moveStep,
  moveUseCase,
  placeInRelease,
  removeStep,
  renameStep,
  setStep,
  reconcileCounters,
  removeRelease,
  setDependencies,
  setStatus,
  updateBusinessRule,
  updateUseCase,
} from "./ids";

const blankUseCase = {
  name: "New",
  primaryActor: "Employee",
  preconditions: [],
  mainFlow: ["Step"],
  alternateFlows: [],
  postconditions: [],
  businessRules: [],
  entities: [],
  status: "toConfirm" as const,
  release: null,
  dependsOn: [],
  step: null,
};

describe("identifier allocation", () => {
  it("keeps the identifier when a use case is edited", () => {
    const what = updateUseCase(sampleWhat(), "UC-02", { name: "Manage documents", id: "UC-99" });
    expect(what.useCases.map((u) => u.id)).toEqual(["UC-01", "UC-02"]);
    expect(what.useCases[1].name).toBe("Manage documents");
  });

  it("keeps the identifier when a business rule is edited", () => {
    const what = updateBusinessRule(sampleWhat(), "BR-02", { text: "Changed." });
    expect(what.businessRules[1]).toMatchObject({ id: "BR-02", text: "Changed." });
  });

  it("does not reuse a deleted business rule identifier", () => {
    const afterDelete = deleteBusinessRule(sampleWhat(), "BR-03");
    const { id } = addBusinessRule(afterDelete, { name: "New", text: "New rule." });
    expect(id).toBe("BR-04");
  });

  it("does not reuse a deleted use case identifier", () => {
    const afterDelete = deleteUseCase(sampleWhat(), "UC-02");
    const { id } = addUseCase(afterDelete, blankUseCase);
    expect(id).toBe("UC-03");
  });

  it("moves counters above existing ids on reconcile, never backwards", () => {
    const what = { ...sampleWhat(), counters: { nextUseCase: 1, nextBusinessRule: 9, nextAutonomyRule: 1, nextRelease: 1, nextStep: 1 } };
    expect(reconcileCounters(what).counters).toEqual({ nextUseCase: 3, nextBusinessRule: 9, nextAutonomyRule: 1, nextRelease: 2, nextStep: 3 });
  });
});

describe("statuses", () => {
  it("takes a use case out of its release when it becomes work in progress", () => {
    const what = setStatus(sampleWhat(), "UC-01", "toConfirm");
    expect(what.useCases[0]).toMatchObject({ status: "toConfirm", release: null });
  });

  it("keeps the release when only the priority changes", () => {
    expect(setStatus(sampleWhat(), "UC-01", "optional").useCases[0]).toMatchObject({ status: "optional", release: "REL-01" });
  });
});

describe("placing in releases", () => {
  it("plans a confirmed use case and unplans it with null", () => {
    const planned = placeInRelease(sampleWhat(), "UC-02", "REL-01");
    expect(planned.useCases[1].release).toBe("REL-01");
    expect(placeInRelease(planned, "UC-02", null).useCases[1].release).toBeNull();
  });

  it("refuses to plan work in progress or to use a release that doesn't exist", () => {
    const wip = setStatus(sampleWhat(), "UC-02", "toConfirm");
    expect(placeInRelease(wip, "UC-02", "REL-01")).toBe(wip);
    const what = sampleWhat();
    expect(placeInRelease(what, "UC-02", "REL-09")).toBe(what);
  });
});

describe("ordering use cases", () => {
  it("moves a use case before or after another", () => {
    const what = moveUseCase(sampleWhat(), "UC-02", "UC-01", "before");
    expect(what.useCases.map((u) => u.id)).toEqual(["UC-02", "UC-01"]);
    expect(moveUseCase(what, "UC-02", "UC-01", "after").useCases.map((u) => u.id)).toEqual(["UC-01", "UC-02"]);
  });

  it("changes nothing when the anchor doesn't exist", () => {
    const what = sampleWhat();
    expect(moveUseCase(what, "UC-02", "UC-09", "before")).toBe(what);
  });
});

describe("dependencies", () => {
  it("drops duplicates, itself and unknown use cases", () => {
    const what = setDependencies(sampleWhat(), "UC-02", ["UC-01", "UC-01", "UC-02", "UC-09"]);
    expect(what.useCases[1].dependsOn).toEqual(["UC-01"]);
  });
});

describe("releases", () => {
  it("adds a release after the last one, with a new identifier", () => {
    const { what, id } = addRelease(sampleWhat());
    expect(id).toBe("REL-02");
    expect(what.releases.map((r) => r.id)).toEqual(["REL-01", "REL-02"]);
  });

  it("leaves the use cases of a removed release not planned, and never reuses its identifier", () => {
    const what = removeRelease(sampleWhat(), "REL-01");
    expect(what.releases).toEqual([]);
    expect(what.useCases[0].release).toBeNull();
    expect(addRelease(what).id).toBe("REL-02");
  });

  it("swaps a release with its neighbour, and stays put at the ends", () => {
    const two = addRelease(sampleWhat()).what;
    expect(moveRelease(two, "REL-02", -1).releases.map((r) => r.id)).toEqual(["REL-02", "REL-01"]);
    expect(moveRelease(two, "REL-01", -1)).toBe(two);
  });
});

describe("journey steps", () => {
  it("adds a step at the end or after another, with a new identifier", () => {
    const { what, id } = addStep(sampleWhat(), "Ask again", "STEP-01");
    expect(id).toBe("STEP-03");
    expect(what.journey.map((s) => s.id)).toEqual(["STEP-01", "STEP-03", "STEP-02"]);
    expect(addStep(what).what.journey.at(-1)).toEqual({ id: "STEP-04", name: "" });
  });

  it("renames and moves a step, and stays put at the ends", () => {
    const renamed = renameStep(sampleWhat(), "STEP-01", "Ask");
    expect(renamed.journey[0].name).toBe("Ask");
    expect(moveStep(renamed, "STEP-02", -1).journey.map((s) => s.id)).toEqual(["STEP-02", "STEP-01"]);
    expect(moveStep(renamed, "STEP-01", -1)).toBe(renamed);
  });

  it("leaves the use cases of a removed step unsorted", () => {
    const what = removeStep(sampleWhat(), "STEP-01");
    expect(what.journey.map((s) => s.id)).toEqual(["STEP-02"]);
    expect(what.useCases[0].step).toBeNull();
  });

  it("puts a use case in a step that exists, or in none", () => {
    expect(setStep(sampleWhat(), "UC-01", "STEP-02").useCases[0].step).toBe("STEP-02");
    expect(setStep(sampleWhat(), "UC-01", null).useCases[0].step).toBeNull();
    const what = sampleWhat();
    expect(setStep(what, "UC-01", "STEP-09")).toBe(what);
  });
});

describe("flow steps", () => {
  it.each([
    ["1. The user signs in.", "The user signs in."],
    ["2) The user signs in.", "The user signs in."],
    ["12. The user signs in.", "The user signs in."],
    ["2a. The code has expired.", "The code has expired."],
    ["Step 3: The user signs in.", "The user signs in."],
  ])("drops the number written at the start of %j", (step, expected) => {
    expect(withoutStepNumber(step)).toBe(expected);
  });

  it.each(["3 reminders are sent.", "1.5 kg is the limit.", "The user signs in.", "2FA is checked."])("keeps %j as it is", (step) => {
    expect(withoutStepNumber(step)).toBe(step);
  });
});
