import { oneLine } from "./markdown";
import { orderForTasks } from "./plan";
import type { Capability, What } from "./types";

const cites = (text: string, id: string) => new RegExp(`\\b${id}\\b`).test(text);

/** A requirement belongs to a use case that it cites, except another use case's own requirement, which may name it as a dependency. */
const belongsTo = (requirement: { name: string; text: string }, id: string) => {
  const own = /^(UC-\d+):/.exec(requirement.name)?.[1];
  return own ? own === id : cites(requirement.text, id);
};

/**
 * tasks.md for the exported change: one group per confirmed use case, release
 * by release in the map's order (a use case after those it depends on), then
 * the use cases not planned, then the requirements no use case covers, then the
 * checks. Every task is an unchecked box that says how it is verified, as OpenSpec tracks it.
 */
export function renderTasks(what: What, capabilities: Capability[]): string {
  const useCases = orderForTasks(what).flatMap((g) => g.useCases.map((useCase) => ({ useCase, label: g.label })));
  const requirements = capabilities.flatMap((c) => c.requirements.map((r) => ({ capability: c.id, ...r })));
  const covered = new Set<string>();
  const groups: string[] = [];

  const group = (title: string, tasks: string[]) => {
    const n = groups.length + 1;
    groups.push(`## ${n}. ${title}\n\n${tasks.map((t, i) => `- [ ] ${n}.${i + 1} ${t}`).join("\n")}`);
  };

  for (const { useCase, label } of useCases) {
    const own = requirements.filter((r) => belongsTo(r, useCase.id));
    own.forEach((r) => covered.add(`${r.capability}/${r.name}`));
    group(`${useCase.id}: ${oneLine(useCase.name)} (${label})`, [
      ...own.map((r) => `Implement "${oneLine(r.name)}" (${r.capability}) and verify its scenarios pass as tests`),
      ...useCase.businessRules.map((id) => `Enforce ${id} where ${useCase.id} applies it and verify a test named after ${id} passes`),
      `Verify the ${useCase.id} main flow end to end`,
    ]);
  }

  // A rule a use case applies already has its task in that use case's group.
  const applied = new Set(useCases.flatMap(({ useCase }) => useCase.businessRules));
  const appliedRule = (name: string) => applied.has(/^(BR-\d+):/.exec(name)?.[1] ?? "");
  const rest = requirements.filter((r) => !covered.has(`${r.capability}/${r.name}`) && !appliedRule(r.name));
  if (rest.length) group("Other requirements", rest.map((r) => `Implement "${oneLine(r.name)}" (${r.capability}) and verify its scenarios pass as tests`));

  group("Checks", [
    `Run \`openspec validate ${what.changeName} --strict\` and verify it passes`,
    "Run the tests and verify they all pass",
    // Both export modes carry the same OpenSpec content, so this check is worded for either.
    "When the repository has `scripts/check-coverage.mjs`, run it and verify every UC, BR and AR has a test",
  ]);

  return `# Tasks: ${oneLine(what.proposal.title)}\n\n${groups.join("\n\n")}\n`;
}
