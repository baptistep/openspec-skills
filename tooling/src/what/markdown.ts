/** Text helpers shared by the serializer and the parser so both agree on escaping. */

/** Collapses a value to one line; used for names, list items and single-line fields. */
export const oneLine = (text: string) => text.replace(/\s+/g, " ").trim();

/**
 * Keeps paragraphs but stops user text from opening a markdown heading, which
 * would break the document's section structure.
 */
export const paragraphs = (text: string) =>
  text
    .replace(/\r\n/g, "\n")
    .trim()
    .split("\n")
    .map((line) => (/^\s*#/.test(line) ? line.replace("#", "\\#") : line.trimEnd()))
    .join("\n")
    .replace(/\n{3,}/g, "\n\n");

export const unescapeParagraphs = (text: string) =>
  text
    .split("\n")
    .map((line) => line.replace(/^(\s*)\\#/, "$1#"))
    .join("\n")
    .trim();

export const NONE = "_None._";

export const bulletList = (items: string[]) =>
  items.length ? items.map((item) => `- ${oneLine(item)}`).join("\n") : NONE;

export const numberedList = (items: string[]) =>
  items.length ? items.map((item, i) => `${i + 1}. ${oneLine(item)}`).join("\n") : NONE;

export const slugify = (text: string, max = 40) =>
  text
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, max)
    .replace(/-+$/g, "") || "item";

/** Mermaid labels are wrapped in double quotes; this keeps user text from closing them. */
export const mermaidLabel = (text: string) => oneLine(text).replace(/"/g, "#quot;");

/** Uppercase snake identifier for Mermaid node and entity ids. */
export const mermaidId = (text: string) =>
  oneLine(text)
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^A-Za-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .toUpperCase() || "ITEM";
