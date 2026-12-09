import { describe, expect, it } from "vitest";
import { sampleWhat } from "../../test/fixtures/sample-what";
import { addRelease, placeInRelease, setDependencies, setStatus, setStep } from "./ids";
import { applyDeletions, confirmedWhat, normalizePlan, orderForTasks, planWarnings, releaseLabel, releasesWithChangedUseCases, scopeOf } from "./plan";
import type { What } from "./types";

/** The sample with UC-02 planned in a second release. */
const twoReleases = (): What => placeInRelease(addRelease(sampleWhat()).what, "UC-02", "REL-02");

describe("confirmed use cases", () => {
  it("leaves work in progress out of the plan", () => {
    const what = setStatus(sampleWhat(), "UC-02", "toConfirm");
    expect(confirmedWhat(what).useCases.map((u) => u.id)).toEqual(["UC-01"]);
  });
});

describe("releaseLabel", () => {
  it("numbers releases by position", () => {
    const what = twoReleases();
    expect(releaseLabel(what, "REL-02")).toBe("Release 2");
    expect(releaseLabel(what, null)).toBe("Not planned");
  });
});

describe("normalizePlan", () => {
  it("drops a step that doesn't exist", () => {
    const base = sampleWhat();
    expect(normalizePlan({ ...base, journey: [] }).useCases.map((u) => u.step)).toEqual([null, null]);
  });

  it("unplans work in progress and drops unknown releases and dependencies", () => {
    const base = sampleWhat();
    const what: What = {
      ...base,
      useCases: [
        { ...base.useCases[0], status: "toConfirm", release: "REL-01" },
        { ...base.useCases[1], status: "core", release: "REL-09", dependsOn: ["UC-01", "UC-02", "UC-07"] },
      ],
    };
    const plan = normalizePlan(what).useCases;
    expect(plan[0].release).toBeNull();
    expect(plan[1]).toMatchObject({ release: null, dependsOn: ["UC-01"] });
  });
});

describe("planWarnings", () => {
  it("finds nothing in a consistent plan", () => {
    expect(planWarnings(sampleWhat())).toEqual([]);
  });

  it("warns when a use case is planned before what it depends on", () => {
    const what = setDependencies(twoReleases(), "UC-01", ["UC-02"]);
    expect(planWarnings(what)).toContainEqual(expect.objectContaining({ useCase: "UC-01", kind: "plannedBefore", dependency: "UC-02" }));
  });

  it("warns when a planned use case depends on one not planned or still to confirm", () => {
    const unplanned = setDependencies(sampleWhat(), "UC-01", ["UC-02"]);
    expect(planWarnings(unplanned)[0]).toMatchObject({ kind: "unplannedDependency", message: "UC-01 is in Release 1, but UC-02, which it depends on, isn't planned." });
    const wip = setStatus(unplanned, "UC-02", "toConfirm");
    expect(planWarnings(wip)[0].message).toContain("is still to confirm");
  });

  it("warns on both use cases of a cycle", () => {
    const what = setDependencies(sampleWhat(), "UC-01", ["UC-02"]);
    const cycles = planWarnings(what).filter((w) => w.kind === "cycle");
    expect(cycles.map((w) => w.useCase)).toEqual(["UC-01", "UC-02"]);
  });
});

describe("orderForTasks", () => {
  it("groups by release, then the use cases not planned", () => {
    expect(orderForTasks(sampleWhat()).map((g) => [g.label, g.useCases.map((u) => u.id)])).toEqual([
      ["Release 1", ["UC-01"]],
      ["Not planned", ["UC-02"]],
    ]);
  });

  it("puts a use case after what it depends on in the same release, whatever the map order", () => {
    const base = placeInRelease(sampleWhat(), "UC-02", "REL-01");
    const what = setDependencies({ ...base, useCases: [...base.useCases].reverse() }, "UC-02", []);
    const withDep = setDependencies(what, "UC-02", ["UC-01"]);
    expect(orderForTasks(withDep)[0].useCases.map((u) => u.id)).toEqual(["UC-01", "UC-02"]);
  });

  it("orders a release by the journey, then the map, with unsorted use cases last", () => {
    const base = setDependencies(placeInRelease(sampleWhat(), "UC-02", "REL-01"), "UC-02", []);
    // UC-02 is at the first step and UC-01 at the second, whatever the map order.
    const what = setStep(setStep(base, "UC-02", "STEP-01"), "UC-01", "STEP-02");
    expect(orderForTasks(what)[0].useCases.map((u) => u.id)).toEqual(["UC-02", "UC-01"]);
    expect(orderForTasks(setStep(what, "UC-02", null))[0].useCases.map((u) => u.id)).toEqual(["UC-01", "UC-02"]);
  });

  it("leaves work in progress out", () => {
    const what = setStatus(sampleWhat(), "UC-02", "toConfirm");
    expect(orderForTasks(what).flatMap((g) => g.useCases.map((u) => u.id))).toEqual(["UC-01"]);
  });
});

describe("applyDeletions", () => {
  it("deletes use cases to delete, records their names as non-goals and drops dependencies on them", () => {
    const base = setDependencies(sampleWhat(), "UC-02", []);
    const what = applyDeletions(setDependencies(setStatus(base, "UC-01", "toDelete"), "UC-02", ["UC-01"]));
    expect(what.useCases.map((u) => u.id)).toEqual(["UC-02"]);
    expect(what.useCases[0].dependsOn).toEqual([]);
    expect(what.brief.nonGoals).toEqual([...sampleWhat().brief.nonGoals, "Ask a policy question"]);
  });

  it("doesn't list the same non-goal twice", () => {
    const base = setStatus(sampleWhat(), "UC-02", "toDelete");
    const what = applyDeletions({ ...base, brief: { ...base.brief, nonGoals: ["update policy documents"] } });
    expect(what.brief.nonGoals).toEqual(["update policy documents"]);
  });

  it("changes nothing when nothing is to delete", () => {
    const what = sampleWhat();
    expect(applyDeletions(what)).toBe(what);
  });
});

describe("scope and plan changes", () => {
  it("ignores order, releases, dependencies and priority in the scope", () => {
    const before = sampleWhat();
    const after = setStatus(setDependencies({ ...twoReleases(), useCases: [...twoReleases().useCases].reverse() }, "UC-02", []), "UC-01", "optional");
    expect(scopeOf(after)).toEqual(scopeOf({ ...before, releases: after.releases }));
  });

  it("sees confirming and deleting as a scope change", () => {
    const before = sampleWhat();
    expect(scopeOf(setStatus(before, "UC-02", "toConfirm"))).not.toEqual(scopeOf(before));
    expect(scopeOf(setStatus(before, "UC-02", "toDelete"))).not.toEqual(scopeOf(before));
  });

  it("lists the releases that gained or lost use cases", () => {
    const before = addRelease(sampleWhat()).what;
    expect(releasesWithChangedUseCases(before, placeInRelease(before, "UC-01", "REL-02"))).toEqual(["REL-01", "REL-02"]);
  });
});
