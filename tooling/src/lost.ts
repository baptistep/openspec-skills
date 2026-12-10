import { FOLDED_REQUIREMENT, BUSINESS_RULES_CAPABILITY, USE_CASES_CAPABILITY } from "./what/fold";
import { PRODUCT_DIR, type FileMap } from "./what/serialize";

/** A line of a file people edit that `build` would not write back. */
export type LostLine = { file: string; line: number; text: string };

/**
 * `build` reads the files people edit into a structure and writes them back
 * from it, so text outside what the format reads (a paragraph after a list, an
 * unknown section, an AND line in a scenario) would vanish. This finds that
 * text, so build can refuse rather than drop it.
 */
export function lostLines(before: FileMap, after: FileMap, changeDir: string): LostLine[] {
  const lost: LostLine[] = [];
  for (const [file, content] of Object.entries(before)) {
    if (!isEditedByPeople(file, changeDir)) continue;
    const rewritten = rewrittenAs(file, content, after);
    if (rewritten === undefined || rewritten === content) continue;
    const kept = flatten(rewritten);
    for (const { line, text } of authoredLines(file, content)) {
      if (!kept.includes(normalize(text))) lost.push({ file, line, text: text.trim() });
    }
  }
  return lost;
}

/** Files people write. Generated files (diagram.md, product.json, design.md and tasks.md, which are merged) are left out. */
function isEditedByPeople(file: string, changeDir: string): boolean {
  if (file.startsWith(`${PRODUCT_DIR}/`)) return file.endsWith(".md") && file !== `${PRODUCT_DIR}/use-cases/diagram.md`;
  if (file === `${changeDir}/proposal.md`) return true;
  const capability = new RegExp(`^${escaped(changeDir)}/specs/([^/]+)/spec\\.md$`).exec(file)?.[1];
  return !!capability && capability !== BUSINESS_RULES_CAPABILITY && capability !== USE_CASES_CAPABILITY;
}

/** What `file` becomes after build. A use case file is renamed when its name changes, so it is matched by its id. */
function rewrittenAs(file: string, content: string, after: FileMap): string | undefined {
  const useCase = /^# (UC-\d+):/m.exec(content)?.[1];
  if (!useCase || !/\/(use-cases|work-in-progress)\//.test(file)) return after[file];
  return Object.entries(after).find(([p, c]) => /\/(use-cases|work-in-progress)\/UC-\d+[^/]*\.md$/.test(p) && c.startsWith(`# ${useCase}:`))?.[1];
}

/** The lines a person wrote: not blank, not "_None._", and outside the parts build generates. */
function authoredLines(file: string, content: string): { line: number; text: string }[] {
  const generatedSections = file.endsWith("/proposal.md") ? ["## Capabilities", "## Releases"] : [];
  const result: { line: number; text: string }[] = [];
  let inFence = false;
  let skipUntil: RegExp | null = null;
  content.split(/\r?\n/).forEach((text, i) => {
    if (/^\s*```/.test(text)) {
      inFence = !inFence;
      return;
    }
    if (inFence) return;
    if (skipUntil) {
      if (!skipUntil.test(text)) return;
      skipUntil = null;
    }
    if (generatedSections.some((h) => text.trim() === h)) {
      skipUntil = /^## /;
      return;
    }
    // Use cases and rules folded into a capability are generated from docs/product/.
    const requirement = /^### Requirement:\s*(.*)$/.exec(text);
    if (requirement && FOLDED_REQUIREMENT.test(requirement[1])) {
      skipUntil = /^#{2,3} /;
      return;
    }
    // releases.md lists the use cases of each release; those lines come from the use case files.
    if (file === `${PRODUCT_DIR}/releases.md` && /^\s*[-*]\s+UC-\d+:/.test(text)) return;
    const normalized = normalize(text);
    if (!normalized || normalized.startsWith("_none._")) return;
    result.push({ line: i + 1, text });
  });
  return result;
}

/** A line's words, without list markers, heading marks, escapes or case, so reformatting isn't counted as loss. */
const normalize = (line: string) =>
  line
    .replace(/^\s*(#{1,6}\s+|[-*+]\s+|\d+[.)]\s+)/, "")
    .replace(/\\#/g, "#")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();

const flatten = (content: string) => content.split(/\r?\n/).map(normalize).join(" ");

const escaped = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export const describeLost = (lost: LostLine[]) => lost.map((l) => `  ${l.file}:${l.line}: ${l.text}`).join("\n");
