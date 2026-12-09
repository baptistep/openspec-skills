import type { Release, UseCase, UseCaseStatus, What } from "./types";

/**
 * The release plan: which use cases are settled, which release each ships in,
 * and in what order they get built. Everything here is computed without AI.
 */

/** Core, Optional and Later are settled; To confirm and To delete are work in progress. */
export const isConfirmed = (u: Pick<UseCase, "status">) => u.status === "core" || u.status === "optional" || u.status === "later";

export const isWorkInProgress = (u: Pick<UseCase, "status">) => !isConfirmed(u);

/** The What the plan is built from: only the confirmed use cases. */
export const confirmedWhat = (what: What): What => ({ ...what, useCases: what.useCases.filter(isConfirmed) });

export const releaseIndex = (what: What, releaseId: string | null): number =>
  releaseId ? what.releases.findIndex((r) => r.id === releaseId) : -1;

/** "Release 1" for the first, the next release. */
export const releaseName = (index: number) => `Release ${index + 1}`;

export function releaseLabel(what: What, releaseId: string | null): string {
  const index = releaseIndex(what, releaseId);
  return index < 0 ? "Not planned" : releaseName(index);
}

export const plannedIn = (what: What, releaseId: string): UseCase[] => what.useCases.filter((u) => u.release === releaseId);

/** The confirmed use cases planned in no release. */
export const notPlanned = (what: What): UseCase[] => what.useCases.filter((u) => isConfirmed(u) && releaseIndex(what, u.release) < 0);

/**
 * The plan never holds work in progress, a release or step that doesn't exist,
 * or a dependency on a use case that doesn't exist or on itself.
 */
export function normalizePlan(what: What): What {
  const ids = new Set(what.useCases.map((u) => u.id));
  const releases = new Set(what.releases.map((r) => r.id));
  const steps = new Set(what.journey.map((s) => s.id));
  let changed = false;
  const useCases = what.useCases.map((u) => {
    const release = isConfirmed(u) && u.release && releases.has(u.release) ? u.release : null;
    const step = u.step && steps.has(u.step) ? u.step : null;
    const dependsOn = [...new Set(u.dependsOn)].filter((d) => d !== u.id && ids.has(d));
    if (release === u.release && step === u.step && dependsOn.length === u.dependsOn.length) return u;
    changed = true;
    return { ...u, release, step, dependsOn };
  });
  return changed ? { ...what, useCases } : what;
}

export type PlanWarning = {
  useCase: string;
  kind: "plannedBefore" | "unplannedDependency" | "cycle";
  /** The dependency involved, for plannedBefore and unplannedDependency. */
  dependency?: string;
  message: string;
};

/** The use cases caught in a dependency cycle. */
function inCycles(useCases: UseCase[]): Set<string> {
  const deps = new Map(useCases.map((u) => [u.id, u.dependsOn]));
  const cyclic = new Set<string>();
  for (const start of deps.keys()) {
    const seen = new Set<string>();
    const stack = [...(deps.get(start) ?? [])];
    while (stack.length) {
      const id = stack.pop()!;
      if (id === start) {
        cyclic.add(start);
        break;
      }
      if (seen.has(id)) continue;
      seen.add(id);
      stack.push(...(deps.get(id) ?? []));
    }
  }
  return cyclic;
}

/**
 * Dependency problems on the map: a use case planned before something it
 * depends on, planned while a dependency isn't planned, or in a cycle. They
 * warn; they never block a move or an export.
 */
export function planWarnings(what: What): PlanWarning[] {
  const byId = new Map(what.useCases.map((u) => [u.id, u]));
  const cyclic = inCycles(what.useCases);
  const warnings: PlanWarning[] = [];
  for (const u of what.useCases) {
    const at = releaseIndex(what, u.release);
    if (at >= 0) {
      for (const id of u.dependsOn) {
        const dependency = byId.get(id);
        if (!dependency) continue;
        const depAt = isConfirmed(dependency) ? releaseIndex(what, dependency.release) : -1;
        if (depAt < 0) {
          const where = isConfirmed(dependency) ? "isn't planned" : "is still to confirm";
          warnings.push({ useCase: u.id, kind: "unplannedDependency", dependency: id, message: `${u.id} is in ${releaseName(at)}, but ${id}, which it depends on, ${where}.` });
        } else if (depAt > at) {
          warnings.push({ useCase: u.id, kind: "plannedBefore", dependency: id, message: `${u.id} is planned before ${id}, which it depends on.` });
        }
      }
    }
    if (cyclic.has(u.id)) warnings.push({ useCase: u.id, kind: "cycle", message: `${u.id} is in a circular dependency.` });
  }
  return warnings;
}

/** The journey's order, then the map's: unsorted use cases come after every step. */
function journeyOrder(what: What, group: UseCase[]): UseCase[] {
  const at = (u: UseCase) => {
    const i = what.journey.findIndex((s) => s.id === u.step);
    return i < 0 ? what.journey.length : i;
  };
  return group.map((u, i) => ({ u, i })).sort((a, b) => at(a.u) - at(b.u) || a.i - b.i).map(({ u }) => u);
}

/**
 * Journey order, except that a use case comes after the ones it depends on in
 * the same group. Dependencies outside the group, and cycles, keep that order.
 */
function dependencyOrder(group: UseCase[]): UseCase[] {
  const inGroup = new Set(group.map((u) => u.id));
  const placed = new Set<string>();
  const ordered: UseCase[] = [];
  const remaining = [...group];
  while (remaining.length) {
    const next = remaining.findIndex((u) => u.dependsOn.every((d) => !inGroup.has(d) || placed.has(d)));
    const [u] = remaining.splice(next < 0 ? 0 : next, 1);
    placed.add(u.id);
    ordered.push(u);
  }
  return ordered;
}

/** The order to build in: each release in turn, then the use cases not planned, each in journey order; work in progress is left out. */
export function orderForTasks(what: What): { release: Release | null; label: string; useCases: UseCase[] }[] {
  const groups = what.releases.map((release, i) => ({ release, label: releaseName(i), useCases: dependencyOrder(journeyOrder(what, plannedIn(what, release.id).filter(isConfirmed))) }));
  const rest = dependencyOrder(journeyOrder(what, notPlanned(what)));
  return [...groups, ...(rest.length ? [{ release: null, label: "Not planned", useCases: rest }] : [])].filter((g) => g.useCases.length > 0);
}

export const toDelete = (what: What): UseCase[] => what.useCases.filter((u) => u.status === "toDelete");

/**
 * Deletes the use cases set to To delete, as the specs are updated: each name
 * becomes a non-goal, so the direction says it is out of scope and the next
 * update doesn't bring it back, and no use case depends on it any more.
 */
export function applyDeletions(what: What): What {
  const leaving = toDelete(what);
  if (leaving.length === 0) return what;
  const gone = new Set(leaving.map((u) => u.id));
  const nonGoals = [...what.brief.nonGoals];
  for (const u of leaving) {
    const name = u.name.trim();
    if (name && !nonGoals.some((g) => g.trim().toLowerCase() === name.toLowerCase())) nonGoals.push(name);
  }
  return {
    ...what,
    brief: { ...what.brief, nonGoals },
    useCases: what.useCases.filter((u) => !gone.has(u.id)).map((u) => (u.dependsOn.some((d) => gone.has(d)) ? { ...u, dependsOn: u.dependsOn.filter((d) => !gone.has(d)) } : u)),
  };
}

/**
 * What the levels below behaviour read from the use cases: their content and
 * whether they are settled. Order, releases, dependencies and Core/Optional/Later
 * are left out, so changing only those doesn't rewrite the data and engineering levels.
 */
export function scopeOf(what: What): unknown {
  const collapsed = (status: UseCaseStatus) => (isConfirmed({ status }) ? "confirmed" : status);
  return [...what.useCases]
    .sort((a, b) => a.id.localeCompare(b.id))
    .map((u) => ({
      id: u.id,
      name: u.name,
      primaryActor: u.primaryActor,
      preconditions: u.preconditions,
      mainFlow: u.mainFlow,
      alternateFlows: u.alternateFlows,
      postconditions: u.postconditions,
      businessRules: u.businessRules,
      entities: u.entities,
      status: collapsed(u.status),
    }));
}

/** The plan as the user arranges it: order, statuses, releases and dependencies. */
export function planOf(what: What): unknown {
  return { order: what.useCases.map((u) => [u.id, u.status, u.release, u.dependsOn, u.step]), releases: what.releases, journey: what.journey };
}

/** The releases whose use cases differ between two versions of the What. */
export function releasesWithChangedUseCases(before: What, after: What): string[] {
  const members = (what: What, id: string) => what.useCases.filter((u) => u.release === id).map((u) => u.id).sort().join(",");
  return after.releases.filter((r) => members(before, r.id) !== members(after, r.id)).map((r) => r.id);
}
