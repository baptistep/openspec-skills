// Generated from tooling/src by 'npm run build'. Do not edit.

// src/cli.ts
import { execFileSync } from "node:child_process";
import path2 from "node:path";

// src/project.ts
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";

// src/what/plan.ts
var isConfirmed = (u) => u.status === "core" || u.status === "optional" || u.status === "later";
var confirmedWhat = (what) => ({ ...what, useCases: what.useCases.filter(isConfirmed) });
var releaseIndex = (what, releaseId) => releaseId ? what.releases.findIndex((r) => r.id === releaseId) : -1;
var releaseName = (index) => `Release ${index + 1}`;
function releaseLabel(what, releaseId) {
  const index = releaseIndex(what, releaseId);
  return index < 0 ? "Not planned" : releaseName(index);
}
var plannedIn = (what, releaseId) => what.useCases.filter((u) => u.release === releaseId);
var notPlanned = (what) => what.useCases.filter((u) => isConfirmed(u) && releaseIndex(what, u.release) < 0);
function normalizePlan(what) {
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
function journeyOrder(what, group) {
  const at = (u) => {
    const i = what.journey.findIndex((s) => s.id === u.step);
    return i < 0 ? what.journey.length : i;
  };
  return group.map((u, i) => ({ u, i })).sort((a, b) => at(a.u) - at(b.u) || a.i - b.i).map(({ u }) => u);
}
function dependencyOrder(group) {
  const inGroup = new Set(group.map((u) => u.id));
  const placed = /* @__PURE__ */ new Set();
  const ordered = [];
  const remaining = [...group];
  while (remaining.length) {
    const next = remaining.findIndex((u2) => u2.dependsOn.every((d) => !inGroup.has(d) || placed.has(d)));
    const [u] = remaining.splice(next < 0 ? 0 : next, 1);
    placed.add(u.id);
    ordered.push(u);
  }
  return ordered;
}
function orderForTasks(what) {
  const groups = what.releases.map((release, i) => ({ release, label: releaseName(i), useCases: dependencyOrder(journeyOrder(what, plannedIn(what, release.id).filter(isConfirmed))) }));
  const rest = dependencyOrder(journeyOrder(what, notPlanned(what)));
  return [...groups, ...rest.length ? [{ release: null, label: "Not planned", useCases: rest }] : []].filter((g) => g.useCases.length > 0);
}
var toDelete = (what) => what.useCases.filter((u) => u.status === "toDelete");
function applyDeletions(what) {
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
    useCases: what.useCases.filter((u) => !gone.has(u.id)).map((u) => u.dependsOn.some((d) => gone.has(d)) ? { ...u, dependsOn: u.dependsOn.filter((d) => !gone.has(d)) } : u)
  };
}

// src/what/ids.ts
var formatId = (prefix, n) => `${prefix}-${String(n).padStart(2, "0")}`;
var idNumber = (id) => {
  const match = /^(?:UC|BR|AR|REL|STEP)-(\d+)$/.exec(id);
  return match ? Number(match[1]) : 0;
};
var maxNumber = (ids) => ids.reduce((max, id) => Math.max(max, idNumber(id)), 0);
function reconcileCounters(what) {
  return {
    ...what,
    counters: {
      nextUseCase: Math.max(what.counters.nextUseCase, maxNumber(what.useCases.map((u) => u.id)) + 1),
      nextBusinessRule: Math.max(
        what.counters.nextBusinessRule,
        maxNumber(what.businessRules.map((r) => r.id)) + 1
      ),
      nextAutonomyRule: Math.max(
        what.counters.nextAutonomyRule,
        maxNumber(what.autonomyRules.map((r) => r.id)) + 1
      ),
      nextRelease: Math.max(what.counters.nextRelease, maxNumber(what.releases.map((r) => r.id)) + 1),
      nextStep: Math.max(what.counters.nextStep, maxNumber(what.journey.map((s) => s.id)) + 1)
    }
  };
}

// src/what/markdown.ts
var oneLine = (text2) => text2.replace(/\s+/g, " ").trim();
var paragraphs = (text2) => text2.replace(/\r\n/g, "\n").trim().split("\n").map((line) => /^\s*#/.test(line) ? line.replace("#", "\\#") : line.trimEnd()).join("\n").replace(/\n{3,}/g, "\n\n");
var unescapeParagraphs = (text2) => text2.split("\n").map((line) => line.replace(/^(\s*)\\#/, "$1#")).join("\n").trim();
var NONE = "_None._";
var bulletList = (items) => items.length ? items.map((item) => `- ${oneLine(item)}`).join("\n") : NONE;
var numberedList = (items) => items.length ? items.map((item, i) => `${i + 1}. ${oneLine(item)}`).join("\n") : NONE;
var slugify = (text2, max = 40) => text2.toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, max).replace(/-+$/g, "") || "item";
var mermaidLabel = (text2) => oneLine(text2).replace(/"/g, "#quot;");
var mermaidId = (text2) => oneLine(text2).normalize("NFKD").replace(/[̀-ͯ]/g, "").replace(/[^A-Za-z0-9]+/g, "_").replace(/^_+|_+$/g, "").toUpperCase() || "ITEM";

// src/what/fold.ts
var FOLDED_REQUIREMENT = /^(UC|BR)-\d+:/;
var BUSINESS_RULES_CAPABILITY = "business-rules";
var USE_CASES_CAPABILITY = "use-cases";
var byId = (items) => [...items].sort((a, b) => idNumber(a.id) - idNumber(b.id));
var truncate = (text2, max) => text2.length > max ? `${text2.slice(0, max - 1)}\u2026` : text2;
var lowerFirst = (text2) => text2.charAt(0).toLowerCase() + text2.slice(1);
var joined = (items, fallback) => items.map((i) => oneLine(i).replace(/\.$/, "")).filter(Boolean).join("; ") || fallback;
function requirementForUseCase(useCase) {
  const refs = [useCase.id, ...useCase.businessRules].join(", ");
  const actor = oneLine(useCase.primaryActor) || "the user";
  const main2 = {
    name: "Main flow",
    when: `${lowerFirst(joined(useCase.preconditions, "the use case starts"))}, and ${lowerFirst(joined(useCase.mainFlow.slice(0, 1), "it begins"))}`,
    then: lowerFirst(joined(useCase.postconditions, joined(useCase.mainFlow.slice(-1), "the use case is complete")))
  };
  const alternates = useCase.alternateFlows.map((flow) => ({
    name: oneLine(`${flow.id}. ${flow.title}`),
    when: lowerFirst(oneLine(flow.title)) || "the alternate case happens",
    then: lowerFirst(joined(flow.steps, "the use case continues as described"))
  }));
  return {
    name: `${useCase.id}: ${oneLine(useCase.name)}`,
    text: `The product SHALL let ${actor} ${lowerFirst(oneLine(useCase.name)) || "complete this use case"} (${refs}).${useCase.dependsOn.length ? ` It depends on ${useCase.dependsOn.join(", ")}.` : ""}`,
    scenarios: [main2, ...alternates]
  };
}
function ruleRequirement(rule, useCases) {
  const user = byId(useCases).find((u) => u.businessRules.includes(rule.id));
  return {
    name: `${rule.id}: ${oneLine(rule.name)}`,
    // OpenSpec flags requirement text over 500 characters; the scenario keeps the rule in full.
    text: `The product MUST respect this rule: ${truncate(oneLine(rule.text) || oneLine(rule.name), 400)}`,
    scenarios: [
      {
        name: "Rule applies",
        when: user ? `${user.id} (${oneLine(user.name)}) runs` : "the product handles anything the rule covers",
        then: lowerFirst(oneLine(rule.text) || oneLine(rule.name))
      }
    ]
  };
}
function homeOf(useCase, capabilities) {
  const cite = new RegExp(`\\b${useCase.id}\\b`);
  let best = null;
  for (const c of capabilities) {
    const count = c.requirements.filter((r) => cite.test(r.text)).length;
    if (count > 0 && (!best || count > best.count)) best = { id: c.id, count };
  }
  return best?.id ?? null;
}
function foldedCapabilities(full) {
  const what = confirmedWhat(full);
  const capabilities = what.capabilities.map((c) => ({ ...c, requirements: [...c.requirements] }));
  const homeless = [];
  for (const useCase of byId(what.useCases)) {
    const home = capabilities.find((c) => c.id === homeOf(useCase, what.capabilities));
    (home ? home.requirements : homeless).push(requirementForUseCase(useCase));
  }
  const folded = [];
  if (homeless.length) {
    folded.push({ id: USE_CASES_CAPABILITY, purpose: "The product's use cases that no other requirement covers, each with its main and alternate flows as scenarios.", requirements: homeless });
  }
  if (what.businessRules.length) {
    folded.push({
      id: BUSINESS_RULES_CAPABILITY,
      purpose: "The business rules the product must always respect, each checked where a use case applies it.",
      requirements: byId(what.businessRules).map((r) => ruleRequirement(r, what.useCases))
    });
  }
  for (const extra of folded) {
    const same2 = capabilities.find((c) => c.id === extra.id);
    if (same2) same2.requirements.push(...extra.requirements);
    else capabilities.push(extra);
  }
  return capabilities;
}

// src/what/types.ts
var WHAT_FORMAT_VERSION = 5;
var SCHEMA_NAME = "spec-driven";
var SCHEMA_VERSION = 3;
var EFFECT_LABELS = {
  answers: "answers",
  drafts: "drafts for a person to approve",
  acts: "acts on its own"
};
var describeAi = (product) => product.ai ? `Uses AI that ${EFFECT_LABELS[product.ai.effect]}` : "";
var PRODUCT_KIND_LABELS = {
  internal: "Internal tool, for our own team.",
  customers: "Product for customers."
};
var DIRECTION_PARTS = ["forWhom", "problem", "successMeasures", "valueProp", "currentSituation", "whyUs", "stakeholders", "vision"];
var SYSTEM_ROLES = ["starts", "knowledge", "acts", "sign-in", "payments", "other"];
var SYSTEM_ROLE_LABELS = {
  starts: "Where it starts",
  knowledge: "Where knowledge lives",
  acts: "Where it acts",
  "sign-in": "Sign-in",
  payments: "Payments",
  other: "Other system"
};
var USE_CASE_STATUSES = ["core", "optional", "later", "toConfirm", "toDelete"];
var USE_CASE_STATUS_LABELS = {
  core: "Core",
  optional: "Optional",
  later: "Later",
  toConfirm: "To confirm",
  toDelete: "To delete"
};
var AUTONOMY_LEVELS = ["alone", "approval", "never"];
var AUTONOMY_LEVEL_LABELS = {
  alone: "On its own",
  approval: "After a person approves",
  never: "Never"
};
var needsAutonomyRules = (product) => product.ai?.effect === "drafts" || product.ai?.effect === "acts";

// src/what/design.ts
var cell = (text2) => oneLine(text2).replace(/\|/g, "\\|") || "-";
function dataModel(what) {
  if (what.entities.length === 0) return NONE;
  const entities = what.entities.map((e) => {
    const attributes = e.attributes.length ? e.attributes.map((a) => `- ${oneLine(a.name)}: ${oneLine(a.description)}`).join("\n") : NONE;
    return `### ${oneLine(e.name)}
${paragraphs(e.description) || NONE}

${attributes}`;
  });
  const relationships = what.relationships.length ? what.relationships.map((r) => `- ${oneLine(r.from)} -> ${oneLine(r.to)} (${r.cardinality}): ${oneLine(r.label)}`).join("\n") : NONE;
  return `\`\`\`mermaid
${diagramOfEntities(what)}
\`\`\`

${entities.join("\n\n")}

### Relationships
${relationships}`;
}
function systems(what) {
  const named = what.systems.filter((s) => s.name.trim());
  if (named.length === 0) return `${NONE} The product connects to no external system.`;
  return SYSTEM_ROLES.filter((role) => named.some((s) => s.role === role)).map((role) => {
    const items = named.filter((s) => s.role === role).map((s) => `- **${oneLine(s.name)}:** ${oneLine(s.needs) || NONE}`);
    return `### ${SYSTEM_ROLE_LABELS[role]}
${items.join("\n")}`;
  }).join("\n\n");
}
function autonomy(what) {
  if (what.autonomyRules.length === 0) {
    return needsAutonomyRules(what.product) ? NONE : `${NONE} The product takes no actions in other systems.`;
  }
  const rows = [...what.autonomyRules].sort((a, b) => idNumber(a.id) - idNumber(b.id)).map((r) => `| ${r.id} | ${cell(r.action)} | ${cell(r.system)} | ${AUTONOMY_LEVEL_LABELS[r.level]} | ${cell(r.limits)} | ${r.reversible ? "Yes" : "No"} |`);
  return [
    "| Rule | Action | System | Level | Limits | Can be undone |",
    "|---|---|---|---|---|---|",
    ...rows,
    "",
    "Check every action against its rule before it runs: refuse actions no rule allows, and actions past a limit."
  ].join("\n");
}
function renderDesign(what) {
  const { brief } = what;
  const context = [paragraphs(what.product.idea), brief.forWhom.trim() ? `For: ${oneLine(brief.forWhom)}` : "", describeAi(what.product) ? `${describeAi(what.product)}.` : ""].filter(Boolean).join("\n\n");
  return `# Design: ${oneLine(what.proposal.title)}

## Context

${context || NONE}

The product brief, use cases and business rules are in \`docs/product/\`; the requirements are in this change's \`specs/\`.

## Goals / Non-Goals

**Goals:**
${bulletList(brief.scope)}

**Non-Goals:**
${bulletList(brief.nonGoals)}

## Data Model

${dataModel(what)}

## Systems and Connections

${systems(what)}

## Autonomy

${autonomy(what)}

## Decisions

Technology choices (languages, frameworks, data stores, hosting, AI models) go here, each with its reason, before building. This section is kept when the design is regenerated.
`;
}

// src/what/tasks.ts
var cites = (text2, id) => new RegExp(`\\b${id}\\b`).test(text2);
var belongsTo = (requirement, id) => {
  const own = /^(UC-\d+):/.exec(requirement.name)?.[1];
  return own ? own === id : cites(requirement.text, id);
};
function renderTasks(what, capabilities) {
  const useCases = orderForTasks(what).flatMap((g) => g.useCases.map((useCase) => ({ useCase, label: g.label })));
  const requirements = capabilities.flatMap((c) => c.requirements.map((r) => ({ capability: c.id, ...r })));
  const covered = /* @__PURE__ */ new Set();
  const groups = [];
  const group = (title, tasks) => {
    const n = groups.length + 1;
    groups.push(`## ${n}. ${title}

${tasks.map((t, i) => `- [ ] ${n}.${i + 1} ${t}`).join("\n")}`);
  };
  for (const { useCase, label } of useCases) {
    const own = requirements.filter((r) => belongsTo(r, useCase.id));
    own.forEach((r) => covered.add(`${r.capability}/${r.name}`));
    group(`${useCase.id}: ${oneLine(useCase.name)} (${label})`, [
      ...own.map((r) => `Implement "${oneLine(r.name)}" (${r.capability}) and verify its scenarios pass as tests`),
      ...useCase.businessRules.map((id) => `Enforce ${id} where ${useCase.id} applies it and verify a test named after ${id} passes`),
      `Verify the ${useCase.id} main flow end to end`
    ]);
  }
  const applied = new Set(useCases.flatMap(({ useCase }) => useCase.businessRules));
  const appliedRule = (name) => applied.has(/^(BR-\d+):/.exec(name)?.[1] ?? "");
  const rest = requirements.filter((r) => !covered.has(`${r.capability}/${r.name}`) && !appliedRule(r.name));
  if (rest.length) group("Other requirements", rest.map((r) => `Implement "${oneLine(r.name)}" (${r.capability}) and verify its scenarios pass as tests`));
  group("Checks", [
    `Run \`openspec validate ${what.changeName} --strict\` and verify it passes`,
    "Run the tests and verify they all pass",
    // Both export modes carry the same OpenSpec content, so this check is worded for either.
    "When the repository has `scripts/check-coverage.mjs`, run it and verify every UC, BR and AR has a test"
  ]);
  return `# Tasks: ${oneLine(what.proposal.title)}

${groups.join("\n\n")}
`;
}

// src/what/serialize.ts
var OPENSPEC_DIR = "openspec";
var PRODUCT_DIR = "docs/product";
var PRODUCT_FILE = `${PRODUCT_DIR}/product.json`;
var WORK_IN_PROGRESS_DIR = `${PRODUCT_DIR}/work-in-progress`;
var changeDir = (what) => `${OPENSPEC_DIR}/changes/${what.changeName}`;
var fileNameForUseCase = (useCase) => `${useCase.id}-${slugify(useCase.name)}.md`;
var byId2 = (items) => [...items].sort((a, b) => idNumber(a.id) - idNumber(b.id));
var WHY_US_HEADING = "Why Us";
var WHY_BUILD_HEADING = "Why Build, Not Buy";
function renderProductBrief(what) {
  const { brief } = what;
  return `# Product Brief

## Idea

${paragraphs(what.product.idea) || NONE}

## Kind

${PRODUCT_KIND_LABELS[brief.kind]}

## Who It Is For

${paragraphs(brief.forWhom) || NONE}

## Stakeholders

${bulletList(brief.stakeholders)}

## Their Problem

${paragraphs(brief.problem) || NONE}

## Value Proposition

${paragraphs(brief.valueProp) || NONE}

## ${brief.kind === "internal" ? WHY_BUILD_HEADING : WHY_US_HEADING}

${paragraphs(brief.whyUs) || NONE}

## Scope

${bulletList(brief.scope)}

## Non-Goals

${bulletList(brief.nonGoals)}
`;
}
var caseLine = (u) => `- ${u.id}: ${oneLine(u.name)}`;
var caseList = (useCases) => useCases.length ? useCases.map(caseLine).join("\n") : NONE;
function renderReleases(what) {
  const releases = what.releases.map(
    (r, i) => [
      `## ${releaseName(i)}${r.headline.trim() ? `: ${oneLine(r.headline)}` : ""}`,
      `### Objectives
${bulletList(r.objectives)}`,
      `### Reasoning
${paragraphs(r.reasoning) || NONE}`,
      `### Use Cases
${caseList(plannedIn(what, r.id))}`
    ].join("\n\n")
  );
  const wip = what.useCases.filter((u) => !isConfirmed(u));
  const journey = what.journey.length ? what.journey.map((s, i) => `${i + 1}. ${oneLine(s.name) || "Unnamed step"}`).join("\n") : NONE;
  return `# Release Plan

## Journey

${journey}

${[...releases, `## Not Planned

${caseList(notPlanned(what))}`, `## Work in Progress

${wip.length ? wip.map((u) => `${caseLine(u)} (${USE_CASE_STATUS_LABELS[u.status]})`).join("\n") : NONE}`].join("\n\n")}
`;
}
function renderProposal(what, capabilities = what.capabilities, { releases = false } = {}) {
  const { proposal } = what;
  const plan = what.releases.map(
    (r, i) => [`### ${releaseName(i)}${r.headline.trim() ? `: ${oneLine(r.headline)}` : ""}`, bulletList(r.objectives), `Use cases: ${plannedIn(what, r.id).filter(isConfirmed).map((u) => u.id).join(", ") || NONE}`].join("\n\n")
  );
  const newCapabilities = capabilities.length ? capabilities.map((c) => `- \`${c.id}\`: ${oneLine(c.purpose)}`).join("\n") : NONE;
  return `# Proposal: ${oneLine(proposal.title)}

## Why

${paragraphs(proposal.why) || NONE}

## Vision

${paragraphs(proposal.vision) || NONE}

## Current Situation and Alternatives

${paragraphs(proposal.currentSituation) || NONE}

## Success Measures

${bulletList(proposal.successMeasures)}

## What Changes

${bulletList(proposal.whatChanges)}

## Capabilities

### New Capabilities
${newCapabilities}

### Modified Capabilities
${NONE}

## Impact

${paragraphs(proposal.impact) || NONE}
${releases ? `
## Releases

${plan.join("\n\n") || NONE}
` : ""}`;
}
function diagramOfUseCases(what) {
  const useCases = byId2(confirmedWhat(what).useCases);
  const actors = [...new Set(useCases.map((u) => oneLine(u.primaryActor)).filter(Boolean))];
  const lines = [
    "flowchart LR",
    ...actors.map((actor) => `  ACTOR_${mermaidId(actor)}(["${mermaidLabel(actor)}"])`),
    ...useCases.map(
      (u) => `  ${mermaidId(u.id)}["${mermaidLabel(`${u.id}: ${u.name}`)}"]`
    ),
    ...useCases.filter((u) => oneLine(u.primaryActor)).map((u) => `  ACTOR_${mermaidId(u.primaryActor)} --> ${mermaidId(u.id)}`)
  ];
  return lines.join("\n");
}
function renderUseCaseDiagram(what) {
  return `# Use Case Diagram

\`\`\`mermaid
${diagramOfUseCases(what)}
\`\`\`
`;
}
function renderUseCase(useCase, what) {
  const release = what ? releaseLabel(what, useCase.release) : useCase.release ?? "Not planned";
  const step = (what?.journey.find((s) => s.id === useCase.step)?.name ?? useCase.step) || "Unsorted";
  const alternateFlows = useCase.alternateFlows.length ? useCase.alternateFlows.map((flow) => `### ${oneLine(flow.id)}. ${oneLine(flow.title)}
${numberedList(flow.steps)}`).join("\n\n") : NONE;
  return `# ${useCase.id}: ${oneLine(useCase.name)}

**Primary actor:** ${oneLine(useCase.primaryActor) || NONE}
**Status:** ${USE_CASE_STATUS_LABELS[useCase.status]}
**Release:** ${release}
**Step:** ${oneLine(step)}
**Depends on:** ${useCase.dependsOn.join(", ") || NONE}

## Preconditions
${bulletList(useCase.preconditions)}

## Main Flow
${numberedList(useCase.mainFlow)}

## Alternate Flows
${alternateFlows}

## Postconditions
${bulletList(useCase.postconditions)}

## Business Rules
${bulletList(useCase.businessRules)}

## Entities
${bulletList(useCase.entities)}
`;
}
function renderBusinessRules(what) {
  const rules = what.businessRules.length ? byId2(what.businessRules).map((r) => `## ${r.id}: ${oneLine(r.name)}
${paragraphs(r.text) || NONE}`).join("\n\n") : NONE;
  return `# Business Rules

${rules}
`;
}
function renderAutonomyRules(what) {
  const rules = what.autonomyRules.length ? byId2(what.autonomyRules).map(
    (r) => [
      `## ${r.id}: ${oneLine(r.action)}`,
      `**System:** ${oneLine(r.system) || NONE}`,
      `**Level:** ${AUTONOMY_LEVEL_LABELS[r.level]}`,
      `**Limits:** ${oneLine(r.limits) || NONE}`,
      `**Can be undone:** ${r.reversible ? "Yes" : "No"}`,
      ...r.note.trim() ? ["", paragraphs(r.note)] : []
    ].join("\n")
  ).join("\n\n") : needsAutonomyRules(what.product) ? NONE : `${NONE} This product takes no actions in other systems.`;
  return `# Autonomy Rules

${rules}
`;
}
var erCardinality = {
  "one-to-one": "||--||",
  "one-to-many": "||--o{",
  "many-to-many": "}o--o{"
};
var erEntity = (entity) => {
  const attributes = entity.attributes.map((a) => `    string ${mermaidId(a.name).toLowerCase()}`);
  const head = `  ${mermaidId(entity.name)}["${mermaidLabel(entity.name)}"]`;
  return attributes.length ? `${head} {
${attributes.join("\n")}
  }` : head;
};
var erRelationship = (r) => `  ${mermaidId(r.from)} ${erCardinality[r.cardinality]} ${mermaidId(r.to)} : "${mermaidLabel(r.label) || "relates to"}"`;
var diagramOfEntities = (what) => ["erDiagram", ...what.entities.map(erEntity), ...what.relationships.map(erRelationship)].join("\n");
function renderEntities(what) {
  const sections2 = what.entities.map((entity) => {
    const attributes = entity.attributes.length ? entity.attributes.map((a) => `- ${oneLine(a.name)}: ${oneLine(a.description)}`).join("\n") : NONE;
    return `## ${oneLine(entity.name)}
${paragraphs(entity.description) || NONE}

**Attributes:**
${attributes}`;
  });
  const relationships = what.relationships.length ? what.relationships.map((r) => `- ${oneLine(r.from)} -> ${oneLine(r.to)} (${r.cardinality}): ${oneLine(r.label)}`).join("\n") : NONE;
  return `# Entity Model

\`\`\`mermaid
${diagramOfEntities(what)}
\`\`\`

${[...sections2, `## Relationships
${relationships}`].join("\n\n")}
`;
}
function renderSystems(what) {
  const systems2 = what.systems.length ? what.systems.map((s) => `## ${oneLine(s.name)}
**Role:** ${SYSTEM_ROLE_LABELS[s.role]}

${paragraphs(s.needs) || NONE}`).join("\n\n") : NONE;
  return `# Systems and Connections

${systems2}
`;
}
function renderCapability(capability) {
  const requirements = capability.requirements.map((req) => {
    const scenarios = req.scenarios.map((s) => `#### Scenario: ${oneLine(s.name)}
- **WHEN** ${oneLine(s.when)}
- **THEN** ${oneLine(s.then)}`).join("\n\n");
    return `### Requirement: ${oneLine(req.name)}
${oneLine(req.text)}${scenarios ? `

${scenarios}` : ""}`;
  }).join("\n\n");
  return `# Spec Delta

## Purpose

${oneLine(capability.purpose)}

## ADDED Requirements

${requirements}
`;
}
function renderProductFile(what) {
  const meta = {
    formatVersion: what.formatVersion,
    product: what.product,
    kind: what.brief.kind,
    change: what.changeName,
    counters: what.counters,
    // Inferred direction parts the user hasn't confirmed yet; read back on import.
    assumed: what.assumed,
    // The map's order of the use cases, and the release ids in order, which the markdown names by number.
    useCaseOrder: what.useCases.map((u) => u.id),
    releases: what.releases.map((r) => r.id),
    journey: what.journey.map((s) => s.id)
  };
  return `${JSON.stringify(meta, null, 2)}
`;
}
function renderProductFolder(what) {
  const files = {
    [PRODUCT_FILE]: renderProductFile(what),
    [`${PRODUCT_DIR}/brief.md`]: renderProductBrief(what),
    [`${PRODUCT_DIR}/releases.md`]: renderReleases(what),
    [`${PRODUCT_DIR}/use-cases/diagram.md`]: renderUseCaseDiagram(what),
    [`${PRODUCT_DIR}/business-rules.md`]: renderBusinessRules(what),
    [`${PRODUCT_DIR}/autonomy.md`]: renderAutonomyRules(what),
    [`${PRODUCT_DIR}/entities.md`]: renderEntities(what),
    [`${PRODUCT_DIR}/systems.md`]: renderSystems(what)
  };
  for (const useCase of what.useCases) {
    const dir = isConfirmed(useCase) ? `${PRODUCT_DIR}/use-cases` : WORK_IN_PROGRESS_DIR;
    files[`${dir}/${fileNameForUseCase(useCase)}`] = renderUseCase(useCase, what);
  }
  return files;
}
function renderOpenspec(full) {
  const what = confirmedWhat(full);
  const dir = changeDir(what);
  const capabilities = foldedCapabilities(what);
  const files = {
    [`${OPENSPEC_DIR}/config.yaml`]: `schema: ${SCHEMA_NAME}
`,
    [`${OPENSPEC_DIR}/specs/.gitkeep`]: "",
    [`${OPENSPEC_DIR}/changes/archive/.gitkeep`]: "",
    [`${dir}/.openspec.yaml`]: `schema: ${SCHEMA_NAME}
created: ${what.created}
`,
    [`${dir}/proposal.md`]: renderProposal(what, capabilities, { releases: true }),
    [`${dir}/design.md`]: renderDesign(what),
    [`${dir}/tasks.md`]: renderTasks(what, capabilities)
  };
  for (const capability of capabilities) files[`${dir}/specs/${capability.id}/spec.md`] = renderCapability(capability);
  return files;
}
function serializeWhat(what) {
  const files = { ...renderOpenspec(what), ...renderProductFolder(what) };
  return Object.fromEntries(Object.entries(files).sort(([a], [b]) => a.localeCompare(b)));
}

// src/lost.ts
function lostLines(before, after, changeDir2) {
  const lost = [];
  for (const [file, content] of Object.entries(before)) {
    if (!isEditedByPeople(file, changeDir2)) continue;
    const rewritten = rewrittenAs(file, content, after);
    if (rewritten === void 0 || rewritten === content) continue;
    const kept = flatten(rewritten);
    for (const { line, text: text2 } of authoredLines(file, content)) {
      if (!kept.includes(normalize(text2))) lost.push({ file, line, text: text2.trim() });
    }
  }
  return lost;
}
function isEditedByPeople(file, changeDir2) {
  if (file.startsWith(`${PRODUCT_DIR}/`)) return file.endsWith(".md") && file !== `${PRODUCT_DIR}/use-cases/diagram.md`;
  if (file === `${changeDir2}/proposal.md`) return true;
  const capability = new RegExp(`^${escaped(changeDir2)}/specs/([^/]+)/spec\\.md$`).exec(file)?.[1];
  return !!capability && capability !== BUSINESS_RULES_CAPABILITY && capability !== USE_CASES_CAPABILITY;
}
function rewrittenAs(file, content, after) {
  const useCase = /^# (UC-\d+):/m.exec(content)?.[1];
  if (!useCase || !/\/(use-cases|work-in-progress)\//.test(file)) return after[file];
  return Object.entries(after).find(([p, c]) => /\/(use-cases|work-in-progress)\/UC-\d+[^/]*\.md$/.test(p) && c.startsWith(`# ${useCase}:`))?.[1];
}
function authoredLines(file, content) {
  const generatedSections = file.endsWith("/proposal.md") ? ["## Capabilities", "## Releases"] : [];
  const result = [];
  let inFence = false;
  let skipUntil = null;
  content.split(/\r?\n/).forEach((text2, i) => {
    if (/^\s*```/.test(text2)) {
      inFence = !inFence;
      return;
    }
    if (inFence) return;
    if (skipUntil) {
      if (!skipUntil.test(text2)) return;
      skipUntil = null;
    }
    if (generatedSections.some((h) => text2.trim() === h)) {
      skipUntil = /^## /;
      return;
    }
    const requirement = /^### Requirement:\s*(.*)$/.exec(text2);
    if (requirement && FOLDED_REQUIREMENT.test(requirement[1])) {
      skipUntil = /^#{2,3} /;
      return;
    }
    if (file === `${PRODUCT_DIR}/releases.md` && /^\s*[-*]\s+UC-\d+:/.test(text2)) return;
    const normalized = normalize(text2);
    if (!normalized || normalized.startsWith("_none._")) return;
    result.push({ line: i + 1, text: text2 });
  });
  return result;
}
var normalize = (line) => line.replace(/^\s*(#{1,6}\s+|[-*+]\s+|\d+[.)]\s+)/, "").replace(/\\#/g, "#").replace(/\s+/g, " ").trim().toLowerCase();
var flatten = (content) => content.split(/\r?\n/).map(normalize).join(" ");
var escaped = (text2) => text2.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
var describeLost = (lost) => lost.map((l) => `  ${l.file}:${l.line}: ${l.text}`).join("\n");

// src/merge.ts
function splitSections(markdown) {
  const lines = markdown.replace(/\r\n/g, "\n").split("\n");
  const sections2 = [];
  let title = "";
  let current = null;
  let inFence = false;
  for (const line of lines) {
    if (/^(```|~~~)/.test(line)) inFence = !inFence;
    if (!inFence && line.startsWith("## ")) {
      if (current) sections2.push(current);
      current = { heading: line.slice(3).trim(), body: "" };
    } else if (current) {
      current.body += `${line}
`;
    } else if (line.startsWith("# ")) {
      title = line;
    }
  }
  if (current) sections2.push(current);
  return { title, sections: sections2.map((s) => ({ ...s, body: s.body.trim() })) };
}
var DECISIONS = "Decisions";
function mergeDesign(generated, existing) {
  if (!existing?.trim()) return generated;
  const fresh = splitSections(generated);
  const old = splitSections(existing);
  const known = new Set(fresh.sections.map((s) => s.heading.toLowerCase()));
  const extra = old.sections.filter((s) => !known.has(s.heading.toLowerCase()));
  const oldDecisions = old.sections.find((s) => s.heading.toLowerCase() === DECISIONS.toLowerCase());
  const out = [];
  for (const s of fresh.sections) {
    if (s.heading === DECISIONS) {
      out.push(...extra);
      out.push(oldDecisions?.body ? { heading: s.heading, body: oldDecisions.body } : s);
    } else {
      out.push(s);
    }
  }
  if (!fresh.sections.some((s) => s.heading === DECISIONS)) out.push(...extra);
  return `${fresh.title}

${out.map((s) => `## ${s.heading}

${s.body}`).join("\n\n")}
`;
}
var GROUP = /^## (?:\d+\.\s*)?(.*)$/;
var TASK = /^- \[( |x|X)\]\s*(?:\d+(?:\.\d+)*\.?\s+)?(.*)$/;
var keyOf = (title) => /^(UC-\d+):/.exec(title)?.[1] ?? title.trim().toLowerCase();
function parseTasks(markdown) {
  const groups = [];
  let title = "";
  let group = null;
  for (const line of markdown.replace(/\r\n/g, "\n").split("\n")) {
    const heading = GROUP.exec(line);
    if (heading) {
      group = { key: keyOf(heading[1]), title: heading[1].trim(), tasks: [], intro: [] };
      groups.push(group);
      continue;
    }
    if (!group) {
      if (line.startsWith("# ")) title = line;
      continue;
    }
    const task = TASK.exec(line);
    if (task) group.tasks.push({ checked: task[1] !== " ", text: task[2].trim(), more: [] });
    else if (line.trim() && group.tasks.length) group.tasks[group.tasks.length - 1].more.push(line);
    else if (line.trim()) group.intro.push(line);
  }
  return { title, groups };
}
var sameTask = (a, b) => a.replace(/\s+/g, " ").trim() === b.replace(/\s+/g, " ").trim();
function mergeTasks(generated, existing) {
  if (!existing?.trim()) return { markdown: generated, dropped: [] };
  const fresh = parseTasks(generated);
  const old = parseTasks(existing);
  const freshKeys = new Set(fresh.groups.map((g) => g.key));
  const dropped = [];
  const merged = fresh.groups.map((g) => {
    const before = old.groups.find((o) => o.key === g.key);
    if (!before) return g;
    const tasks = g.tasks.map((t) => {
      const match = before.tasks.find((o) => sameTask(o.text, t.text));
      return match ? { ...t, checked: match.checked, more: match.more } : t;
    });
    const added = before.tasks.filter((o) => !g.tasks.some((t) => sameTask(o.text, t.text)) && !isGenerated(o.text));
    return { ...g, intro: before.intro, tasks: [...tasks, ...added] };
  });
  const custom = old.groups.filter((o) => !freshKeys.has(o.key) && !/^UC-\d+$/.test(o.key));
  for (const o of old.groups.filter((o2) => !freshKeys.has(o2.key) && /^UC-\d+$/.test(o2.key))) {
    dropped.push(...o.tasks.filter((t) => !isGenerated(t.text)).map((t) => `${o.title}: ${t.text}`));
  }
  const checksAt = merged.findIndex((g) => g.key === "checks");
  const at = checksAt === -1 ? merged.length : checksAt;
  merged.splice(at, 0, ...custom);
  const body = merged.map((g, i) => {
    const n = i + 1;
    const intro = g.intro.length ? `${g.intro.join("\n")}

` : "";
    const tasks = g.tasks.map((t, j) => [`- [${t.checked ? "x" : " "}] ${n}.${j + 1} ${t.text}`, ...t.more].join("\n")).join("\n");
    return `## ${n}. ${g.title}

${intro}${tasks}`;
  }).join("\n\n");
  return { markdown: `${fresh.title}

${body}
`, dropped };
}
function isGenerated(text2) {
  return /^Implement ".*" \([a-z0-9-]+\) and verify its scenarios pass as tests$/.test(text2) || /^Enforce BR-\d+ where UC-\d+ applies it and verify a test named after BR-\d+ passes$/.test(text2) || /^Verify the UC-\d+ main flow end to end$/.test(text2) || /^Run `openspec validate \S+ --strict` and verify it passes$/.test(text2);
}

// src/what/completeness.ts
var REQUIREMENT_MAX_CHARS = 500;
var PURPOSE_MIN_CHARS = 50;
var blank = (value) => value.trim().length === 0;
var sentenceCount = (text2) => blank(text2) ? 0 : text2.trim().split(/(?<=[.!?])\s+(?=\S)/).length;
var sameName = (a, b) => a.trim().toLowerCase() === b.trim().toLowerCase();
var issuesAt = (location, checks) => checks.filter(([failed]) => failed).map(([, message]) => ({ message, location }));
function briefIssues(what) {
  return issuesAt({ section: "brief" }, [
    [blank(what.brief.forWhom), "Say who the product is for."],
    [blank(what.brief.valueProp), "Say why people would choose it over what they do today."]
  ]);
}
function releaseIssues(what) {
  const plan = confirmedWhat(what);
  const first = what.releases[0];
  if (plan.useCases.length === 0 || first && plan.useCases.some((u) => u.release === first.id)) return [];
  return [{ message: "The next release is empty: plan at least one confirmed use case in Release 1.", location: { section: "map" } }];
}
function proposalIssues(what) {
  return issuesAt({ section: "proposal" }, [
    [blank(what.proposal.title), "The project needs a name."],
    [blank(what.proposal.why), "Explain why this agent is needed."],
    [what.proposal.whatChanges.length === 0, "List at least one thing the product will make possible."],
    [sentenceCount(what.proposal.vision) > 1, "Write the vision as one sentence that says who is better off and how."]
  ]);
}
function issuesInUseCases(full) {
  const what = confirmedWhat(full);
  const ruleIds = new Set(what.businessRules.map((r) => r.id));
  const issues = [];
  if (what.useCases.length === 0) {
    issues.push({ message: full.useCases.length ? "Confirm at least one use case." : "Add at least one use case.", location: full.useCases.length ? { section: "map" } : { section: "proposal" } });
  }
  for (const u of what.useCases) {
    const at = { section: "useCase", id: u.id };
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
function ruleIssues(what) {
  return what.businessRules.flatMap(
    (r) => issuesAt({ section: "businessRule", id: r.id }, [
      [blank(r.name), `${r.id} needs a short name.`],
      [blank(r.text), `${r.id} needs a description of the rule.`]
    ])
  );
}
function entityIssues(what) {
  const issues = [];
  what.entities.forEach((e, index) => {
    const at = { section: "entity", name: e.name };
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
          location: { section: "relationships" }
        });
      }
    }
  }
  return issues;
}
function systemIssues(what) {
  return what.systems.flatMap((s, index) => {
    const label = blank(s.name) ? `System #${index + 1}` : `"${s.name}"`;
    return issuesAt({ section: "system", index }, [
      [blank(s.name), `${label} needs a name.`],
      [blank(s.needs), `Say what the product needs from ${label}.`]
    ]);
  });
}
function autonomyIssues(what) {
  const at = { section: "autonomy" };
  if (!needsAutonomyRules(what.product)) {
    return issuesAt(at, [
      [
        what.autonomyRules.length > 0,
        "This product takes no actions in other systems, so its autonomy rules aren't used. Remove them, or change how far it goes."
      ]
    ]);
  }
  const mentions = (name) => what.autonomyRules.some((r) => sameName(r.system, name) || r.action.toLowerCase().includes(name.trim().toLowerCase()));
  return [
    ...issuesAt(at, [[what.autonomyRules.length === 0, "This product drafts or acts: add at least one autonomy rule."]]),
    ...what.autonomyRules.flatMap(
      (r) => issuesAt(at, [
        [blank(r.action), `${r.id} needs an action.`],
        [blank(r.system), `${r.id} needs the system the action happens in.`]
      ])
    ),
    ...what.systems.filter((s) => s.role === "acts" && !blank(s.name) && !mentions(s.name)).map((s) => ({ message: `No autonomy rule mentions "${s.name}", where the product acts.`, location: at }))
  ];
}
function capabilityIssues(what) {
  const issues = [];
  if (what.capabilities.length === 0) {
    issues.push({ message: "Add at least one requirement spec.", location: { section: "proposal" } });
  }
  for (const c of what.capabilities) {
    const at = { section: "capability", id: c.id };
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
          location: where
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
function checkCompleteness(what) {
  const issues = [
    ...briefIssues(what),
    ...proposalIssues(what),
    ...issuesInUseCases(what),
    ...releaseIssues(what),
    ...ruleIssues(what),
    ...entityIssues(what),
    ...systemIssues(what),
    ...autonomyIssues(what),
    ...capabilityIssues(what)
  ];
  return { complete: issues.length === 0, issues };
}

// src/what/parse.ts
function sections(markdown, level) {
  const marker = `${"#".repeat(level)} `;
  const result = [];
  let current = null;
  for (const line of markdown.replace(/\r\n/g, "\n").split("\n")) {
    if (line.startsWith(marker)) {
      if (current) result.push(current);
      current = { heading: line.slice(marker.length).trim(), body: "" };
    } else if (current) {
      current.body += `${line}
`;
    }
  }
  if (current) result.push(current);
  return result.map((s) => ({ ...s, body: s.body.trim() }));
}
var section = (markdown, level, heading) => sections(markdown, level).find((s) => s.heading.toLowerCase() === heading.toLowerCase())?.body ?? "";
var text = (body) => body.trim() === NONE ? "" : unescapeParagraphs(body);
var bullets = (body) => body.split("\n").map((l) => /^\s*[-*]\s+(.*)$/.exec(l)?.[1].trim()).filter((l) => !!l && l !== NONE);
var numbered = (body) => body.split("\n").map((l) => /^\s*\d+[.)]\s+(.*)$/.exec(l)?.[1].trim()).filter((l) => !!l);
var titleAfter = (markdown, pattern) => {
  const firstHeading = markdown.split("\n").find((l) => l.startsWith("# ")) ?? "";
  return pattern.exec(firstHeading)?.[1]?.trim() ?? "";
};
var STATUS_BY_LABEL = new Map(USE_CASE_STATUSES.map((s) => [USE_CASE_STATUS_LABELS[s].toLowerCase(), s]));
function parseUseCase(markdown, releases, steps) {
  const heading = /^# (UC-\d+):\s*(.*)$/m.exec(markdown);
  if (!heading) return null;
  const field = (label) => new RegExp(`^\\*\\*${label}:\\*\\*\\s*(.*)$`, "m").exec(markdown)?.[1].trim() ?? "";
  const actor = field("Primary actor");
  const status = STATUS_BY_LABEL.get(field("Status").toLowerCase()) ?? "toConfirm";
  const releaseNumber = Number(/^Release (\d+)$/i.exec(field("Release"))?.[1] ?? 0);
  const dependsOn = field("Depends on").match(/UC-\d+/g) ?? [];
  const stepName = field("Step").toLowerCase();
  const step = steps.find((s) => s.name.trim().toLowerCase() === stepName)?.id ?? null;
  const alternateFlows = sections(section(markdown, 2, "Alternate Flows"), 3).map(
    (flow) => {
      const [, id = "", title = flow.heading] = /^([^.\s]+)\.\s*(.*)$/.exec(flow.heading) ?? [];
      return { id, title, steps: numbered(flow.body) };
    }
  );
  return {
    id: heading[1],
    name: heading[2].trim(),
    primaryActor: actor === NONE ? "" : actor,
    preconditions: bullets(section(markdown, 2, "Preconditions")),
    mainFlow: numbered(section(markdown, 2, "Main Flow")),
    alternateFlows,
    postconditions: bullets(section(markdown, 2, "Postconditions")),
    businessRules: bullets(section(markdown, 2, "Business Rules")),
    entities: bullets(section(markdown, 2, "Entities")),
    status,
    release: releases[releaseNumber - 1] ?? null,
    dependsOn,
    step
  };
}
function parseJourney(markdown, ids) {
  return numbered(section(markdown, 2, "Journey")).map((name, i) => ({ id: ids[i] ?? formatId("STEP", i + 1), name: name === "Unnamed step" ? "" : name }));
}
function parseReleases(markdown, ids) {
  return sections(markdown, 2).flatMap((s) => {
    const heading = /^Release (\d+)(?::\s*(.*))?$/i.exec(s.heading);
    if (!heading) return [];
    const n = Number(heading[1]);
    return [
      {
        id: ids[n - 1] ?? formatId("REL", n),
        headline: heading[2]?.trim() ?? "",
        objectives: bullets(section(s.body, 3, "Objectives")),
        reasoning: text(section(s.body, 3, "Reasoning"))
      }
    ];
  });
}
function parseBrief(markdown, recorded) {
  const body = (heading) => section(markdown, 2, heading);
  const kindText = text(body("Kind"));
  const kind = kindText ? /internal/i.test(kindText) ? "internal" : "customers" : recorded === "internal" ? "internal" : "customers";
  return {
    kind,
    forWhom: text(body("Who It Is For")),
    stakeholders: bullets(body("Stakeholders")),
    problem: text(body("Their Problem")),
    valueProp: text(body("Value Proposition")),
    whyUs: text(body(WHY_US_HEADING)) || text(body(WHY_BUILD_HEADING)),
    scope: bullets(body("Scope")),
    nonGoals: bullets(body("Non-Goals"))
  };
}
function parseBusinessRules(markdown) {
  return sections(markdown, 2).map((s) => {
    const match = /^(BR-\d+):\s*(.*)$/.exec(s.heading);
    return match ? { id: match[1], name: match[2].trim(), text: text(s.body) } : null;
  }).filter((r) => r !== null);
}
var CARDINALITIES = ["one-to-one", "one-to-many", "many-to-many"];
function parseEntities(markdown) {
  const all = sections(markdown, 2);
  const entities = all.filter((s) => s.heading.toLowerCase() !== "relationships").map((s) => {
    const [description, attributeBlock = ""] = s.body.split(/^\*\*Attributes:\*\*\s*$/m);
    return {
      name: s.heading,
      description: text(description),
      attributes: bullets(attributeBlock).map((line) => {
        const index = line.indexOf(":");
        return index === -1 ? { name: line, description: "" } : { name: line.slice(0, index).trim(), description: line.slice(index + 1).trim() };
      })
    };
  });
  const relationships = bullets(section(markdown, 2, "Relationships")).map((line) => /^(.+?)\s+->\s+(.+?)\s+\(([a-z-]+)\):\s*(.*)$/.exec(line)).filter((m) => !!m && CARDINALITIES.includes(m[3])).map((m) => ({ from: m[1], to: m[2], cardinality: m[3], label: m[4] }));
  return { entities, relationships };
}
function parseCapability(id, markdown) {
  const added = section(markdown, 2, "ADDED Requirements");
  const requirements = sections(added, 3).filter((s) => s.heading.startsWith("Requirement:")).map((s) => {
    const [description] = s.body.split(/^#### /m);
    const scenarios = sections(s.body, 4).filter((sc) => sc.heading.startsWith("Scenario:")).map((sc) => ({
      name: sc.heading.replace(/^Scenario:\s*/, ""),
      when: /\*\*WHEN\*\*\s*(.*)$/m.exec(sc.body)?.[1].trim() ?? "",
      then: /\*\*THEN\*\*\s*(.*)$/m.exec(sc.body)?.[1].trim() ?? ""
    }));
    return {
      name: s.heading.replace(/^Requirement:\s*/, ""),
      text: description.trim().replace(/\s+/g, " "),
      scenarios
    };
  });
  return { id, purpose: text(section(markdown, 2, "Purpose")).replace(/\s+/g, " "), requirements };
}
var LEVEL_BY_LABEL = new Map(AUTONOMY_LEVELS.map((level) => [AUTONOMY_LEVEL_LABELS[level].toLowerCase(), level]));
function parseAutonomyRules(markdown) {
  return sections(markdown, 2).flatMap((s) => {
    const heading = /^(AR-\d+):\s*(.*)$/.exec(s.heading);
    if (!heading) return [];
    const field = (label) => new RegExp(`^\\*\\*${label}:\\*\\*\\s*(.*)$`, "m").exec(s.body);
    const fields = ["System", "Level", "Limits", "Can be undone"].map(field);
    const value = (i) => text(fields[i]?.[1].trim() ?? "");
    const note = fields.reduce((body, f) => f ? body.replace(f[0], "") : body, s.body);
    return [
      {
        id: heading[1],
        action: heading[2].trim(),
        system: value(0),
        // An unreadable level falls back to the safer one: a person approves.
        level: LEVEL_BY_LABEL.get(value(1).toLowerCase()) ?? "approval",
        limits: value(2),
        reversible: /^yes/i.test(value(3)),
        note: text(note)
      }
    ];
  });
}
var ROLE_BY_LABEL = new Map(SYSTEM_ROLES.map((role) => [SYSTEM_ROLE_LABELS[role].toLowerCase(), role]));
function parseSystems(markdown) {
  return sections(markdown, 2).map((s) => {
    const roleLine = /^\*\*Role:\*\*\s*(.*)$/m.exec(s.body);
    const needs = roleLine ? s.body.replace(roleLine[0], "") : s.body;
    return {
      name: s.heading,
      role: ROLE_BY_LABEL.get(roleLine?.[1].trim().toLowerCase() ?? "") ?? "other",
      needs: text(needs)
    };
  });
}
var assumedIn = (meta) => Array.isArray(meta.assumed) ? DIRECTION_PARTS.filter((p) => meta.assumed.includes(p)) : [];
var strings = (value) => Array.isArray(value) ? value.filter((v) => typeof v === "string") : [];
function productIn(meta) {
  const value = meta.product ?? {};
  const effect = value.ai?.effect;
  return {
    idea: typeof value.idea === "string" ? value.idea : "",
    ...effect === "answers" || effect === "drafts" || effect === "acts" ? { ai: { effect } } : {}
  };
}
var NOT_PRODUCT_SPEC = "No product spec found: docs/product/product.json needs an OpenSpec change in the spec-driven schema next to it.";
var EARLIER_EXPORT = "This spec uses an earlier format (before formatVersion 5), which these scripts can't read.";
var escaped2 = (path3) => path3.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
function changesIn(files, root, schemas) {
  return Object.keys(files).map((p) => new RegExp(`^${escaped2(root)}changes/([^/]+)/\\.openspec\\.yaml$`).exec(p)).filter((m) => !!m && m[1] !== "archive").map((m) => m[1]).filter((name) => {
    const declared = /^schema:\s*(\S+)\s*$/m.exec(files[`${root}changes/${name}/.openspec.yaml`])?.[1];
    return !!declared && schemas.includes(declared);
  });
}
function capabilitiesIn(files, dir, proposalMd) {
  const order = bullets(section(section(proposalMd, 2, "Capabilities"), 3, "New Capabilities")).map((line) => /^`([^`]+)`/.exec(line)?.[1]).filter((id) => !!id);
  return Object.keys(files).map((p) => new RegExp(`^${escaped2(dir)}specs/(.+)/spec\\.md$`).exec(p)).filter((m) => !!m).map((m) => parseCapability(m[1], files[m[0]])).sort((a, b) => {
    const rank = (id) => order.includes(id) ? order.indexOf(id) : Infinity;
    return rank(a.id) - rank(b.id) || a.id.localeCompare(b.id);
  });
}
var proposalOf = (proposalMd) => ({
  title: titleAfter(proposalMd, /^# Proposal:\s*(.*)$/),
  why: text(section(proposalMd, 2, "Why")),
  vision: text(section(proposalMd, 2, "Vision")),
  currentSituation: text(section(proposalMd, 2, "Current Situation and Alternatives")),
  successMeasures: bullets(section(proposalMd, 2, "Success Measures")),
  whatChanges: bullets(section(proposalMd, 2, "What Changes")),
  impact: text(section(proposalMd, 2, "Impact"))
});
var readUseCases = (files, dir, releases, steps) => Object.keys(files).filter((p) => p.startsWith(dir) && /\/UC-\d+[^/]*\.md$/.test(p)).map((p) => parseUseCase(files[p], releases, steps)).filter((u) => u !== null).sort((a, b) => idNumber(a.id) - idNumber(b.id));
function parseOpenspec(files) {
  const productFile = Object.keys(files).filter((p) => /(^|\/)docs\/product\/product\.json$/.test(p)).sort((a, b) => a.length - b.length)[0];
  if (productFile) return parseStandard(files, productFile.replace(/docs\/product\/product\.json$/, ""));
  const earlierLayout = Object.entries(files).some(([p, content]) => p.endsWith(".openspec.yaml") && /^schema:\s*(product-spec|agent-spec)\s*$/m.test(content));
  return { ok: false, error: earlierLayout ? EARLIER_EXPORT : NOT_PRODUCT_SPEC };
}
function parseStandard(files, base) {
  let meta;
  try {
    meta = JSON.parse(files[`${base}docs/product/product.json`]);
  } catch {
    return { ok: false, error: "The file docs/product/product.json is damaged and can't be read." };
  }
  if (typeof meta.formatVersion !== "number" || meta.formatVersion < WHAT_FORMAT_VERSION) return { ok: false, error: EARLIER_EXPORT };
  const root = `${base}openspec/`;
  const changes = changesIn(files, root, [SCHEMA_NAME]);
  const changeName = meta.change && changes.includes(meta.change) ? meta.change : changes.length === 1 ? changes[0] : null;
  if (!changeName) {
    return { ok: false, error: changes.length > 1 ? `Several spec-driven changes were found and product.json doesn't name one: set "change" in docs/product/product.json.` : NOT_PRODUCT_SPEC };
  }
  const dir = `${root}changes/${changeName}/`;
  const productDir = `${base}docs/product/`;
  const read = (path3) => files[path3] ?? "";
  const proposalMd = read(`${dir}proposal.md`);
  const briefMd = read(`${productDir}brief.md`);
  const recorded = productIn(meta);
  const releaseIds = strings(meta.releases);
  const journey = parseJourney(read(`${productDir}releases.md`), strings(meta.journey));
  const order = strings(meta.useCaseOrder);
  const rank = (id) => order.includes(id) ? order.indexOf(id) : order.length + idNumber(id);
  const useCases = [...readUseCases(files, `${productDir}use-cases/`, releaseIds, journey), ...readUseCases(files, `${productDir}work-in-progress/`, releaseIds, journey)].sort(
    (a, b) => rank(a.id) - rank(b.id)
  );
  const capabilities = capabilitiesIn(files, dir, proposalMd).map((c) => ({ ...c, requirements: c.requirements.filter((r) => !FOLDED_REQUIREMENT.test(r.name)) })).filter((c) => c.requirements.length > 0);
  const { entities, relationships } = parseEntities(read(`${productDir}entities.md`));
  const what = {
    formatVersion: WHAT_FORMAT_VERSION,
    schemaVersion: SCHEMA_VERSION,
    // brief.md is what people edit, so its idea wins over the copy in product.json.
    product: { ...recorded, idea: text(section(briefMd, 2, "Idea")) || recorded.idea },
    brief: parseBrief(briefMd, meta.kind),
    changeName,
    created: /^created:\s*(\S+)\s*$/m.exec(read(`${dir}.openspec.yaml`))?.[1] ?? (/* @__PURE__ */ new Date()).toISOString().slice(0, 10),
    proposal: proposalOf(proposalMd),
    useCases,
    releases: parseReleases(read(`${productDir}releases.md`), releaseIds),
    journey,
    businessRules: parseBusinessRules(read(`${productDir}business-rules.md`)).sort((a, b) => idNumber(a.id) - idNumber(b.id)),
    entities,
    relationships,
    systems: parseSystems(read(`${productDir}systems.md`)),
    autonomyRules: parseAutonomyRules(read(`${productDir}autonomy.md`)).sort((a, b) => idNumber(a.id) - idNumber(b.id)),
    capabilities,
    counters: { nextUseCase: 1, nextBusinessRule: 1, nextAutonomyRule: 1, nextRelease: 1, nextStep: 1, ...meta.counters },
    assumed: assumedIn(meta)
  };
  return { ok: true, what: normalizePlan(reconcileCounters(what)) };
}

// src/what/technology.ts
var TERMS = [
  "Python",
  "JavaScript",
  "TypeScript",
  "Java",
  "Kotlin",
  "Swift",
  "PHP",
  "C#",
  "React",
  "Next.js",
  "Vue",
  "Angular",
  "Svelte",
  "Django",
  "Flask",
  "Rails",
  "Laravel",
  "Node.js",
  "Express",
  "Spring",
  "Postgres",
  "PostgreSQL",
  "MySQL",
  "MongoDB",
  "Redis",
  "SQLite",
  "Supabase",
  "Firebase",
  "DynamoDB",
  "Elasticsearch",
  "Pinecone",
  "vector database",
  "embeddings",
  "SQL",
  "GraphQL",
  "REST API",
  "JSON",
  "Vercel",
  "Netlify",
  "AWS",
  "Azure",
  "GCP",
  "Google Cloud",
  "Heroku",
  "Cloudflare",
  "Kubernetes",
  "Docker",
  "OpenAI",
  "GPT",
  "ChatGPT",
  "Claude",
  "Anthropic",
  "Gemini",
  "Llama",
  "Mistral",
  "LangChain",
  "LLM"
];
var escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
var PATTERNS = TERMS.map((term) => ({
  term,
  regex: new RegExp(`(^|[^A-Za-z0-9])${escape(term)}($|[^A-Za-z0-9])`, /[a-z]/.test(term) && term !== term.toLowerCase() ? "" : "i")
}));
function findTechnologyTerms(text2) {
  return PATTERNS.filter(({ regex }) => regex.test(text2)).map(({ term }) => term);
}

// src/what/traces.ts
var same = (a, b) => a.trim().toLowerCase() === b.trim().toLowerCase();
function behaviourProblems(what, delivers) {
  const ids = new Set(what.useCases.map((u) => u.id));
  const problems = [];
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
function dataProblems(what, serves) {
  const ids = new Set(what.useCases.map((u) => u.id));
  const serving = (kind, item) => serves.some((s) => s.kind === kind && same(s.item, item) && s.useCases.some((id) => ids.has(id)));
  return [
    ...what.entities.filter((e) => !serving("entity", e.name)).map((e) => `The entity "${e.name}" serves no use case.`),
    ...what.systems.filter((s) => !serving("system", s.name)).map((s) => `The system "${s.name}" serves no use case.`),
    ...what.autonomyRules.filter((r) => !serving("autonomy", r.id)).map((r) => `${r.id} "${r.action}" serves no use case.`)
  ];
}

// src/project.ts
var LEVELS = ["direction", "behaviour", "data", "engineering"];
function readProject(root) {
  const files = {};
  const walk = (rel) => {
    const abs = path.join(root, rel);
    if (!existsSync(abs)) return;
    for (const name of readdirSync(abs)) {
      const child = rel ? `${rel}/${name}` : name;
      if (child === `${OPENSPEC_DIR}/changes/archive`) continue;
      const full = path.join(root, child);
      if (statSync(full).isDirectory()) walk(child);
      else if (/\.(md|json|yaml)$/.test(name)) files[child] = readFileSync(full, "utf8");
    }
  };
  walk(PRODUCT_DIR);
  walk(`${OPENSPEC_DIR}/changes`);
  if (existsSync(path.join(root, OPENSPEC_DIR, "config.yaml"))) files[`${OPENSPEC_DIR}/config.yaml`] = readFileSync(path.join(root, OPENSPEC_DIR, "config.yaml"), "utf8");
  return files;
}
var readMeta = (files) => {
  try {
    return JSON.parse(files[PRODUCT_FILE] ?? "");
  } catch {
    return null;
  }
};
function withIdsForNewReleasesAndSteps(files) {
  const meta = readMeta(files);
  if (!meta) return files;
  const releasesMd = files[`${PRODUCT_DIR}/releases.md`] ?? "";
  const releaseCount = [...releasesMd.matchAll(/^## Release (\d+)/gm)].length;
  const journey = /^## Journey\s*$([\s\S]*?)(?=^## |(?![\s\S]))/m.exec(releasesMd)?.[1] ?? "";
  const stepCount = journey.split("\n").filter((l) => /^\s*\d+[.)]\s+\S/.test(l)).length;
  const counters = { nextRelease: 1, nextStep: 1, ...meta.counters ?? {} };
  const extend = (ids, count, prefix, key) => {
    const list = [...ids ?? []];
    let next = Math.max(counters[key], ...list.map((id) => idNumber(id) + 1), 1);
    while (list.length < count) list.push(formatId(prefix, next++));
    counters[key] = next;
    return list;
  };
  const releases = extend(meta.releases, releaseCount, "REL", "nextRelease");
  const steps = extend(meta.journey, stepCount, "STEP", "nextStep");
  return { ...files, [PRODUCT_FILE]: JSON.stringify({ ...meta, releases, journey: steps, counters }) };
}
function loadProject(root) {
  const files = readProject(root);
  if (!files[PRODUCT_FILE]) return { ok: false, error: `No ${PRODUCT_FILE} under ${root}. Run "specs.mjs init <change-name>" first.` };
  const meta = readMeta(files);
  if (!meta) return { ok: false, error: `${PRODUCT_FILE} isn't valid JSON.` };
  const parsed = parseOpenspec(withIdsForNewReleasesAndSteps(files));
  if (!parsed.ok) return { ok: false, error: parsed.error };
  return { ok: true, what: parsed.what, traces: meta.traces, files };
}
function plannedFiles(loaded) {
  const what = applyDeletions(loaded.what);
  const generated = serializeWhat(what);
  const dir = changeDir(what);
  const files = {};
  for (const [p, content] of Object.entries(generated)) {
    if (p.endsWith(".gitkeep")) continue;
    if (p === `${OPENSPEC_DIR}/config.yaml` && loaded.files[p] !== void 0) continue;
    files[p] = content;
  }
  files[`${dir}/design.md`] = mergeDesign(generated[`${dir}/design.md`], loaded.files[`${dir}/design.md`]);
  const tasks = mergeTasks(generated[`${dir}/tasks.md`], loaded.files[`${dir}/tasks.md`]);
  files[`${dir}/tasks.md`] = tasks.markdown;
  const yaml = loaded.files[`${dir}/.openspec.yaml`];
  if (yaml && new RegExp(`^schema:\\s*${SCHEMA_NAME}\\s*$`, "m").test(yaml)) files[`${dir}/.openspec.yaml`] = yaml;
  if (loaded.traces) {
    const meta = JSON.parse(files[PRODUCT_FILE]);
    files[PRODUCT_FILE] = `${JSON.stringify({ ...meta, traces: loaded.traces }, null, 2)}
`;
  }
  return { files, dropped: tasks.dropped };
}
var isPerItem = (p, dir) => new RegExp(`^${PRODUCT_DIR}/(use-cases|work-in-progress)/UC-\\d+[^/]*\\.md$`).test(p) || p.startsWith(`${dir}/specs/`) && p.endsWith("/spec.md");
function build(root, { force = false } = {}) {
  const loaded = loadProject(root);
  if (!loaded.ok) return { error: loaded.error };
  const { files, dropped } = plannedFiles(loaded);
  const dir = changeDir(loaded.what);
  const lost = lostLines(loaded.files, files, dir);
  if (lost.length && !force) {
    return {
      error: `Nothing was written: build would drop text it can't place.
${describeLost(lost)}
Move each line into a section the format reads (see FORMAT.md), or delete it, then run build again. "build --force" drops it.`,
      lost
    };
  }
  const written = [];
  for (const [p, content] of Object.entries(files)) {
    if (loaded.files[p] === content) continue;
    const abs = path.join(root, p);
    mkdirSync(path.dirname(abs), { recursive: true });
    writeFileSync(abs, content);
    written.push(p);
  }
  const removed = Object.keys(loaded.files).filter((p) => isPerItem(p, dir) && files[p] === void 0);
  for (const p of removed) {
    rmSync(path.join(root, p));
    const parent = path.dirname(path.join(root, p));
    if (existsSync(parent) && readdirSync(parent).length === 0) rmSync(parent, { recursive: true });
  }
  return { written, removed, dropped };
}
var SECTIONS = {
  direction: ["brief", "proposal"],
  behaviour: ["map", "useCase", "businessRule"],
  data: ["entity", "relationships", "system", "autonomy"],
  engineering: ["capability"]
};
var OWNED_BY = {
  "Add at least one use case.": "behaviour",
  "Add at least one requirement spec.": "engineering"
};
var ownerOf = (issue) => OWNED_BY[issue.message] ?? (issue.location.section === "useCase" && /entit/i.test(issue.message) ? "data" : LEVELS.find((l) => SECTIONS[l].includes(issue.location.section)) ?? "engineering");
function whereOf(issue) {
  const l = issue.location;
  switch (l.section) {
    case "brief":
      return `${PRODUCT_DIR}/brief.md`;
    case "proposal":
      return "proposal.md";
    case "map":
      return `${PRODUCT_DIR}/releases.md`;
    case "useCase":
      return l.id;
    case "businessRule":
      return `${PRODUCT_DIR}/business-rules.md (${l.id})`;
    case "entity":
      return `${PRODUCT_DIR}/entities.md (${l.name})`;
    case "relationships":
      return `${PRODUCT_DIR}/entities.md (Relationships)`;
    case "system":
      return `${PRODUCT_DIR}/systems.md`;
    case "autonomy":
      return `${PRODUCT_DIR}/autonomy.md`;
    case "capability":
      return `specs/${l.id}${l.requirement ? ` (${l.requirement})` : ""}`;
  }
}
function textOf(what, level) {
  switch (level) {
    case "direction":
      return [
        { where: `${PRODUCT_DIR}/brief.md`, text: JSON.stringify({ idea: what.product.idea, ...what.brief }) },
        { where: "proposal.md", text: JSON.stringify(what.proposal) }
      ];
    case "behaviour":
      return [
        ...what.useCases.map((u) => ({ where: u.id, text: JSON.stringify(u) })),
        ...what.businessRules.map((r) => ({ where: `${PRODUCT_DIR}/business-rules.md (${r.id})`, text: JSON.stringify(r) })),
        { where: `${PRODUCT_DIR}/releases.md`, text: JSON.stringify({ releases: what.releases, journey: what.journey }) }
      ];
    case "data":
      return [
        { where: `${PRODUCT_DIR}/entities.md`, text: JSON.stringify({ entities: what.entities, relationships: what.relationships }) },
        { where: `${PRODUCT_DIR}/systems.md`, text: JSON.stringify(what.systems.map((s) => s.needs)) }
      ];
    case "engineering":
      return what.capabilities.map((c) => ({ where: `specs/${c.id}`, text: JSON.stringify(c) }));
  }
}
function check(loaded, level = "engineering") {
  const upTo = LEVELS.slice(0, LEVELS.indexOf(level) + 1);
  const what = loaded.what;
  const problems = [];
  for (const issue of checkCompleteness(what).issues) {
    const owner = ownerOf(issue);
    if (upTo.includes(owner)) problems.push({ level: owner, where: whereOf(issue), message: issue.message });
  }
  for (const l of upTo) {
    for (const { where, text: text2 } of textOf(what, l)) {
      const terms = findTechnologyTerms(text2);
      if (terms.length) problems.push({ level: l, where, message: `Names technologies (${terms.join(", ")}); describe the need instead.` });
    }
  }
  const plan = confirmedWhat(what);
  if (loaded.traces && upTo.includes("behaviour")) {
    for (const message of behaviourProblems(plan, loaded.traces.delivers ?? [])) problems.push({ level: "behaviour", where: "traces.delivers", message });
  }
  if (loaded.traces && upTo.includes("data")) {
    for (const message of dataProblems(plan, loaded.traces.serves ?? [])) problems.push({ level: "data", where: "traces.serves", message });
  }
  const { files } = plannedFiles(loaded);
  const stale = Object.keys(files).filter((p) => loaded.files[p] !== files[p]);
  return { level, problems, stale, lost: lostLines(loaded.files, files, changeDir(what)) };
}
function init(root, change, today = (/* @__PURE__ */ new Date()).toISOString().slice(0, 10)) {
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(change)) throw new Error(`"${change}" isn't a valid change name: use lowercase words separated by dashes.`);
  if (existsSync(path.join(root, PRODUCT_FILE))) throw new Error(`${PRODUCT_FILE} already exists.`);
  const files = {
    [PRODUCT_FILE]: `${JSON.stringify(
      {
        formatVersion: WHAT_FORMAT_VERSION,
        product: { idea: "" },
        kind: "customers",
        change,
        counters: { nextUseCase: 1, nextBusinessRule: 1, nextAutonomyRule: 1, nextRelease: 1, nextStep: 1 },
        assumed: [],
        useCaseOrder: [],
        releases: [],
        journey: []
      },
      null,
      2
    )}
`,
    [`${OPENSPEC_DIR}/changes/${change}/.openspec.yaml`]: `schema: ${SCHEMA_NAME}
created: ${today}
`
  };
  if (!existsSync(path.join(root, OPENSPEC_DIR, "config.yaml"))) files[`${OPENSPEC_DIR}/config.yaml`] = `schema: ${SCHEMA_NAME}
`;
  for (const [p, content] of Object.entries(files)) {
    const abs = path.join(root, p);
    if (existsSync(abs)) continue;
    mkdirSync(path.dirname(abs), { recursive: true });
    writeFileSync(abs, content);
  }
  return Object.keys(files);
}

// src/cli.ts
var USAGE = `Usage: node specs.mjs <command> [options]

Commands:
  init <change-name>   Start a spec: every file of the format, empty, with its headings
  build                Rewrite the generated parts from docs/product/ and the requirement specs;
                       refuses when it would drop text it can't place (--force drops it)
  check                Report gaps, named technologies, broken traces and out-of-date files

Options:
  --root <dir>         Project folder (default: the current folder)
  --level <level>      check only up to direction, behaviour, data or engineering (default: engineering)
  --json               check: print the report as JSON
  --no-validate        check: skip "openspec validate --strict"

Exit code: 0 when there is nothing to fix, 1 when check finds problems, 2 on an error.`;
function option(args, name) {
  const i = args.indexOf(name);
  return i === -1 ? void 0 : args[i + 1];
}
function validate(root, change) {
  try {
    const output = execFileSync("openspec", ["validate", change, "--strict"], {
      cwd: root,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
      env: { ...process.env, NO_COLOR: "1", OPENSPEC_TELEMETRY: "0" }
    });
    return { ok: true, output };
  } catch (error) {
    const e = error;
    if (e.code === "ENOENT") return null;
    return { ok: false, output: `${e.stdout ?? ""}${e.stderr ?? ""}`.trim() };
  }
}
function main(argv) {
  const [command, ...args] = argv;
  const root = path2.resolve(option(args, "--root") ?? ".");
  if (command === "init") {
    const change = args.find((a, i) => !a.startsWith("--") && args[i - 1] !== "--root");
    if (!change) {
      console.error("init needs a change name, for example: init create-hr-policy-assistant");
      return 2;
    }
    try {
      for (const p of init(root, change)) console.log(`created ${p}`);
      const result = build(root);
      if ("error" in result) throw new Error(result.error);
      for (const p of result.written) console.log(`created ${p}`);
      return 0;
    } catch (error) {
      console.error(error.message);
      return 2;
    }
  }
  if (command === "build") {
    const result = build(root, { force: args.includes("--force") });
    if ("error" in result) {
      console.error(result.error);
      return result.lost ? 1 : 2;
    }
    for (const p of result.written) console.log(`wrote ${p}`);
    for (const p of result.removed) console.log(`removed ${p}`);
    for (const t of result.dropped) console.log(`dropped task (its use case is gone): ${t}`);
    if (!result.written.length && !result.removed.length) console.log("Everything is up to date.");
    return 0;
  }
  if (command === "check") {
    const level = option(args, "--level") ?? "engineering";
    if (!LEVELS.includes(level)) {
      console.error(`--level must be one of ${LEVELS.join(", ")}.`);
      return 2;
    }
    const loaded = loadProject(root);
    if (!loaded.ok) {
      console.error(loaded.error);
      return 2;
    }
    const report = check(loaded, level);
    const validation = level === "engineering" && !args.includes("--no-validate") && report.stale.length === 0 ? validate(root, loaded.what.changeName) : null;
    const ok = report.problems.length === 0 && report.stale.length === 0 && report.lost.length === 0 && (validation?.ok ?? true);
    if (args.includes("--json")) {
      console.log(JSON.stringify({ ok, change: loaded.what.changeName, ...report, validate: validation }, null, 2));
      return ok ? 0 : 1;
    }
    for (const l of LEVELS.slice(0, LEVELS.indexOf(level) + 1)) {
      const mine = report.problems.filter((p) => p.level === l);
      if (mine.length) console.log(`
${l}:
${mine.map((p) => `  - ${p.where}: ${p.message}`).join("\n")}`);
    }
    if (report.lost.length) {
      console.log(`
Text build would drop, because it is outside the sections the format reads (move it into one, or delete it, before running build):
${describeLost(report.lost)}`);
    }
    if (report.stale.length) console.log(`
Out of date (${report.lost.length ? "run build once the text above is placed" : "run build"}): ${report.stale.join(", ")}`);
    if (validation && !validation.ok) console.log(`
openspec validate ${loaded.what.changeName} --strict failed:
${validation.output}`);
    if (level === "engineering" && validation === null && !args.includes("--no-validate") && report.stale.length === 0) {
      console.log(`
The openspec CLI isn't installed, so ${changeDir(loaded.what)} wasn't validated.`);
    }
    console.log(ok ? `
No problems up to the ${level} level.` : "");
    return ok ? 0 : 1;
  }
  console.log(USAGE);
  return command === void 0 || command === "--help" || command === "help" ? 0 : 2;
}
process.exitCode = main(process.argv.slice(2));
