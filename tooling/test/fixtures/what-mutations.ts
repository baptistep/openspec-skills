import type { What } from "../../src/what/types";

/** Named ways to break a complete What; shared by completeness and CLI parity tests. */
export const mutations: Record<string, (w: What) => void> = {
  "use case without primary actor": (w) => { w.useCases[0].primaryActor = ""; },
  "use case without main flow": (w) => { w.useCases[0].mainFlow = []; },
  "missing business rule": (w) => { w.useCases[0].businessRules.push("BR-07"); },
  "missing entity": (w) => { w.useCases[0].entities.push("Employee Record"); },
  "relationship to unknown entity": (w) => { w.relationships[0].to = "Chapter"; },
  "rule without text": (w) => { w.businessRules[0].text = ""; },
  "duplicate entity": (w) => { w.entities[1].name = w.entities[0].name; },
  "no use cases": (w) => { w.useCases = []; },
  "empty why": (w) => { w.proposal.why = ""; },
  "no capabilities": (w) => { w.capabilities = []; },
  "capability without requirements": (w) => { w.capabilities[0].requirements = []; },
  "requirement without scenario": (w) => { w.capabilities[0].requirements[0].scenarios = []; },
  "requirement without SHALL or MUST": (w) => { w.capabilities[0].requirements[0].text = "The agent answers questions."; },
  "requirement over 500 characters": (w) => { w.capabilities[0].requirements[0].text = `The agent SHALL ${"x".repeat(500)}`; },
  "duplicate requirement": (w) => { w.capabilities[0].requirements[1].name = w.capabilities[0].requirements[0].name; },
  "scenario without THEN": (w) => { w.capabilities[0].requirements[0].scenarios[0].then = ""; },
  "short purpose": (w) => { w.capabilities[0].purpose = "Too short."; },
};
