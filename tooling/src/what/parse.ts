import { formatId, idNumber, reconcileCounters } from "./ids";
import { NONE, unescapeParagraphs } from "./markdown";
import { FOLDED_REQUIREMENT } from "./fold";
import { normalizePlan } from "./plan";
import { WHY_BUILD_HEADING, WHY_US_HEADING, type FileMap } from "./serialize";
import {
  AUTONOMY_LEVEL_LABELS,
  AUTONOMY_LEVELS,
  DIRECTION_PARTS,
  SCHEMA_NAME,
  SCHEMA_VERSION,
  WHAT_FORMAT_VERSION,
  type AlternateFlow,
  type AutonomyRule,
  type DirectionPart,
  type ProductBrief,
  type BusinessRule,
  type Capability,
  type Cardinality,
  type Entity,
  type Relationship,
  type Requirement,
  SYSTEM_ROLE_LABELS,
  SYSTEM_ROLES,
  USE_CASE_STATUS_LABELS,
  USE_CASE_STATUSES,
  type JourneyStep,
  type Product,
  type Release,
  type System,
  type UseCase,
  type UseCaseStatus,
  type What,
} from "./types";

export type ParseResult = { ok: true; what: What } | { ok: false; error: string };

type Section = { heading: string; body: string };

/** Splits markdown on headings of exactly `level` hashes; text before the first one is dropped. */
function sections(markdown: string, level: number): Section[] {
  const marker = `${"#".repeat(level)} `;
  const result: Section[] = [];
  let current: Section | null = null;
  for (const line of markdown.replace(/\r\n/g, "\n").split("\n")) {
    if (line.startsWith(marker)) {
      if (current) result.push(current);
      current = { heading: line.slice(marker.length).trim(), body: "" };
    } else if (current) {
      current.body += `${line}\n`;
    }
  }
  if (current) result.push(current);
  return result.map((s) => ({ ...s, body: s.body.trim() }));
}

const section = (markdown: string, level: number, heading: string) =>
  sections(markdown, level).find((s) => s.heading.toLowerCase() === heading.toLowerCase())?.body ?? "";

const text = (body: string) => (body.trim() === NONE ? "" : unescapeParagraphs(body));

const bullets = (body: string) =>
  body
    .split("\n")
    .map((l) => /^\s*[-*]\s+(.*)$/.exec(l)?.[1].trim())
    .filter((l): l is string => !!l && l !== NONE);

const numbered = (body: string) =>
  body
    .split("\n")
    .map((l) => /^\s*\d+[.)]\s+(.*)$/.exec(l)?.[1].trim())
    .filter((l): l is string => !!l);

const titleAfter = (markdown: string, pattern: RegExp) => {
  const firstHeading = markdown.split("\n").find((l) => l.startsWith("# ")) ?? "";
  return pattern.exec(firstHeading)?.[1]?.trim() ?? "";
};

const STATUS_BY_LABEL = new Map(USE_CASE_STATUSES.map((s) => [USE_CASE_STATUS_LABELS[s].toLowerCase(), s] as const));

/** A use case file; `releases` are the release ids in order, as product.json lists them, and `steps` the journey by name. */
function parseUseCase(markdown: string, releases: string[], steps: JourneyStep[]): UseCase | null {
  const heading = /^# (UC-\d+):\s*(.*)$/m.exec(markdown);
  if (!heading) return null;
  const field = (label: string) => new RegExp(`^\\*\\*${label}:\\*\\*\\s*(.*)$`, "m").exec(markdown)?.[1].trim() ?? "";
  const actor = field("Primary actor");
  const status: UseCaseStatus = STATUS_BY_LABEL.get(field("Status").toLowerCase()) ?? "toConfirm";
  const releaseNumber = Number(/^Release (\d+)$/i.exec(field("Release"))?.[1] ?? 0);
  const dependsOn = field("Depends on").match(/UC-\d+/g) ?? [];
  const stepName = field("Step").toLowerCase();
  const step = steps.find((s) => s.name.trim().toLowerCase() === stepName)?.id ?? null;
  const alternateFlows: AlternateFlow[] = sections(section(markdown, 2, "Alternate Flows"), 3).map(
    (flow) => {
      const [, id = "", title = flow.heading] = /^([^.\s]+)\.\s*(.*)$/.exec(flow.heading) ?? [];
      return { id, title, steps: numbered(flow.body) };
    },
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
    step,
  };
}

/** The "Journey" section of releases.md: one numbered step per line, with ids from product.json. */
function parseJourney(markdown: string, ids: string[]): JourneyStep[] {
  return numbered(section(markdown, 2, "Journey")).map((name, i) => ({ id: ids[i] ?? formatId("STEP", i + 1), name: name === "Unnamed step" ? "" : name }));
}

/** releases.md: each "## Release N" in order, with ids from product.json. */
function parseReleases(markdown: string, ids: string[]): Release[] {
  return sections(markdown, 2).flatMap((s) => {
    const heading = /^Release (\d+)(?::\s*(.*))?$/i.exec(s.heading);
    if (!heading) return [];
    const n = Number(heading[1]);
    return [
      {
        id: ids[n - 1] ?? formatId("REL", n),
        headline: heading[2]?.trim() ?? "",
        objectives: bullets(section(s.body, 3, "Objectives")),
        reasoning: text(section(s.body, 3, "Reasoning")),
      },
    ];
  });
}

/** brief.md is what people edit, so its Kind wins; `recorded` is the kind in product.json. */
function parseBrief(markdown: string, recorded?: unknown): ProductBrief {
  const body = (heading: string) => section(markdown, 2, heading);
  const kindText = text(body("Kind"));
  const kind = kindText ? (/internal/i.test(kindText) ? "internal" : "customers") : recorded === "internal" ? "internal" : "customers";
  return {
    kind,
    forWhom: text(body("Who It Is For")),
    stakeholders: bullets(body("Stakeholders")),
    problem: text(body("Their Problem")),
    valueProp: text(body("Value Proposition")),
    whyUs: text(body(WHY_US_HEADING)) || text(body(WHY_BUILD_HEADING)),
    scope: bullets(body("Scope")),
    nonGoals: bullets(body("Non-Goals")),
  };
}

function parseBusinessRules(markdown: string): BusinessRule[] {
  return sections(markdown, 2)
    .map((s) => {
      const match = /^(BR-\d+):\s*(.*)$/.exec(s.heading);
      return match ? { id: match[1], name: match[2].trim(), text: text(s.body) } : null;
    })
    .filter((r): r is BusinessRule => r !== null);
}

const CARDINALITIES: Cardinality[] = ["one-to-one", "one-to-many", "many-to-many"];

function parseEntities(markdown: string): { entities: Entity[]; relationships: Relationship[] } {
  const all = sections(markdown, 2);
  const entities = all
    .filter((s) => s.heading.toLowerCase() !== "relationships")
    .map((s) => {
      const [description, attributeBlock = ""] = s.body.split(/^\*\*Attributes:\*\*\s*$/m);
      return {
        name: s.heading,
        description: text(description),
        attributes: bullets(attributeBlock).map((line) => {
          const index = line.indexOf(":");
          return index === -1
            ? { name: line, description: "" }
            : { name: line.slice(0, index).trim(), description: line.slice(index + 1).trim() };
        }),
      };
    });
  const relationships = bullets(section(markdown, 2, "Relationships"))
    .map((line) => /^(.+?)\s+->\s+(.+?)\s+\(([a-z-]+)\):\s*(.*)$/.exec(line))
    .filter((m): m is RegExpExecArray => !!m && CARDINALITIES.includes(m[3] as Cardinality))
    .map((m) => ({ from: m[1], to: m[2], cardinality: m[3] as Cardinality, label: m[4] }));
  return { entities, relationships };
}

function parseCapability(id: string, markdown: string): Capability {
  const added = section(markdown, 2, "ADDED Requirements");
  const requirements: Requirement[] = sections(added, 3)
    .filter((s) => s.heading.startsWith("Requirement:"))
    .map((s) => {
      const [description] = s.body.split(/^#### /m);
      const scenarios = sections(s.body, 4)
        .filter((sc) => sc.heading.startsWith("Scenario:"))
        .map((sc) => ({
          name: sc.heading.replace(/^Scenario:\s*/, ""),
          when: /\*\*WHEN\*\*\s*(.*)$/m.exec(sc.body)?.[1].trim() ?? "",
          then: /\*\*THEN\*\*\s*(.*)$/m.exec(sc.body)?.[1].trim() ?? "",
        }));
      return {
        name: s.heading.replace(/^Requirement:\s*/, ""),
        text: description.trim().replace(/\s+/g, " "),
        scenarios,
      };
    });
  return { id, purpose: text(section(markdown, 2, "Purpose")).replace(/\s+/g, " "), requirements };
}

const LEVEL_BY_LABEL = new Map(AUTONOMY_LEVELS.map((level) => [AUTONOMY_LEVEL_LABELS[level].toLowerCase(), level] as const));

function parseAutonomyRules(markdown: string): AutonomyRule[] {
  return sections(markdown, 2).flatMap((s) => {
    const heading = /^(AR-\d+):\s*(.*)$/.exec(s.heading);
    if (!heading) return [];
    const field = (label: string) => new RegExp(`^\\*\\*${label}:\\*\\*\\s*(.*)$`, "m").exec(s.body);
    const fields = ["System", "Level", "Limits", "Can be undone"].map(field);
    const value = (i: number) => text(fields[i]?.[1].trim() ?? "");
    const note = fields.reduce((body, f) => (f ? body.replace(f[0], "") : body), s.body);
    return [
      {
        id: heading[1],
        action: heading[2].trim(),
        system: value(0),
        // An unreadable level falls back to the safer one: a person approves.
        level: LEVEL_BY_LABEL.get(value(1).toLowerCase()) ?? "approval",
        limits: value(2),
        reversible: /^yes/i.test(value(3)),
        note: text(note),
      },
    ];
  });
}

const ROLE_BY_LABEL = new Map<string, System["role"]>(SYSTEM_ROLES.map((role) => [SYSTEM_ROLE_LABELS[role].toLowerCase(), role] as const));

function parseSystems(markdown: string): System[] {
  return sections(markdown, 2).map((s) => {
    const roleLine = /^\*\*Role:\*\*\s*(.*)$/m.exec(s.body);
    const needs = roleLine ? s.body.replace(roleLine[0], "") : s.body;
    return {
      name: s.heading,
      role: ROLE_BY_LABEL.get(roleLine?.[1].trim().toLowerCase() ?? "") ?? "other",
      needs: text(needs),
    };
  });
}

type FactoryMeta = {
  formatVersion?: number;
  product?: unknown;
  kind?: unknown;
  change?: string;
  counters?: Partial<What["counters"]>;
  assumed?: unknown;
  useCaseOrder?: unknown;
  releases?: unknown;
  journey?: unknown;
};

/** Assumed parts recorded in product.json, keeping only parts this version knows. */
const assumedIn = (meta: FactoryMeta): DirectionPart[] =>
  Array.isArray(meta.assumed) ? DIRECTION_PARTS.filter((p) => (meta.assumed as unknown[]).includes(p)) : [];

const strings = (value: unknown): string[] => (Array.isArray(value) ? value.filter((v): v is string => typeof v === "string") : []);

/** The product recorded in product.json: an idea, and how far its AI goes when it uses AI. */
function productIn(meta: FactoryMeta): Product {
  const value = (meta.product ?? {}) as { idea?: unknown; ai?: { effect?: unknown } };
  const effect = value.ai?.effect;
  return {
    idea: typeof value.idea === "string" ? value.idea : "",
    ...(effect === "answers" || effect === "drafts" || effect === "acts" ? { ai: { effect } } : {}),
  };
}

const NOT_PRODUCT_SPEC = "No product spec found: docs/product/product.json needs an OpenSpec change in the spec-driven schema next to it.";

/** Earlier versions aren't supported for now: their exports are refused rather than half read. */
export const EARLIER_EXPORT =
  "This spec uses an earlier format (before formatVersion 5), which these scripts can't read.";

const escaped = (path: string) => path.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** The changes under an `openspec/` root that declare one of `schemas`. */
function changesIn(files: FileMap, root: string, schemas: string[]): string[] {
  return Object.keys(files)
    .map((p) => new RegExp(`^${escaped(root)}changes/([^/]+)/\\.openspec\\.yaml$`).exec(p))
    .filter((m): m is RegExpExecArray => !!m && m[1] !== "archive")
    .map((m) => m[1])
    .filter((name) => {
      const declared = /^schema:\s*(\S+)\s*$/m.exec(files[`${root}changes/${name}/.openspec.yaml`])?.[1];
      return !!declared && schemas.includes(declared);
    });
}

/** The change's capabilities in the proposal's order, read from `specs/<id>/spec.md`. */
function capabilitiesIn(files: FileMap, dir: string, proposalMd: string): Capability[] {
  const order = bullets(section(section(proposalMd, 2, "Capabilities"), 3, "New Capabilities"))
    .map((line) => /^`([^`]+)`/.exec(line)?.[1])
    .filter((id): id is string => !!id);
  return Object.keys(files)
    .map((p) => new RegExp(`^${escaped(dir)}specs/(.+)/spec\\.md$`).exec(p))
    .filter((m): m is RegExpExecArray => !!m)
    .map((m) => parseCapability(m[1], files[m[0]]))
    .sort((a, b) => {
      const rank = (id: string) => (order.includes(id) ? order.indexOf(id) : Infinity);
      return rank(a.id) - rank(b.id) || a.id.localeCompare(b.id);
    });
}

const proposalOf = (proposalMd: string): What["proposal"] => ({
  title: titleAfter(proposalMd, /^# Proposal:\s*(.*)$/),
  why: text(section(proposalMd, 2, "Why")),
  vision: text(section(proposalMd, 2, "Vision")),
  currentSituation: text(section(proposalMd, 2, "Current Situation and Alternatives")),
  successMeasures: bullets(section(proposalMd, 2, "Success Measures")),
  whatChanges: bullets(section(proposalMd, 2, "What Changes")),
  impact: text(section(proposalMd, 2, "Impact")),
});

const readUseCases = (files: FileMap, dir: string, releases: string[], steps: JourneyStep[]) =>
  Object.keys(files)
    .filter((p) => p.startsWith(dir) && /\/UC-\d+[^/]*\.md$/.test(p))
    .map((p) => parseUseCase(files[p], releases, steps))
    .filter((u): u is UseCase => u !== null)
    .sort((a, b) => idNumber(a.id) - idNumber(b.id));

/**
 * Reads an export back into a What: `docs/product/` plus an OpenSpec change in
 * the default schema, in the current format. Exports from earlier versions,
 * including the `product-spec` and `agent-spec` layouts, are refused.
 */
export function parseOpenspec(files: FileMap): ParseResult {
  const productFile = Object.keys(files)
    .filter((p) => /(^|\/)docs\/product\/product\.json$/.test(p))
    .sort((a, b) => a.length - b.length)[0];
  if (productFile) return parseStandard(files, productFile.replace(/docs\/product\/product\.json$/, ""));
  const earlierLayout = Object.entries(files).some(([p, content]) => p.endsWith(".openspec.yaml") && /^schema:\s*(product-spec|agent-spec)\s*$/m.test(content));
  return { ok: false, error: earlierLayout ? EARLIER_EXPORT : NOT_PRODUCT_SPEC };
}

/**
 * The current layout. People read and edit `docs/product/`, so the use cases,
 * rules, entities, systems and autonomy rules come from there; requirements
 * folded in from them are dropped from the specs.
 */
function parseStandard(files: FileMap, base: string): ParseResult {
  let meta: FactoryMeta;
  try {
    meta = JSON.parse(files[`${base}docs/product/product.json`]) as FactoryMeta;
  } catch {
    return { ok: false, error: "The file docs/product/product.json is damaged and can't be read." };
  }
  if (typeof meta.formatVersion !== "number" || meta.formatVersion < WHAT_FORMAT_VERSION) return { ok: false, error: EARLIER_EXPORT };
  const root = `${base}openspec/`;
  const changes = changesIn(files, root, [SCHEMA_NAME]);
  const changeName = meta.change && changes.includes(meta.change) ? meta.change : changes.length === 1 ? changes[0] : null;
  if (!changeName) {
    return { ok: false, error: changes.length > 1 ? "Several spec-driven changes were found and product.json doesn't name one: set \"change\" in docs/product/product.json." : NOT_PRODUCT_SPEC };
  }
  const dir = `${root}changes/${changeName}/`;
  const productDir = `${base}docs/product/`;
  const read = (path: string) => files[path] ?? "";
  const proposalMd = read(`${dir}proposal.md`);
  const briefMd = read(`${productDir}brief.md`);
  const recorded = productIn(meta);
  const releaseIds = strings(meta.releases);
  const journey = parseJourney(read(`${productDir}releases.md`), strings(meta.journey));
  const order = strings(meta.useCaseOrder);
  const rank = (id: string) => (order.includes(id) ? order.indexOf(id) : order.length + idNumber(id));
  const useCases = [...readUseCases(files, `${productDir}use-cases/`, releaseIds, journey), ...readUseCases(files, `${productDir}work-in-progress/`, releaseIds, journey)].sort(
    (a, b) => rank(a.id) - rank(b.id),
  );
  const capabilities = capabilitiesIn(files, dir, proposalMd)
    .map((c) => ({ ...c, requirements: c.requirements.filter((r) => !FOLDED_REQUIREMENT.test(r.name)) }))
    .filter((c) => c.requirements.length > 0);
  const { entities, relationships } = parseEntities(read(`${productDir}entities.md`));

  const what: What = {
    formatVersion: WHAT_FORMAT_VERSION,
    schemaVersion: SCHEMA_VERSION,
    // brief.md is what people edit, so its idea wins over the copy in product.json.
    product: { ...recorded, idea: text(section(briefMd, 2, "Idea")) || recorded.idea },
    brief: parseBrief(briefMd, meta.kind),
    changeName,
    created: /^created:\s*(\S+)\s*$/m.exec(read(`${dir}.openspec.yaml`))?.[1] ?? new Date().toISOString().slice(0, 10),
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
    assumed: assumedIn(meta),
  };
  return { ok: true, what: normalizePlan(reconcileCounters(what)) };
}
