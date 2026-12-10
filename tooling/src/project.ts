import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
import { lostLines, describeLost, type LostLine } from "./lost";
import { mergeDesign, mergeTasks } from "./merge";
import { checkCompleteness, type Issue } from "./what/completeness";
import { formatId, idNumber } from "./what/ids";
import { parseOpenspec } from "./what/parse";
import { applyDeletions, confirmedWhat } from "./what/plan";
import { OPENSPEC_DIR, PRODUCT_DIR, PRODUCT_FILE, changeDir, serializeWhat, type FileMap } from "./what/serialize";
import { findTechnologyTerms } from "./what/technology";
import { behaviourProblems, dataProblems, type Traces } from "./what/traces";
import { SCHEMA_NAME, WHAT_FORMAT_VERSION, type What } from "./what/types";

export const LEVELS = ["direction", "behaviour", "data", "engineering"] as const;
export type Level = (typeof LEVELS)[number];

/** Reads `docs/product/` and the non-archived OpenSpec changes under `root` into a map of "/"-separated paths. */
export function readProject(root: string): FileMap {
  const files: FileMap = {};
  const walk = (rel: string) => {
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

type Meta = Record<string, unknown> & { releases?: string[]; journey?: string[]; counters?: Record<string, number>; traces?: Traces };

const readMeta = (files: FileMap): Meta | null => {
  try {
    return JSON.parse(files[PRODUCT_FILE] ?? "") as Meta;
  } catch {
    return null;
  }
};

/**
 * releases.md names releases and journey steps by position; product.json holds
 * their ids. When releases or steps were added to the Markdown, give them the
 * next free ids so their use cases keep their place.
 */
function withIdsForNewReleasesAndSteps(files: FileMap): FileMap {
  const meta = readMeta(files);
  if (!meta) return files;
  const releasesMd = files[`${PRODUCT_DIR}/releases.md`] ?? "";
  const releaseCount = [...releasesMd.matchAll(/^## Release (\d+)/gm)].length;
  const journey = /^## Journey\s*$([\s\S]*?)(?=^## |(?![\s\S]))/m.exec(releasesMd)?.[1] ?? "";
  const stepCount = journey.split("\n").filter((l) => /^\s*\d+[.)]\s+\S/.test(l)).length;
  const counters = { nextRelease: 1, nextStep: 1, ...(meta.counters ?? {}) };
  const extend = (ids: string[] | undefined, count: number, prefix: "REL" | "STEP", key: "nextRelease" | "nextStep") => {
    const list = [...(ids ?? [])];
    let next = Math.max(counters[key], ...list.map((id) => idNumber(id) + 1), 1);
    while (list.length < count) list.push(formatId(prefix, next++));
    counters[key] = next;
    return list;
  };
  const releases = extend(meta.releases, releaseCount, "REL", "nextRelease");
  const steps = extend(meta.journey, stepCount, "STEP", "nextStep");
  return { ...files, [PRODUCT_FILE]: JSON.stringify({ ...meta, releases, journey: steps, counters }) };
}

export type Loaded = { ok: true; what: What; traces?: Traces; files: FileMap } | { ok: false; error: string };

export function loadProject(root: string): Loaded {
  const files = readProject(root);
  if (!files[PRODUCT_FILE]) return { ok: false, error: `No ${PRODUCT_FILE} under ${root}. Run "specs.mjs init <change-name>" first.` };
  const meta = readMeta(files);
  if (!meta) return { ok: false, error: `${PRODUCT_FILE} isn't valid JSON.` };
  const parsed = parseOpenspec(withIdsForNewReleasesAndSteps(files));
  if (!parsed.ok) return { ok: false, error: parsed.error };
  return { ok: true, what: parsed.what, traces: meta.traces, files };
}

export type BuildResult = { written: string[]; removed: string[]; dropped: string[] };

/**
 * What `build` would write: every generated file, design.md and tasks.md
 * merged with what was added to them, product.json with its traces kept.
 * openspec/config.yaml is only written when missing, since teams add context to it.
 */
export function plannedFiles(loaded: Extract<Loaded, { ok: true }>): { files: FileMap; dropped: string[] } {
  const what = applyDeletions(loaded.what);
  const generated = serializeWhat(what);
  const dir = changeDir(what);
  const files: FileMap = {};
  for (const [p, content] of Object.entries(generated)) {
    if (p.endsWith(".gitkeep")) continue;
    if (p === `${OPENSPEC_DIR}/config.yaml` && loaded.files[p] !== undefined) continue;
    files[p] = content;
  }
  files[`${dir}/design.md`] = mergeDesign(generated[`${dir}/design.md`], loaded.files[`${dir}/design.md`]);
  const tasks = mergeTasks(generated[`${dir}/tasks.md`], loaded.files[`${dir}/tasks.md`]);
  files[`${dir}/tasks.md`] = tasks.markdown;
  // .openspec.yaml may carry more than the schema and date; keep it when it declares the schema.
  const yaml = loaded.files[`${dir}/.openspec.yaml`];
  if (yaml && new RegExp(`^schema:\\s*${SCHEMA_NAME}\\s*$`, "m").test(yaml)) files[`${dir}/.openspec.yaml`] = yaml;
  if (loaded.traces) {
    const meta = JSON.parse(files[PRODUCT_FILE]) as Record<string, unknown>;
    files[PRODUCT_FILE] = `${JSON.stringify({ ...meta, traces: loaded.traces }, null, 2)}\n`;
  }
  return { files, dropped: tasks.dropped };
}

/** Files that are generated per item and may need removing: use case files and capability specs. */
const isPerItem = (p: string, dir: string) =>
  new RegExp(`^${PRODUCT_DIR}/(use-cases|work-in-progress)/UC-\\d+[^/]*\\.md$`).test(p) || (p.startsWith(`${dir}/specs/`) && p.endsWith("/spec.md"));

/** Refuses when build would drop text people wrote, unless `force` says to drop it. */
export function build(root: string, { force = false } = {}): BuildResult | { error: string; lost?: LostLine[] } {
  const loaded = loadProject(root);
  if (!loaded.ok) return { error: loaded.error };
  const { files, dropped } = plannedFiles(loaded);
  const dir = changeDir(loaded.what);
  const lost = lostLines(loaded.files, files, dir);
  if (lost.length && !force) {
    return {
      error: `Nothing was written: build would drop text it can't place.\n${describeLost(lost)}\nMove each line into a section the format reads (see FORMAT.md), or delete it, then run build again. "build --force" drops it.`,
      lost,
    };
  }
  const written: string[] = [];
  for (const [p, content] of Object.entries(files)) {
    if (loaded.files[p] === content) continue;
    const abs = path.join(root, p);
    mkdirSync(path.dirname(abs), { recursive: true });
    writeFileSync(abs, content);
    written.push(p);
  }
  const removed = Object.keys(loaded.files).filter((p) => isPerItem(p, dir) && files[p] === undefined);
  for (const p of removed) {
    rmSync(path.join(root, p));
    const parent = path.dirname(path.join(root, p));
    if (existsSync(parent) && readdirSync(parent).length === 0) rmSync(parent, { recursive: true });
  }
  return { written, removed, dropped };
}

export type CheckReport = { level: Level; problems: { level: Level; where: string; message: string }[]; stale: string[]; lost: LostLine[] };

const SECTIONS: Record<Level, string[]> = {
  direction: ["brief", "proposal"],
  behaviour: ["map", "useCase", "businessRule"],
  data: ["entity", "relationships", "system", "autonomy"],
  engineering: ["capability"],
};

const OWNED_BY: Record<string, Level> = {
  "Add at least one use case.": "behaviour",
  "Add at least one requirement spec.": "engineering",
};

/** A use case's entities are written by the data level, which checks them. */
const ownerOf = (issue: Issue): Level =>
  OWNED_BY[issue.message] ??
  (issue.location.section === "useCase" && /entit/i.test(issue.message) ? "data" : LEVELS.find((l) => SECTIONS[l].includes(issue.location.section)) ?? "engineering");

function whereOf(issue: Issue): string {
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

/** The text each level writes, to look for named technologies. System names are allowed. */
function textOf(what: What, level: Level): { where: string; text: string }[] {
  switch (level) {
    case "direction":
      return [
        { where: `${PRODUCT_DIR}/brief.md`, text: JSON.stringify({ idea: what.product.idea, ...what.brief }) },
        { where: "proposal.md", text: JSON.stringify(what.proposal) },
      ];
    case "behaviour":
      return [
        ...what.useCases.map((u) => ({ where: u.id, text: JSON.stringify(u) })),
        ...what.businessRules.map((r) => ({ where: `${PRODUCT_DIR}/business-rules.md (${r.id})`, text: JSON.stringify(r) })),
        { where: `${PRODUCT_DIR}/releases.md`, text: JSON.stringify({ releases: what.releases, journey: what.journey }) },
      ];
    case "data":
      return [
        { where: `${PRODUCT_DIR}/entities.md`, text: JSON.stringify({ entities: what.entities, relationships: what.relationships }) },
        { where: `${PRODUCT_DIR}/systems.md`, text: JSON.stringify(what.systems.map((s) => s.needs)) },
      ];
    case "engineering":
      return what.capabilities.map((c) => ({ where: `specs/${c.id}`, text: JSON.stringify(c) }));
  }
}

/**
 * Everything wrong with the spec up to `level`: completeness gaps, named
 * technologies, broken traces, and generated files that are out of date.
 * Work in progress is left out of the traces: it neither delivers nor needs anything yet.
 */
export function check(loaded: Extract<Loaded, { ok: true }>, level: Level = "engineering"): CheckReport {
  const upTo = LEVELS.slice(0, LEVELS.indexOf(level) + 1);
  const what = loaded.what;
  const problems: CheckReport["problems"] = [];
  for (const issue of checkCompleteness(what).issues) {
    const owner = ownerOf(issue);
    if (upTo.includes(owner)) problems.push({ level: owner, where: whereOf(issue), message: issue.message });
  }
  for (const l of upTo) {
    for (const { where, text } of textOf(what, l)) {
      const terms = findTechnologyTerms(text);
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

/** A new, empty spec: product.json, the change folder and, when missing, openspec/config.yaml. */
export function init(root: string, change: string, today = new Date().toISOString().slice(0, 10)): string[] {
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(change)) throw new Error(`"${change}" isn't a valid change name: use lowercase words separated by dashes.`);
  if (existsSync(path.join(root, PRODUCT_FILE))) throw new Error(`${PRODUCT_FILE} already exists.`);
  const files: FileMap = {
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
        journey: [],
      },
      null,
      2,
    )}\n`,
    [`${OPENSPEC_DIR}/changes/${change}/.openspec.yaml`]: `schema: ${SCHEMA_NAME}\ncreated: ${today}\n`,
  };
  if (!existsSync(path.join(root, OPENSPEC_DIR, "config.yaml"))) files[`${OPENSPEC_DIR}/config.yaml`] = `schema: ${SCHEMA_NAME}\n`;
  for (const [p, content] of Object.entries(files)) {
    const abs = path.join(root, p);
    if (existsSync(abs)) continue;
    mkdirSync(path.dirname(abs), { recursive: true });
    writeFileSync(abs, content);
  }
  return Object.keys(files);
}
