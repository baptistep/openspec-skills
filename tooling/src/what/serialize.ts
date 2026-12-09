import { renderDesign } from "./design";
import { foldedCapabilities } from "./fold";
import { idNumber } from "./ids";
import { confirmedWhat, isConfirmed, notPlanned, releaseLabel, releaseName, plannedIn } from "./plan";
import { renderTasks } from "./tasks";
import {
  NONE,
  bulletList,
  mermaidId,
  mermaidLabel,
  numberedList,
  oneLine,
  paragraphs,
  slugify,
} from "./markdown";
import { AUTONOMY_LEVEL_LABELS, PRODUCT_KIND_LABELS, SCHEMA_NAME, SYSTEM_ROLE_LABELS, USE_CASE_STATUS_LABELS, needsAutonomyRules, type Capability, type Cardinality, type Entity, type Relationship, type UseCase, type What } from "./types";

/** Relative path -> file content. Paths always use "/" and start at the export root. */
export type FileMap = Record<string, string>;

export const OPENSPEC_DIR = "openspec";
/** The readable product files: the brief, use cases, rules, entities, systems and autonomy rules. Import reads them back. */
export const PRODUCT_DIR = "docs/product";
export const PRODUCT_FILE = `${PRODUCT_DIR}/product.json`;
/** Use cases still to confirm (or to delete, when exported anyway), kept apart from the plan. */
export const WORK_IN_PROGRESS_DIR = `${PRODUCT_DIR}/work-in-progress`;

export const changeDir = (what: What) => `${OPENSPEC_DIR}/changes/${what.changeName}`;

export const fileNameForUseCase = (useCase: UseCase) =>
  `${useCase.id}-${slugify(useCase.name)}.md`;

/** Use cases and rules are always written in id order, so the output is canonical. */
const byId = <T extends { id: string }>(items: T[]) =>
  [...items].sort((a, b) => idNumber(a.id) - idNumber(b.id));

export const WHY_US_HEADING = "Why Us";
export const WHY_BUILD_HEADING = "Why Build, Not Buy";

/** The product brief. What ships first, and why, is in the release plan. */
export function renderProductBrief(what: What): string {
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

const caseLine = (u: UseCase) => `- ${u.id}: ${oneLine(u.name)}`;
const caseList = (useCases: UseCase[]) => (useCases.length ? useCases.map(caseLine).join("\n") : NONE);

/** The release plan: each release in order with its headline, objectives, reasoning and use cases (in map order), then the rest. */
export function renderReleases(what: What): string {
  const releases = what.releases.map((r, i) =>
    [
      `## ${releaseName(i)}${r.headline.trim() ? `: ${oneLine(r.headline)}` : ""}`,
      `### Objectives\n${bulletList(r.objectives)}`,
      `### Reasoning\n${paragraphs(r.reasoning) || NONE}`,
      `### Use Cases\n${caseList(plannedIn(what, r.id))}`,
    ].join("\n\n"),
  );
  const wip = what.useCases.filter((u) => !isConfirmed(u));
  const journey = what.journey.length ? what.journey.map((s, i) => `${i + 1}. ${oneLine(s.name) || "Unnamed step"}`).join("\n") : NONE;
  return `# Release Plan

## Journey

${journey}

${[...releases, `## Not Planned\n\n${caseList(notPlanned(what))}`, `## Work in Progress\n\n${wip.length ? wip.map((u) => `${caseLine(u)} (${USE_CASE_STATUS_LABELS[u.status]})`).join("\n") : NONE}`].join("\n\n")}
`;
}

/**
 * With `capabilities`, the proposal lists those (the exported specs, with use
 * cases and rules folded in). With `releases`, it ends with the release plan.
 */
export function renderProposal(what: What, capabilities = what.capabilities, { releases = false } = {}): string {
  const { proposal } = what;
  const plan = what.releases.map((r, i) =>
    [`### ${releaseName(i)}${r.headline.trim() ? `: ${oneLine(r.headline)}` : ""}`, bulletList(r.objectives), `Use cases: ${plannedIn(what, r.id).filter(isConfirmed).map((u) => u.id).join(", ") || NONE}`].join("\n\n"),
  );
  const newCapabilities = capabilities.length
    ? capabilities.map((c) => `- \`${c.id}\`: ${oneLine(c.purpose)}`).join("\n")
    : NONE;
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
${releases ? `\n## Releases\n\n${plan.join("\n\n") || NONE}\n` : ""}`;
}

/** Mermaid source of the use case diagram of the plan; also drawn in the Product book. */
export function diagramOfUseCases(what: What): string {
  const useCases = byId(confirmedWhat(what).useCases);
  const actors = [...new Set(useCases.map((u) => oneLine(u.primaryActor)).filter(Boolean))];
  const lines = [
    "flowchart LR",
    ...actors.map((actor) => `  ACTOR_${mermaidId(actor)}(["${mermaidLabel(actor)}"])`),
    ...useCases.map(
      (u) => `  ${mermaidId(u.id)}["${mermaidLabel(`${u.id}: ${u.name}`)}"]`,
    ),
    ...useCases
      .filter((u) => oneLine(u.primaryActor))
      .map((u) => `  ACTOR_${mermaidId(u.primaryActor)} --> ${mermaidId(u.id)}`),
  ];
  return lines.join("\n");
}

export function renderUseCaseDiagram(what: What): string {
  return `# Use Case Diagram

\`\`\`mermaid
${diagramOfUseCases(what)}
\`\`\`
`;
}

/** With `what`, the release is named by its number; without, by its id. */
export function renderUseCase(useCase: UseCase, what?: What): string {
  const release = what ? releaseLabel(what, useCase.release) : (useCase.release ?? "Not planned");
  const step = (what?.journey.find((s) => s.id === useCase.step)?.name ?? useCase.step) || "Unsorted";
  const alternateFlows = useCase.alternateFlows.length
    ? useCase.alternateFlows
        .map((flow) => `### ${oneLine(flow.id)}. ${oneLine(flow.title)}\n${numberedList(flow.steps)}`)
        .join("\n\n")
    : NONE;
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

export function renderBusinessRules(what: What): string {
  const rules = what.businessRules.length
    ? byId(what.businessRules)
        .map((r) => `## ${r.id}: ${oneLine(r.name)}\n${paragraphs(r.text) || NONE}`)
        .join("\n\n")
    : NONE;
  return `# Business Rules

${rules}
`;
}

/** Written for every product; one that neither drafts nor acts says it takes no actions. */
export function renderAutonomyRules(what: What): string {
  const rules = what.autonomyRules.length
    ? byId(what.autonomyRules)
        .map((r) =>
          [
            `## ${r.id}: ${oneLine(r.action)}`,
            `**System:** ${oneLine(r.system) || NONE}`,
            `**Level:** ${AUTONOMY_LEVEL_LABELS[r.level]}`,
            `**Limits:** ${oneLine(r.limits) || NONE}`,
            `**Can be undone:** ${r.reversible ? "Yes" : "No"}`,
            ...(r.note.trim() ? ["", paragraphs(r.note)] : []),
          ].join("\n"),
        )
        .join("\n\n")
    : needsAutonomyRules(what.product)
      ? NONE
      : `${NONE} This product takes no actions in other systems.`;
  return `# Autonomy Rules

${rules}
`;
}

const erCardinality: Record<Cardinality, string> = {
  "one-to-one": "||--||",
  "one-to-many": "||--o{",
  "many-to-many": "}o--o{",
};

const erEntity = (entity: Entity) => {
  const attributes = entity.attributes.map((a) => `    string ${mermaidId(a.name).toLowerCase()}`);
  const head = `  ${mermaidId(entity.name)}["${mermaidLabel(entity.name)}"]`;
  return attributes.length ? `${head} {\n${attributes.join("\n")}\n  }` : head;
};

const erRelationship = (r: Relationship) =>
  `  ${mermaidId(r.from)} ${erCardinality[r.cardinality]} ${mermaidId(r.to)} : "${mermaidLabel(r.label) || "relates to"}"`;

/** Mermaid source of the entity diagram; also drawn in the Product book. */
export const diagramOfEntities = (what: What) =>
  ["erDiagram", ...what.entities.map(erEntity), ...what.relationships.map(erRelationship)].join("\n");

export function renderEntities(what: What): string {
  const sections = what.entities.map((entity) => {
    const attributes = entity.attributes.length
      ? entity.attributes.map((a) => `- ${oneLine(a.name)}: ${oneLine(a.description)}`).join("\n")
      : NONE;
    return `## ${oneLine(entity.name)}\n${paragraphs(entity.description) || NONE}\n\n**Attributes:**\n${attributes}`;
  });
  const relationships = what.relationships.length
    ? what.relationships
        .map((r) => `- ${oneLine(r.from)} -> ${oneLine(r.to)} (${r.cardinality}): ${oneLine(r.label)}`)
        .join("\n")
    : NONE;
  return `# Entity Model

\`\`\`mermaid
${diagramOfEntities(what)}
\`\`\`

${[...sections, `## Relationships\n${relationships}`].join("\n\n")}
`;
}

export function renderSystems(what: What): string {
  const systems = what.systems.length
    ? what.systems
        .map((s) => `## ${oneLine(s.name)}\n**Role:** ${SYSTEM_ROLE_LABELS[s.role]}\n\n${paragraphs(s.needs) || NONE}`)
        .join("\n\n")
    : NONE;
  return `# Systems and Connections

${systems}
`;
}

export function renderCapability(capability: Capability): string {
  const requirements = capability.requirements
    .map((req) => {
      const scenarios = req.scenarios
        .map((s) => `#### Scenario: ${oneLine(s.name)}\n- **WHEN** ${oneLine(s.when)}\n- **THEN** ${oneLine(s.then)}`)
        .join("\n\n");
      return `### Requirement: ${oneLine(req.name)}\n${oneLine(req.text)}${scenarios ? `\n\n${scenarios}` : ""}`;
    })
    .join("\n\n");
  return `# Spec Delta

## Purpose

${oneLine(capability.purpose)}

## ADDED Requirements

${requirements}
`;
}

/** The spec's metadata: the product, the change it belongs to and the id counters, so ids are never reused. */
export function renderProductFile(what: What): string {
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
    journey: what.journey.map((s) => s.id),
  };
  return `${JSON.stringify(meta, null, 2)}\n`;
}

/** `docs/product/`: the product as people read it, and the source of truth. */
export function renderProductFolder(what: What): FileMap {
  const files: FileMap = {
    [PRODUCT_FILE]: renderProductFile(what),
    [`${PRODUCT_DIR}/brief.md`]: renderProductBrief(what),
    [`${PRODUCT_DIR}/releases.md`]: renderReleases(what),
    [`${PRODUCT_DIR}/use-cases/diagram.md`]: renderUseCaseDiagram(what),
    [`${PRODUCT_DIR}/business-rules.md`]: renderBusinessRules(what),
    [`${PRODUCT_DIR}/autonomy.md`]: renderAutonomyRules(what),
    [`${PRODUCT_DIR}/entities.md`]: renderEntities(what),
    [`${PRODUCT_DIR}/systems.md`]: renderSystems(what),
  };
  for (const useCase of what.useCases) {
    const dir = isConfirmed(useCase) ? `${PRODUCT_DIR}/use-cases` : WORK_IN_PROGRESS_DIR;
    files[`${dir}/${fileNameForUseCase(useCase)}`] = renderUseCase(useCase, what);
  }
  return files;
}

/**
 * `openspec/`: one change in OpenSpec's default spec-driven schema, with every
 * artifact written, ready to apply. Only confirmed use cases are in it.
 */
export function renderOpenspec(full: What): FileMap {
  const what = confirmedWhat(full);
  const dir = changeDir(what);
  const capabilities = foldedCapabilities(what);
  const files: FileMap = {
    [`${OPENSPEC_DIR}/config.yaml`]: `schema: ${SCHEMA_NAME}\n`,
    [`${OPENSPEC_DIR}/specs/.gitkeep`]: "",
    [`${OPENSPEC_DIR}/changes/archive/.gitkeep`]: "",
    [`${dir}/.openspec.yaml`]: `schema: ${SCHEMA_NAME}\ncreated: ${what.created}\n`,
    [`${dir}/proposal.md`]: renderProposal(what, capabilities, { releases: true }),
    [`${dir}/design.md`]: renderDesign(what),
    [`${dir}/tasks.md`]: renderTasks(what, capabilities),
  };
  for (const capability of capabilities) files[`${dir}/specs/${capability.id}/spec.md`] = renderCapability(capability);
  return files;
}

/** Everything an export holds besides the engineering setup: the OpenSpec change and the product folder. */
export function serializeWhat(what: What): FileMap {
  const files = { ...renderOpenspec(what), ...renderProductFolder(what) };
  return Object.fromEntries(Object.entries(files).sort(([a], [b]) => a.localeCompare(b)));
}
