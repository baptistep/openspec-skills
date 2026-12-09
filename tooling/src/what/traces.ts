import { confirmedWhat } from "./plan";
import type { What } from "./types";

/**
 * Which items above each item serves, as the cascade wrote them. Kept in the
 * browser with the project to check consistency; never exported.
 */
export type Traces = {
  /** For each outcome the proposal promises (a "What it makes possible" item), the use cases that deliver it. */
  delivers: { outcome: string; useCases: string[] }[];
  /** For each entity (by name), system (by name) and autonomy rule (by id), the use cases it serves. */
  serves: { item: string; kind: "entity" | "system" | "autonomy"; useCases: string[] }[];
};

export const emptyTraces = (): Traces => ({ delivers: [], serves: [] });

const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

/** Outcomes and use cases that don't trace to each other. Plain sentences, usable as retry instructions and gaps. */
export function behaviourProblems(what: What, delivers: Traces["delivers"]): string[] {
  const ids = new Set(what.useCases.map((u) => u.id));
  const problems: string[] = [];
  for (const outcome of what.proposal.whatChanges.filter((o) => o.trim())) {
    const trace = delivers.find((d) => same(d.outcome, outcome));
    if (!trace || !trace.useCases.some((id) => ids.has(id))) problems.push(`No use case delivers this outcome of the proposal: "${outcome}".`);
  }
  const delivering = new Set(delivers.flatMap((d) => d.useCases));
  for (const u of what.useCases) {
    if (!delivering.has(u.id)) problems.push(`${u.id} "${u.name}" delivers none of the outcomes in the proposal.`);
  }
  return problems;
}

/** Entities, systems and autonomy rules that serve no use case. */
export function dataProblems(what: What, serves: Traces["serves"]): string[] {
  const ids = new Set(what.useCases.map((u) => u.id));
  const serving = (kind: Traces["serves"][number]["kind"], item: string) =>
    serves.some((s) => s.kind === kind && same(s.item, item) && s.useCases.some((id) => ids.has(id)));
  return [
    ...what.entities.filter((e) => !serving("entity", e.name)).map((e) => `The entity "${e.name}" serves no use case.`),
    ...what.systems.filter((s) => !serving("system", s.name)).map((s) => `The system "${s.name}" serves no use case.`),
    ...what.autonomyRules.filter((r) => !serving("autonomy", r.id)).map((r) => `${r.id} "${r.action}" serves no use case.`),
  ];
}

export type TraceGap =
  | { kind: "useCase"; id: string; message: string }
  | { kind: "outcome"; outcome: string; message: string };

/**
 * What the map reports when the specs drift from the direction: a use case the
 * direction doesn't cover, or an outcome no use case delivers. The top stays in
 * charge, so these are gaps for the user, never silent rewrites of the direction.
 */
export function traceGaps(what: What, traces: Traces | undefined): TraceGap[] {
  if (!traces || traces.delivers.length === 0) return [];
  // The plan is the confirmed use cases: work in progress neither needs the direction nor delivers it yet.
  const plan = confirmedWhat(what);
  const confirmed = new Set(plan.useCases.map((u) => u.id));
  const all = new Set(what.useCases.map((u) => u.id));
  const delivering = new Set(traces.delivers.flatMap((d) => d.useCases));
  const outcomes = what.proposal.whatChanges.filter((o) => o.trim());
  const deliveredBy = (o: string, ids: Set<string>) => traces.delivers.some((d) => same(d.outcome, o) && d.useCases.some((id) => ids.has(id)));
  return [
    ...plan.useCases
      .filter((u) => !delivering.has(u.id))
      .map((u) => ({ kind: "useCase" as const, id: u.id, message: `${u.id} isn't covered by the direction.` })),
    ...outcomes
      .filter((o) => !deliveredBy(o, confirmed))
      .map((o) => ({ kind: "outcome" as const, outcome: o, message: deliveredBy(o, all) ? `Nothing confirmed delivers: ${o}` : `Nothing delivers: ${o}` })),
  ];
}
