import { idNumber } from "./ids";
import { confirmedWhat } from "./plan";
import { oneLine } from "./markdown";
import type { BusinessRule, Capability, Requirement, Scenario, UseCase, What } from "./types";

/** Requirements folded from use cases and business rules are named after their identifier, so import can drop them. */
export const FOLDED_REQUIREMENT = /^(UC|BR)-\d+:/;
export const BUSINESS_RULES_CAPABILITY = "business-rules";
export const USE_CASES_CAPABILITY = "use-cases";

const byId = <T extends { id: string }>(items: T[]) => [...items].sort((a, b) => idNumber(a.id) - idNumber(b.id));
const truncate = (text: string, max: number) => (text.length > max ? `${text.slice(0, max - 1)}…` : text);
const lowerFirst = (text: string) => text.charAt(0).toLowerCase() + text.slice(1);
const joined = (items: string[], fallback: string) => items.map((i) => oneLine(i).replace(/\.$/, "")).filter(Boolean).join("; ") || fallback;

/** A use case as a requirement: what it lets its actor do, with its main and alternate flows as scenarios. */
function requirementForUseCase(useCase: UseCase): Requirement {
  const refs = [useCase.id, ...useCase.businessRules].join(", ");
  const actor = oneLine(useCase.primaryActor) || "the user";
  const main: Scenario = {
    name: "Main flow",
    when: `${lowerFirst(joined(useCase.preconditions, "the use case starts"))}, and ${lowerFirst(joined(useCase.mainFlow.slice(0, 1), "it begins"))}`,
    then: lowerFirst(joined(useCase.postconditions, joined(useCase.mainFlow.slice(-1), "the use case is complete"))),
  };
  const alternates = useCase.alternateFlows.map((flow) => ({
    name: oneLine(`${flow.id}. ${flow.title}`),
    when: lowerFirst(oneLine(flow.title)) || "the alternate case happens",
    then: lowerFirst(joined(flow.steps, "the use case continues as described")),
  }));
  return {
    name: `${useCase.id}: ${oneLine(useCase.name)}`,
    text: `The product SHALL let ${actor} ${lowerFirst(oneLine(useCase.name)) || "complete this use case"} (${refs}).${
      useCase.dependsOn.length ? ` It depends on ${useCase.dependsOn.join(", ")}.` : ""
    }`,
    scenarios: [main, ...alternates],
  };
}

/** A business rule as a requirement, checked when the first use case that applies it runs. */
function ruleRequirement(rule: BusinessRule, useCases: UseCase[]): Requirement {
  const user = byId(useCases).find((u) => u.businessRules.includes(rule.id));
  return {
    name: `${rule.id}: ${oneLine(rule.name)}`,
    // OpenSpec flags requirement text over 500 characters; the scenario keeps the rule in full.
    text: `The product MUST respect this rule: ${truncate(oneLine(rule.text) || oneLine(rule.name), 400)}`,
    scenarios: [
      {
        name: "Rule applies",
        when: user ? `${user.id} (${oneLine(user.name)}) runs` : "the product handles anything the rule covers",
        then: lowerFirst(oneLine(rule.text) || oneLine(rule.name)),
      },
    ],
  };
}

/** The drafted capability whose requirements cite a use case most often, or null when none does. */
function homeOf(useCase: UseCase, capabilities: Capability[]): string | null {
  const cite = new RegExp(`\\b${useCase.id}\\b`);
  let best: { id: string; count: number } | null = null;
  for (const c of capabilities) {
    const count = c.requirements.filter((r) => cite.test(r.text)).length;
    if (count > 0 && (!best || count > best.count)) best = { id: c.id, count };
  }
  return best?.id ?? null;
}

/**
 * The specs as exported, from the confirmed use cases only: the drafted
 * capabilities, each use case added as a
 * requirement to the capability that cites it most (or to `use-cases`), and
 * the business rules as a `business-rules` capability. Use cases and rules
 * keep their identifiers, so tests and tasks can trace back to them.
 */
export function foldedCapabilities(full: What): Capability[] {
  const what = confirmedWhat(full);
  const capabilities = what.capabilities.map((c) => ({ ...c, requirements: [...c.requirements] }));
  const homeless: Requirement[] = [];
  for (const useCase of byId(what.useCases)) {
    const home = capabilities.find((c) => c.id === homeOf(useCase, what.capabilities));
    (home ? home.requirements : homeless).push(requirementForUseCase(useCase));
  }
  const folded: Capability[] = [];
  if (homeless.length) {
    folded.push({ id: USE_CASES_CAPABILITY, purpose: "The product's use cases that no other requirement covers, each with its main and alternate flows as scenarios.", requirements: homeless });
  }
  if (what.businessRules.length) {
    folded.push({
      id: BUSINESS_RULES_CAPABILITY,
      purpose: "The business rules the product must always respect, each checked where a use case applies it.",
      requirements: byId(what.businessRules).map((r) => ruleRequirement(r, what.useCases)),
    });
  }
  // A drafted capability that already has a folded capability's name takes its requirements instead.
  for (const extra of folded) {
    const same = capabilities.find((c) => c.id === extra.id);
    if (same) same.requirements.push(...extra.requirements);
    else capabilities.push(extra);
  }
  return capabilities;
}
