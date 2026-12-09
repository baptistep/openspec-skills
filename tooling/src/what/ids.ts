import { isConfirmed } from "./plan";
import type { AutonomyRule, BusinessRule, JourneyStep, Release, UseCase, UseCaseStatus, What } from "./types";

export const formatId = (prefix: "UC" | "BR" | "AR" | "REL" | "STEP", n: number) =>
  `${prefix}-${String(n).padStart(2, "0")}`;

export const idNumber = (id: string): number => {
  const match = /^(?:UC|BR|AR|REL|STEP)-(\d+)$/.exec(id);
  return match ? Number(match[1]) : 0;
};

const maxNumber = (ids: string[]) => ids.reduce((max, id) => Math.max(max, idNumber(id)), 0);

/**
 * Counters only ever move forward: they stay above every id that exists now,
 * and above every id handed out before (which may since have been deleted).
 */
export function reconcileCounters(what: What): What {
  return {
    ...what,
    counters: {
      nextUseCase: Math.max(what.counters.nextUseCase, maxNumber(what.useCases.map((u) => u.id)) + 1),
      nextBusinessRule: Math.max(
        what.counters.nextBusinessRule,
        maxNumber(what.businessRules.map((r) => r.id)) + 1,
      ),
      nextAutonomyRule: Math.max(
        what.counters.nextAutonomyRule,
        maxNumber(what.autonomyRules.map((r) => r.id)) + 1,
      ),
      nextRelease: Math.max(what.counters.nextRelease, maxNumber(what.releases.map((r) => r.id)) + 1),
      nextStep: Math.max(what.counters.nextStep, maxNumber(what.journey.map((s) => s.id)) + 1),
    },
  };
}

export function addUseCase(what: What, useCase: Omit<UseCase, "id">): { what: What; id: string } {
  const id = formatId("UC", what.counters.nextUseCase);
  return {
    id,
    what: {
      ...what,
      useCases: [...what.useCases, { ...useCase, id }],
      counters: { ...what.counters, nextUseCase: what.counters.nextUseCase + 1 },
    },
  };
}

export function addBusinessRule(
  what: What,
  rule: Omit<BusinessRule, "id">,
): { what: What; id: string } {
  const id = formatId("BR", what.counters.nextBusinessRule);
  return {
    id,
    what: {
      ...what,
      businessRules: [...what.businessRules, { ...rule, id }],
      counters: { ...what.counters, nextBusinessRule: what.counters.nextBusinessRule + 1 },
    },
  };
}

/** Edits never touch the id, whatever the patch contains. */
export function updateUseCase(what: What, id: string, patch: Partial<UseCase>): What {
  return {
    ...what,
    useCases: what.useCases.map((u) => (u.id === id ? { ...u, ...patch, id } : u)),
  };
}

export function updateBusinessRule(what: What, id: string, patch: Partial<BusinessRule>): What {
  return {
    ...what,
    businessRules: what.businessRules.map((r) => (r.id === id ? { ...r, ...patch, id } : r)),
  };
}

export const deleteUseCase = (what: What, id: string): What => ({
  ...what,
  useCases: what.useCases.filter((u) => u.id !== id),
});

export const deleteBusinessRule = (what: What, id: string): What => ({
  ...what,
  businessRules: what.businessRules.filter((r) => r.id !== id),
});

export function addAutonomyRule(what: What, rule: Omit<AutonomyRule, "id">): { what: What; id: string } {
  const id = formatId("AR", what.counters.nextAutonomyRule);
  return {
    id,
    what: {
      ...what,
      autonomyRules: [...what.autonomyRules, { ...rule, id }],
      counters: { ...what.counters, nextAutonomyRule: what.counters.nextAutonomyRule + 1 },
    },
  };
}

export function updateAutonomyRule(what: What, id: string, patch: Partial<AutonomyRule>): What {
  return {
    ...what,
    autonomyRules: what.autonomyRules.map((r) => (r.id === id ? { ...r, ...patch, id } : r)),
  };
}

export const deleteAutonomyRule = (what: What, id: string): What => ({
  ...what,
  autonomyRules: what.autonomyRules.filter((r) => r.id !== id),
});

/** A status that isn't confirmed takes the use case out of its release: work in progress is never planned. */
export function setStatus(what: What, id: string, status: UseCaseStatus): What {
  return {
    ...what,
    useCases: what.useCases.map((u) => (u.id === id ? { ...u, status, release: isConfirmed({ status }) ? u.release : null } : u)),
  };
}

/** Plans a confirmed use case in a release, or in none with null. Work in progress stays where it is. */
export function placeInRelease(what: What, id: string, release: string | null): What {
  const useCase = what.useCases.find((u) => u.id === id);
  if (!useCase || (release !== null && !isConfirmed(useCase))) return what;
  if (release !== null && !what.releases.some((r) => r.id === release)) return what;
  return updateUseCase(what, id, { release });
}

/** Moves a use case just before or after another one; the order of the array is the order of each lane. */
export function moveUseCase(what: What, id: string, anchor: string, place: "before" | "after"): What {
  if (id === anchor) return what;
  const moving = what.useCases.find((u) => u.id === id);
  const rest = what.useCases.filter((u) => u.id !== id);
  const at = rest.findIndex((u) => u.id === anchor);
  if (!moving || at < 0) return what;
  const index = place === "before" ? at : at + 1;
  return { ...what, useCases: [...rest.slice(0, index), moving, ...rest.slice(index)] };
}

export function setDependencies(what: What, id: string, dependsOn: string[]): What {
  const ids = new Set(what.useCases.map((u) => u.id));
  return updateUseCase(what, id, { dependsOn: [...new Set(dependsOn)].filter((d) => d !== id && ids.has(d)) });
}

/** A new release goes after the last one. */
export function addRelease(what: What, release: Omit<Release, "id"> = { headline: "", objectives: [], reasoning: "" }): { what: What; id: string } {
  const id = formatId("REL", what.counters.nextRelease);
  return {
    id,
    what: {
      ...what,
      releases: [...what.releases, { ...release, id }],
      counters: { ...what.counters, nextRelease: what.counters.nextRelease + 1 },
    },
  };
}

export function updateRelease(what: What, id: string, patch: Partial<Release>): What {
  return { ...what, releases: what.releases.map((r) => (r.id === id ? { ...r, ...patch, id } : r)) };
}

/** Its use cases become not planned. */
export function removeRelease(what: What, id: string): What {
  return {
    ...what,
    releases: what.releases.filter((r) => r.id !== id),
    useCases: what.useCases.map((u) => (u.release === id ? { ...u, release: null } : u)),
  };
}

/** One place earlier (-1) or later (+1); releases are numbered by position. */
export function moveRelease(what: What, id: string, by: -1 | 1): What {
  const at = what.releases.findIndex((r) => r.id === id);
  const to = at + by;
  if (at < 0 || to < 0 || to >= what.releases.length) return what;
  const releases = [...what.releases];
  [releases[at], releases[to]] = [releases[to], releases[at]];
  return { ...what, releases };
}

/** A new step goes after the last one, or right after `after`. */
export function addStep(what: What, name = "", after?: string): { what: What; id: string } {
  const id = formatId("STEP", what.counters.nextStep);
  const step: JourneyStep = { id, name };
  const at = after ? what.journey.findIndex((s) => s.id === after) + 1 : what.journey.length;
  const journey = at > 0 ? [...what.journey.slice(0, at), step, ...what.journey.slice(at)] : [...what.journey, step];
  return { id, what: { ...what, journey, counters: { ...what.counters, nextStep: what.counters.nextStep + 1 } } };
}

export function renameStep(what: What, id: string, name: string): What {
  return { ...what, journey: what.journey.map((s) => (s.id === id ? { ...s, name } : s)) };
}

/** One place earlier (-1) or later (+1) in the journey. */
export function moveStep(what: What, id: string, by: -1 | 1): What {
  const at = what.journey.findIndex((s) => s.id === id);
  const to = at + by;
  if (at < 0 || to < 0 || to >= what.journey.length) return what;
  const journey = [...what.journey];
  [journey[at], journey[to]] = [journey[to], journey[at]];
  return { ...what, journey };
}

/** Its use cases become unsorted. */
export function removeStep(what: What, id: string): What {
  return {
    ...what,
    journey: what.journey.filter((s) => s.id !== id),
    useCases: what.useCases.map((u) => (u.step === id ? { ...u, step: null } : u)),
  };
}

/** Puts a use case in a step, or in none with null. */
export function setStep(what: What, id: string, step: string | null): What {
  if (step !== null && !what.journey.some((s) => s.id === step)) return what;
  return updateUseCase(what, id, { step });
}

/**
 * "1. ", "2) ", "2a. " or "Step 3: " at the start of a step: the app numbers
 * steps itself. A bare number ("3 reminders are sent") is part of the text.
 */
const STEP_NUMBER = /^\s*(?:step\s+\d+[a-z]?[.):]?|\d+[a-z]?[.)])\s+(?=\S)/i;

export const withoutStepNumber = (step: string) => step.replace(STEP_NUMBER, "");

/** Flow steps written with their own number would show it twice, next to the app's numbering. */
export function withoutStepNumbers(what: What): What {
  return {
    ...what,
    useCases: what.useCases.map((u) => ({
      ...u,
      mainFlow: u.mainFlow.map(withoutStepNumber),
      alternateFlows: u.alternateFlows.map((f) => ({ ...f, steps: f.steps.map(withoutStepNumber) })),
    })),
  };
}
