import { idNumber } from "./ids";
import { NONE, bulletList, oneLine, paragraphs } from "./markdown";
import { diagramOfEntities } from "./serialize";
import { AUTONOMY_LEVEL_LABELS, SYSTEM_ROLES, SYSTEM_ROLE_LABELS, describeAi, needsAutonomyRules, type What } from "./types";

const cell = (text: string) => oneLine(text).replace(/\|/g, "\\|") || "-";

function dataModel(what: What): string {
  if (what.entities.length === 0) return NONE;
  const entities = what.entities.map((e) => {
    const attributes = e.attributes.length ? e.attributes.map((a) => `- ${oneLine(a.name)}: ${oneLine(a.description)}`).join("\n") : NONE;
    return `### ${oneLine(e.name)}\n${paragraphs(e.description) || NONE}\n\n${attributes}`;
  });
  const relationships = what.relationships.length
    ? what.relationships.map((r) => `- ${oneLine(r.from)} -> ${oneLine(r.to)} (${r.cardinality}): ${oneLine(r.label)}`).join("\n")
    : NONE;
  return `\`\`\`mermaid\n${diagramOfEntities(what)}\n\`\`\`\n\n${entities.join("\n\n")}\n\n### Relationships\n${relationships}`;
}

function systems(what: What): string {
  const named = what.systems.filter((s) => s.name.trim());
  if (named.length === 0) return `${NONE} The product connects to no external system.`;
  return SYSTEM_ROLES.filter((role) => named.some((s) => s.role === role))
    .map((role) => {
      const items = named.filter((s) => s.role === role).map((s) => `- **${oneLine(s.name)}:** ${oneLine(s.needs) || NONE}`);
      return `### ${SYSTEM_ROLE_LABELS[role]}\n${items.join("\n")}`;
    })
    .join("\n\n");
}

function autonomy(what: What): string {
  if (what.autonomyRules.length === 0) {
    return needsAutonomyRules(what.product) ? NONE : `${NONE} The product takes no actions in other systems.`;
  }
  const rows = [...what.autonomyRules]
    .sort((a, b) => idNumber(a.id) - idNumber(b.id))
    .map((r) => `| ${r.id} | ${cell(r.action)} | ${cell(r.system)} | ${AUTONOMY_LEVEL_LABELS[r.level]} | ${cell(r.limits)} | ${r.reversible ? "Yes" : "No"} |`);
  return [
    "| Rule | Action | System | Level | Limits | Can be undone |",
    "|---|---|---|---|---|---|",
    ...rows,
    "",
    "Check every action against its rule before it runs: refuse actions no rule allows, and actions past a limit.",
  ].join("\n");
}

/**
 * design.md for the exported change, written from the specs with no AI and
 * no dates, so the same specs always give the same file. It stays
 * technology-neutral: building choices are the team's.
 */
export function renderDesign(what: What): string {
  const { brief } = what;
  const context = [paragraphs(what.product.idea), brief.forWhom.trim() ? `For: ${oneLine(brief.forWhom)}` : "", describeAi(what.product) ? `${describeAi(what.product)}.` : ""]
    .filter(Boolean)
    .join("\n\n");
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

Technology choices (languages, frameworks, data stores, hosting, AI models) are made by the team, or follow \`docs/architecture.md\` when the engineering setup is included. Record each one here before building.
`;
}
