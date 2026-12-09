import { confirmedWhat } from "./plan";
import { needsAutonomyRules, type What } from "./types";

export type IssueLocation =
  | { section: "brief" }
  | { section: "proposal" }
  /** The story map, with a use case selected when the issue is about one card. */
  | { section: "map"; useCase?: string }
  | { section: "useCase"; id: string }
  | { section: "businessRule"; id: string }
  | { section: "entity"; name: string }
  | { section: "relationships" }
  | { section: "system"; index: number }
  | { section: "autonomy" }
  | { section: "capability"; id: string; requirement?: string };

export type Issue = { message: string; location: IssueLocation };

export type Completeness = { complete: boolean; issues: Issue[] };

const REQUIREMENT_MAX_CHARS = 500;
const PURPOSE_MIN_CHARS = 50;

const blank = (value: string) => value.trim().length === 0;
/** Sentences in a text: ends of sentence followed by more text, plus the last one. */
const sentenceCount = (text: string) => (blank(text) ? 0 : text.trim().split(/(?<=[.!?])\s+(?=\S)/).length);
const sameName = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

/** Turns [condition, message] pairs into issues at one location. */
const issuesAt = (location: IssueLocation, checks: [boolean, string][]): Issue[] =>
  checks.filter(([failed]) => failed).map(([, message]) => ({ message, location }));

function briefIssues(what: What): Issue[] {
  return issuesAt({ section: "brief" }, [
    [blank(what.brief.forWhom), "Say who the product is for."],
    [blank(what.brief.valueProp), "Say why people would choose it over what they do today."],
  ]);
}

/** Use cases exist but none ships first; the fix is on the use cases, so it links to the first one. */
function releaseIssues(what: What): Issue[] {
  const plan = confirmedWhat(what);
  const first = what.releases[0];
  if (plan.useCases.length === 0 || (first && plan.useCases.some((u) => u.release === first.id))) return [];
  return [{ message: "The next release is empty: plan at least one confirmed use case in Release 1.", location: { section: "map" } }];
}

function proposalIssues(what: What): Issue[] {
  return issuesAt({ section: "proposal" }, [
    [blank(what.proposal.title), "The project needs a name."],
    [blank(what.proposal.why), "Explain why this agent is needed."],
    [what.proposal.whatChanges.length === 0, "List at least one thing the product will make possible."],
    [sentenceCount(what.proposal.vision) > 1, "Write the vision as one sentence that says who is better off and how."],
  ]);
}

/** Only confirmed use cases are checked: work in progress may be unfinished and doesn't block export. */
function issuesInUseCases(full: What): Issue[] {
  const what = confirmedWhat(full);
  const ruleIds = new Set(what.businessRules.map((r) => r.id));
  const issues: Issue[] = [];
  if (what.useCases.length === 0) {
    issues.push({ message: full.useCases.length ? "Confirm at least one use case." : "Add at least one use case.", location: full.useCases.length ? { section: "map" } : { section: "proposal" } });
  }
  for (const u of what.useCases) {
    const at = { section: "useCase", id: u.id } as const;
    if (blank(u.name)) issues.push({ message: `${u.id} needs a name.`, location: at });
    if (blank(u.primaryActor)) issues.push({ message: `${u.id} has no primary actor: say who starts it.`, location: at });
    if (u.mainFlow.length === 0) issues.push({ message: `${u.id} has no main flow: add at least one step.`, location: at });
    for (const ruleId of u.businessRules) {
      if (!ruleIds.has(ruleId)) {
        issues.push({ message: `${u.id} refers to ${ruleId}, which doesn't exist.`, location: at });
      }
    }
    for (const entity of u.entities) {
      if (!what.entities.some((e) => sameName(e.name, entity))) {
        issues.push({ message: `${u.id} uses "${entity}", which isn't in the entity model.`, location: at });
      }
    }
  }
  return issues;
}

function ruleIssues(what: What): Issue[] {
  return what.businessRules.flatMap((r) =>
    issuesAt({ section: "businessRule", id: r.id }, [
      [blank(r.name), `${r.id} needs a short name.`],
      [blank(r.text), `${r.id} needs a description of the rule.`],
    ]),
  );
}

function entityIssues(what: What): Issue[] {
  const issues: Issue[] = [];
  what.entities.forEach((e, index) => {
    const at = { section: "entity", name: e.name } as const;
    if (blank(e.name)) issues.push({ message: `Entity #${index + 1} needs a name.`, location: at });
    else if (sameName(e.name, "Relationships")) {
      issues.push({ message: `"Relationships" is reserved; rename this entity.`, location: at });
    } else if (what.entities.findIndex((other) => sameName(other.name, e.name)) !== index) {
      issues.push({ message: `There are two entities named "${e.name}".`, location: at });
    }
  });
  for (const r of what.relationships) {
    for (const end of [r.from, r.to]) {
      if (!what.entities.some((e) => sameName(e.name, end))) {
        issues.push({
          message: `A relationship uses "${end}", which isn't in the entity model.`,
          location: { section: "relationships" },
        });
      }
    }
  }
  return issues;
}

function systemIssues(what: What): Issue[] {
  return what.systems.flatMap((s, index) => {
    const label = blank(s.name) ? `System #${index + 1}` : `"${s.name}"`;
    return issuesAt({ section: "system", index }, [
      [blank(s.name), `${label} needs a name.`],
      [blank(s.needs), `Say what the product needs from ${label}.`],
    ]);
  });
}

/**
 * A product that drafts or acts needs rules for how far it may go, covering
 * every system it acts in. One that doesn't has no use for them.
 */
function autonomyIssues(what: What): Issue[] {
  const at = { section: "autonomy" } as const;
  if (!needsAutonomyRules(what.product)) {
    return issuesAt(at, [
      [
        what.autonomyRules.length > 0,
        "This product takes no actions in other systems, so its autonomy rules aren't used. Remove them, or change how far it goes.",
      ],
    ]);
  }
  const mentions = (name: string) =>
    what.autonomyRules.some((r) => sameName(r.system, name) || r.action.toLowerCase().includes(name.trim().toLowerCase()));
  return [
    ...issuesAt(at, [[what.autonomyRules.length === 0, "This product drafts or acts: add at least one autonomy rule."]]),
    ...what.autonomyRules.flatMap((r) =>
      issuesAt(at, [
        [blank(r.action), `${r.id} needs an action.`],
        [blank(r.system), `${r.id} needs the system the action happens in.`],
      ]),
    ),
    ...what.systems
      .filter((s) => s.role === "acts" && !blank(s.name) && !mentions(s.name))
      .map((s) => ({ message: `No autonomy rule mentions "${s.name}", where the product acts.`, location: at })),
  ];
}

/** Mirrors `openspec validate --strict` for requirement specs, plus scenario completeness. */
function capabilityIssues(what: What): Issue[] {
  const issues: Issue[] = [];
  if (what.capabilities.length === 0) {
    issues.push({ message: "Add at least one requirement spec.", location: { section: "proposal" } });
  }
  for (const c of what.capabilities) {
    const at = { section: "capability", id: c.id } as const;
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(c.id)) {
      issues.push({ message: `"${c.id}" must use lowercase words separated by dashes.`, location: at });
    }
    if (c.purpose.trim().length < PURPOSE_MIN_CHARS) {
      issues.push({ message: `Describe what "${c.id}" is for in at least ${PURPOSE_MIN_CHARS} characters.`, location: at });
    }
    if (c.requirements.length === 0) {
      issues.push({ message: `"${c.id}" has no requirements.`, location: at });
    }
    c.requirements.forEach((req, index) => {
      const label = blank(req.name) ? `Requirement #${index + 1}` : `"${req.name}"`;
      const where = { ...at, requirement: req.name };
      if (blank(req.name)) issues.push({ message: `${label} in "${c.id}" needs a name.`, location: where });
      else if (c.requirements.findIndex((other) => sameName(other.name, req.name)) !== index) {
        issues.push({ message: `${label} appears twice in "${c.id}".`, location: where });
      }
      if (!/\b(SHALL|MUST)\b/.test(req.text)) {
        issues.push({ message: `${label} must say what the product SHALL or MUST do.`, location: where });
      }
      if (req.text.length > REQUIREMENT_MAX_CHARS) {
        issues.push({
          message: `${label} is longer than ${REQUIREMENT_MAX_CHARS} characters; split it or move details into scenarios.`,
          location: where,
        });
      }
      if (req.scenarios.length === 0) {
        issues.push({ message: `${label} needs at least one scenario.`, location: where });
      }
      req.scenarios.forEach((s, sIndex) => {
        const sLabel = blank(s.name) ? `scenario #${sIndex + 1}` : `scenario "${s.name}"`;
        if (blank(s.name)) issues.push({ message: `In ${label}, ${sLabel} needs a name.`, location: where });
        if (blank(s.when)) issues.push({ message: `In ${label}, ${sLabel} needs a WHEN.`, location: where });
        if (blank(s.then)) issues.push({ message: `In ${label}, ${sLabel} needs a THEN.`, location: where });
      });
    });
  }
  return issues;
}

export function checkCompleteness(what: What): Completeness {
  const issues = [
    ...briefIssues(what),
    ...proposalIssues(what),
    ...issuesInUseCases(what),
    ...releaseIssues(what),
    ...ruleIssues(what),
    ...entityIssues(what),
    ...systemIssues(what),
    ...autonomyIssues(what),
    ...capabilityIssues(what),
  ];
  return { complete: issues.length === 0, issues };
}
